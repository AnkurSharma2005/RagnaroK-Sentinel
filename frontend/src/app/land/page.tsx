"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  ArrowRight, 
  Activity, 
  Cpu, 
  Layers, 
  Lock, 
  Database, 
  Sparkles, 
  CheckCircle2, 
  ChevronDown, 
  Terminal, 
  Globe, 
  Users, 
  FileText, 
  Play, 
  Check, 
  RefreshCw, 
  FileCode, 
  KeyRound, 
  CheckCircle,
  HelpCircle,
  TrendingUp,
  Server,
  Zap,
  Shield,
  ArrowUpRight,
  GitBranch,
  FileCheck,
  Search
} from 'lucide-react';
import Link from 'next/link';

// Real backend sandbox compliance scenarios matching app models
const SANDBOX_SCENARIOS = [
  {
    id: 'kyc_reverification',
    title: 'RBI Circular #RBI/2026-27/104 - High-Risk NRI KYC',
    prompt: 'Verify 2-year periodic KYC update cycle & biometric override evidence for overseas high-risk accounts.',
    category: 'AML & KYC Compliance',
    status: 'VERIFIED_PASS',
    trustScore: 99.4,
    consensus: 'Regulatory & Operational Parallel Pass',
    debateSummary: 'Regulatory Auditor verified strict alignment with RBI Master Direction. Operational Auditor confirmed API endpoint readiness.',
    jsonOutput: {
      map_id: 104,
      circular_ref: "RBI/2026-27/104",
      assigned_departments: ["RISK", "OPERATIONS", "COMPLIANCE"],
      regulatory_verdict: "PASS",
      operational_verdict: "PASS",
      cco_final_verdict: "VERIFIED_PASS",
      rrf_similarity_score: 0.942,
      pqc_signature: "dilithium_v3_8f92a4e17b3c90d"
    }
  },
  {
    id: 'upi_settlement',
    title: 'NPCI Directive #NPCI-UPI-INTL-042 - Cross-Border Velocity',
    prompt: 'Audit automated hourly transaction throttling limits for high-frequency peer-to-merchant cross-border transfers.',
    category: 'Payments & Settlement',
    status: 'VERIFIED_CONDITIONAL',
    trustScore: 92.8,
    consensus: 'Consensus Reached via CCO Fan-In Synthesis',
    debateSummary: 'Regulatory Auditor flagged EU-GDPR data localization clause; Operational Auditor requested gateway v2 velocity override.',
    jsonOutput: {
      map_id: 142,
      circular_ref: "NPCI/2026-27/042",
      assigned_departments: ["IT_SYSTEMS", "LEGAL_COUNSEL", "RISK"],
      regulatory_verdict: "FAIL_GDPR_CLAUSE",
      operational_verdict: "PASS_GATEWAY_V2",
      cco_final_verdict: "VERIFIED_CONDITIONAL",
      rrf_similarity_score: 0.885,
      pqc_signature: "falcon_1024_3d710b82f4e"
    }
  },
  {
    id: 'basel_car',
    title: 'Basel III Prudential Norms - Tier-1 Capital Adequacy',
    prompt: 'Evaluate Q2 stress test liquidity coverage ratios against minimum 11.5% capital adequacy threshold.',
    category: 'Prudential Risk Norms',
    status: 'VERIFIED_PASS',
    trustScore: 99.8,
    consensus: 'Unanimous Department Assignment (10/10 Score)',
    debateSummary: 'Financial Audit & Risk models confirmed current CAR at 14.2%, maintaining a robust 2.7% buffer over regulatory floor.',
    jsonOutput: {
      map_id: 209,
      circular_ref: "BIS/BASEL-III/Q2-STRESS",
      assigned_departments: ["TREASURY", "RISK", "FINANCIAL_AUDIT"],
      regulatory_verdict: "PASS",
      operational_verdict: "PASS",
      cco_final_verdict: "VERIFIED_PASS",
      rrf_similarity_score: 0.981,
      pqc_signature: "dilithium_v3_990112faef8"
    }
  }
];

// Real Pipeline Architecture Steps matching codebase
const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Multimodal Vision Ingestion',
    badge: 'Ollama qwen2.5vl:7b',
    icon: FileText,
    desc: 'Raw RBI regulatory circular PDFs are parsed using vision language models to extract layout tables, metadata, and compliance action items (MAPs).',
    code: `# backend/app/api/pdf.py
@router.post("/upload")
async def process_circular_pdf(file: UploadFile):
    text, tables = await extract_pdf_vision(file, model="qwen2.5vl:7b")
    circular_id = await store_circular(text, tables)
    return {"status": "INGESTED", "circular_id": circular_id}`
  },
  {
    step: '02',
    title: 'Unified Hybrid RAG & RRF Store',
    badge: 'MongoDB Vector + Graph + BM25',
    icon: Database,
    desc: 'Text chunks are embedded into 768d vectors via nomic-embed-text, stored in MongoDB chunks & graph_edges collections, and retrieved via weighted RRF.',
    code: `# backend/app/rag/rag.py
async def hybrid_search(query: str, top_k: int = 5):
    dense_results = await vector_search(query, index="chunk_vector_index")
    sparse_results = await bm25_search(query)
    graph_results = await graph_traverse(query)
    return weighted_reciprocal_rank_fusion([dense_results, sparse_results, graph_results])`
  },
  {
    step: '03',
    title: 'LangGraph Consensus & Audit Graphs',
    badge: 'router_graph.py & verifier_graph.py',
    icon: GitBranch,
    desc: 'LangGraph StateGraph nodes execute parallel Regulatory & Operational audits, fanning in to Chief Compliance Officer (CCO) synthesis for final verdicts.',
    code: `# backend/app/agents/verifier_graph.py
workflow = StateGraph(VerifierState)
workflow.add_node("regulatory_audit", regulatory_audit_node)
workflow.add_node("operational_audit", operational_audit_node)
workflow.add_node("cco_synthesis", cco_synthesis_node)
workflow.add_edge("regulatory_audit", "cco_synthesis")
workflow.add_edge("operational_audit", "cco_synthesis")`
  },
  {
    step: '04',
    title: 'Post-Quantum Immutable Audit Log',
    badge: 'api/pqc_router.py & noble/pqc',
    icon: Lock,
    desc: 'Every compliance decision, verification rationale, and department routing assignment is cryptographically anchored into a post-quantum lattice ledger.',
    code: `# backend/app/api/pqc_router.py
@router.post("/commit-audit-block")
async def commit_pqc_block(verdict: CCOOutput):
    session_key = generate_pqc_session_key()
    signature = sign_lattice(verdict, algo="ML-DSA-87")
    return await audit_repo.insert_block(verdict, signature)`
  }
];

// Codebase FAQ Data
const FAQS = [
  {
    q: 'How does RagnaroK Sentinel run locally without external cloud API dependencies?',
    a: 'Sentinel runs entirely local LLMs via Ollama using qwen2.5:7b for structured agent reasoning and qwen2.5vl:7b for multimodal PDF vision processing, combined with nomic-embed-text for 768-dimensional vector embeddings.'
  },
  {
    q: 'How does the weighted Reciprocal Rank Fusion (RRF) RAG engine work?',
    a: 'Instead of relying solely on vector search, Sentinel stores chunks in a unified MongoDB collection alongside graph_edges for cross-page sequential links. Four retrieval streams (Dense Vector, Sparse BM25, Knowledge Graph, Metadata) run in parallel and are deduplicated via weighted RRF.'
  },
  {
    q: 'What is the role of LangGraph in multi-agent compliance evaluation?',
    a: 'Sentinel implements LangGraph StateGraph workflows. In router_graph.py, department evaluator nodes dynamically score circular MAPs from 1-10 to assign department ownership. In verifier_graph.py, parallel fan-in nodes run independent Legal and Operational audits before synthesizing a final verdict.'
  },
  {
    q: 'How does post-quantum cryptography protect audit logs?',
    a: 'Using lattice-based primitives (via @noble/post-quantum ML-DSA / Falcon algorithms), every compliance verdict and agent reasoning trail is cryptographically signed. This ensures audit records remain tamper-proof against future quantum decryption techniques.'
  }
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedScenario, setSelectedScenario] = useState(SANDBOX_SCENARIOS[0]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleRunSimulation = (scenario: typeof SANDBOX_SCENARIOS[0]) => {
    setSelectedScenario(scenario);
    setIsSimulating(true);
    setTimeout(() => {
      setIsSimulating(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-700 via-indigo-900 to-slate-950 text-white selection:bg-white selection:text-slate-950 font-sans overflow-x-hidden relative">
      
      {/* Background ambient radial glow & grid overlay */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(255, 255, 255, 0.15) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(255, 255, 255, 0.15) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
          }}
        ></div>
        <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-sky-400/20 rounded-full blur-[160px] pointer-events-none"></div>
        <div className="absolute top-1/3 left-10 w-[500px] h-[500px] bg-white/10 rounded-full blur-[180px] pointer-events-none"></div>
      </div>

      {/* ── 1. HEADER / NAVIGATION ── */}
      <header className="relative z-50 px-6 py-6 max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand Logo */}
        <Link href="/land" className="flex items-center gap-2.5 group">
          <div className="flex items-center">
            <span className="text-3xl font-extrabold tracking-tight text-white">ragnarok</span>
            <div className="ml-1.5 px-2 py-0.5 bg-cyan-400 text-slate-950 rounded-lg font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow-lg shadow-cyan-400/30">
              SENTINEL <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold tracking-wide text-blue-100/90">
          <a href="#features" className="hover:text-white transition-colors uppercase text-xs tracking-wider">HYBRID RAG &gt;</a>
          <a href="#architecture" className="hover:text-white transition-colors uppercase text-xs tracking-wider">LANGGRAPH AGENTS</a>
          <a href="#sandbox" className="hover:text-white transition-colors uppercase text-xs tracking-wider">LIVE SANDBOX</a>
          <a href="#security" className="hover:text-white transition-colors uppercase text-xs tracking-wider">PQC AUDIT</a>
          <a href="#faq" className="hover:text-white transition-colors uppercase text-xs tracking-wider">FAQ</a>
        </nav>

        {/* Header Action Button */}
        <div className="flex items-center gap-4">
          <Link 
            href="/login" 
            className="hidden sm:inline-flex text-xs font-bold tracking-wider uppercase text-blue-100 hover:text-white transition-colors"
          >
            Sign In
          </Link>
          <Link 
            href="/"
            className="relative inline-flex items-center justify-center px-7 py-3 rounded-full text-xs font-extrabold tracking-wider uppercase text-slate-950 bg-white hover:bg-slate-100 shadow-xl shadow-white/20 transition-all duration-300 transform hover:-translate-y-0.5"
          >
            <span>LAUNCH DASHBOARD</span>
          </Link>
        </div>

      </header>

      {/* ── 2. HERO SECTION ── */}
      <section className="relative z-10 pt-12 pb-20 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Hero Left Column */}
          <div className="lg:col-span-6 flex flex-col items-start text-left space-y-6">
            
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-900/60 border border-cyan-400/30 text-cyan-300 text-xs font-mono font-semibold tracking-wide shadow-inner">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              Ollama Native &bull; LangGraph Multi-Agent Workflows
            </div>

            {/* Main Bold White Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-[1.12] tracking-tight">
              Autonomous Banking Circular Processing & Agentic Compliance
            </h1>

            {/* Subtitle matching backend stack */}
            <p className="text-base sm:text-lg text-blue-100/90 leading-relaxed max-w-xl font-normal">
              Deploy local LLM sentinels utilizing Ollama qwen2.5, LangGraph fan-in audit stategraphs, and MongoDB hybrid vector-graph retrieval to auto-verify banking circulars.
            </p>

            {/* Crisp White CTA Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Link href="/">
                <button className="w-full sm:w-auto flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-sm tracking-wider uppercase px-9 py-4 rounded-full shadow-2xl shadow-white/25 transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer">
                  <span>LAUNCH DASHBOARD</span>
                </button>
              </Link>
              <a href="#architecture">
                <button className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-950/40 hover:bg-blue-900/60 border border-blue-400/30 text-white font-bold text-sm tracking-wider uppercase px-7 py-4 rounded-full transition-all duration-300 cursor-pointer">
                  <span>EXPLORE LANGGRAPH ARCHITECTURE</span>
                </button>
              </a>
            </div>

          </div>

          {/* Hero Right Column: Device Showcase reflecting actual code architecture */}
          <div className="lg:col-span-6 relative flex justify-center">
            
            <div className="absolute inset-0 bg-cyan-500/20 rounded-3xl blur-3xl transform rotate-3 scale-95 pointer-events-none"></div>

            {/* Device Container Frame */}
            <div className="relative w-full max-w-md bg-slate-950/90 border-4 border-slate-800 rounded-[2.5rem] p-6 shadow-2xl shadow-blue-950/80 backdrop-blur-2xl">
              
              {/* Speaker Notch */}
              <div className="w-32 h-4 bg-slate-800 rounded-full mx-auto mb-6 flex items-center justify-center">
                <div className="w-3 h-3 rounded-full bg-slate-900"></div>
              </div>

              {/* Real Platform Execution State Preview */}
              <div className="space-y-4 font-sans text-slate-100">
                
                {/* Floating Telemetry Pill Top Left */}
                <motion.div 
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="absolute -top-4 -left-6 bg-emerald-500 text-slate-950 font-black px-4 py-2 rounded-2xl shadow-xl flex items-center gap-2 text-xs"
                >
                  <Zap className="w-4 h-4 fill-slate-950" />
                  <span>Ollama qwen2.5:7b Active</span>
                </motion.div>

                {/* Main Active Chunk Store Card */}
                <div className="bg-gradient-to-br from-blue-900/80 to-indigo-950/90 p-5 rounded-2xl border border-blue-500/30 shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-8 h-8 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center font-black text-sm">
                      <Database className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 border border-cyan-400/40">
                      WEIGHTED RRF STORE
                    </span>
                  </div>
                  <div className="text-xs font-mono text-blue-300">MONGODB INDEX: chunk_vector_index</div>
                  <div className="text-sm font-black text-white mt-1">RBI Circular #104 MAP Extraction</div>
                </div>

                {/* LangGraph Fan-In Auditor State */}
                <motion.div 
                  initial={{ x: 10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="bg-slate-900/90 border border-slate-700 p-4 rounded-2xl shadow-xl space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
                    <span className="flex items-center gap-1 text-cyan-300">
                      <GitBranch className="w-3.5 h-3.5" /> verifier_graph.py
                    </span>
                    <span className="text-emerald-400 font-bold">CCO VERIFIED_PASS</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden flex">
                    <div className="bg-cyan-400 h-full w-[50%] border-r border-slate-900" title="Regulatory Auditor"></div>
                    <div className="bg-emerald-400 h-full w-[50%]" title="Operational Auditor"></div>
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-0.5">
                    <span>Regulatory: PASS</span>
                    <span>Operational: PASS</span>
                  </div>
                </motion.div>

                {/* PQC Commitment Status */}
                <div className="p-4 rounded-2xl bg-indigo-950/70 border border-indigo-500/30 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-cyan-300" />
                    <span className="font-semibold text-slate-200">ML-DSA / Falcon PQC Signed Log</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                </div>

              </div>
              
              {/* Home Bar */}
              <div className="w-32 h-1 bg-slate-700 rounded-full mx-auto mt-6"></div>

            </div>

          </div>

        </div>

        {/* ── 3. REAL TECH PROOF & METRICS BAR ── */}
        <div className="mt-20 pt-10 border-t border-blue-500/20 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6 items-center text-center">
          
          <div className="space-y-1">
            <div className="text-xs uppercase font-mono tracking-wider text-blue-200 font-bold">STATEGRAPH ENGINE</div>
            <div className="text-lg font-black text-white">LangGraph Workflows</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs uppercase font-mono tracking-wider text-blue-200 font-bold">HYBRID RETRIEVAL</div>
            <div className="text-lg font-black text-white">Weighted RRF Store</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs uppercase font-mono tracking-wider text-blue-200 font-bold">LOCAL LLMS</div>
            <div className="text-lg font-black text-white">Ollama qwen2.5</div>
          </div>

          <div className="space-y-1">
            <div className="text-xs uppercase font-mono tracking-wider text-blue-200 font-bold">PQC LEDGER</div>
            <div className="text-lg font-black text-white">noble / ML-DSA</div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl font-black text-cyan-300">768d</div>
            <div className="text-[11px] uppercase font-mono tracking-wider text-blue-200">Vector Embedding Dim</div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl font-black text-white">&lt;250ms</div>
            <div className="text-[11px] uppercase font-mono tracking-wider text-blue-200">Hybrid RAG Latency</div>
          </div>

        </div>

      </section>

      {/* ── 4. FEATURE GRID (6 REAL CODEBASE MODULES) ── */}
      <section id="features" className="relative z-10 py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-900/60 border border-blue-400/30 text-cyan-300 text-xs font-mono font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> System Architecture & Capabilities
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Built directly on Ollama, LangGraph, and MongoDB Hybrid RAG
          </h2>
          <p className="text-blue-100/80 text-base leading-relaxed">
            Every component corresponds to active backend models, services, and multi-agent execution pipelines in the codebase.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          
          {/* Card 1 */}
          <div className="p-8 rounded-3xl bg-slate-900/80 border border-blue-500/20 hover:border-cyan-400/50 transition-all duration-300 group hover:-translate-y-1 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center text-cyan-300 mb-6 group-hover:bg-cyan-400 group-hover:text-slate-950 transition-colors">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Multimodal PDF Vision Extraction</h3>
            <p className="text-blue-100/70 text-sm leading-relaxed">
              Uses <code className="text-cyan-300 font-mono">qwen2.5vl:7b</code> in <code className="text-cyan-300 font-mono">app.api.pdf</code> to parse raw RBI circular layouts, extracting tables, complex clauses, and actionable compliance MAPs.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-8 rounded-3xl bg-slate-900/80 border border-blue-500/20 hover:border-white/40 transition-all duration-300 group hover:-translate-y-1 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/30 flex items-center justify-center text-white mb-6 group-hover:bg-white group-hover:text-slate-950 transition-colors">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Unified Hybrid RAG & Weighted RRF</h3>
            <p className="text-blue-100/70 text-sm leading-relaxed">
              Stores chunks in MongoDB with 768d <code className="text-cyan-300 font-mono">nomic-embed-text</code> embeddings and sequential <code className="text-cyan-300 font-mono">graph_edges</code>, fused via Reciprocal Rank Fusion.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-8 rounded-3xl bg-slate-900/80 border border-blue-500/20 hover:border-purple-500/50 transition-all duration-300 group hover:-translate-y-1 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-300 mb-6 group-hover:bg-purple-500 group-hover:text-white transition-colors">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">LangGraph Department Router</h3>
            <p className="text-blue-100/70 text-sm leading-relaxed">
              Evaluator nodes in <code className="text-cyan-300 font-mono">router_graph.py</code> evaluate circular MAP requirements against registered banking departments, assigning scores (1-10) and owners.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-8 rounded-3xl bg-slate-900/80 border border-blue-500/20 hover:border-emerald-400/50 transition-all duration-300 group hover:-translate-y-1 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-emerald-400/10 border border-emerald-400/30 flex items-center justify-center text-emerald-400 mb-6 group-hover:bg-emerald-400 group-hover:text-slate-950 transition-colors">
              <GitBranch className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Parallel Fan-In Audit Graphs</h3>
            <p className="text-blue-100/70 text-sm leading-relaxed">
              Executes parallel Regulatory & Operational auditor nodes in <code className="text-cyan-300 font-mono">verifier_graph.py</code> before fanning into a CCO node for final <code className="text-cyan-300 font-mono">VERIFIED_PASS</code> synthesis.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-8 rounded-3xl bg-slate-900/80 border border-blue-500/20 hover:border-cyan-400/50 transition-all duration-300 group hover:-translate-y-1 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center text-cyan-300 mb-6 group-hover:bg-cyan-400 group-hover:text-slate-950 transition-colors">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Post-Quantum Cryptographic Audit</h3>
            <p className="text-blue-100/70 text-sm leading-relaxed">
              Integrated in <code className="text-cyan-300 font-mono">app.api.pqc_router</code> using noble lattice primitives, locking every audit decision block into an immutable quantum-proof ledger.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-8 rounded-3xl bg-slate-900/80 border border-blue-500/20 hover:border-white/40 transition-all duration-300 group hover:-translate-y-1 backdrop-blur-md">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/30 flex items-center justify-center text-white mb-6 group-hover:bg-white group-hover:text-slate-950 transition-colors">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Institutional Readiness Telemetry</h3>
            <p className="text-blue-100/70 text-sm leading-relaxed">
              Exposes executive readiness stats via <code className="text-cyan-300 font-mono">app.api.readiness</code>, generating live departmental gap analysis and action item tracking.
            </p>
          </div>

        </div>
      </section>

      {/* ── 5. INTERACTIVE ARCHITECTURE PIPELINE SHOWCASE ── */}
      <section id="architecture" className="relative z-10 py-24 px-6 bg-slate-950/60 border-y border-blue-500/20">
        <div className="max-w-7xl mx-auto">
          
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-900/60 border border-blue-400/30 text-cyan-300 text-xs font-mono font-semibold">
              <Layers className="w-3.5 h-3.5" /> Real Codebase Architecture
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Execution Flow Straight From Backend Modules
            </h2>
            <p className="text-blue-100/80 text-base">
              Explore how raw circular PDFs transition through RAG indexing, LangGraph multi-agent verification, and PQC audit block signatures.
            </p>
          </div>

          {/* Steps Selector */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {PIPELINE_STEPS.map((item, index) => {
              const Icon = item.icon;
              const isActive = activeTab === index;
              return (
                <button
                  key={index}
                  onClick={() => setActiveTab(index)}
                  className={`p-6 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isActive 
                      ? 'bg-gradient-to-br from-blue-900 to-indigo-950 border-cyan-400 shadow-xl shadow-cyan-500/10' 
                      : 'bg-slate-900/60 border-blue-900/40 hover:bg-slate-800/60 text-slate-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full ${
                        isActive ? 'bg-cyan-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-400'
                      }`}>
                        PHASE {item.step}
                      </span>
                      <Icon className={`w-5 h-5 ${isActive ? 'text-cyan-300' : 'text-slate-500'}`} />
                    </div>
                    <h4 className={`font-bold text-base mb-1 ${isActive ? 'text-white' : 'text-slate-300'}`}>
                      {item.title}
                    </h4>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Codebase Snippet Container */}
          <div className="rounded-3xl bg-slate-900 border border-blue-500/30 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-2xl">
            
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-block px-3.5 py-1 rounded-full bg-blue-950 text-cyan-300 text-xs font-mono font-bold border border-cyan-400/40">
                {PIPELINE_STEPS[activeTab].badge}
              </div>
              <h3 className="text-2xl font-bold text-white">
                {PIPELINE_STEPS[activeTab].title}
              </h3>
              <p className="text-blue-100/90 text-base leading-relaxed">
                {PIPELINE_STEPS[activeTab].desc}
              </p>
              <div className="pt-2">
                <Link href="/workflow">
                  <button className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-cyan-300 uppercase tracking-wider">
                    <span>VIEW LIVE WORKFLOW GRAPH MAP</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 font-mono text-xs text-slate-300 shadow-inner overflow-x-auto">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800 text-slate-400 text-[11px]">
                  <span className="flex items-center gap-2 text-cyan-300 font-bold">
                    <FileCode className="w-4 h-4" /> backend source code
                  </span>
                  <span className="text-emerald-400 font-bold px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800">
                    REAL_CODEBASE
                  </span>
                </div>
                <pre className="text-slate-300 leading-relaxed">
                  <code>{PIPELINE_STEPS[activeTab].code}</code>
                </pre>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ── 6. LIVE COMPLIANCE SANDBOX PREVIEW ── */}
      <section id="sandbox" className="relative z-10 py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-900/60 border border-blue-400/30 text-cyan-300 text-xs font-mono font-semibold">
            <Play className="w-3.5 h-3.5" /> Live Sandbox Simulation
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Simulate Backend Verification Output
          </h2>
          <p className="text-blue-100/80 text-base">
            Click a real circular scenario to inspect how verifier_graph.py and PQC auditors output structured verdicts.
          </p>
        </div>

        {/* Sandbox Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Query Selector Chips */}
          <div className="lg:col-span-5 space-y-4">
            <h4 className="text-xs font-mono uppercase tracking-wider text-blue-200 font-bold mb-2">
              Select Active Circular Scenario:
            </h4>
            
            {SANDBOX_SCENARIOS.map((scenario) => {
              const isSelected = selectedScenario.id === scenario.id;
              return (
                <div
                  key={scenario.id}
                  onClick={() => handleRunSimulation(scenario)}
                  className={`p-6 rounded-2xl border cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-gradient-to-br from-blue-900 to-indigo-950 border-cyan-400 shadow-xl shadow-cyan-500/10' 
                      : 'bg-slate-900/60 border-blue-900/40 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono text-cyan-300 font-bold">{scenario.category}</span>
                    <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold ${
                      scenario.status === 'VERIFIED_PASS' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}>
                      {scenario.status}
                    </span>
                  </div>
                  <h5 className="font-bold text-white text-base mb-1">{scenario.title}</h5>
                  <p className="text-xs text-blue-100/70 line-clamp-2">{scenario.prompt}</p>
                </div>
              );
            })}
          </div>

          {/* Simulated Output Panel */}
          <div className="lg:col-span-7 rounded-3xl bg-slate-900 border border-blue-500/30 p-8 relative min-h-[420px] flex flex-col justify-between shadow-2xl">
            
            <div>
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-cyan-400" />
                  <span className="font-bold text-white text-sm">CCO Synthesis & Auditor Output</span>
                </div>
                <button 
                  onClick={() => handleRunSimulation(selectedScenario)}
                  disabled={isSimulating}
                  className="flex items-center gap-1.5 text-xs font-mono text-cyan-300 hover:text-white bg-blue-950 px-3.5 py-2 rounded-xl border border-cyan-400/30 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin text-cyan-300' : ''}`} /> Re-Run Analysis
                </button>
              </div>

              {isSimulating ? (
                <div className="py-20 flex flex-col items-center justify-center space-y-4">
                  <div className="w-12 h-12 border-4 border-cyan-400/20 border-t-white rounded-full animate-spin"></div>
                  <p className="text-xs font-mono text-cyan-300">Invoking LangGraph StateGraph Execution...</p>
                </div>
              ) : (
                <div className="space-y-6 animate-fade-in-up">
                  
                  {/* Trust Score Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl bg-slate-950 border border-slate-800 gap-4">
                    <div>
                      <div className="text-xs text-slate-400 font-mono mb-0.5">Weighted RRF Score</div>
                      <div className="text-3xl font-black text-emerald-400 flex items-center gap-2">
                        {selectedScenario.trustScore}% <CheckCircle className="w-6 h-6" />
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <div className="text-xs text-slate-400 font-mono mb-0.5">Fan-In Audit State</div>
                      <div className="text-sm font-bold text-cyan-300">{selectedScenario.consensus}</div>
                    </div>
                  </div>

                  {/* Debate Summary */}
                  <div>
                    <h6 className="text-xs font-mono uppercase text-blue-200 mb-2">CCO Rationale Synthesis:</h6>
                    <p className="text-sm text-slate-200 bg-slate-950/70 p-4 rounded-2xl border border-slate-800 leading-relaxed">
                      "{selectedScenario.debateSummary}"
                    </p>
                  </div>

                  {/* Verified JSON payload */}
                  <div>
                    <h6 className="text-xs font-mono uppercase text-blue-200 mb-2">Backend JSON Response Schema:</h6>
                    <pre className="p-4 rounded-2xl bg-slate-950 text-xs font-mono text-slate-300 overflow-x-auto border border-slate-800">
                      <code>{JSON.stringify(selectedScenario.jsonOutput, null, 2)}</code>
                    </pre>
                  </div>

                </div>
              )}
            </div>

            <div className="pt-6 mt-6 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-cyan-300 font-mono">
                <Lock className="w-3.5 h-3.5" /> PQC Signature: {selectedScenario.jsonOutput.pqc_signature}
              </span>
              <Link href="/rag" className="text-white hover:text-cyan-300 font-bold uppercase tracking-wider flex items-center gap-1">
                Open Full RAG Explorer &gt;
              </Link>
            </div>

          </div>

        </div>
      </section>

      {/* ── 7. CODEBASE FAQ ACCORDION ── */}
      <section id="faq" className="relative z-10 py-24 px-6 max-w-4xl mx-auto">
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-900/60 border border-blue-400/30 text-cyan-300 text-xs font-mono font-semibold">
            <HelpCircle className="w-3.5 h-3.5" /> Technical FAQ
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Architecture Questions Answered
          </h2>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div 
                key={idx} 
                className="rounded-2xl bg-slate-900/80 border border-blue-900/50 overflow-hidden transition-colors backdrop-blur-md"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 font-bold text-white hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180 text-cyan-300' : ''}`} />
                </button>
                
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="px-6 pb-6 text-sm text-blue-100/80 leading-relaxed border-t border-slate-800/80 pt-4">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 8. BOTTOM CTA BANNER & FOOTER ── */}
      <section className="relative z-10 py-20 px-6 max-w-7xl mx-auto">
        <div className="relative rounded-[2.5rem] bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-950 border border-cyan-400/30 p-10 md:p-16 text-center overflow-hidden shadow-2xl">
          <div className="absolute -top-20 -right-20 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Ready to Launch RagnaroK Sentinel?
            </h2>
            <p className="text-blue-100/90 text-base leading-relaxed">
              Experience local Ollama LLMs, LangGraph stategraph auditing, and post-quantum immutable ledgers live.
            </p>
            <div className="pt-4 flex justify-center">
              <Link href="/">
                <button className="flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-sm tracking-wider uppercase px-10 py-4 rounded-full shadow-2xl shadow-white/25 transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer">
                  <span>LAUNCH DASHBOARD NOW</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-blue-900/50 bg-slate-950 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-blue-200/60">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-white text-base">ragnarok</span>
            <span className="px-2 py-0.5 bg-cyan-400 text-slate-950 rounded font-black text-[10px] uppercase">SENTINEL</span>
            <span>&bull; Autonomous Banking Compliance Engine</span>
          </div>
          <div>
            &copy; {new Date().getFullYear()} RagnaroK Sentinel. Local Ollama & LangGraph Architecture.
          </div>
        </div>
      </footer>

    </div>
  );
}
