"use client";

import { useEffect, useState } from "react";
import { fetchCirculars } from "@/lib/api";
import { 
  MessageSquare, 
  Users, 
  Activity, 
  X, 
  ShieldAlert,
  ChevronRight
} from "lucide-react";

export default function AgentDebate() {
  const [circulars, setCirculars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDebate, setSelectedDebate] = useState<any | null>(null);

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
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen">
        <Activity className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // Flatten, filter, and de-duplicate debate maps across all circulars
  const groupedDebates: { [key: string]: any } = {};

  circulars.forEach(circ => {
    (circ.maps || []).forEach((m: any) => {
      // Filter out unrouted maps (unnecessary clutter)
      if (m.status === "PENDING_ROUTING") return;

      const key = `${circ.circular_id}_${m.requirement}`;
      if (!groupedDebates[key]) {
        groupedDebates[key] = {
          ...m,
          circular_ref: circ.ref_num,
          circular_date: circ.date,
          circular_id: circ.circular_id,
          // Make sure assigned_departments is a unique list
          assigned_departments: m.assigned_departments ? [...m.assigned_departments] : [],
        };
      } else {
        // Merge assigned departments
        if (m.assigned_departments) {
          m.assigned_departments.forEach((d: string) => {
            if (!groupedDebates[key].assigned_departments.includes(d)) {
              groupedDebates[key].assigned_departments.push(d);
            }
          });
        }
      }
    });
  });

  const allDebates = Object.values(groupedDebates);

  const getDeptMeta = (dept: string) => {
    const d = (dept || "").toUpperCase();
    if (d.includes("IT")) {
      return { initials: "IT", name: "IT Security", bg: "bg-blue-100 text-blue-700 border-blue-200", badgeBg: "bg-blue-50 text-blue-700", dot: "bg-blue-500" };
    }
    if (d.includes("RISK")) {
      return { initials: "RM", name: "Risk Management", bg: "bg-amber-100 text-amber-700 border-amber-200", badgeBg: "bg-amber-50 text-amber-700", dot: "bg-amber-500" };
    }
    if (d.includes("OPERATIONS") || d.includes("OPS")) {
      return { initials: "OP", name: "Operations", bg: "bg-emerald-100 text-emerald-700 border-emerald-200", badgeBg: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" };
    }
    if (d.includes("COMPLIANCE") || d.includes("COMP")) {
      return { initials: "CO", name: "Compliance", bg: "bg-purple-100 text-purple-700 border-purple-200", badgeBg: "bg-purple-50 text-purple-700", dot: "bg-purple-500" };
    }
    return { initials: "AG", name: dept, bg: "bg-indigo-100 text-indigo-700 border-indigo-200", badgeBg: "bg-indigo-50 text-indigo-700", dot: "bg-indigo-500" };
  };

  const getActionTypeBadge = (type: string | undefined) => {
    if (!type) return null;
    switch (type) {
      case "SYSTEM_CHANGE":
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[8.5px] font-mono font-bold uppercase leading-none">Sys</span>;
      case "PROCEDURAL":
        return <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded text-[8.5px] font-mono font-bold uppercase leading-none">Proc</span>;
      case "REPORTING":
        return <span className="bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded text-[8.5px] font-mono font-bold uppercase leading-none">Rep</span>;
      default:
        return <span className="bg-slate-50 text-slate-600 border border-slate-200 px-2 py-0.5 rounded text-[8.5px] font-mono font-bold uppercase leading-none">{type}</span>;
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-slate-50 flex flex-col min-h-screen">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center sticky top-0 z-20 shrink-0">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-6 h-6 text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Consensus Debate Registry</h2>
        </div>
        <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-100 font-bold flex items-center gap-1.5 font-mono">
          <Users className="w-3.5 h-3.5" /> LangGraph Protocol
        </span>
      </header>

      {/* Main Grid Workspace */}
      <div className="flex-1 p-8 max-w-7xl mx-auto w-full space-y-6">
        
        {/* Intro Banner */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-1.5 tracking-tight">Consensus Logs & Jury Audits</h3>
          <p className="text-slate-600 text-xs leading-relaxed max-w-2xl">
            Audit the decision matrices generated by specialized compliance agents. Click any requirements card below to inspect coordinating routing logic, individual agent proposals, and CCO jury verdicts.
          </p>
        </div>

        {/* 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {allDebates.map((debate: any) => {
            const isPassed = debate.verification_result?.final_verdict === 'VERIFIED_PASS';
            const isPending = debate.status === 'PENDING_HUMAN_APPROVAL';

            return (
              <div 
                key={debate.id}
                onClick={() => setSelectedDebate(debate)}
                className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300 cursor-pointer flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  {/* Card Header Info */}
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                          {debate.circular_ref}
                        </span>
                        {debate.clause_reference && (
                          <span className="text-[9px] font-mono font-bold text-slate-500 bg-slate-50 border border-slate-200 px-1.5 py-0.2 rounded leading-none flex items-center">
                            Ref: {debate.clause_reference}
                          </span>
                        )}
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${
                        isPassed ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        isPending ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {debate.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {debate.action_type && (
                      <div className="flex items-center">
                        {getActionTypeBadge(debate.action_type)}
                      </div>
                    )}
                  </div>

                  {/* Requirement Title */}
                  <h4 className="text-xs font-bold text-slate-800 leading-snug group-hover:text-blue-600 transition-colors line-clamp-3">
                    {debate.requirement}
                  </h4>
                </div>

                {/* Card Footer Detail */}
                <div className="border-t border-slate-100 pt-4 mt-4 flex items-center justify-between">
                  {/* Department Participants list */}
                  <div className="flex items-center gap-1.5">
                    {debate.assigned_departments?.map((dept: string) => {
                      const meta = getDeptMeta(dept);
                      return (
                        <span 
                          key={dept} 
                          className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} 
                          title={meta.name}
                        />
                      );
                    })}
                  </div>

                  <span className="text-[10px] font-bold text-blue-600 flex items-center gap-0.5 select-none">
                    Inspect Debate <ChevronRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}

          {allDebates.length === 0 && (
            <div className="col-span-1 md:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-sm">
              <ShieldAlert className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-sm font-bold text-slate-800">No Consensus Debates Found</h3>
              <p className="text-slate-500 text-xs mt-1">Deploy circulars and trigger pipelines to view debate logs.</p>
            </div>
          )}
        </div>
      </div>

      {/* Pop-up Chat Timeline Modal */}
      {selectedDebate && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200/85 w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-start gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                    {selectedDebate.circular_ref}
                  </span>
                  <span className="text-xs text-slate-400 font-medium font-mono">Consensus Protocol Map</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                  {selectedDebate.requirement}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedDebate(null)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Scrollable chat messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Messages: Department Debate Evaluations */}
              {selectedDebate.debate_evaluations?.map((evalItem: any, idx: number) => {
                const deptMeta = getDeptMeta(evalItem.department);
                return (
                  <div key={`eval-${idx}`} className="flex gap-4 items-start">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border ${deptMeta.bg}`}>
                      {deptMeta.initials}
                    </div>
                    <div className="flex-1 bg-slate-50/50 border border-slate-200/60 rounded-2xl p-4 space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">{deptMeta.name} Head</span>
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${deptMeta.badgeBg}`}>Debater</span>
                        </div>
                        <span className="text-xs font-bold text-slate-500">Score: {evalItem.score}/10</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed italic">
                        "{evalItem.justification}"
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* Message: Coordinator reasoning */}
              {selectedDebate.routing_reasoning && (
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                    LC
                  </div>
                  <div className="flex-1 bg-indigo-50/30 border border-indigo-100/50 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-800">Legal Counsel Coordinator</span>
                      <span className="text-[9px] font-mono font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded">Router Agent</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed italic">
                      "{selectedDebate.routing_reasoning}"
                    </p>
                  </div>
                </div>
              )}

              {(!selectedDebate.debate_evaluations || selectedDebate.debate_evaluations.length === 0) && !selectedDebate.routing_reasoning && (
                <div className="text-center py-8 text-slate-500 text-xs">
                  No assignment debate data available.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button 
                onClick={() => setSelectedDebate(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer select-none"
              >
                Close Logs
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
