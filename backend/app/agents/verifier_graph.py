import json
import operator
from typing import TypedDict, Annotated, List, Dict, Any
from langgraph.graph import StateGraph, START, END
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field
from app.services.llm_service import get_active_llm

class VerifierState(TypedDict):
    requirement: str
    verification_criteria: str
    success_metric: str
    evidence: str
    
    # Parallel Audit Outputs
    regulatory_verdict: str
    regulatory_rationale: str
    operational_verdict: str
    operational_rationale: str
    
    # Fan-in counter
    audits_completed: Annotated[int, operator.add]
    
    # Final Output
    final_verdict: str
    final_rationale: str

# --- Pydantic Schemas for Structured Output ---
class AuditorOutput(BaseModel):
    verdict: str = Field(description="Must be 'PASS' or 'FAIL'")
    rationale: str = Field(description="Detailed reasoning for the verdict")

class CCOOutput(BaseModel):
    final_verdict: str = Field(description="Must be 'VERIFIED_PASS' or 'VERIFIED_FAIL'")
    final_rationale: str = Field(description="Summary of the debate and the final decision rationale")

# --- Nodes ---

def regulatory_audit_node(state: VerifierState) -> Dict:
    """Evaluates if the evidence satisfies the specific success metric of the requirement."""
    llm = get_active_llm().with_structured_output(AuditorOutput)
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", "You are the strict Regulatory Auditor for a bank. Your job is to check if the submitted evidence satisfies the objective Success Metric for the requirement. You do not care about operations, only legal/regulatory compliance alignment."),
        ("user", """
Requirement: {requirement}
Success Metric: {success_metric}
Submitted Evidence: {evidence}

Evaluate if the evidence satisfies the success metric. Output PASS or FAIL and your rationale.
""")
    ])
    
    chain = prompt | llm
    result = chain.invoke({
        "requirement": state["requirement"],
        "success_metric": state.get("success_metric") or "Not specified",
        "evidence": state["evidence"]
    })
    
    return {
        "regulatory_verdict": result.verdict,
        "regulatory_rationale": result.rationale,
        "audits_completed": 1
    }


def operational_audit_node(state: VerifierState) -> Dict:
    """Evaluates if the evidence represents a real, completed action."""
    llm = get_active_llm().with_structured_output(AuditorOutput)
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", "You are the Operational Risk Auditor for a bank. Your job is to verify that concrete actions were actually executed (e.g. database updated, docs written) and not just planned or vague promises. Use the Verification Criteria to judge."),
        ("user", """
Verification Criteria: {verification_criteria}
Submitted Evidence: {evidence}

Evaluate if the evidence shows concrete completion according to the criteria. Output PASS or FAIL and your rationale.
""")
    ])
    
    chain = prompt | llm
    result = chain.invoke({
        "verification_criteria": state["verification_criteria"],
        "evidence": state["evidence"]
    })
    
    return {
        "operational_verdict": result.verdict,
        "operational_rationale": result.rationale,
        "audits_completed": 1
    }

def cco_consensus_node(state: VerifierState) -> Dict:
    """The Chief Compliance Officer reviews both audits and makes the final decision."""
    llm = get_active_llm().with_structured_output(CCOOutput)
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", "You are the Chief Compliance Officer (CCO). You receive reports from two auditors (Regulatory and Operational). If they agree, formalize their verdict. If they disagree, you must break the tie and justify your final decision based on the evidence."),
        ("user", """
Requirement: {requirement}
Evidence: {evidence}

Regulatory Auditor Verdict: {reg_verdict}
Regulatory Auditor Rationale: {reg_rationale}

Operational Auditor Verdict: {ops_verdict}
Operational Auditor Rationale: {ops_rationale}

Make the final binding decision. Output VERIFIED_PASS or VERIFIED_FAIL, along with your final rationale summarizing the panel's conclusion.
""")
    ])
    
    chain = prompt | llm
    result = chain.invoke({
        "requirement": state["requirement"],
        "evidence": state["evidence"],
        "reg_verdict": state["regulatory_verdict"],
        "reg_rationale": state["regulatory_rationale"],
        "ops_verdict": state["operational_verdict"],
        "ops_rationale": state["operational_rationale"]
    })
    
    return {
        "final_verdict": result.final_verdict,
        "final_rationale": result.final_rationale
    }

# --- Routing ---

def should_run_cco(state: VerifierState) -> str:
    """Fan-in conditional routing: only run CCO when both audits are complete."""
    if state.get("audits_completed", 0) == 2:
        return "cco"
    return "__end__"

# --- Graph Builder ---

def build_verifier_graph():
    builder = StateGraph(VerifierState)
    
    builder.add_node("regulatory", regulatory_audit_node)
    builder.add_node("operational", operational_audit_node)
    builder.add_node("cco", cco_consensus_node)
    
    # Run auditors in parallel from START
    builder.add_edge(START, "regulatory")
    builder.add_edge(START, "operational")
    
    # Fan-in: wait for both to complete before running CCO
    builder.add_edge(["regulatory", "operational"], "cco")
    
    builder.add_edge("cco", END)
    
    return builder.compile()

verifier_graph = build_verifier_graph()
