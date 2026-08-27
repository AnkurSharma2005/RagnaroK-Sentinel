# RAGnarok Sentinel: Hackathon Winning Strategy

This document outlines the final strategic features we need to build into RAGnarok Sentinel to secure a perfect 100/100 score in the Prototype Evaluation phase. 

It maps directly to the four judging criteria: Problem Understanding, Originality, Technical Implementation, and Real-World Applicability.

---

## 1. Human-in-the-Loop (HITL) Integration
*Criteria: Problem Understanding & Real-World Applicability*

Banks operate on strict "Maker-Checker" principles. AI cannot be allowed to autonomously execute SQL against core banking databases without human oversight.

### Where to implement HITL:
1. **The Primary Maker-Checker Checkpoint (Between Step 5 & 6):**
   * Currently, we use `simulate_human_approval.py` to auto-approve the Execution Planner's SQL proposals. 
   * **The Implementation:** We will build a Next.js UI screen where a human "Compliance Officer" can review the pending Execution Proposals. They will see the original MAP, the AI's rationale, and the exact SQL code. They can click **"Approve & Execute"** or **"Reject with Feedback"**.
   * If rejected, the feedback is sent back to the Execution Planner to try again.
2. **MAP Extraction Review (After Step 3):**
   * A quick UI dashboard where humans can review the raw MAPs extracted from the dense circular before sending them to the expensive multi-agent router graph.

## 2. GraphRAG & Relational Memory
*Criteria: Originality / Innovation*

Standard Vector databases (FAISS) are common. To stand out, we need to show that we understand regulatory *relationships*.

### Implementation Plan:
* **The "Regulatory Web":** Instead of just chunking text, we will use an LLM during the ingestion phase to extract "Entities" (e.g., *NPA accounts*, *Repo Rate*, *KYC Norms*) and their relationships. 
* We can use a lightweight graph database (like Neo4j or NetworkX) alongside FAISS. 
* **The Pitch:** When a new RBI circular is ingested, the system queries the graph to say "This new circular on Asset Classification overrides the 2021 circular and impacts the IT Department's loan tracking module."

## 3. Live Agent Visualization
*Criteria: Technical Implementation*

A major part of technical scoring is the "Wow Factor" of your UI.

### Implementation Plan:
* **WebSocket / SSE Streaming:** While the backend is running LangGraph, we will stream the internal agent states to the frontend.
* **The UI:** The dashboard will feature a visual node graph (similar to LangGraph studio). When the Router Graph runs, the judges will see the 4 Department Agents "light up" in parallel, outputting their debate justifications live on the screen, followed by the Coordinator making the final decision. 

## 4. Downloadable Audit Trails
*Criteria: Real-World Applicability & Problem Understanding*

Compliance is ultimately about proving to regulators that you took the right action. 

### Implementation Plan:
* At the end of Step 6 (Verification), we will generate a cryptographically secure PDF or a detailed JSON Audit Log.
* **Log Contents:** 
  1. Circular Reference ID
  2. Extracted MAP
  3. Routing Debate Scores
  4. Proposed SQL
  5. **HITL Approver ID & Timestamp**
  6. Final Execution Verdict from the LLM Jury.
* **The Pitch:** "RAGnarok doesn't just automate compliance; it generates the exact audit trail the RBI will ask for next year."

---

## Execution Roadmap
To build these features efficiently, we should follow this order:
1. **Frontend HITL Dashboard:** Replace the python simulation script with a real Maker-Checker UI.
2. **Audit Logs:** Add a PDF/Log generation function at the end of the Verifier Graph.
3. **Agent Visualization:** Add WebSockets to stream LangGraph output to the frontend.
4. **GraphRAG:** (Stretch Goal) Upgrade the FAISS ingestion pipeline to support entity extraction.
