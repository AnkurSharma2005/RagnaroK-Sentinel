"use client";

import { Activity, ShieldAlert, CheckCircle2, TrendingDown, RefreshCw, HelpCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function DriftAnalyzerPage() {
  const driftPoints = [
    { title: "MFA Requirements Extension", dept: "IT Security", current: "v2.1", baseline: "v1.9", diff: "4 changes detected", status: "Critical Shift" },
    { title: "DR Failover Schedule Policy", dept: "Risk Management", current: "v1.4", baseline: "v1.4", diff: "0 changes detected", status: "Aligned" },
    { title: "Transaction limit standards", dept: "Operations", current: "v3.0", baseline: "v2.7", diff: "1 major restriction", status: "Attention Required" }
  ];

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="flex justify-between items-center border-b border-[#1b294a] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-blue-500" /> Regulation Drift Analyzer
          </h1>
          <p className="text-sm text-slate-400 mt-1 font-medium">Compare current system actions against regulatory baselines to identify gap drifts.</p>
        </div>
        <button className="flex items-center gap-2 bg-[#0e1b35] hover:bg-[#15274d] text-slate-300 hover:text-white px-4 py-2 border border-[#23355a] rounded-lg text-xs font-semibold transition-all">
          <RefreshCw className="w-3.5 h-3.5" /> Re-scan Drift Baseline
        </button>
      </div>

      {/* Overview stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Active Drift Alert Card */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Drift Alerts</span>
            <h3 className="text-2xl font-bold text-white mt-1">2 Drift Gaps</h3>
            <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
              <TrendingDown className="w-3 h-3" /> System baseline drift detected
            </p>
          </div>
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        {/* Checked Policies Card */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Monitored Policies</span>
            <h3 className="text-2xl font-bold text-white mt-1">14 Directives</h3>
            <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> 12 rules fully compliant
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Sync Status Card */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Baseline Sync</span>
            <h3 className="text-2xl font-bold text-white mt-1">92.4% Match</h3>
            <p className="text-xs text-slate-400 mt-1">Last synced 2 hours ago</p>
          </div>
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg">
            <RefreshCw className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Drift Points Grid */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-300">Policy Drift Deltas</h3>

        {driftPoints.map((item, idx) => (
          <div key={idx} className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-slate-700 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-white">{item.title}</span>
                <span className="text-[9px] font-bold text-slate-400 bg-[#080f1e] border border-[#1b294a] px-2 py-0.5 rounded uppercase">{item.dept}</span>
              </div>
              <div className="flex items-center gap-6 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-500 uppercase text-[9px]">Regulatory Baseline:</span>
                  <span className="font-bold text-slate-300 bg-[#0c162d] px-1.5 py-0.5 rounded border border-[#1b294a]">{item.baseline}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-500 uppercase text-[9px]">Current System State:</span>
                  <span className="font-bold text-slate-300 bg-[#0c162d] px-1.5 py-0.5 rounded border border-[#1b294a]">{item.current}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 italic">Delta details: {item.diff}</p>
            </div>

            <div className="shrink-0">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase border ${
                item.status === 'Aligned' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                item.status === 'Attention Required' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                'bg-red-500/10 text-red-400 border-red-500/20'
              }`}>
                {item.status}
              </span>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
