"use client";

import { useState } from "react";
import { Kanban, Folder, Plus, User, ArrowRight, Clock, CheckCircle2, ShieldAlert } from "lucide-react";

export default function MapBoardPage() {
  const [boardData, setBoardData] = useState({
    draft: [
      { id: "MAP-102", title: "API Gateway Rate Limiting", dept: "IT Security", desc: "Define rate limits on core banking public endpoints.", urgency: "High" },
    ],
    pending_evidence: [
      { id: "MAP-099", title: "Board Cyber Risk Quarterly Review", dept: "Compliance", desc: "Collect logs of Board cybersecurity training agenda.", urgency: "Medium" },
      { id: "MAP-104", title: "Secondary Site Failover Audit", dept: "Risk Management", desc: "Provide switchover testing logs for the core databases.", urgency: "Critical" }
    ],
    under_review: [
      { id: "MAP-088", title: "Customer Data Encryption At Rest", dept: "IT Security", desc: "Encryption scripts and verification keys audit evidence.", urgency: "Critical" }
    ],
    approved: [
      { id: "MAP-074", title: "MFA on Corporate Accounts", dept: "IT Security", desc: "Fully rolled out multi-factor configuration policies.", urgency: "High" }
    ]
  });

  const getUrgencyColor = (urgency: string) => {
    switch (urgency.toLowerCase()) {
      case "critical": return "bg-red-500/10 text-red-400 border-red-500/20";
      case "high": return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      default: return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    }
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1b294a] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Kanban className="w-6 h-6 text-blue-500" /> Management Action Plan Board (MAP Board)
          </h1>
          <p className="text-sm text-slate-400 mt-1 font-medium">Track progress of action point execution plans, evidentiary review, and audits.</p>
        </div>
        <button className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors shrink-0">
          <Plus className="w-4 h-4" /> Create MAP Card
        </button>
      </div>

      {/* Kanban Board Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
        
        {/* Column: Draft */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-4 flex flex-col gap-4 min-h-[500px]">
          <div className="flex justify-between items-center pb-2 border-b border-[#1b294a]/30">
            <span className="text-xs font-bold uppercase text-slate-400">1. Draft ({boardData.draft.length})</span>
          </div>
          <div className="space-y-3">
            {boardData.draft.map(card => (
              <div key={card.id} className="bg-[#080f1e] border border-[#1b294a]/85 rounded-lg p-4 hover:border-slate-600 transition-colors space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{card.id}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${getUrgencyColor(card.urgency)}`}>{card.urgency}</span>
                </div>
                <h4 className="text-xs font-semibold text-white">{card.title}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-2">{card.desc}</p>
                <div className="flex justify-between items-center pt-2 border-t border-[#1b294a]/30 text-[10px] text-slate-400 font-semibold">
                  <span>{card.dept}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column: Pending Evidence */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-4 flex flex-col gap-4 min-h-[500px]">
          <div className="flex justify-between items-center pb-2 border-b border-[#1b294a]/30">
            <span className="text-xs font-bold uppercase text-amber-500">2. Pending Evidence ({boardData.pending_evidence.length})</span>
          </div>
          <div className="space-y-3">
            {boardData.pending_evidence.map(card => (
              <div key={card.id} className="bg-[#080f1e] border border-[#1b294a]/85 rounded-lg p-4 hover:border-slate-600 transition-colors space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{card.id}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${getUrgencyColor(card.urgency)}`}>{card.urgency}</span>
                </div>
                <h4 className="text-xs font-semibold text-white">{card.title}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-2">{card.desc}</p>
                <div className="flex justify-between items-center pt-2 border-t border-[#1b294a]/30 text-[10px] text-slate-400 font-semibold">
                  <span>{card.dept}</span>
                  <span className="flex items-center gap-1 text-amber-400 uppercase font-bold text-[9px]"><Clock className="w-3 h-3" /> Awaiting</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column: Under Review */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-4 flex flex-col gap-4 min-h-[500px]">
          <div className="flex justify-between items-center pb-2 border-b border-[#1b294a]/30">
            <span className="text-xs font-bold uppercase text-blue-400">3. Under Review ({boardData.under_review.length})</span>
          </div>
          <div className="space-y-3">
            {boardData.under_review.map(card => (
              <div key={card.id} className="bg-[#080f1e] border border-[#1b294a]/85 rounded-lg p-4 hover:border-slate-600 transition-colors space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{card.id}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${getUrgencyColor(card.urgency)}`}>{card.urgency}</span>
                </div>
                <h4 className="text-xs font-semibold text-white">{card.title}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-2">{card.desc}</p>
                <div className="flex justify-between items-center pt-2 border-t border-[#1b294a]/30 text-[10px] text-slate-400 font-semibold">
                  <span>{card.dept}</span>
                  <span className="flex items-center gap-1 text-blue-400 uppercase font-bold text-[9px]"><Folder className="w-3 h-3" /> Evaluating</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column: Approved */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-4 flex flex-col gap-4 min-h-[500px]">
          <div className="flex justify-between items-center pb-2 border-b border-[#1b294a]/30">
            <span className="text-xs font-bold uppercase text-emerald-500">4. Approved ({boardData.approved.length})</span>
          </div>
          <div className="space-y-3">
            {boardData.approved.map(card => (
              <div key={card.id} className="bg-[#080f1e] border border-[#1b294a]/85 rounded-lg p-4 hover:border-slate-600 transition-colors space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{card.id}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${getUrgencyColor(card.urgency)}`}>{card.urgency}</span>
                </div>
                <h4 className="text-xs font-semibold text-white">{card.title}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-2">{card.desc}</p>
                <div className="flex justify-between items-center pt-2 border-t border-[#1b294a]/30 text-[10px] text-slate-400 font-semibold">
                  <span>{card.dept}</span>
                  <span className="flex items-center gap-0.5 text-emerald-400 uppercase font-bold text-[9px]"><CheckCircle2 className="w-3 h-3" /> Done</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
