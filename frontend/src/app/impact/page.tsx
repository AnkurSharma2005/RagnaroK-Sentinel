"use client";

import { useState } from "react";
import { Zap, ShieldAlert, TrendingUp, HelpCircle } from "lucide-react";

export default function ImpactPage() {
  const [selectedDept, setSelectedDept] = useState("all");

  const impacts = [
    { id: "IMP-01", title: "Non-compliance with Digital Payments Security Directive", riskScore: "Critical (8.7/10)", penalty: "Estimated $1.2M fine / suspension of UPI license", status: "Active Risk" },
    { id: "IMP-02", title: "Audit lag on user MFA logs", riskScore: "High (6.4/10)", penalty: "Auditor warning point & loss of ISO certification", status: "Active Risk" },
    { id: "IMP-03", title: "DR Site Failover testing latency", riskScore: "High (7.2/10)", penalty: "Loss of failover clearance certification", status: "Under Review" }
  ];

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <Zap className="w-6 h-6 text-blue-500" /> Compliance Risk Impact Analyzer
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">Evaluate the corporate impact, potential financial penalties, and operational risks of current compliance gaps.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Risk Score gauge */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Overall Risk exposure</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-extrabold text-red-500">7.8 / 10</span>
              <span className="text-xs text-red-400 font-semibold uppercase">High Risk Level</span>
            </div>
            <p className="text-xs text-slate-400 mt-3 leading-relaxed">
              Calculated dynamically based on 2 active critical department gaps and 22 missing audit evidences.
            </p>
          </div>

          <div className="pt-6 border-t border-[#1b294a]/30 mt-6 flex justify-between text-xs text-slate-500">
            <span>Low Risk (0-3)</span>
            <span>Medium (3-6)</span>
            <span className="text-red-400 font-semibold">High (6-9)</span>
            <span>Critical (9-10)</span>
          </div>
        </div>

        {/* Financial Penalty Card */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide font-medium">Financial Vulnerability</span>
            <h3 className="text-3xl font-extrabold text-white mt-1">$1.45M</h3>
            <p className="text-xs text-slate-400 mt-3 leading-relaxed">
              Estimated monetary penalties plus business interruption costs computed across current regulatory requirements.
            </p>
          </div>
          <div className="pt-6 border-t border-[#1b294a]/30 mt-6 flex items-center gap-1.5 text-xs text-blue-400 font-semibold">
            <TrendingUp className="w-4 h-4" /> Updated dynamically based on active rules.
          </div>
        </div>

      </div>

      {/* Impact lists */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-300">Active Gap Exposure Matrix</h3>

        {impacts.map((item) => (
          <div key={item.id} className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-slate-700 transition-colors space-y-3">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 bg-[#080f1e] border border-[#1b294a] px-2 py-0.5 rounded tracking-wide">{item.id}</span>
                <h4 className="text-sm font-semibold text-white pt-1">{item.title}</h4>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                item.status === 'Active Risk' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}>{item.status}</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
              <div className="bg-[#080f1e] border border-[#1b294a]/50 p-3 rounded-lg">
                <span className="text-[9px] font-bold text-slate-500 uppercase">Risk Criticality:</span>
                <p className="font-semibold text-red-400 mt-1">{item.riskScore}</p>
              </div>
              <div className="bg-[#080f1e] border border-[#1b294a]/50 p-3 rounded-lg">
                <span className="text-[9px] font-bold text-slate-500 uppercase">Operational / License Penalty:</span>
                <p className="font-semibold text-slate-300 mt-1">{item.penalty}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
