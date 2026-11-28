from typing import List, Optional, Literal
import json
from langsmith import traceable
from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate
from app.services.llm_service import get_active_llm
from app.services.rag_service import retrieve_context_for_circular

class MeasurableActionPoint(BaseModel):
    requirement: str = Field(description="Specific, actionable requirement. Use clear deliverables. Avoid vague verbs like 'ensure' or 'monitor'.")
    department: Literal["IT Security", "Risk Management", "Operations", "Compliance"] = Field(description="Assigned department. Must match the registry domains exactly.")
    due_date: Optional[str] = Field(description="Calendar date in YYYY-MM-DD format if mentioned. If relative to an event or recurring, set to None/null. Do not use text descriptions.", default=None)
    verification_criteria: str = Field(description="Numbered step-by-step checklist explaining how to verify compliance.")
    clause_reference: str = Field(description="Section/paragraph number from the circular (e.g. 'Para 7A', 'Chapter IV').")
    action_type: Literal["SYSTEM_CHANGE", "PROCEDURAL", "REPORTING"] = Field(description="Type of action required.")
    success_metric: str = Field(description="Objective, binary pass/fail condition that proves compliance.")
    evidence_type: str = Field(description="Specific proof artifact required (e.g., 'Signed PDF policy document', 'SQL execution log', 'XBRL portal submission receipt').")

class MAPList(BaseModel):
    maps: List[MeasurableActionPoint] = Field(description="A list of measurable action points extracted from the text.")

@traceable(name="MAP_Refinement_Loop")
def refine_extracted_maps(circular_text: str, raw_maps: List[MeasurableActionPoint]) -> List[MeasurableActionPoint]:
    """Critique and refine extracted MAPs using a second LLM pass to enforce strict measurability rules."""
    llm = get_active_llm()
    structured_llm = llm.with_structured_output(MAPList)
    
    critique_prompt = ChatPromptTemplate.from_messages([
        ("system", "You are a senior compliance auditor. Your job is to review, critique, and refine the extracted Measurable Action Points (MAPs) to ensure they are 100% specific, actionable, and objectively verifiable.\n\n"
                   "Review each MAP against these criteria:\n"
                   "- Is the requirement specific, avoiding vague verbs like 'ensure' or 'monitor'?\n"
                   "- Is the due_date either an ISO date (YYYY-MM-DD) or null/None? (Strictly no text like 'within 15 days' or 'immediately').\n"
                   "- Is the department name exactly one of: 'IT Security', 'Risk Management', 'Operations', 'Compliance'?\n"
                   "- Is the action_type exactly one of: 'SYSTEM_CHANGE', 'PROCEDURAL', 'REPORTING'?\n"
                   "- Is the success_metric a clear binary condition?\n"
                   "- Is the verification_criteria a numbered checklist?\n\n"
                   "If any MAP fails these checks, rewrite the fields to correct them. Output the final list of refined MAPs."),
        ("user", "Circular Text:\n{circular_text}\n\nRaw MAPs to refine:\n{raw_maps}")
    ])
    
    # Serialize raw maps to JSON-like representation for prompt context
    raw_maps_json = json.dumps([m.model_dump() for m in raw_maps], indent=2)
    
    chain = critique_prompt | structured_llm
    try:
        refined_result = chain.invoke({
            "circular_text": circular_text,
            "raw_maps": raw_maps_json
        })
        return refined_result.maps
    except Exception as exc:
        print(f"Warning: MAP Refinement failed ({exc}). Falling back to raw maps.")
        return raw_maps

@traceable(name="MAP_Extraction_Pipeline")
def generate_maps_from_circular(circular_text: str, context: Optional[str] = None) -> List[MeasurableActionPoint]:
    """
    Extracts structured Measurable Action Points (MAPs) from a regulatory circular.
    Uses context from similar historical circulars to improve accuracy.
    Includes a few-shot example to maintain consistency.
    """
    if context is None:
        context = retrieve_context_for_circular(circular_text)
        
    llm = get_active_llm()
    structured_llm = llm.with_structured_output(MAPList)
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", "You are an expert regulatory compliance analyst for a bank. "
                   "Your task is to extract clear, structured 'Measurable Action Points' (MAPs) from newly published regulatory circulars. "
                   "You must identify every actionable requirement that the bank must comply with. "
                   "\n\nRULES FOR MEASURABILITY:\n"
                   "1. REQUIREMENT: Must be specific and actionable. Avoid vague verbs like 'ensure', 'monitor', 'maintain' as the primary action. Define the concrete deliverable.\n"
                   "2. DEPARTMENT: Must be exactly one of: 'IT Security', 'Risk Management', 'Operations', or 'Compliance'.\n"
                   "3. DUE_DATE: Must be a calendar date in YYYY-MM-DD format (e.g. '2024-09-30'). If the due date is relative to an event (e.g. 'within 15 days of calamity') or recurrent, set it to null/None. NEVER output relative descriptions like 'immediately' or 'within 15 days'.\n"
                   "4. ACTION_TYPE: Must be exactly one of: 'SYSTEM_CHANGE', 'PROCEDURAL', or 'REPORTING'.\n"
                   "5. CLAUSE_REFERENCE: Must specify the section/paragraph from the circular (e.g. 'Para 4(a)' or 'Chapter IV').\n"
                   "6. SUCCESS_METRIC: A binary, testable pass/fail condition that proves compliance.\n"
                   "7. EVIDENCE_TYPE: The specific type of file or log needed as proof (e.g., 'Signed PDF policy document', 'SQL script execution log', 'XBRL portal submission receipt').\n"
                   "8. VERIFICATION_CRITERIA: Must be a numbered step-by-step checklist explaining how to verify compliance.\n\n"
                   "Here is some historical context from similar past circulars which may help you understand typical requirements:\n{context}"),
        
        # --- FEW-SHOT EXAMPLE START ---
        ("human", "Please extract the Measurable Action Points from the following circular text:\n\n"
                  "The Reserve Bank of India mandates that all commercial banks must submit the revised Risk Assessment Report (RAR) on a quarterly basis, effective from July 1, 2024. "
                  "The RAR must be submitted via the XBRL portal within 15 days of the quarter-end. "
                  "Additionally, banks must ensure that their core banking systems are updated to flag high-risk transactions exceeding INR 50 lakhs by September 30, 2024."),
        ("ai", "{{\n"
               "  \"maps\": [\n"
               "    {{\n"
               "      \"requirement\": \"Submit the revised Risk Assessment Report (RAR) quarterly via the XBRL portal.\",\n"
               "      \"department\": \"Risk Management\",\n"
               "      \"due_date\": null,\n"
               "      \"verification_criteria\": \"1. Verify quarterly submission schedules are created.\\n2. Confirm transmission receipts are generated in the XBRL portal within 15 days of quarter end.\",\n"
               "      \"clause_reference\": \"Paragraph 1\",\n"
               "      \"action_type\": \"REPORTING\",\n"
               "      \"success_metric\": \"Valid submission receipt exists in XBRL portal for each quarter.\",\n"
               "      \"evidence_type\": \"XBRL portal submission receipt\"\n"
               "    }},\n"
               "    {{\n"
               "      \"requirement\": \"Update core banking system configurations to flag all transactions exceeding INR 50 lakhs.\",\n"
               "      \"department\": \"IT Security\",\n"
               "      \"due_date\": \"2024-09-30\",\n"
               "      \"verification_criteria\": \"1. Check system configuration tables for transaction limits.\\n2. Execute a test transaction of INR 51 lakhs and verify a high-risk flag triggers automatically.\",\n"
               "      \"clause_reference\": \"Paragraph 2\",\n"
               "      \"action_type\": \"SYSTEM_CHANGE\",\n"
               "      \"success_metric\": \"Transactions > 50 lakhs trigger a high-risk flag in the CBS database.\",\n"
               "      \"evidence_type\": \"Core banking transaction audit logs\"\n"
               "    }}\n"
               "  ]\n"
               "}}"),
        # --- FEW-SHOT EXAMPLE END ---
        
        ("human", "Please extract the Measurable Action Points from the following circular text:\n\n{circular_text}")
    ])
    
    chain = prompt | structured_llm
    
    raw_maps = chain.invoke({
        "circular_text": circular_text,
        "context": context if context else "No historical context available."
    }).maps
    
    # Run the self-critique/refinement pass
    print(f"Generated {len(raw_maps)} raw MAPs. Running self-critique refinement loop...")
    refined_maps = refine_extracted_maps(circular_text, raw_maps)
    
    return refined_maps


