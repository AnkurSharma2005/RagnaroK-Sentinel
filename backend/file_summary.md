# RagnaroK Sentinel: Files & Architecture Summary (Steps 1-6)

Here is a concise overview of the files we have built so far, organized by the steps of our pipeline:

## Step 1 & 2: Data Ingestion & RAG Knowledge Base
*   **`backend/data/scraped_metadata.json`**: The raw output of the web scraper (Step 1), containing titles, URLs, and dates of the scraped circulars.
*   **`backend/data/rbi_cache.db`**: SQLite database where the raw text and metadata of all scraped circulars are stored for quick access.
*   **`backend/data/dummy_bank.db`**: SQLite database representing our simulated bank's records (IT, Operations, Loans), which we will use for compliance verification.
*   **`backend/app/services/storage_service.py`**: Interacts with the local SQLite database (`data/rbi_cache.db`) to load historical circulars and fetch held-out circulars for simulation.
*   **`backend/app/services/ingest_service.py`**: Handles text chunking and manages the FAISS vector store creation/retrieval.
*   **`backend/scripts/build_rag.py`**: Executable script that processes the historical circulars and builds the local FAISS vector store.
*   **`backend/data/faiss_index/`**: The generated local vector database containing the embedded circular chunks.

## Shared Services
*   **`backend/app/servics/llm_service.py`**: Central hub for LLM configurations. Exports `get_groq_llm()` (fast Groq models for routing/extraction), `get_llm()` (Gemini models), and `get_embeddings()` (local HuggingFace embeddings).
*   **`backend/.env`**: Stores the API keys (`GROQ_API_KEY`, `GOOGLE_API_KEY`) and database path configurations.

## Step 3: Measurable Action Point (MAP) Generator
*   **`backend/app/services/map_generator.py`**: Defines the Pydantic schema for a MAP (Requirement, Department, Due Date, Verification). Uses a structured few-shot prompt to extract these from raw circular text.
*   **`backend/scripts/trigger_new_circular.py`**: Simulation script that picks a random "new" circular, retrieves relevant history from the RAG, extracts MAPs, and saves them to the centralized `pipeline_state.db`.
*   **`backend/data/pipeline_state.db`**: Centralized SQLite database used to track the state of all MAPs (`PENDING_ROUTING`, `PENDING_PROPOSAL`, etc.) as they progress through the pipeline.

## Step 4: Multi-Agent Consensus Router
*   **`backend/data/department_registry.json`**: The static "source of truth" defining the 4 dummy bank departments (IT Security, Risk Management, Operations, Compliance) and their responsibilities.
*   **`backend/app/agents/router_graph.py`**: The **LangGraph** engine. It creates a state machine where 4 department agents evaluate a MAP in parallel, and a Coordinator agent makes the final department assignment.
*   **`backend/scripts/run_step4_routing.py`**: Execution script that reads `PENDING_ROUTING` MAPs from the DB, runs them through the LangGraph router in a **single batch**, and updates their assigned departments in the DB.

## Step 5: Department Execution & Evidence Submission
*   **`backend/app/agents/execution_planner.py`**: A **LangChain ReAct Agent** that analyzes the MAP and the database schema to propose specific SQL updates or manual actions needed for compliance.
*   **`backend/scripts/run_step5_propose.py`**: Execution script that groups MAPs by department and runs the batched execution planner for each group to generate proposals efficiently.
*   **`backend/scripts/simulate_human_approval.py`**: Simulation script representing a human operator approving the proposals. It executes the AI's SQL queries against `dummy_bank.db`, logs the evidence, and updates the MAP status in `pipeline_state.db`.

## Step 6: Autonomous Compliance Verification
*   **`backend/app/agents/verifier_graph.py`**: A **LangGraph** engine representing an **LLM-as-a-Judge Jury Panel**. It runs a Regulatory Auditor and an Operational Auditor in parallel, then fans-in to a Chief Compliance Officer (CCO) node to resolve disagreements and issue the final verdict on the submitted evidence.
*   **`backend/scripts/run_step6_verify.py`**: Execution script that reads the evidence from the DB, processes it through the jury panel graph, and records the final verification status (`VERIFIED_PASS` or `VERIFIED_FAIL`) back to `pipeline_state.db`.
