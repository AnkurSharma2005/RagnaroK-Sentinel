"use client";

import { useEffect, useState } from "react";
import { fetchCirculars } from "@/lib/api";
import { MessageSquare, AlertCircle, Users, Activity } from "lucide-react";

export default function AgentDebate() {
  const [circulars, setCirculars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await fetchCirculars();
        setCirculars(data);
      } catch (err) {
        console.error("Failed to load data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Activity className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center z-10 sticky top-0">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-6 h-6 text-indigo-600" />
          <h2 className="text-2xl font-semibold text-slate-800">Agent Debate Log</h2>
        </div>
        <span className="text-sm bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100 font-medium flex items-center gap-2">
          <Users className="w-4 h-4" /> LangGraph Consensus
        </span>
      </header>

      <div className="p-8 max-w-5xl mx-auto w-full space-y-8">
        {circulars.map((circ) => (
          <div key={circ.circular_id} className="space-y-6">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <FileTextIcon /> {circ.ref_num}
            </h3>
            
            {circ.maps?.map((map: any) => (
              <div key={map.id} className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 bg-slate-50/80 border-b border-slate-200">
                  <p className="font-medium text-slate-900">{map.requirement}</p>
                  <div className="flex gap-2 mt-3">
                    <span className="text-xs bg-slate-200 text-slate-700 px-2 py-1 rounded">
                      Original Extractor Dept: {map.original_department}
                    </span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded border border-blue-200">
                      Final Consensus Router Dept: {map.assigned_departments?.join(', ') || 'Pending'}
                    </span>
                  </div>
                </div>
                
                <div className="p-6 space-y-4">
                  {map.routing_reasoning && (
                    <div className="bg-slate-50 p-4 rounded border border-slate-100">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Coordinator Reasoning</h4>
                      <p className="text-sm text-slate-700 italic">"{map.routing_reasoning}"</p>
                    </div>
                  )}
                  
                  {map.execution_proposals && map.execution_proposals.length > 0 && (
                    <div className="space-y-4 mt-6">
                      <h4 className="text-sm font-semibold text-slate-800 border-b pb-2">Department Execution Proposals</h4>
                      {map.execution_proposals.map((prop: any, idx: number) => {
                        const aiReasoning = prop.proposal?.rationale || prop.reasoning || (Array.isArray(prop.proposal?.manual_steps) ? prop.proposal?.manual_steps.join('\n') : prop.proposal?.manual_steps) || "No automated action suggested. Please provide manual execution evidence.";
                        const aiSqlRaw = prop.proposal?.proposed_sql;
                        const aiSql = Array.isArray(aiSqlRaw) ? aiSqlRaw.join('\n') : (typeof aiSqlRaw === 'string' ? aiSqlRaw : (prop.sql_query || ""));
                        
                        return (
                          <div key={idx} className="bg-indigo-50/50 p-4 rounded border border-indigo-100">
                            <p className="text-sm font-medium text-indigo-900 mb-1">{prop.department} Agent Proposal:</p>
                            <p className="text-sm text-slate-700">{aiReasoning}</p>
                            {aiSql && (
                              <pre className="mt-3 bg-slate-900 text-slate-100 p-3 rounded text-xs overflow-x-auto">
                                <code>{aiSql}</code>
                              </pre>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {map.verification_result && (
                    <div className="space-y-4 mt-6">
                      <h4 className="text-sm font-semibold text-slate-800 border-b pb-2">Jury Verification (LLM-as-a-Judge)</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded border border-slate-200">
                          <p className="text-xs font-bold text-slate-500 uppercase">Regulatory Auditor</p>
                          <p className="font-medium mt-1 mb-2 text-sm">{map.verification_result.regulatory_verdict}</p>
                          <p className="text-xs text-slate-600">{map.verification_result.regulatory_rationale}</p>
                        </div>
                        <div className="p-4 rounded border border-slate-200">
                          <p className="text-xs font-bold text-slate-500 uppercase">Operational Auditor</p>
                          <p className="font-medium mt-1 mb-2 text-sm">{map.verification_result.operational_verdict}</p>
                          <p className="text-xs text-slate-600">{map.verification_result.operational_rationale}</p>
                        </div>
                      </div>
                      <div className={`p-4 rounded border mt-2 ${
                        map.verification_result.final_verdict === 'VERIFIED_PASS' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
                      }`}>
                        <p className="text-xs font-bold text-slate-500 uppercase">CCO Final Verdict</p>
                        <p className={`font-bold mt-1 mb-1 ${
                          map.verification_result.final_verdict === 'VERIFIED_PASS' ? 'text-emerald-700' : 'text-red-700'
                        }`}>{map.verification_result.final_verdict}</p>
                        <p className="text-sm text-slate-700">{map.verification_result.final_rationale}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {(!circ.maps || circ.maps.length === 0) && (
              <div className="text-sm text-slate-500">No data for this circular.</div>
            )}
          </div>
        ))}

        {circulars.length === 0 && (
          <div className="bg-white rounded-lg border border-slate-200 p-12 text-center shadow-sm">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900">No Debates Found</h3>
            <p className="text-slate-500 mt-2">Trigger the backend pipeline to generate agent debates.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FileTextIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-slate-500"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>
  );
}
