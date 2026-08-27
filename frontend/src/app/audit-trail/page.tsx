"use client";

import { History, Shield, User, Cpu, ArrowDownToLine, CheckCircle2 } from "lucide-react";

export default function AuditTrailPage() {
  const logs = [
    { time: "2026-06-16 01:22:10", action: "Attestation Submitted", user: "Chief Compliance Officer", target: "MAP-104 DR Failover Audit", type: "user" },
    { time: "2026-06-16 00:04:45", action: "SQL Verification Passed", user: "RagnaroK Sentinel System", target: "MAP-074 MFA on Corporate Accounts", type: "system" },
    { time: "2026-06-15 21:55:12", action: "AI Action Point Extracted", user: "LLM Extractor Engine", target: "RBI Digital Payments Security MD", type: "ai" },
    { time: "2026-06-15 21:54:02", action: "Circular Ingested", user: "Admin User", target: "DOC-2026-001 (PDF File)", type: "user" }
  ];

  const getLogIcon = (type: string) => {
    switch (type) {
      case "user": return <User className="w-4 h-4 text-blue-400" />;
      case "ai": return <Cpu className="w-4 h-4 text-purple-400" />;
      default: return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    }
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <History className="w-6 h-6 text-blue-500" /> Immutable Audit Trail Ledger
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">Verify system actions, AI models, and human compliance validations.</p>
      </div>

      {/* Log Feed */}
      <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 space-y-6">
        <h3 className="text-sm font-semibold text-white">System Activity Feed</h3>

        <div className="relative border-l-2 border-[#1b294a] pl-6 ml-4 space-y-8">
          {logs.map((log, idx) => (
            <div key={idx} className="relative space-y-2.5">
              {/* Timeline dot */}
              <div className="absolute -left-[35px] top-0.5 p-1.5 rounded-full bg-[#080f1e] border border-[#1b294a] shadow-md shadow-black/40">
                {getLogIcon(log.type)}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-semibold">{log.time}</span>
                <h4 className="text-xs font-bold text-white leading-none">{log.action}</h4>
              </div>

              <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                <span>By: <span className="text-slate-200 font-medium">{log.user}</span></span>
                <span className="text-slate-600">•</span>
                <span>Target: <span className="text-blue-400 font-medium">{log.target}</span></span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
