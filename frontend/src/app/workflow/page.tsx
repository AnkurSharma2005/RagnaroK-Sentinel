"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Terminal, 
  Info, 
  Database, 
  Cpu, 
  Search, 
  Network, 
  GitBranch, 
  ShieldAlert, 
  CheckSquare, 
  UserCheck, 
  ChevronRight,
  ChevronLeft,
  Zap,
  HelpCircle,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Layers,
  Fingerprint,
  HardDrive,
  FileSpreadsheet,
  Binary,
  Sliders,
  Server,
  TrendingDown,
  Briefcase,
  Scale,
  BookOpen,
  Award,
  Sparkles,
  Users
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { fetchStats } from "@/lib/api";

// Define Types for our Pipeline Nodes
interface PipelineNode {
  id: string;
  label: string;
  zone: 1 | 2 | 3 | 4;
  x: number; // exact X pixel coordinate on the 2000px canvas
  y: number; // exact Y pixel coordinate on the 950px canvas
  icon: any;
  type: "source" | "parser" | "db" | "agent" | "gatekeeper" | "human";
  file: string;
  description: string;
  details: string;
  sampleInput: string;
  sampleOutput: string;
  width: number;
  height: number;
}

// Nodes configuration with customized sizing and coordinate placements
const NODES: PipelineNode[] = [
  // Zone 1: Ingestion & Hybrid RAG (Y: 0 to 625)
  {
    id: "circular_source",
    label: "Raw Circular Source",
    zone: 1,
    x: 500,
    y: 100,
    icon: FileText,
    type: "source",
    file: "backend/scripts/circular_scraper.py",
    description: "Accepts uploaded RBI circulars (PDFs) or scrapes banking regulatory sites automatically.",
    details: "Monitors RBI notifications daily, extracting HTML text or downloading PDF files into the local /circular directory.",
    sampleInput: "RBI Circular URL or Raw PDF file stream.",
    sampleOutput: "Downloaded PDF file saved at backend/circular/RBI_Circular_2026_45.pdf",
    width: 180,
    height: 70
  },
  {
    id: "pdf_parser",
    label: "Document Parser",
    zone: 1,
    x: 500,
    y: 240,
    icon: Binary,
    type: "parser",
    file: "backend/app/services/pdf_parser_service.py",
    description: "Extracts text from PDF documents page-by-page and structures content.",
    details: "Performs optical parsing and splits text into semantic paragraphs/chunks, filtering out page numbers and noise.",
    sampleInput: "Raw PDF bytes.",
    sampleOutput: "JSON: { filename: '...', pages: [ { page_number: 1, text: '...' } ] }",
    width: 190,
    height: 80
  },
  {
    id: "dense_rag",
    label: "Dense Retrieval (Vector)",
    zone: 1,
    x: 260,
    y: 380,
    icon: Sparkles,
    type: "db",
    file: "backend/app/hybrid_rag/dense.py",
    description: "Stores chunk embeddings in MongoDB and runs Atlas vector search.",
    details: "Uses hash-based embeddings with MongoDB vector search (and local cosine fallback) to retrieve the top-K semantic chunks.",
    sampleInput: "Query: 'Cybersecurity incident reporting timeline'",
    sampleOutput: "Array of chunks containing semantic matches regarding 2-hour reporting windows.",
    width: 180,
    height: 70
  },
  {
    id: "sparse_rag",
    label: "Sparse Retrieval (BM25)",
    zone: 1,
    x: 500,
    y: 380,
    icon: Search,
    type: "db",
    file: "backend/app/hybrid_rag/sparse.py",
    description: "Performs lexical matching using BM25 query indexing.",
    details: "Finds precise keyword matches (e.g. specific article numbers or acronyms) that dense vector embeddings might miss.",
    sampleInput: "Query: 'Section 45L'",
    sampleOutput: "Exactly matched paragraphs containing the specific term '45L'.",
    width: 180,
    height: 70
  },
  {
    id: "graph_rag",
    label: "Graph Retrieval (Neo4j)",
    zone: 1,
    x: 740,
    y: 380,
    icon: Network,
    type: "db",
    file: "backend/app/hybrid_rag/graph.py",
    description: "Navigates regulatory entity relations in the Knowledge Graph.",
    details: "Retrieves circular linkages and dependencies (e.g. 'Circular A modifies Circular B') to preserve compliance context.",
    sampleInput: "Query: 'Penalties for non-compliance'",
    sampleOutput: "Graph network showing linked circulars, penalty types, and relevant department tags.",
    width: 180,
    height: 70
  },
  {
    id: "fusion_rerank",
    label: "Fusion & Reranking",
    zone: 1,
    x: 500,
    y: 520,
    icon: Sliders,
    type: "parser",
    file: "backend/app/hybrid_rag/fusion_rerank.py",
    description: "Applies Reciprocal Rank Fusion (RRF) and CrossEncoder rerankers.",
    details: "Combines dense, sparse, and graph results, score-normalizes them, and filters out redundant chunks.",
    sampleInput: "List of retrieved documents from Vector, BM25, and Graph layers.",
    sampleOutput: "Top-5 highly relevant, non-duplicate regulatory context chunks.",
    width: 190,
    height: 80
  },
  
  // Zone 2: Routing Swarm (Y: 625 to 1225)
  {
    id: "extractor_agent",
    label: "Extractor Agent",
    zone: 1,
    x: 500,
    y: 680,
    icon: Zap,
    type: "agent",
    file: "backend/app/agents/extractor.py",
    description: "Extracts structured 'Measurable Action Points' (MAPs) from context.",
    details: "Instructs LLM to read the reranked circular context and outline clear, executable, and auditable tasks for the bank.",
    sampleInput: "Reranked circular context & query details.",
    sampleOutput: "JSON array of MAPs: [ { requirement: 'Implement Multi-Factor Authentication', deadline: '30 days', department: 'IT' } ]",
    width: 240,
    height: 110
  },
  {
    id: "consensus_router",
    label: "Consensus Router",
    zone: 2,
    x: 500,
    y: 840,
    icon: GitBranch,
    type: "agent",
    file: "backend/app/agents/router_graph.py",
    description: "Multi-agent LangGraph network routing tasks based on registry.",
    details: "Queries the department registry and coordinates specialized agent debates to determine exact action item ownership.",
    sampleInput: "Extracted MAP details.",
    sampleOutput: "JSON: { assigned_departments: ['IT', 'Risk'], routing_reasoning: 'Requires database schema change (IT) and security audit (Risk).' }",
    width: 240,
    height: 110
  },
  {
    id: "dept_it_eval",
    label: "IT Security Evaluator",
    zone: 2,
    x: 140,
    y: 1000,
    icon: Server,
    type: "parser",
    file: "backend/app/agents/router_graph.py (IT Node)",
    description: "Evaluates action items containing IT infrastructure modifications.",
    details: "Focuses on systems, databases, software updates, API development, and technical parameters.",
    sampleInput: "MAP: 'Store client data in isolated tables.'",
    sampleOutput: "Relevance score (e.g., 9/10) with IT technical notes.",
    width: 190,
    height: 80
  },
  {
    id: "dept_risk_eval",
    label: "Risk Swarm Evaluator",
    zone: 2,
    x: 380,
    y: 1000,
    icon: TrendingDown,
    type: "parser",
    file: "backend/app/agents/router_graph.py (Risk Node)",
    description: "Assesses compliance risk, audits, and systemic exposure.",
    details: "Validates credit limits, liability boundaries, and security risk indicators according to compliance rules.",
    sampleInput: "MAP: 'Implement real-time loan caps.'",
    sampleOutput: "Relevance score (e.g., 8/10) with Risk framework specifications.",
    width: 190,
    height: 80
  },
  {
    id: "dept_ops_eval",
    label: "Operations Evaluator",
    zone: 2,
    x: 620,
    y: 1000,
    icon: Briefcase,
    type: "parser",
    file: "backend/app/agents/router_graph.py (Ops Node)",
    description: "Determines physical, administrative, and staff workflows.",
    details: "Coordinates operational changes, employee manuals, queue management, and customer-facing processes.",
    sampleInput: "MAP: 'Perform physical KYC checks on seniors.'",
    sampleOutput: "Relevance score (e.g., 5/10) with branch operational strategies.",
    width: 190,
    height: 80
  },
  {
    id: "dept_compliance_eval",
    label: "Compliance Evaluator",
    zone: 2,
    x: 860,
    y: 1000,
    icon: Scale,
    type: "parser",
    file: "backend/app/agents/router_graph.py (Compliance Node)",
    description: "Performs legal and regulatory checkups on tasks.",
    details: "Guarantees no violation of existing state or central laws. Acts as the primary regulatory advisor in debates.",
    sampleInput: "MAP: 'Share customer profile with credit bureau.'",
    sampleOutput: "Relevance score (e.g., 10/10) with legal boundary recommendations.",
    width: 190,
    height: 80
  },
  {
    id: "coordinator_router",
    label: "Consensus Coordinator",
    zone: 2,
    x: 500,
    y: 1160,
    icon: Users,
    type: "agent",
    file: "backend/app/agents/router_graph.py (Coordinator Node)",
    description: "LangGraph node combining department evaluation reports.",
    details: "Aggregates relevance scores and justifications, resolving disagreements to output final department ownership map.",
    sampleInput: "Evaluator scores: IT(9), Risk(7), Operations(2), Compliance(10).",
    sampleOutput: "Final ownership assigned to IT Security and Compliance.",
    width: 240,
    height: 110
  },

  // Zone 3: Execution Planner & Guardrails (Y: 1225 to 1825)
  {
    id: "execution_planner",
    label: "Execution Planner",
    zone: 3,
    x: 500,
    y: 1320,
    icon: Terminal,
    type: "agent",
    file: "backend/app/agents/execution_planner.py",
    description: "Generates concrete proposals (e.g. SQL scripts, manual steps).",
    details: "Translates high-level compliance goals into actual technical instructions, writing database queries or system logs.",
    sampleInput: "Approved MAP and department routing details.",
    sampleOutput: "JSON: { proposed_sql: 'ALTER TABLE clients ADD COLUMN mfa_enabled INTEGER;', rationale: 'IT change.' }",
    width: 240,
    height: 110
  },
  {
    id: "symbolic_guardrails",
    label: "Neuro-Symbolic Gatekeeper",
    zone: 3,
    x: 500,
    y: 1480,
    icon: ShieldAlert,
    type: "gatekeeper",
    file: "backend/app/rules/ast_checker.py",
    description: "Analyzes code proposals deterministically (AST checks).",
    details: "Checks LLM-generated SQL against absolute safety rules, immediately blocking destructive commands (DROP, DELETE, TRUNCATE).",
    sampleInput: "proposed_sql: 'DROP TABLE clients; --'",
    sampleOutput: "Status: BLOCKED. Details: 'Destructive command DROP detected in query.'",
    width: 190,
    height: 80
  },

  // Zone 4: Verification & Output (Y: 1825 to 2200)
  {
    id: "regulatory_auditor",
    label: "Regulatory Auditor",
    zone: 3,
    x: 340,
    y: 1640,
    icon: BookOpen,
    type: "parser",
    file: "backend/app/agents/verifier_graph.py (Reg Auditor)",
    description: "Ensures proposals meet exact regulatory circular wording.",
    details: "Validates compliance constraints (deadlines, specific rules, scopes) strictly to legal letters.",
    sampleInput: "Execution Proposal: 'Verify MFA updates' vs Circular Clause: 'MFA must verify logins in under 2 seconds.'",
    sampleOutput: "Verdict: PASS / Rationale: 'Proposed MFA structure limits latency to 1.5s.'",
    width: 190,
    height: 80
  },
  {
    id: "operational_auditor",
    label: "Operational Risk Auditor",
    zone: 3,
    x: 660,
    y: 1640,
    icon: CheckSquare,
    type: "parser",
    file: "backend/app/agents/verifier_graph.py (Ops Auditor)",
    description: "Verifies proposals contain active evidence of execution.",
    details: "Focuses on action items (files written, databases committed, API connections functioning) rather than plans.",
    sampleInput: "Criteria: 'Tables modified' / Evidence: 'Logs indicating success.'",
    sampleOutput: "Verdict: PASS / Rationale: 'Confirmed migrations applied successfully.'",
    width: 190,
    height: 80
  },
  {
    id: "cco_verifier",
    label: "CCO Verifier (LangGraph Node)",
    zone: 3,
    x: 500,
    y: 1800,
    icon: Award,
    type: "agent",
    file: "backend/app/agents/verifier_graph.py (CCO Node)",
    description: "Jury Verifier node combining auditor reports.",
    details: "Acts as the final compliance judge. Resolves any discrepancies between operational and regulatory auditors to commit state.",
    sampleInput: "Reg verdict: PASS, Ops verdict: PASS.",
    sampleOutput: "Verdict: VERIFIED_PASS. Status set to PENDING_HUMAN_APPROVAL.",
    width: 240,
    height: 110
  },
  {
    id: "database_commit",
    label: "State Database Commit",
    zone: 4,
    x: 500,
    y: 1960,
    icon: Database,
    type: "db",
    file: "backend/app/cli.py (setup db)",
    description: "Saves pipeline states, audit logs, and decisions in SQLite.",
    details: "Stores final proposals and verification verdict, triggering system state flags to PENDING_HUMAN_APPROVAL.",
    sampleInput: "Final verified proposal and jury audit logs.",
    sampleOutput: "Database row inserted/updated inside 'maps' table.",
    width: 180,
    height: 70
  },
  {
    id: "human_hitl",
    label: "Human Inbox (HITL)",
    zone: 4,
    x: 500,
    y: 2100,
    icon: UserCheck,
    type: "human",
    file: "backend/scripts/simulate_human_approval.py",
    description: "Human-in-the-Loop review dashboard.",
    details: "The ultimate validation page. Allows banking executives to approve, edit, or upload physical proof documents.",
    sampleInput: "PENDING_VERIFICATION state record.",
    sampleOutput: "State updated to 'COMPLIANCE_PASSED'.",
    width: 240,
    height: 110
  }
];

interface Connection {
  from: string;
  to: string;
  type: "default" | "branch" | "feedback" | "success";
  label?: string;
}

// Connection edges (data flow paths) in absolute pixels
const CONNECTIONS: Connection[] = [
  // Zone 1
  { from: "circular_source", to: "pdf_parser", type: "default", label: "Raw PDF Stream" },
  { from: "pdf_parser", to: "dense_rag", type: "branch", label: "Query Context" },
  { from: "pdf_parser", to: "sparse_rag", type: "branch", label: "Query Context" },
  { from: "pdf_parser", to: "graph_rag", type: "branch", label: "Query Context" },
  { from: "dense_rag", to: "fusion_rerank", type: "branch", label: "Dense Match" },
  { from: "sparse_rag", to: "fusion_rerank", type: "branch", label: "Lexical Match" },
  { from: "graph_rag", to: "fusion_rerank", type: "branch", label: "KG Relations" },
  { from: "fusion_rerank", to: "extractor_agent", type: "default", label: "Top-K Chunks" },
  { from: "extractor_agent", to: "consensus_router", type: "default", label: "MAPs (JSON)" },
  
  // Zone 2
  { from: "consensus_router", to: "dept_it_eval", type: "branch", label: "IT Swarm" },
  { from: "consensus_router", to: "dept_risk_eval", type: "branch", label: "Risk Swarm" },
  { from: "consensus_router", to: "dept_ops_eval", type: "branch", label: "Ops Swarm" },
  { from: "consensus_router", to: "dept_compliance_eval", type: "branch", label: "Compliance Swarm" },
  { from: "dept_it_eval", to: "coordinator_router", type: "branch", label: "IT Rating" },
  { from: "dept_risk_eval", to: "coordinator_router", type: "branch", label: "Risk Rating" },
  { from: "dept_ops_eval", to: "coordinator_router", type: "branch", label: "Ops Rating" },
  { from: "dept_compliance_eval", to: "coordinator_router", type: "branch", label: "Compl Rating" },
  { from: "coordinator_router", to: "execution_planner", type: "default", label: "Routing Map" },
  
  // Zone 3
  { from: "execution_planner", to: "symbolic_guardrails", type: "default", label: "Proposed Code" },
  { from: "symbolic_guardrails", to: "regulatory_auditor", type: "branch", label: "Safe Schema" },
  { from: "symbolic_guardrails", to: "operational_auditor", type: "branch", label: "Safe Schema" },
  { from: "regulatory_auditor", to: "cco_verifier", type: "branch", label: "Legality Verdict" },
  { from: "operational_auditor", to: "cco_verifier", type: "branch", label: "Execution Evidence" },
  
  // Feedback loop (Jury Verifier -> Execution Planner)
  { from: "cco_verifier", to: "execution_planner", type: "feedback", label: "Refinement Feedback" },
  
  // Zone 4
  { from: "cco_verifier", to: "database_commit", type: "success", label: "Approved Output" },
  { from: "database_commit", to: "human_hitl", type: "default", label: "Pending CCO Sign" }
];

export default function WorkflowVisualization() {
  const [selectedNode, setSelectedNode] = useState<PipelineNode | null>(NODES[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [activeStep, setActiveStep] = useState<number>(-1);
  const [logs, setLogs] = useState<string[]>([]);
  const [dbStats, setDbStats] = useState<any>({ total_circulars: 0, pending: 0, verified: 0 });
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Helper to calculate midpoint coordinates for link labels
  const getLinkLabelPosition = (fromNode: PipelineNode, toNode: PipelineNode, type: string) => {
    let x1 = fromNode.x;
    let y1 = fromNode.y;
    let x2 = toNode.x;
    let y2 = toNode.y;

    if (type === "feedback") {
      // Loop backward vertically: start at top edge of source, end at bottom edge of target
      const y1_edge = y1 - fromNode.height / 2;
      const y2_edge = y2 + toNode.height / 2;
      return { x: 25, y: (y1_edge + y2_edge) / 2 + 100 }; // offset to place nicely on vertical segment
    }

    y1 = y1 + fromNode.height / 2;
    y2 = y2 - toNode.height / 2;

    if (x1 === x2) {
      return { x: x1, y: (y1 + y2) / 2 };
    }

    const midY = (y1 + y2) / 2;
    return { x: (x1 + x2) / 2, y: midY };
  };

  // Simulation steps configuration mapping to the detailed architecture
  const SIM_STEPS = [
    {
      nodes: ["circular_source"],
      log: "⚡ Ingesting Circular Source: Scrapes circulars & validates signature checksums.",
      delay: 1500
    },
    {
      nodes: ["pdf_parser"],
      log: "⚙️ Parser Node: Executing PDF page extraction and formatting semantic blocks.",
      delay: 1500
    },
    {
      nodes: ["dense_rag", "sparse_rag", "graph_rag"],
      log: "🔍 Parallel Indexing: Computing Dense Embeddings, building Sparse BM25 indices, and mapping Graph relationships.",
      delay: 2000
    },
    {
      nodes: ["fusion_rerank"],
      log: "📈 Reranker: Executing Reciprocal Rank Fusion to synthesize relevant context.",
      delay: 1800
    },
    {
      nodes: ["extractor_agent"],
      log: "🧠 Extractor: Identifying audit requirements and mapping out compliance MAP records.",
      delay: 2000
    },
    {
      nodes: ["consensus_router"],
      log: "⛓️ Router: Initiating parallel department evaluation graph in LangGraph.",
      delay: 1800
    },
    {
      nodes: ["dept_it_eval", "dept_risk_eval", "dept_ops_eval", "dept_compliance_eval"],
      log: "👥 Swarm Evaluators: Parallel scoring of compliance requirements by all department domains.",
      delay: 2200
    },
    {
      nodes: ["coordinator_router"],
      log: "🤝 Consensus Coordinator: Fan-in consensus logic deciding final task allocations.",
      delay: 1800
    },
    {
      nodes: ["execution_planner"],
      log: "🛠️ Execution Planner: Drafted executable code blocks for IT database schema migration.",
      delay: 2000
    },
    {
      nodes: ["symbolic_guardrails"],
      log: "🛡️ Symbolic Gatekeeper: Reviewing proposed SQL via AST syntax checker. Destructive filters passed.",
      delay: 1500
    },
    {
      nodes: ["regulatory_auditor", "operational_auditor"],
      log: "⚖️ Parallel Auditors: Validating circular wording constraints & verification execution logic concurrently.",
      delay: 2200
    },
    {
      nodes: ["cco_verifier"],
      log: "👑 CCO Verifier: Consensus achieved. Verdict issued [VERIFIED_PASS].",
      delay: 2000
    },
    {
      nodes: ["database_commit"],
      log: "💾 Database Commit: Committing audit states and JSON proposals into SQLite DB.",
      delay: 1500
    },
    {
      nodes: ["human_hitl"],
      log: "✅ Task Inbox: Pushed to Executive CCO Dashboard for final human oversight.",
      delay: 1500
    }
  ];

  // Fetch real statistics on page load
  useEffect(() => {
    async function loadStats() {
      try {
        const stats = await fetchStats();
        if (stats) {
          const verified = stats.map_status_breakdown?.['VERIFIED_PASS'] || 0;
          const total = stats.total_maps || 0;
          setDbStats({
            total_circulars: stats.total_circulars || 0,
            pending: total - verified,
            verified: verified
          });
        }
      } catch (err) {
        console.error("Could not fetch real stats, using mocks", err);
      }
    }
    loadStats();
  }, []);

  // Handle Simulation execution
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying && activeStep < SIM_STEPS.length - 1) {
      const nextStep = activeStep + 1;
      const currentStepConfig = SIM_STEPS[nextStep];
      
      timer = setTimeout(() => {
        setActiveStep(nextStep);
        setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${currentStepConfig.log}`]);
        
        // Auto select the first active node of the step
        const nodeToSelect = NODES.find(n => n.id === currentStepConfig.nodes[0]);
        if (nodeToSelect) setSelectedNode(nodeToSelect);

        // Center scroll to active node to avoid clutter
        if (nodeToSelect && canvasContainerRef.current) {
          const container = canvasContainerRef.current;
          const scrollLeft = nodeToSelect.x - container.clientWidth / 2;
          const scrollTop = nodeToSelect.y - container.clientHeight / 2;
          container.scrollTo({
            left: Math.max(0, scrollLeft),
            top: Math.max(0, scrollTop),
            behavior: "smooth"
          });
        }
        
      }, currentStepConfig.delay / simSpeed);
    } else if (activeStep === SIM_STEPS.length - 1) {
      setIsPlaying(false);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, activeStep, simSpeed]);

  // Auto-scroll logs
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const handleStartSim = () => {
    if (activeStep === SIM_STEPS.length - 1) {
      // reset first
      setActiveStep(-1);
      setLogs([]);
    }
    setIsPlaying(true);
  };

  const handleResetSim = () => {
    setIsPlaying(false);
    setActiveStep(-1);
    setLogs([]);
    setSelectedNode(NODES[0]);
  };

  // Helper to determine node current state styling
  const getNodeState = (nodeId: string) => {
    if (activeStep === -1) return "idle";
    
    // Find if the node was in the current step
    const currentStepConfig = SIM_STEPS[activeStep];
    if (currentStepConfig?.nodes.includes(nodeId)) {
      return "active";
    }

    // Find the latest step index that includes this node
    let lastActiveIndex = -1;
    for (let i = 0; i <= activeStep; i++) {
      if (SIM_STEPS[i].nodes.includes(nodeId)) {
        lastActiveIndex = i;
      }
    }

    if (lastActiveIndex !== -1) {
      return "completed";
    }

    return "idle";
  };

  // Helper to draw SVG paths with absolute pixel inputs (Vertical Flow - Edge to Edge)
  const getSvgPath = (fromNode: PipelineNode, toNode: PipelineNode, type: string) => {
    let x1 = fromNode.x;
    let y1 = fromNode.y;
    let x2 = toNode.x;
    let y2 = toNode.y;

    if (type === "feedback") {
      // Loop backward vertically: start at top edge of source, end at bottom edge of target
      y1 = y1 - fromNode.height / 2;
      y2 = y2 + toNode.height / 2;
      const ctrlX = Math.min(x1, x2) - 220;
      const midY = (y1 + y2) / 2;
      return `M ${x1} ${y1} Q ${ctrlX} ${midY} ${x2} ${y2}`;
    }

    // Default flow: start at bottom edge of source, end at top edge of target
    y1 = y1 + fromNode.height / 2;
    y2 = y2 - toNode.height / 2;

    // Default: draw a vertical cubic bezier curve
    const dy = Math.abs(y2 - y1);
    const ctrlY1 = y1 + dy * 0.45;
    const ctrlY2 = y2 - dy * 0.45;
    return `M ${x1} ${y1} C ${x1} ${ctrlY1} ${x2} ${ctrlY2} ${x2} ${y2}`;
  };

  return (
    <div className="flex-1 min-h-screen bg-[#f8fafc] text-slate-800 flex overflow-hidden">
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        
        {/* Top Header */}
        <header className="bg-white backdrop-blur-md border-b border-slate-200 px-6 py-2.5 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">Pipeline Agent Workflow</h2>
              <p className="text-[10px] text-slate-500">Continuous execution log & compliance guardrail tracer</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200 text-xs">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-slate-500">Circulars:</span>
                <span className="font-semibold text-slate-800">{dbStats.total_circulars}</span>
              </div>
              <div className="w-px h-3 bg-slate-200" />
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-slate-500">Pending MAPs:</span>
                <span className="font-semibold text-slate-800">{dbStats.pending}</span>
              </div>
              <div className="w-px h-3 bg-slate-200" />
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-slate-500">Verified:</span>
                <span className="font-semibold text-slate-800">{dbStats.verified}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Grid Container */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
          
          {/* Main Simulation Panel */}
          <div className="flex-1 flex flex-col p-6 overflow-hidden">
            
            {/* Simulation controls */}
            <div className="bg-white border border-slate-200 rounded-lg p-2.5 mb-4 flex flex-wrap gap-3 items-center justify-between shadow-sm">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleStartSim}
                  disabled={isPlaying}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium text-xs transition-all shadow-sm cursor-pointer border border-blue-700"
                >
                  <Play className="w-3.5 h-3.5 fill-white" /> Start Pipeline Run
                </button>
                <button
                  onClick={() => setIsPlaying(false)}
                  disabled={!isPlaying}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs transition-all border border-slate-200 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" /> Pause
                </button>
                <button
                  onClick={handleResetSim}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs transition-all border border-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>

              <div className="flex items-center gap-2 bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800 text-[11px]">
                <span className="text-slate-400">Speed:</span>
                {[1, 2, 4].map((speed) => (
                  <button
                    key={speed}
                    onClick={() => setSimSpeed(speed)}
                    className={`px-1.5 py-0.5 rounded transition-all font-semibold ${
                      simSpeed === speed 
                        ? "bg-blue-600 text-white shadow-sm" 
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Canvas Box (Resolves Clutter) */}
            <div 
              ref={canvasContainerRef}
              className="flex-1 bg-[#f1f5f9] rounded-xl border border-slate-200/80 relative overflow-auto shadow-inner p-6 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100"
            >
              <div className="w-[1100px] h-[2200px] relative shrink-0 mx-auto bg-white rounded-xl border border-slate-200/80 shadow-md">
                
                 {/* Grid Background (Architecture Schematic Grid) */}
                 <div 
                   className="absolute inset-0 opacity-5 pointer-events-none select-none"
                   style={{
                     backgroundImage: `
                       linear-gradient(to right, #475569 1px, transparent 1px),
                       linear-gradient(to bottom, #475569 1px, transparent 1px)
                     `,
                     backgroundSize: "40px 40px"
                   }}
                 />

                 {/* Architectural Swimlanes / Zone Boxes */}
                 <div className="absolute inset-0 w-full h-full pointer-events-none z-0">
                   {/* Zone 1 Panel */}
                   <div className="absolute left-[30px] right-[30px] top-[40px] h-[550px] border border-dashed border-slate-200 bg-slate-50/25 rounded-xl p-4 flex flex-col justify-start">
                     <div className="text-[10px] uppercase font-bold tracking-widest text-slate-800 select-none">
                       INGESTION & HYBRID RAG ENGINE
                     </div>
                     <div className="text-[8px] text-slate-500 font-mono mt-0.5 select-none uppercase">
                       Extracts Circular PDFs and retrieves multi-modal contexts
                     </div>
                   </div>

                   {/* Zone 2 Panel */}
                   <div className="absolute left-[30px] right-[30px] top-[615px] h-[620px] border border-dashed border-slate-200 bg-slate-50/25 rounded-xl p-4 flex flex-col justify-start">
                     <div className="text-[10px] uppercase font-bold tracking-widest text-slate-800 select-none">
                       LANGGRAPH MULTI-AGENT SWARM
                     </div>
                     <div className="text-[8px] text-slate-500 font-mono mt-0.5 select-none uppercase">
                       Determines department actions through collaborative debate
                     </div>
                   </div>

                   {/* Zone 3 Panel */}
                   <div className="absolute left-[30px] right-[30px] top-[1260px] h-[615px] border border-dashed border-slate-200 bg-slate-50/25 rounded-xl p-4 flex flex-col justify-start">
                     <div className="text-[10px] uppercase font-bold tracking-widest text-slate-800 select-none">
                       EXECUTION PLANNER & TRUST GUARDRAILS
                     </div>
                     <div className="text-[8px] text-slate-500 font-mono mt-0.5 select-none uppercase">
                       Generates actions and executes symbolic code checks
                     </div>
                   </div>

                   {/* Zone 4 Panel */}
                   <div className="absolute left-[30px] right-[30px] top-[1900px] h-[280px] border border-dashed border-slate-200 bg-slate-50/25 rounded-xl p-4 flex flex-col justify-start">
                     <div className="text-[10px] uppercase font-bold tracking-widest text-slate-800 select-none">
                       STATE DB AUDIT & HITL OVERSIGHT
                     </div>
                     <div className="text-[8px] text-slate-500 font-mono mt-0.5 select-none uppercase">
                       Saves pipeline states and awaits human supervisor approval
                     </div>
                   </div>
                 </div>

                {/* SVG Connections Layer */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                  <defs>
                    {/* Arrow markers for connection ends */}
                    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
                    </marker>
                    <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6" />
                    </marker>
                    <marker id="arrow-success" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981" />
                    </marker>
                    <marker id="arrow-feedback" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#f59e0b" />
                    </marker>
                  </defs>

                  {CONNECTIONS.map((edge, idx) => {
                    const fromNode = NODES.find(n => n.id === edge.from);
                    const toNode = NODES.find(n => n.id === edge.to);
                    if (!fromNode || !toNode) return null;

                    const fromState = getNodeState(edge.from);
                    const toState = getNodeState(edge.to);
                    const isActiveEdge = fromState === "completed" && toState === "active";
                    const isPassedEdge = fromState === "completed" && toState === "completed";

                    let strokeColor = "#e2e8f0"; // Subtle light gray for default lines
                    let marker = "url(#arrow)";

                    if (edge.type === "feedback") {
                      strokeColor = "#f59e0b"; // Yellow-amber
                      marker = "url(#arrow-feedback)";
                    } else if (edge.type === "success" && isPassedEdge) {
                      strokeColor = "#10b981"; // Green
                      marker = "url(#arrow-success)";
                    } else if (isActiveEdge) {
                      strokeColor = "#3b82f6"; // Blue active
                      marker = "url(#arrow-active)";
                    } else if (isPassedEdge) {
                      strokeColor = "#10b981"; // Completed connection turns green
                      marker = "url(#arrow-success)";
                    }

                    const path = getSvgPath(fromNode, toNode, edge.type);

                    return (
                      <g key={idx}>
                        <path
                          d={path}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={isActiveEdge ? 2.5 : 1.5}
                          markerEnd={marker}
                          className="transition-colors duration-500"
                        />
                        {/* Animated dashed line overlay when active */}
                        {isActiveEdge && (
                          <path
                            d={path}
                            fill="none"
                            stroke={edge.type === "feedback" ? "#f59e0b" : edge.type === "success" ? "#34d399" : "#60a5fa"}
                            strokeWidth="2.5"
                            strokeDasharray="8, 6"
                            className="animate-dash"
                            style={{
                              strokeDashoffset: -20
                            }}
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Connection Labels Layer */}
                <div className="absolute inset-0 w-full h-full pointer-events-none z-10">
                  {CONNECTIONS.map((edge, idx) => {
                    if (!edge.label) return null;
                    const fromNode = NODES.find(n => n.id === edge.from);
                    const toNode = NODES.find(n => n.id === edge.to);
                    if (!fromNode || !toNode) return null;

                    const fromState = getNodeState(edge.from);
                    const toState = getNodeState(edge.to);
                    const isPassedEdge = fromState === "completed" && toState === "completed";
                    const isActiveEdge = fromState === "completed" && toState === "active";
                    
                    const pos = getLinkLabelPosition(fromNode, toNode, edge.type);

                    return (
                      <div
                        key={idx}
                        className={`absolute text-[8px] font-mono px-1.5 py-0.5 rounded border pointer-events-none select-none transition-all duration-300 -translate-x-1/2 -translate-y-1/2 shadow-md ${
                          isActiveEdge
                            ? "bg-white text-blue-600 border-blue-300"
                            : isPassedEdge
                            ? "bg-white text-emerald-600 border-emerald-300"
                            : "bg-white text-slate-900 border-slate-300"
                        }`}
                        style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
                      >
                        {edge.label}
                      </div>
                    );
                  })}
                </div>

                {/* Node Cards Layer */}
                <div className="absolute inset-0 w-full h-full z-10">
                  {NODES.map((node) => {
                    const Icon = node.icon;
                    const state = getNodeState(node.id);
                    const isSelected = selectedNode?.id === node.id;

                    const getStereotype = (id: string) => {
                      if (id === "circular_source") return "«Data Source»";
                      if (id === "pdf_parser") return "«Text Extractor»";
                      if (id.includes("rag")) return "«Knowledge Base»";
                      if (id === "fusion_rerank") return "«Fusion Engine»";
                      if (id === "symbolic_guardrails") return "«Rule Guardrail»";
                      if (id === "database_commit") return "«State Store»";
                      if (id === "human_hitl") return "«HITL Authority»";
                      if (id.includes("auditor")) return "«Auditor Agent»";
                      if (id.includes("eval")) return "«Evaluator Node»";
                      return "«LangGraph Agent»";
                    };

                    return (
                      <button
                        key={node.id}
                        onClick={() => setSelectedNode(node)}
                        className="absolute flex flex-col items-center justify-center p-1 text-center transition-all duration-300 hover:scale-105 cursor-pointer group"
                        style={{
                          left: `${node.x}px`,
                          top: `${node.y}px`,
                          width: `${node.width}px`,
                          height: `${node.height}px`,
                          transform: "translate(-50%, -50%)"
                        }}
                      >
                        {/* Icon Container with State Badging */}
                        <div className="relative">
                          {/* Completed checkmark badge */}
                          {state === "completed" && (
                            <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-emerald-600 text-white rounded-full flex items-center justify-center border border-white text-[8px] font-bold z-20 shadow-sm">
                              ✓
                            </div>
                          )}
                          {/* Active ping badge */}
                          {state === "active" && (
                            <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-blue-600 text-white rounded-full flex items-center justify-center border border-white text-[8px] font-bold z-20 shadow-sm">
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                            </div>
                          )}

                          {/* Large Icon Box */}
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-all duration-300 shadow-sm ${
                            state === "active"
                              ? "bg-blue-50 text-blue-600 border-blue-400 ring-4 ring-blue-100 animate-pulse"
                              : state === "completed"
                              ? "bg-emerald-50 text-emerald-600 border-emerald-300"
                              : node.type === "source"
                              ? "bg-blue-50/50 text-blue-500 border-blue-200"
                              : node.type === "db"
                              ? "bg-emerald-50/50 text-emerald-500 border-emerald-200"
                              : node.type === "agent"
                              ? "bg-violet-50/50 text-violet-600 border-violet-200"
                              : node.type === "gatekeeper"
                              ? "bg-amber-50/50 text-amber-500 border-amber-200"
                              : "bg-teal-50/50 text-teal-500 border-teal-200"
                          } ${isSelected ? "ring-2 ring-violet-500 border-violet-400" : ""}`}>
                            <Icon className={`w-6 h-6 ${state === "active" ? "animate-bounce" : ""}`} />
                          </div>
                        </div>

                        {/* Stereotype */}
                        <div className="text-[8px] font-mono text-slate-400 uppercase tracking-widest leading-none select-none mt-2">
                          {getStereotype(node.id)}
                        </div>

                        {/* Label Name (No half text - natural wraps) */}
                        <h4 className={`text-[11px] font-bold leading-tight mt-1 text-slate-800 whitespace-normal break-words max-w-[180px] ${
                          state === "active" ? "text-blue-600 font-extrabold" :
                          state === "completed" ? "text-emerald-700 font-semibold" : ""
                        }`}>
                          {node.label}
                        </h4>

                        {/* Subtext File */}
                        <span className="text-[9px] text-slate-400 font-mono block mt-0.5 max-w-[150px] truncate select-none">
                          {node.file.split("/").pop()}
                        </span>
                      </button>
                    );
                  })}
                </div>

              </div>
            </div>



          </div>

          {/* Collapsible Inspector Side Panel (Resolves Clutter) */}
          <div 
            className={`transition-all duration-300 border-l border-slate-200 bg-white overflow-hidden relative flex flex-col shrink-0 ${
              isSidebarOpen ? "w-96" : "w-0 border-l-0"
            }`}
          >
            {isSidebarOpen && (
              <div className="p-6 flex-1 flex flex-col overflow-y-auto min-w-[24rem] scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-slate-50">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
                  <Info className="w-4 h-4 text-violet-600" /> Component Inspector
                </h3>

                {selectedNode ? (
                  <div className="flex-1 flex flex-col space-y-6">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 leading-tight">{selectedNode.label}</h4>
                      <span className="inline-block mt-1.5 text-[10px] font-mono bg-slate-50 border border-slate-200 px-2.5 py-1 rounded text-violet-600">
                        {selectedNode.file}
                      </span>
                    </div>

                    <div>
                      <h5 className="text-xs font-bold text-slate-500 uppercase mb-1.5">Description</h5>
                      <p className="text-sm text-slate-600 leading-relaxed">{selectedNode.description}</p>
                    </div>

                    <div>
                      <h5 className="text-xs font-bold text-slate-500 uppercase mb-1.5">Execution Logic</h5>
                      <p className="text-sm text-slate-600 leading-relaxed bg-slate-50/70 p-3 rounded border border-slate-200">
                        {selectedNode.details}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <h5 className="text-xs font-bold text-slate-500 uppercase mb-1.5">Typical Inputs</h5>
                        <pre className="bg-slate-50 text-slate-600 p-3 rounded-lg border border-slate-200 text-xs overflow-x-auto font-mono whitespace-pre-wrap">
                          <code>{selectedNode.sampleInput}</code>
                        </pre>
                      </div>

                      <div>
                        <h5 className="text-xs font-bold text-slate-500 uppercase mb-1.5">Typical Outputs</h5>
                        <pre className="bg-slate-50 text-slate-600 p-3 rounded-lg border border-slate-200 text-xs overflow-x-auto font-mono whitespace-pre-wrap">
                          <code>{selectedNode.sampleOutput}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400">
                    <HelpCircle className="w-12 h-12 stroke-[1] mb-2 text-slate-300" />
                    <p className="text-sm">Click on any node in the map to inspect its technical details, internal Python script, and query models.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Toggle Button for collapsing the inspector */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="absolute z-50 p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-600 transition-all shadow-md cursor-pointer flex items-center justify-center"
            style={{ 
              right: isSidebarOpen ? "360px" : "24px",
              top: "24px"
            }}
          >
            {isSidebarOpen ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>

        </div>

      </div>
    </div>
  );
}
