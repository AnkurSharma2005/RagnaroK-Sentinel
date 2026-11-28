"use client";

import React, { useState } from 'react';
import { 
  Search, 
  Sliders, 
  Database, 
  AlertCircle, 
  Sparkles, 
  FileText,
  Activity,
  GitMerge,
  Cpu,
  Network
} from 'lucide-react';
import api from '@/lib/api-client';
import { formatApiError } from '@/lib/errors';
import type { RagQueryResponse, RagWeights } from '@/lib/types';

export default function RagTester() {
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(5);
  const [weights, setWeights] = useState<RagWeights>({
    dense: 1.0,
    sparse: 1.0,
    graph: 1.0,
    metadata: 1.0
  });

  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<RagQueryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleWeightChange = (key: keyof RagWeights, val: number) => {
    setWeights(prev => ({
      ...prev,
      [key]: val
    }));
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await api.post<RagQueryResponse>("/api/rag/query", {
        query: query.trim(),
        top_k: Math.min(15, Math.max(1, topK)),
        weights: weights
      });
      setResponse(res.data);
    } catch (err: unknown) {
      console.error(err);
      const detail =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail
          : undefined;
      setError(formatApiError(detail, "Failed to execute RAG query. Ensure backend services are online."));
    } finally {
      setLoading(false);
    }
  };

  // Status checks for flowchart dimming
  const isDenseActive = weights.dense > 0;
  const isSparseActive = weights.sparse > 0;
  const isGraphActive = weights.graph > 0;
  const isMetadataActive = weights.metadata > 0;
  const anyRetrieverActive = isDenseActive || isSparseActive || isGraphActive || isMetadataActive;

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 relative">
      
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-20 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600/5 text-blue-600 flex items-center justify-center border border-blue-100 shadow-xs">
            <Database className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">RAG Explorer & Auditor</h2>
            <p className="text-[10px] text-slate-400 font-bold font-mono uppercase tracking-wider mt-0.5">
              Hybrid Multi-Source Retrieval & Consensus Rank Fusion
            </p>
          </div>
        </div>
      </header>

      {/* Main Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Column: Compact Parameters & visual pipeline flowchart */}
        <aside className="w-[320px] border-r border-slate-200 bg-white flex flex-col shrink-0 overflow-y-auto p-4 space-y-5 select-none scrollbar-thin">
          
          {/* Section 1: Low-profile Sliders */}
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-500" /> Pipeline Controls
              </h3>
            </div>

            <div className="space-y-3.5">
              {/* Dense weight */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${isDenseActive ? "bg-blue-500 shadow-xs" : "bg-slate-300"}`}></span> 
                    Dense (Vector)
                  </span>
                  <span className="font-mono text-[9px] text-blue-600 bg-blue-50 border border-blue-100 px-1 rounded">
                    {weights.dense.toFixed(1)}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0.0" 
                  max="2.0" 
                  step="0.1"
                  value={weights.dense}
                  onChange={(e) => handleWeightChange("dense", parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
              </div>

              {/* Sparse weight */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${isSparseActive ? "bg-indigo-500 shadow-xs" : "bg-slate-300"}`}></span> 
                    Sparse (Keyword)
                  </span>
                  <span className="font-mono text-[9px] text-indigo-600 bg-indigo-50 border border-indigo-100 px-1 rounded">
                    {weights.sparse.toFixed(1)}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0.0" 
                  max="2.0" 
                  step="0.1"
                  value={weights.sparse}
                  onChange={(e) => handleWeightChange("sparse", parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              {/* Graph weight */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${isGraphActive ? "bg-emerald-500 shadow-xs" : "bg-slate-300"}`}></span> 
                    Knowledge Graph
                  </span>
                  <span className="font-mono text-[9px] text-emerald-600 bg-emerald-50 border border-emerald-100 px-1 rounded">
                    {weights.graph.toFixed(1)}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0.0" 
                  max="2.0" 
                  step="0.1"
                  value={weights.graph}
                  onChange={(e) => handleWeightChange("graph", parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
              </div>

              {/* Metadata weight */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${isMetadataActive ? "bg-pink-500 shadow-xs" : "bg-slate-300"}`}></span> 
                    Metadata Filter
                  </span>
                  <span className="font-mono text-[9px] text-pink-600 bg-pink-50 border border-pink-100 px-1 rounded">
                    {weights.metadata.toFixed(1)}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="0.0" 
                  max="2.0" 
                  step="0.1"
                  value={weights.metadata}
                  onChange={(e) => handleWeightChange("metadata", parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-pink-600"
                />
              </div>

              {/* Top K candidate input */}
              <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-[11px] font-bold text-slate-600">
                <span>Top K Candidates</span>
                <input 
                  type="number"
                  min="1"
                  max="15"
                  value={topK}
                  onChange={(e) => setTopK(Math.min(15, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                  className="w-12 bg-slate-50 border border-slate-200 rounded px-1 py-0.5 text-center text-[10px] font-mono font-bold focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Visual Architecture Flowchart */}
          <div className="space-y-3.5 border-t border-slate-100 pt-4 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-3">
                <Network className="w-3.5 h-3.5 text-blue-500" /> Pipeline Architecture Flow
              </h3>

              {/* Flowchart Layout */}
              <div className="flex flex-col items-center space-y-1 text-center w-full">
                
                {/* 1. Query Node */}
                <div className="w-full max-w-[190px] border border-slate-250 bg-slate-50 py-1.5 px-3 rounded-lg text-[9.5px] font-extrabold text-slate-700 shadow-2xs flex items-center justify-center gap-1.5 transition-all">
                  <Search className="w-3 h-3 text-slate-400" />
                  <span>1. User Query Input</span>
                </div>

                {/* Arrow Down */}
                <div className="w-[1.5px] h-3.5 bg-slate-200"></div>

                {/* 2. Split Retrievers Grid */}
                <div className="grid grid-cols-2 gap-2 w-full max-w-[280px]">
                  
                  {/* Dense retriever card */}
                  <div className={`flex items-center gap-1.5 p-2 rounded-lg border text-[9.5px] font-bold transition-all duration-300 ${
                    isDenseActive 
                      ? "border-blue-200 bg-blue-50/30 text-blue-700 shadow-2xs relative"
                      : "border-slate-100 bg-slate-50/50 text-slate-300 opacity-40 shadow-none"
                  }`}>
                    <Database className={`w-3.5 h-3.5 shrink-0 ${isDenseActive ? "text-blue-500" : "text-slate-300"}`} />
                    <span className="truncate">Dense Retrieval</span>
                    {isDenseActive && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></span>}
                  </div>

                  {/* Sparse retriever card */}
                  <div className={`flex items-center gap-1.5 p-2 rounded-lg border text-[9.5px] font-bold transition-all duration-300 ${
                    isSparseActive 
                      ? "border-indigo-200 bg-indigo-50/30 text-indigo-700 shadow-2xs relative"
                      : "border-slate-100 bg-slate-50/50 text-slate-300 opacity-40 shadow-none"
                  }`}>
                    <FileText className={`w-3.5 h-3.5 shrink-0 ${isSparseActive ? "text-indigo-500" : "text-slate-300"}`} />
                    <span className="truncate">Sparse Match</span>
                    {isSparseActive && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping"></span>}
                  </div>

                  {/* Graph retriever card */}
                  <div className={`flex items-center gap-1.5 p-2 rounded-lg border text-[9.5px] font-bold transition-all duration-300 ${
                    isGraphActive 
                      ? "border-emerald-200 bg-emerald-50/30 text-emerald-700 shadow-2xs relative"
                      : "border-slate-100 bg-slate-50/50 text-slate-300 opacity-40 shadow-none"
                  }`}>
                    <Network className={`w-3.5 h-3.5 shrink-0 ${isGraphActive ? "text-emerald-500" : "text-slate-300"}`} />
                    <span className="truncate">Graph Walk</span>
                    {isGraphActive && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>}
                  </div>

                  {/* Metadata retriever card */}
                  <div className={`flex items-center gap-1.5 p-2 rounded-lg border text-[9.5px] font-bold transition-all duration-300 ${
                    isMetadataActive 
                      ? "border-pink-200 bg-pink-50/30 text-pink-700 shadow-2xs relative"
                      : "border-slate-100 bg-slate-50/50 text-slate-300 opacity-40 shadow-none"
                  }`}>
                    <Sliders className={`w-3.5 h-3.5 shrink-0 ${isMetadataActive ? "text-pink-500" : "text-slate-300"}`} />
                    <span className="truncate">Metadata Filter</span>
                    {isMetadataActive && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-pink-500 rounded-full animate-ping"></span>}
                  </div>
                </div>

                {/* Connecting Lines for RRF */}
                <div className="w-[1.5px] h-3.5 bg-slate-200"></div>

                {/* 3. Fusion Layer 1 */}
                <div className={`w-full max-w-[210px] border py-1.5 px-3 rounded-lg text-[9px] font-extrabold shadow-2xs flex items-center justify-center gap-1.5 transition-all duration-300 ${
                  anyRetrieverActive 
                    ? "border-violet-200 bg-violet-50/30 text-violet-700" 
                    : "border-slate-150 bg-slate-50 text-slate-400 opacity-40"
                }`}>
                  <GitMerge className={`w-3 h-3 ${anyRetrieverActive ? "text-violet-500 animate-pulse" : "text-slate-300"}`} />
                  <span>3. Layer 1: Reciprocal Rank Fusion</span>
                </div>

                {/* Line Down */}
                <div className="w-[1.5px] h-3.5 bg-slate-200"></div>

                {/* 4. Fusion Layer 2 */}
                <div className={`w-full max-w-[210px] border py-1.5 px-3 rounded-lg text-[9px] font-extrabold shadow-2xs flex items-center justify-center gap-1.5 transition-all duration-300 ${
                  anyRetrieverActive 
                    ? "border-amber-200 bg-amber-50/30 text-amber-800" 
                    : "border-slate-150 bg-slate-50 text-slate-400 opacity-40"
                }`}>
                  <Sliders className={`w-3 h-3 ${anyRetrieverActive ? "text-amber-500" : "text-slate-300"}`} />
                  <span>4. Layer 2: Weight Aggregation</span>
                </div>

                {/* Line Down */}
                <div className="w-[1.5px] h-3.5 bg-slate-200"></div>

                {/* 5. LLM Answer */}
                <div className={`w-full max-w-[190px] border py-1.5 px-3 rounded-lg text-[9.5px] font-extrabold shadow-2xs flex items-center justify-center gap-1.5 transition-all duration-300 ${
                  anyRetrieverActive && response 
                    ? "border-amber-400 bg-amber-50/50 text-amber-900 border-dashed" 
                    : anyRetrieverActive && loading
                    ? "border-slate-300 bg-white text-slate-600 animate-pulse"
                    : "border-slate-150 bg-slate-50 text-slate-400 opacity-40"
                }`}>
                  <Cpu className={`w-3.5 h-3.5 ${anyRetrieverActive && (response || loading) ? "text-amber-600" : "text-slate-300"}`} />
                  <span>5. Active LLM (qwen2.5:7b)</span>
                </div>

              </div>
            </div>
            
            {/* Small Footer Tag */}
            <div className="text-[8.5px] text-center text-slate-400 font-mono tracking-tighter">
              POST-QUANTUM SECURED (ML-KEM-512)
            </div>
          </div>

        </aside>

        {/* Right Workspace: Query Search and Scrollable Results */}
        <main className="flex-1 bg-slate-50/40 flex flex-col min-h-0">
          
          {/* Header Search Console */}
          <div className="bg-white border-b border-slate-200 p-4 shrink-0 shadow-2xs z-10">
            <form onSubmit={handleSearch} className="max-w-4xl mx-auto flex gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text"
                  placeholder="Ask a regulatory question (e.g. 'sebi liquid net worth review timeline')..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:bg-white rounded-lg py-2.5 pl-9 pr-3 text-xs focus:outline-none transition-all shadow-inner font-semibold text-slate-800 placeholder-slate-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !query.trim() || !anyRetrieverActive}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer select-none"
              >
                {loading ? <Activity className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                Ask RAG
              </button>
            </form>
          </div>

          {/* Scrollable Results Pane */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin">
            
            {/* Warning if no retrieval source is selected */}
            {!anyRetrieverActive && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-xs">
                <AlertCircle className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-amber-900">All Retrievers Bypassed</h4>
                  <p className="text-amber-700 font-semibold leading-normal">
                    You have set all retrieval weights to 0.0. Please increase at least one slider (Dense, Sparse, Graph, or Metadata) in the left panel to execute search queries.
                  </p>
                </div>
              </div>
            )}

            {/* Loading Indicator */}
            {loading && (
              <div className="space-y-5 animate-pulse">
                <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-3.5 shadow-2xs">
                  <div className="h-4 bg-slate-200 rounded w-1/5"></div>
                  <div className="space-y-2">
                    <div className="h-3 bg-slate-100 rounded w-full"></div>
                    <div className="h-3 bg-slate-100 rounded w-5/6"></div>
                    <div className="h-3 bg-slate-100 rounded w-2/3"></div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-200/40 h-28 rounded-xl border border-slate-100"></div>
                  <div className="bg-slate-200/40 h-28 rounded-xl border border-slate-100"></div>
                </div>
              </div>
            )}

            {/* Error Container */}
            {error && (
              <div className="bg-rose-50 border border-rose-100 rounded-xl p-4.5 flex gap-3 text-xs select-text shadow-2xs">
                <AlertCircle className="w-4.5 h-4.5 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-rose-800">Pipeline Execution Error</h4>
                  <p className="text-rose-600 font-semibold leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            {/* RAG Success Content */}
            {response && !loading && (
              <div className="space-y-5 select-text">
                
                {/* Answer Card */}
                <div className="bg-white border border-slate-200/85 rounded-xl p-5 shadow-2xs space-y-3.5 hover:border-slate-300 transition-all duration-300">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                    <h3 className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-500 fill-amber-50" />
                      RAGnarok LLM Answer
                    </h3>
                    <span className="font-mono text-[8.5px] font-bold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded uppercase">
                      Consensus Informed
                    </span>
                  </div>
                  <p className="text-slate-700 text-xs font-semibold leading-relaxed whitespace-pre-wrap select-text">
                    {response.answer}
                  </p>
                </div>

                {/* Source Chunks Grid */}
                <div className="space-y-2.5">
                  <h4 className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 select-none">
                    <Database className="w-4 h-4 text-blue-500" />
                    Retrieved & Fused Context Documents ({response.results?.length || 0})
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {response.results?.map((item, idx) => (
                      <div 
                        key={idx} 
                        className="bg-white border border-slate-200 rounded-xl p-4 shadow-3xs flex flex-col justify-between space-y-3 hover:border-slate-300 hover:shadow-2xs transition-all duration-300 relative overflow-hidden"
                      >
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-[9px] font-extrabold text-slate-400 select-none">
                            <span className="font-mono flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5 text-slate-300" /> CHUNK #{idx + 1}
                            </span>
                            <span className="font-mono bg-slate-50 border border-slate-200 px-1.5 py-0.2 rounded text-slate-600">
                              Score: {item.score ? item.score.toFixed(4) : "0.0000"}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-600 leading-relaxed font-semibold bg-slate-50/20 p-2.5 rounded-lg border border-slate-100 select-text">
                            {item.text}
                          </p>
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-slate-100 select-none">
                          <span className="text-[8.5px] font-bold text-slate-400 truncate max-w-[120px]" title={item.source_file}>
                            {item.source_file || "Unknown"}
                          </span>
                          
                          <div className="flex gap-1">
                            {item.sources?.map((srcName: string) => {
                              let badgeStyle = "bg-slate-100 text-slate-600 border-slate-200";
                              if (srcName === "dense") badgeStyle = "bg-blue-50 text-blue-700 border-blue-100";
                              if (srcName === "sparse") badgeStyle = "bg-indigo-50 text-indigo-700 border-indigo-100";
                              if (srcName === "graph") badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-100";
                              if (srcName === "metadata") badgeStyle = "bg-pink-50 text-pink-700 border-pink-100";

                              return (
                                <span key={srcName} className={`inline-flex px-1.5 py-0.2 rounded text-[7.5px] font-mono font-bold border uppercase ${badgeStyle}`}>
                                  {srcName}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* Empty Awaiting Input State */}
            {!loading && !response && !error && anyRetrieverActive && (
              <div className="flex-1 min-h-[380px] flex flex-col items-center justify-center p-8 text-center text-slate-400 bg-white border border-slate-200/80 rounded-xl select-none shadow-3xs">
                <Database className="w-10 h-10 text-slate-300 mb-3 stroke-[1.25]" />
                <p className="font-bold text-slate-800 text-xs">Awaiting Question Input</p>
                <p className="text-[10.5px] text-slate-400 mt-1 max-w-xs leading-normal">
                  Enter a regulatory query in the search bar above and click &quot;Ask RAG&quot; to execute retriever query and secure answer generation.
                </p>
              </div>
            )}

          </div>

        </main>
      </div>

    </div>
  );
}
