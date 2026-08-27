from typing import List, Optional
from langsmith import traceable
from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate
from app.services.llm_service import get_active_llm

class MeasurableActionPoint(BaseModel):
    requirement: str = Field(description="What the rule requires the bank to do.")
    department: str = Field(description="Which department this rule likely belongs to (e.g., Risk, Compliance, IT, Operations, Retail Banking, etc.).")
    due_date: Optional[str] = Field(description="When it's due (if mentioned). Set to None if no specific date is given.", default=None)
    verification_criteria: str = Field(description="What criteria can be used to verify compliance with this requirement.")

class MAPList(BaseModel):
    maps: List[MeasurableActionPoint] = Field(description="A list of measurable action points extracted from the text.")

@traceable(name="MAP_Extraction_Pipeline")
def generate_maps_from_circular(circular_text: str, context: str) -> List[MeasurableActionPoint]:
    """
    Extracts structured Measurable Action Points (MAPs) from a regulatory circular.
    Uses context from similar historical circulars to improve accuracy.
    Includes a few-shot example to maintain consistency.
    """
    llm = get_active_llm()
    structured_llm = llm.with_structured_output(MAPList)
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", "You are an expert regulatory compliance analyst for a bank. "
                   "Your task is to extract clear, structured 'Measurable Action Points' (MAPs) from newly published regulatory circulars. "
                   "You must identify every actionable requirement that the bank must comply with. "
                   "For each requirement, provide what must be done, the department responsible, the due date (if any), and how compliance can be verified. "
                   "\n\nHere is some historical context from similar past circulars which may help you understand the terminology and typical requirements:\n{context}"),
        
        # --- FEW-SHOT EXAMPLE START ---
        ("human", "Please extract the Measurable Action Points from the following circular text:\n\n"
                  "The Reserve Bank of India mandates that all commercial banks must submit the revised Risk Assessment Report (RAR) on a quarterly basis, effective from July 1, 2024. "
                  "The RAR must be submitted via the XBRL portal within 15 days of the quarter-end. "
                  "Additionally, banks must ensure that their core banking systems are updated to flag high-risk transactions exceeding INR 50 lakhs by September 30, 2024."),
        ("ai", "{{\"maps\": ["
               "{{\"requirement\": \"Submit the revised Risk Assessment Report (RAR) on a quarterly basis via the XBRL portal within 15 days of the quarter-end.\", "
               "\"department\": \"Risk / Reporting\", "
               "\"due_date\": \"Effective July 1, 2024 (Quarterly within 15 days of quarter-end)\", "
               "\"verification_criteria\": \"Verify successful submission receipts in the XBRL portal every quarter.\"}}"
               ", "
               "{{\"requirement\": \"Update core banking systems to flag high-risk transactions exceeding INR 50 lakhs.\", "
               "\"department\": \"IT / Core Banking\", "
               "\"due_date\": \"September 30, 2024\", "
               "\"verification_criteria\": \"Test core banking system to ensure transactions > INR 50 lakhs trigger high-risk flags automatically.\"}}"
               "]}}"),
        # --- FEW-SHOT EXAMPLE END ---
        
        ("human", "Please extract the Measurable Action Points from the following circular text:\n\n{circular_text}")
    ])
    
    chain = prompt | structured_llm
    
    result = chain.invoke({
        "circular_text": circular_text,
        "context": context if context else "No historical context available."
    })
    
    return result.maps

