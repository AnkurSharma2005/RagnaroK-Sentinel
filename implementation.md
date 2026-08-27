# Implementation Plan: RAGnarok Sentinel

This document defines the functional components and step-by-step roadmap to implement the Agentic Regulatory Intelligence & Compliance system for the Canara Bank Hackathon.

---

## 1. Core Architecture Flow

The system operates as an autonomous regulatory cycle containing the following components:

1.  **Ingestion & Parsing:** Ingests regulatory circulars and notifications, extracting raw text and metadata.
2.  **RAG Knowledge Base:** Chunks and embeds parsed circulars into a vector store, enabling semantic retrieval of relevant regulatory context during MAP generation.
3.  **Measurable Action Points (MAPs) Generation:** Analyzes regulatory text to extract specific compliance requirements and translates them into actionable criteria (e.g., target validation queries).
4.  **Agentic Consensus Routing:** A team of specialized department agents (representing domain experts) reviews the action points, debates department ownership, and votes to assign the task to the correct department.
5.  **Department Execution (Remediation):** The assigned department receives the MAP, performs the required changes on its systems/records, and submits evidence of completion back to the compliance registry.
6.  **Autonomous Verification:** A separate verifier agent queries the updated bank database and checks evidence to mathematically audit and validate compliance, issuing a certificate of completion.

---

## 2. Pipeline Architecture & Data Flow

```mermaid
graph TD
    %% Ingestion
    A[Regulatory Sources] -->|Text Ingestion| B[Document Parser]
    B -->|Chunk & Embed| C[(RAG Vector Store)]
    
    %% Processing & Routing
    C -->|Retrieve Relevant Context| D[Action Point Generator]
    D -->|Measurable Action Points| E[Consensus Routing Engine]
    
    %% Department Agent Consensus
    subgraph Agentic Governance
        E --> F1[IT Security Agent]
        E --> F2[Risk Management Agent]
        E --> F3[Ops Agent]
        E --> F4[Audit Agent]
        F1 & F2 & F3 & F4 -->|Negotiate & Vote| G[Lead Compliance Officer Agent]
    end
    
    %% Execution & Verification
    G -->|Assigned Tasks| H[Compliance Registry]
    H -->|Task + Criteria| I[Department Workspace]
    I -->|Execute Changes on Bank Systems| J[Dummy Bank Database]
    I -->|Submit Evidence| K[Compliance Registry - Pending Verification]
    K -->|Evidence + Criteria| L[Autonomous Compliance Verifier]
    L -->|Pass / Fail + Audit Log| H
```

---

## 3. Dummy Bank Alignment Strategy

To ground our validation in actual banking rules, we will execute a two-step database alignment:

1.  **Generic Dummy Bank Base (Initial Setup):** Establish a simplified bank database simulating standard banking operations — covering areas like IT infrastructure, lending, customer onboarding, and transactions.
2.  **Circular Alignment (Department Execution Stage):** When a department receives a routed MAP, it modifies the bank's systems/records to comply with the regulation. The database schema and data evolve based on what the real circulars actually require.

---

## 4. Step-by-Step Roadmap

### Step 1: Base Dummy Bank Database & Document Ingestion
*   **What to implement:** Set up a local database seeded with typical bank records across IT, loans, KYC, and transactions.
*   **What to implement:** Create an input pipeline to receive regulatory circulars (in PDF or text formats) representing historical notifications.
*   **What to implement:** Align the dummy bank's data and schema against real circulars from the past 12 months — so the bank starts in a state that is already compliant with existing regulations. This gives the system a realistic baseline to test against when new circulars arrive.

### Step 2: Ingest Parser & RAG Knowledge Base
*   **What to implement:** Build a text extraction utility to process the regulatory documents.
*   **What to implement:** Chunk the extracted text and embed it into a vector store. This allows the MAP generator to retrieve relevant regulatory context when processing new circulars.

### Step 3: Measurable Action Point (MAP) Generator
*   **What to implement:** Build an LLM extractor that parses regulatory clauses into structured Measurable Action Points.
*   **What to implement:** Define the output structure for action points — each MAP should capture what the rule requires, which department it likely belongs to, when it's due, and what criteria can be used to verify compliance.

### Step 4: Multi-Agent Consensus Router
*   **What to implement:** Build a routing system where department agents review each MAP, score their relevance, and collectively decide which department(s) should own it.
*   **What to implement:** A MAP can be assigned to one or multiple departments. A coordinator agent finalizes the assignment and logs the reasoning.

### Step 5: Department Execution & Evidence Submission
*   **What to implement:** Build a workspace where the assigned department receives the MAP along with its compliance criteria.
*   **What to implement:** The department performs whatever internal work is needed to comply — this could be updating database records, modifying system configurations, or drafting internal policy documents. The system should support both autonomous execution (an agent applies fixes) and manual execution (a human operator makes changes through a UI).
*   **What to implement:** Once the department has completed its work, it submits evidence back to the compliance registry — this could be updated database state, execution logs, or uploaded policy documents. The task status moves to "Pending Verification".

### Step 6: Autonomous Compliance Verifier Agent
*   **What to implement:** Build a validation engine that runs the target compliance queries against the modified database.
*   **What to implement:** Output a compliance evaluation (stating whether the execution was successful or if violations still exist).
*   **What to implement:** Implement a text-based evaluator to verify general policy adherence against uploaded written evidence.

### Step 7: Frontend Compliance Dashboard
*   **What to implement:** Build a web interface displaying:
    *   **Regulatory Ingestion Feed:** Uploading and viewing processed regulations and temporal dependencies.
    *   **Task Assignment Board:** Status of extracted action points and department assignments.
    *   **Agent Debate Panel:** Transcript of department agents debating and voting on tasks.
    *   **Department Action Console:** A screen representing the bank's back-office where departments can execute remediation actions (updating columns/records or uploading documents).
    *   **Compliance Status Dashboard:** Visual summary of database verification audits and compliance health.

---

## 5. Future Plans & Advanced Concepts

### Agentic Architecture Patterns

*   **Supervisor-Worker Topology:** A central orchestrator agent that decomposes complex circulars into sub-tasks and delegates them to specialized worker agents, managing retries and fallbacks.
*   **Plan-and-Execute:** Separate planning from execution — a Planner agent creates a structured step-by-step strategy, and Executor agents carry out each step independently. Useful for multi-part regulations.
*   **Maker-Checker Pattern:** Pair every acting agent with a dedicated critic/verifier agent that validates its output before it moves downstream. Creates a built-in feedback loop at each pipeline stage.
*   **Swarm Architecture:** Peer-to-peer agents that self-organize without a central controller — each agent decides when to hand off to another based on the task context.
*   **LangGraph State Machines:** Model the entire compliance pipeline as a stateful graph with explicit nodes, edges, conditional branches, and checkpoints — enabling replay, debugging, and "time-travel" through agent decisions.
*   **MCP (Model Context Protocol):** A universal protocol for agents to dynamically discover and interact with external tools, databases, and APIs without hardcoded integrations.

### Agentic Enhancements

*   **Temporal Graph RAG:** Replace the flat vector store with a graph where circulars are linked by `SUPERSEDES`, `AMENDS`, `REFERENCES` relationships — enabling time-aware retrieval and automatic expiration of old rules.
*   **Corrective RAG (CRAG):** A relevance grader that intercepts poor retrieval results and triggers query rewriting or alternative source searches before MAP generation.
*   **ReAct Loops (Reason + Act):** Agents interleave reasoning with tool calls (DB queries, doc lookups) instead of single-pass generation.
*   **Reflection & Self-Critique:** Agents review and self-correct their own outputs before submission.

### RAG & Retrieval Improvements

*   **Semantic Chunking:** Embedding-based splitting that preserves complete regulatory clauses instead of arbitrary fixed-size chunks.
*   **Cross-Encoder Reranking:** A precision reranker that reorders retrieved chunks by true relevance before they reach the LLM.
*   **Hybrid Search (Dense + BM25):** Combines semantic similarity with keyword matching — critical for regulatory terminology like "Section 35A" or "NBFC-P2P".

### Production Hardening

*   **Structured Output Enforcement:** Schema validation on all LLM outputs to guarantee typed, parseable responses.
*   **Input/Output Guardrails:** PII filtering, prompt injection detection, and read-only SQL validation.
*   **Observability & Tracing:** Full pipeline instrumentation for debugging non-deterministic agent workflows.

