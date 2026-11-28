import os
import sqlite3
import json
from typing import List, Dict, Any
from langsmith import traceable
from langchain_core.tools import tool
from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field
from langgraph.prebuilt import create_react_agent
from app.services.llm_service import get_active_llm

# Database path
DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "dummy_bank.db")

@tool
def get_db_schema() -> str:
    """Returns the DDL schema of all tables in the dummy bank database."""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT sql FROM sqlite_master WHERE type='table';")
        schemas = cursor.fetchall()
        conn.close()
        return "\n\n".join([schema[0] for schema in schemas if schema[0] is not None])
    except Exception as e:
        return f"Error retrieving schema: {str(e)}"

@tool
def run_sql_select(query: str) -> str:
    """Executes a read-only SELECT SQL query to explore the current database state. 
    Returns the results as a formatted string."""
    if not query.strip().upper().startswith("SELECT"):
        return "Error: Only SELECT queries are permitted for exploration."
    
    try:
        conn = sqlite3.connect(DB_PATH)
        # return rows as dicts for better formatting
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute(query)
        rows = cursor.fetchall()
        conn.close()
        
        if not rows:
            return "Query executed successfully. No rows returned."
        
        # Convert to list of dicts
        result = [dict(row) for row in rows]
        return json.dumps(result, indent=2)
    except Exception as e:
        return f"Error executing query: {str(e)}"

class ExecutionProposal(BaseModel):
    """The structured output format for the execution proposal."""
    map_id: int = Field(description="The ID of the MAP this proposal addresses.")
    rationale: str = Field(description="Explanation of what needs to be changed in the system and why, based on the MAP and DB schema.")
    proposed_sql: List[str] = Field(description="A list of SQL UPDATE/INSERT queries that will make the bank compliant. Return an empty list if no SQL is needed.")
    manual_steps: List[str] = Field(description="Any steps that cannot be automated via SQL (e.g., 'Draft a new policy document').")

@traceable(name="Execution_Proposal_Generation")
def generate_batch_execution_proposals(maps_data: List[Dict[str, Any]], department: str) -> Dict[str, Any]:
    """
    Invokes the agent to generate execution proposals for a batch of MAPs assigned to a department.
    """
    llm = get_active_llm() # Using configured provider
    
    # We use create_react_agent from langgraph.prebuilt
    tools = [get_db_schema, run_sql_select]
    agent = create_react_agent(llm, tools)
    
    maps_text = ""
    for m in maps_data:
        maps_text += (
            f"MAP ID: {m.get('map_id')}\n"
            f"Requirement: {m.get('requirement')}\n"
            f"Clause Reference: {m.get('clause_reference')}\n"
            f"Action Type: {m.get('action_type')}\n"
            f"Success Metric: {m.get('success_metric')}\n"
            f"Evidence Type: {m.get('evidence_type')}\n"
            f"Verification Criteria: {m.get('verification_criteria')}\n"
            f"Due Date: {m.get('due_date')}\n\n"
        )
        
    system_prompt = f"""You are an autonomous Execution Agent for the {department} department at RAGnarok Sentinel Bank.
Your goal is to propose concrete execution plans to make the bank compliant with a list of new regulatory Measurable Action Points (MAPs).

You have access to tools to:
1. View the database schema.
2. Run SELECT queries to inspect the current data state.

Analyze the following MAPs:
{maps_text}

INSTRUCTIONS:
1. Inspect the database schema and current records to understand what needs to be changed to satisfy these requirements.
2. For each MAP:
   - If the Action Type is 'SYSTEM_CHANGE', write the exact SQL UPDATE or INSERT statements in proposed_sql that will update the database state to be compliant.
   - If the Action Type is 'PROCEDURAL' or 'REPORTING', write out the manual steps in manual_steps and leave proposed_sql empty.
3. Keep rationale concise, justifying the actions based on the Success Metric.
4. Output your final proposed plan as a JSON array where each object matches the ExecutionProposal format (including map_id, rationale, proposed_sql, manual_steps). ONLY output the JSON array.

Analyze carefully, run SELECT queries if needed, and finalize your proposals.
"""
    
    response = agent.invoke({"messages": [("system", system_prompt), ("user", "Please analyze the MAPs and database, then output your final JSON array of ExecutionProposals. Remember to wrap your final answer in ```json\n...\n``` blocks so it can be parsed.")]})
    
    final_message = response["messages"][-1].content
    
    # Handle multimodal/reasoning models that return content as a list of dicts
    if isinstance(final_message, list):
        text_parts = []
        for block in final_message:
            if isinstance(block, dict) and 'text' in block:
                text_parts.append(block['text'])
            elif isinstance(block, str):
                text_parts.append(block)
        final_message = "\n".join(text_parts)
    
    # Extract JSON from markdown blocks
    try:
        import re
        match = re.search(r'```json\s*(.*?)\s*```', final_message, re.DOTALL)
        if match:
            json_str = match.group(1)
        else:
            json_str = final_message # Attempt direct parse
        
        parsed_data = json.loads(json_str)
        return {
            "department": department,
            "status": "Pending Human Approval",
            "proposal": parsed_data
        }
    except Exception as e:
        print(f"Error parsing agent output: {e}\nRaw output: {final_message}")
        return {
            "department": department,
            "status": "Failed to Generate Proposal",
            "error": str(e),
            "raw_output": final_message
        }
