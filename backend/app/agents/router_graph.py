import os
import json
import operator
from typing import List, Dict, Any, Annotated
from typing_extensions import TypedDict
from pydantic import BaseModel, Field

from langgraph.graph import StateGraph, START, END
from langchain_core.prompts import ChatPromptTemplate
from app.services.llm_service import get_active_llm

class ConsensusState(TypedDict):
    maps_data: List[Dict[str, Any]]
    evaluations: Annotated[list, operator.add]
    final_assignments: List[Dict[str, Any]]

class EvaluationResult(BaseModel):
    map_id: int = Field(description="The ID of the MAP being evaluated.")
    department: str = Field(description="The name of the department evaluating the MAP.")
    score: int = Field(description="Relevance score from 1 to 10. 10 means highly relevant and should definitely be assigned to this department.")
    justification: str = Field(description="A brief 1-2 sentence justification for the score.")

class BatchEvaluationResult(BaseModel):
    evaluations: List[EvaluationResult] = Field(description="List of evaluations for all provided MAPs.")

class FinalAssignment(BaseModel):
    map_id: int = Field(description="The ID of the MAP being assigned.")
    assigned_departments: List[str] = Field(description="List of department names that should own this MAP.")
    reasoning: str = Field(description="The coordinator's reasoning for this final assignment based on the evaluations.")

class BatchFinalAssignment(BaseModel):
    assignments: List[FinalAssignment] = Field(description="Final assignments for all MAPs.")

def load_registry():
    path = os.path.join(os.path.dirname(__file__), '../../data/department_registry.json')
    if not os.path.exists(path):
        return {"departments": {}}
    with open(path, 'r') as f:
        return json.load(f)

registry_data = load_registry()

def create_evaluator_node(department_name: str):
    def evaluate(state: ConsensusState):
        maps_data = state["maps_data"]
        dept_info = registry_data.get("departments", {}).get(department_name, {})
        
        if not dept_info:
            return {"evaluations": []}
            
        llm = get_active_llm()
        structured_llm = llm.with_structured_output(BatchEvaluationResult)
        
        maps_text = ""
        for m in maps_data:
            maps_text += f"MAP ID: {m.get('map_id')}\nRequirement: {m.get('requirement')}\nSuggested Dept: {m.get('department')}\nVerification: {m.get('verification_criteria')}\n\n"
        
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are the Head of {dept_name} at a commercial bank. "
                       "Your department's domain is: {domain}. "
                       "Your responsibilities include: {responsibilities}. "
                       "You must evaluate a list of Measurable Action Points (MAPs) and score how relevant EACH one is to your department from 1 to 10. "
                       "1 means completely irrelevant, 10 means your department must definitively own this task. "
                       "CRITICAL: The score MUST be a raw integer (e.g., 8). "
                       "Provide a brief justification for each MAP."),
            ("human", "Here are the MAPs to evaluate:\n{maps_text}\n"
                      "Please provide your evaluations for all of them.")
        ])
        
        chain = prompt | structured_llm
        
        resp = chain.invoke({
            "dept_name": dept_info.get("name", department_name),
            "domain": dept_info.get("domain", ""),
            "responsibilities": ", ".join(dept_info.get("responsibilities", [])),
            "maps_text": maps_text
        })
        
        result_evals = []
        if resp and resp.evaluations:
            for ev in resp.evaluations:
                ev_dict = ev.dict()
                ev_dict["department"] = department_name
                result_evals.append(ev_dict)
                
        return {"evaluations": result_evals}
    return evaluate

def coordinator_node(state: ConsensusState):
    maps_data = state["maps_data"]
    evaluations = state["evaluations"]
    
    llm = get_active_llm()
    structured_llm = llm.with_structured_output(BatchFinalAssignment)
    
    maps_text = ""
    for m in maps_data:
        maps_text += f"MAP ID: {m.get('map_id')}\nRequirement: {m.get('requirement')}\nVerification: {m.get('verification_criteria')}\n\n"
        
    eval_text = "Evaluations by Department:\n"
    for ev in evaluations:
        eval_text += f"- MAP ID {ev.get('map_id')} | {ev.get('department')}: Score {ev.get('score')}/10. {ev.get('justification')}\n"
        
    prompt = ChatPromptTemplate.from_messages([
        ("system", "You are the Lead Compliance Officer at a commercial bank. "
                   "Your job is to read a list of Measurable Action Points (MAPs) and the evaluations from your department heads, "
                   "and make the final decision on which department(s) should be assigned to execute EACH MAP. "
                   "You can assign a MAP to multiple departments if it is a cross-functional requirement. "
                   "Provide a clear reasoning for your decisions based on their scores and justifications."),
        ("human", "MAPs:\n{maps_text}\n"
                  "{evaluations}\n\n"
                  "Please provide the final assignments for all MAPs.")
    ])
    
    chain = prompt | structured_llm
    
    resp = chain.invoke({
        "maps_text": maps_text,
        "evaluations": eval_text
    })
    
    assignments = []
    if resp and resp.assignments:
        assignments = [a.dict() for a in resp.assignments]
        
    return {"final_assignments": assignments}

def build_router_graph():
    workflow = StateGraph(ConsensusState)
    
    # Add nodes
    departments = ["IT Security", "Risk Management", "Operations", "Compliance"]
    for dept in departments:
        # Use lambda or functools.partial? No, create_evaluator_node handles closure
        workflow.add_node(dept, create_evaluator_node(dept))
        
    workflow.add_node("Coordinator", coordinator_node)
    
    # Add edges
    for dept in departments:
        workflow.add_edge(START, dept)
        workflow.add_edge(dept, "Coordinator")
        
    workflow.add_edge("Coordinator", END)
    
    return workflow.compile()
