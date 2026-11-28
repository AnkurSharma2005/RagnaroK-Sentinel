"""Compliance pipeline orchestration (Steps 3–6)."""
from __future__ import annotations

import json
import random
import sqlite3
import sys
from datetime import datetime
from typing import Any, Dict, List

from app.agents.execution_planner import generate_batch_execution_proposals
from app.agents.router_graph import build_router_graph
from app.core.config import DUMMY_BANK_DB_PATH, PIPELINE_DB_PATH
from app.models.enums import (
    PENDING_HUMAN_APPROVAL,
    PENDING_PROPOSAL,
    PENDING_ROUTING,
    PENDING_VERIFICATION,
)
from app.repositories.audit_repo import AuditRepository, init_pipeline_db
from app.repositories.circular_repo import CircularRepository
from app.repositories.map_repo import MapRepository
from app.services.user_seed import seed_default_users
from app.services.llm_service import ensure_llm_api_key_configured
from app.services.map_generator import generate_maps_from_circular
from app.services.storage_service import get_held_out_circulars
from app.services.verification_service import verify_pending_maps


class PipelineService:
    def __init__(self) -> None:
        self._circulars = CircularRepository()
        self._maps = MapRepository()
        self._audit = AuditRepository()

    def setup_db(self) -> None:
        init_pipeline_db()
        print(f"Database initialized at: {PIPELINE_DB_PATH}")

    def seed_users(self) -> None:
        seed_default_users()

    def extract_maps(self) -> None:
        ensure_llm_api_key_configured()

        print("Fetching held-out circulars from the database...")
        held_out = get_held_out_circulars(limit=10)
        if not held_out:
            raise ValueError("No held-out circulars found. Make sure the database is populated.")

        new_circular = random.choice(held_out)
        print("\n" + "=" * 60)
        print("NEW REGULATORY CIRCULAR DETECTED")
        print("=" * 60)
        print(f"Date: {new_circular.get('date')}")
        print(f"Ref Num: {new_circular.get('title')}")
        print(f"URL: {new_circular.get('url')}")
        print("-" * 60)

        text_content = new_circular.get("text_content", "")
        snippet = text_content[:500] + "..." if len(text_content) > 500 else text_content
        print(f"Content Snippet:\n{snippet}\n")
        print("=" * 60)

        print("\n[Step 3: MAP Generation] Extracting Measurable Action Points (MAPs)...")
        try:
            maps = generate_maps_from_circular(text_content)
        except Exception as exc:
            print(f"Error generating MAPs: {exc}")
            raise

        print("\nExtracted MAPs:")
        circular_id = str(new_circular.get("id", random.randint(10000, 99999)))
        ref_num = new_circular.get("title", "Unknown")
        date = new_circular.get("date", "")
        url = new_circular.get("url", "")

        self._circulars.upsert(circular_id, ref_num, date, url, PENDING_ROUTING)
        self._audit.log(
            actor="compliance-officer@bank.com",
            action=f"Uploaded document: {ref_num}",
            target_type="document",
            target_id=circular_id,
            details={"Size": "0.8 MB", "Type": "PDF"},
        )

        from app.utils.helpers import calculate_fallback_due_date

        for i, map_obj in enumerate(maps, 1):
            due_date = map_obj.due_date
            if not due_date:
                due_date = calculate_fallback_due_date(text_content, new_circular.get("scraped_at"))

            print(f"\n  MAP #{i}:")
            print(f"  - Requirement: {map_obj.requirement}")
            print(f"  - Department: {map_obj.department}")
            print(f"  - Due Date: {due_date} (LLM extracted: {map_obj.due_date})")
            print(f"  - Clause Ref: {map_obj.clause_reference}")
            print(f"  - Action Type: {map_obj.action_type}")
            print(f"  - Success Metric: {map_obj.success_metric}")
            print(f"  - Evidence Type: {map_obj.evidence_type}")
            print(f"  - Verification: {map_obj.verification_criteria}")

            map_id = self._maps.create(
                circular_id=circular_id,
                requirement=map_obj.requirement,
                original_department=map_obj.department,
                due_date=due_date,
                verification_criteria=map_obj.verification_criteria,
                clause_reference=map_obj.clause_reference,
                action_type=map_obj.action_type,
                success_metric=map_obj.success_metric,
                evidence_type=map_obj.evidence_type,
                status=PENDING_ROUTING,
            )
            self._audit.log(
                actor="System Parser",
                action=f"Extracted MAP obligation: {map_obj.requirement}",
                target_type="obligation",
                target_id=str(map_id),
                details={"Department": map_obj.department, "Due Date": due_date},
            )

        print(f"\nSaved {len(maps)} MAPs to pipeline database for Step 4.")


    def route_maps(self) -> None:
        ensure_llm_api_key_configured()

        if not PIPELINE_DB_PATH.exists():
            raise FileNotFoundError(f"Database not found at {PIPELINE_DB_PATH}. Run extract first.")

        maps_rows = self._maps.list_by_status(PENDING_ROUTING)
        if not maps_rows:
            print("No MAPs found with status PENDING_ROUTING.")
            return

        print(f"Loaded {len(maps_rows)} MAPs for routing.\n")
        print("Building LangGraph router...")
        graph = build_router_graph()

        maps_data = [
            {
                "map_id": row["id"],
                "requirement": row["requirement"],
                "department": row["original_department"],
                "due_date": row["due_date"],
                "verification_criteria": row["verification_criteria"],
            }
            for row in maps_rows
        ]

        print(f"Routing {len(maps_data)} MAPs in a single batch...")
        result = graph.invoke({"maps_data": maps_data, "evaluations": [], "final_assignments": []})

        print("\nAgent Debate Summary:")
        for eval_data in result.get("evaluations", []):
            m_id = eval_data.get("map_id")
            score = eval_data.get("score", 0)
            dept = eval_data.get("department", "Unknown")
            justification = eval_data.get("justification", "")
            indicator = "high" if score >= 8 else "ok" if score >= 5 else "low"
            print(f"  [MAP {m_id}] [{indicator} {dept}] Score: {score}/10 -> {justification}")

        print("\nCoordinator Final Decisions:")
        final_assignments = result.get("final_assignments", [])
        for final in final_assignments:
            m_id = final.get("map_id")
            assigned = final.get("assigned_departments", [])
            reasoning = final.get("reasoning", "")
            print(f"  [MAP {m_id}] Assigned To: {', '.join(assigned)}")
            print(f"    Reasoning: {reasoning}")

            map_evals = [
                {
                    "department": ev.get("department"),
                    "score": ev.get("score"),
                    "justification": ev.get("justification")
                }
                for ev in result.get("evaluations", [])
                if ev.get("map_id") == m_id
            ]
            map_evals_json = json.dumps(map_evals)

            if len(assigned) >= 2:
                self._maps.update_routing(
                    m_id,
                    json.dumps([assigned[0]]),
                    reasoning,
                    PENDING_PROPOSAL,
                    debate_evaluations=map_evals_json
                )
                orig = self._maps.get_by_id(m_id)
                if orig:
                    for dept in assigned[1:]:
                        self._maps.create(
                            circular_id=orig["circular_id"],
                            requirement=orig["requirement"],
                            original_department=orig["original_department"],
                            due_date=orig["due_date"],
                            verification_criteria=orig["verification_criteria"],
                            status=PENDING_PROPOSAL,
                            assigned_departments=json.dumps([dept]),
                            routing_reasoning=reasoning,
                            debate_evaluations=map_evals_json,
                            clause_reference=orig.get("clause_reference"),
                            action_type=orig.get("action_type"),
                            success_metric=orig.get("success_metric"),
                            evidence_type=orig.get("evidence_type"),
                        )
            else:
                self._maps.update_routing(
                    m_id,
                    json.dumps(assigned),
                    reasoning,
                    PENDING_PROPOSAL,
                    debate_evaluations=map_evals_json
                )

            self._audit.log(
                actor="System Router",
                action=f"Routed MAP requirement to departments: {', '.join(assigned)}",
                target_type="obligation",
                target_id=str(m_id),
                details={"assigned_departments": assigned, "routing_reasoning": reasoning},
            )

        print(f"\nSuccessfully routed {len(final_assignments)} MAPs.")
        print("=" * 80)
        print("Ready for Step 5 (Department Execution).")

    def propose_executions(self) -> None:
        maps_rows = self._maps.list_by_status(PENDING_PROPOSAL)
        if not maps_rows:
            print("No MAPs found with status PENDING_PROPOSAL.")
            return

        print(f"Found {len(maps_rows)} MAPs to process.")
        map_details: Dict[int, Dict[str, Any]] = {}
        dept_to_maps: Dict[str, List[dict]] = {}

        for row in maps_rows:
            map_id = row["id"]
            requirement = row["requirement"]
            departments = json.loads(row["assigned_departments"]) if row["assigned_departments"] else []
            map_details[map_id] = {"requirement": requirement, "departments": departments}

            map_item = {
                "map_id": map_id,
                "requirement": requirement,
                "verification_criteria": row["verification_criteria"],
                "due_date": row["due_date"],
            }
            for dept in departments:
                dept_to_maps.setdefault(dept, []).append(map_item)

        print(f"Grouped into {len(dept_to_maps)} departments for batch processing.")
        processed_count = 0

        for dept, maps_data in dept_to_maps.items():
            print(f"\n-> Agent generating proposals for {dept} ({len(maps_data)} MAPs)...")
            result = generate_batch_execution_proposals(maps_data, dept)
            proposals = result.get("proposal", [])
            if isinstance(proposals, list):
                for prop in proposals:
                    m_id = prop.get("map_id")
                    if m_id not in map_details:
                        continue
                    
                    new_prop = {
                        "department": dept,
                        "status": "Pending Human Approval",
                        "proposal": prop,
                    }
                    
                    try:
                        self._maps.update_proposals(m_id, json.dumps([new_prop]), PENDING_HUMAN_APPROVAL)
                        processed_count += 1
                        req = map_details[m_id]["requirement"]
                        depts = map_details[m_id]["departments"]
                        self._audit.log(
                            actor="Execution Planner (AI)",
                            action=f"Created MAP card: {req}",
                            target_type="obligation",
                            target_id=str(m_id),
                            details={
                                "Owner": "QA Bot",
                                "Priority": "medium",
                                "Obligation_id": str(m_id),
                                "status": PENDING_HUMAN_APPROVAL,
                                "assigned_departments": depts,
                            },
                        )
                    except Exception as exc:
                        print(f"Error saving proposal for MAP #{m_id}: {exc}")
            else:
                print(f"Error: Agent did not return a list for department {dept}.")

        print(
            f"\nExecution proposals generated for {processed_count} MAPs. "
            f"Status: {PENDING_HUMAN_APPROVAL}."
        )

    def approve_proposals(self, auto: bool = True) -> None:
        maps_rows = self._maps.list_by_status(PENDING_HUMAN_APPROVAL)
        if not maps_rows:
            print("No MAPs found with status PENDING_HUMAN_APPROVAL.")
            return

        if not auto:
            print("Manual approval not implemented in CLI; use the web UI.")
            return

        print(f"Simulating Human Approval for {len(maps_rows)} MAPs...")
        processed_count = 0

        for i, row in enumerate(maps_rows):
            map_id = row["id"]
            circular_id = row["circular_id"]
            requirement = row["requirement"]
            proposals = json.loads(row["execution_proposals"]) if row["execution_proposals"] else []
            ref_num = self._circulars.get_ref_num(circular_id) or "UNKNOWN"

            print(f"\n[{i + 1}/{len(maps_rows)}] MAP: '{requirement[:50]}...'")

            for prop in proposals:
                dept = prop.get("department")
                print(f"  -> Reviewing proposal from {dept} Agent")
                if prop.get("status") != "Pending Human Approval":
                    print(f"     Status is '{prop.get('status')}', skipping.")
                    continue

                proposal_data = prop.get("proposal", {})
                if not proposal_data:
                    print("     No proposal data found, skipping.")
                    prop["status"] = "Failed (No data)"
                    continue

                sql_queries = proposal_data.get("proposed_sql", [])
                manual_steps = proposal_data.get("manual_steps", [])
                rationale = proposal_data.get("rationale", "")
                print(f"     [HUMAN] Approving proposal. Rationale: {rationale[:50]}...")

                success = _execute_sql_on_dummy_bank(sql_queries)
                if success:
                    action_taken = f"Executed {len(sql_queries)} SQL queries. "
                    if manual_steps:
                        action_taken += f"Manual Steps acknowledged: {'; '.join(manual_steps)}"
                    _record_compliance(circular_id, ref_num, dept, action_taken)
                    prop["status"] = "Pending Verification"
                    prop["action_taken"] = action_taken
                    print("     [SUCCESS] Executed and logged to database.")
                else:
                    prop["status"] = "Execution Failed"
                    print("     [FAILED] SQL Execution failed.")

            self._maps.update_proposals(map_id, json.dumps(proposals), PENDING_VERIFICATION)
            processed_count += 1

        print(
            f"\nApproval simulation complete for {processed_count} MAPs. "
            f"Status: {PENDING_VERIFICATION}."
        )

    def verify_maps(self) -> int:
        processed = verify_pending_maps()
        print(f"Verified {processed} MAP(s).")
        return processed


def _execute_sql_on_dummy_bank(queries: List[str]) -> bool:
    if not queries:
        return True
    conn = sqlite3.connect(DUMMY_BANK_DB_PATH)
    cursor = conn.cursor()
    try:
        for query in queries:
            cursor.execute(query)
        conn.commit()
        return True
    except Exception as exc:
        print(f"  [ERROR] Database execution failed: {exc}")
        conn.rollback()
        return False
    finally:
        conn.close()


def _record_compliance(
    circular_id: str,
    ref_num: str,
    department: str,
    action: str,
    status: str = "COMPLIANT",
) -> None:
    conn = sqlite3.connect(DUMMY_BANK_DB_PATH)
    cursor = conn.cursor()
    try:
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        cursor.execute(
            """
            INSERT INTO compliance_records (
                circular_id, ref_num, department_assigned, action_taken, status, verified_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (circular_id, ref_num, department, action, status, timestamp),
        )
        conn.commit()
    except Exception as exc:
        print(f"  [ERROR] Failed to record compliance: {exc}")
    finally:
        conn.close()
