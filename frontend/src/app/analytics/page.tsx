"use client";

import { BarChart3, TrendingUp, CheckCircle, AlertCircle, Compass } from "lucide-react";
import { motion } from "framer-motion";

export default function AnalyticsPage() {
  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-blue-500" /> Compliance Performance Analytics
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">Detailed trends, operational readiness rates, and department statistics over time.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Average Resolution Time</span>
            <h3 className="text-2xl font-bold text-white mt-1">4.2 Days</h3>
            <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> 12% faster than Q1
            </p>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Verification Pass Rate</span>
            <h3 className="text-2xl font-bold text-white mt-1">94.8%</h3>
            <p className="text-[11px] text-slate-400 mt-1">Total verified PASS MAPs</p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 flex justify-between items-center">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Outstanding Audits</span>
            <h3 className="text-2xl font-bold text-white mt-1">2 Audits</h3>
            <p className="text-[11px] text-amber-500 mt-1">Requires immediate attention</p>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/20">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* SVG Trend Graph Panel */}
      <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col h-[350px]">
        <h3 className="text-sm font-semibold text-slate-300 mb-6">Historical Readiness Growth Trend</h3>
        
        <div className="flex-1 flex items-center justify-center relative">
          <svg viewBox="0 0 200 100" className="w-full max-h-[200px] overflow-visible">
            {/* Grid Helper Lines */}
            <line x1="20" y1="20" x2="190" y2="20" stroke="#1c2b50" strokeWidth="0.5" strokeDasharray="2,2" />
            <line x1="20" y1="50" x2="190" y2="50" stroke="#1c2b50" strokeWidth="0.5" strokeDasharray="2,2" />
            <line x1="20" y1="80" x2="190" y2="80" stroke="#1c2b50" strokeWidth="0.5" strokeDasharray="2,2" />

            {/* Line plot showing growth */}
            <path
              d="M 20 80 Q 50 65 80 70 T 140 30 T 190 20"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="animate-draw"
            />

            {/* X and Y Ticks */}
            <text x="12" y="23" textAnchor="middle" className="text-[7px] fill-slate-500">80%</text>
            <text x="12" y="53" textAnchor="middle" className="text-[7px] fill-slate-500">50%</text>
            <text x="12" y="83" textAnchor="middle" className="text-[7px] fill-slate-500">20%</text>

            <text x="20" y="94" textAnchor="middle" className="text-[7px] fill-slate-500">Jan</text>
            <text x="50" y="94" textAnchor="middle" className="text-[7px] fill-slate-500">Feb</text>
            <text x="80" y="94" textAnchor="middle" className="text-[7px] fill-slate-500">Mar</text>
            <text x="110" y="94" textAnchor="middle" className="text-[7px] fill-slate-500">Apr</text>
            <text x="140" y="94" textAnchor="middle" className="text-[7px] fill-slate-500">May</text>
            <text x="190" y="94" textAnchor="middle" className="text-[7px] fill-slate-500">Jun</text>
          </svg>
        </div>
      </div>

    </div>
  );
}
