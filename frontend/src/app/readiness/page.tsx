"use client";

import { useState } from "react";
import { 
  ShieldAlert, 
  TrendingUp, 
  TrendingDown, 
  Building2, 
  RotateCw, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  FolderDown,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Readiness() {
  const [isRecomputing, setIsRecomputing] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [recomputeKey, setRecomputeKey] = useState(0);

  const handleRecompute = () => {
    setIsRecomputing(true);
    setTimeout(() => {
      setIsRecomputing(false);
      setShowToast(true);
      setRecomputeKey(prev => prev + 1);
      setTimeout(() => setShowToast(false), 3000);
    }, 1500);
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full relative text-slate-200">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-20 right-8 bg-[#0e2246] border border-blue-500/40 text-blue-200 px-4 py-3 rounded-lg shadow-xl flex items-center gap-2.5 z-50 backdrop-blur-md"
          >
            <Info className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-medium">Readiness metrics recomputed successfully.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Compliance Readiness Scoring</h1>
          <p className="text-sm text-slate-400 mt-1">
            AI-computed departmental readiness scores based on obligations, evidence, and audit gaps.
          </p>
        </div>
        <button
          onClick={handleRecompute}
          disabled={isRecomputing}
          className="flex items-center gap-2 bg-[#0e1b35] hover:bg-[#15274d] text-slate-200 hover:text-white px-4 py-2 rounded-lg border border-[#23355a] transition-all hover:scale-[1.02] active:scale-[0.98] font-medium text-sm disabled:opacity-50"
        >
          <RotateCw className={`w-4 h-4 text-blue-400 ${isRecomputing ? "animate-spin" : ""}`} />
          {isRecomputing ? "Computing..." : "Recompute"}
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Overall Readiness Card */}
        <motion.div 
          key={`kpi1-${recomputeKey}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-red-500/30 transition-all hover:shadow-lg hover:shadow-red-500/5 group"
        >
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overall Readiness</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-red-500 tracking-tight">25%</span>
              </div>
              <p className="text-xs text-red-400/80 flex items-center gap-1">
                <span className="text-red-500 font-bold">↑</span> from last month
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 group-hover:bg-red-500/20 transition-colors">
              <ShieldAlert className="w-5 h-5 text-red-400" />
            </div>
          </div>
        </motion.div>

        {/* Healthy Departments Card */}
        <motion.div 
          key={`kpi2-${recomputeKey}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-emerald-500/30 transition-all hover:shadow-lg hover:shadow-emerald-500/5 group"
        >
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Healthy Departments</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-emerald-500 tracking-tight">0</span>
              </div>
              <p className="text-xs text-slate-400">of 2 total</p>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-colors">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
        </motion.div>

        {/* Critical Departments Card */}
        <motion.div 
          key={`kpi3-${recomputeKey}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-red-500/30 transition-all hover:shadow-lg hover:shadow-red-500/5 group"
        >
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Critical Departments</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-red-500 tracking-tight">2</span>
              </div>
              <p className="text-xs text-red-400/80">require immediate action</p>
            </div>
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 group-hover:bg-red-500/20 transition-colors">
              <TrendingDown className="w-5 h-5 text-red-400" />
            </div>
          </div>
        </motion.div>

        {/* Departments Assessed Card */}
        <motion.div 
          key={`kpi4-${recomputeKey}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-blue-500/30 transition-all hover:shadow-lg hover:shadow-blue-500/5 group"
        >
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Departments Assessed</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-200 tracking-tight">2</span>
              </div>
              <p className="text-xs text-slate-400">across the bank</p>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-500/10 border border-slate-500/20 group-hover:bg-slate-500/20 transition-colors">
              <Building2 className="w-5 h-5 text-slate-400" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Department Readiness Radar */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col h-[380px]">
          <h3 className="text-sm font-semibold text-slate-300 mb-6">Department Readiness Radar</h3>
          
          <div className="flex-1 flex items-center justify-center relative">
            <svg viewBox="0 0 200 200" className="w-full max-h-[250px] overflow-visible">
              {/* Concentric helper circles */}
              <circle cx="100" cy="100" r="25" fill="none" stroke="#1b294a" strokeWidth="0.5" strokeDasharray="2,2" />
              <circle cx="100" cy="100" r="50" fill="none" stroke="#1b294a" strokeWidth="0.5" strokeDasharray="2,2" />
              <circle cx="100" cy="100" r="75" fill="none" stroke="#1b294a" strokeWidth="0.5" strokeDasharray="2,2" />
              <circle cx="100" cy="100" r="90" fill="none" stroke="#25355a" strokeWidth="0.75" />

              {/* Grid Lines */}
              {/* Vertical axis (Compliance) */}
              <line x1="100" y1="10" x2="100" y2="190" stroke="#1c2b50" strokeWidth="1" />
              {/* Horizontal axis (IT) */}
              <line x1="10" y1="100" x2="190" y2="100" stroke="#1c2b50" strokeWidth="1" />

              {/* Ticks & Labels */}
              <text x="100" y="8" textAnchor="middle" className="text-[9px] fill-slate-400 font-medium">Compliance</text>
              <text x="100" y="198" textAnchor="middle" className="text-[9px] fill-slate-500">IT</text>
              <text x="4" y="103" textAnchor="start" className="text-[9px] fill-slate-500">25</text>
              <text x="24" y="103" textAnchor="start" className="text-[9px] fill-slate-500">50</text>
              <text x="44" y="103" textAnchor="start" className="text-[9px] fill-slate-500">75</text>
              <text x="64" y="103" textAnchor="start" className="text-[9px] fill-slate-500">100</text>

              {/* Readiness polygon at 25% */}
              {/* Compliance is at top (100, 100 - 90 * 0.25) = (100, 77.5) */}
              {/* IT is at bottom (100, 100 + 90 * 0.25) = (100, 122.5) */}
              {/* Left/Right points are at 0 because only 2 axes exist or are currently plotted */}
              {/* Let's draw a vertical indicator line representing the 25% scale for both departments */}
              <line x1="100" y1="77.5" x2="100" y2="122.5" stroke="#ff4d6a" strokeWidth="2.5" strokeLinecap="round" className="animate-pulse" />
              <circle cx="100" cy="77.5" r="3.5" fill="#ff4d6a" />
              <circle cx="100" cy="122.5" r="3.5" fill="#ff4d6a" />
            </svg>
          </div>
        </div>

        {/* Score by Department */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col h-[380px]">
          <h3 className="text-sm font-semibold text-slate-300 mb-6">Score by Department</h3>
          
          <div className="flex-1 flex flex-col justify-center space-y-10 px-4">
            
            {/* Compliance Department Bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-slate-400">Compliance</span>
                <span className="font-semibold text-red-500">25%</span>
              </div>
              <div className="relative h-7 bg-[#0f1b35] rounded-md overflow-hidden border border-[#1b294a]/80">
                {/* 25% Bar */}
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "25%" }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-red-600/80 to-red-500 shadow-[0_0_12px_rgba(239,68,68,0.3)]"
                />
              </div>
            </div>

            {/* IT Department Bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-slate-400">IT</span>
                <span className="font-semibold text-red-500">25%</span>
              </div>
              <div className="relative h-7 bg-[#0f1b35] rounded-md overflow-hidden border border-[#1b294a]/80">
                {/* 25% Bar */}
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "25%" }}
                  transition={{ duration: 1, ease: "easeOut", delay: 0.1 }}
                  className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-red-600/80 to-red-500 shadow-[0_0_12px_rgba(239,68,68,0.3)]"
                />
              </div>
            </div>

            {/* X-Axis labels at bottom */}
            <div className="flex justify-between text-[10px] text-slate-500 pt-4 border-t border-[#1b294a]/40">
              <span>0</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Department Detail Cards Section */}
      <div className="space-y-5">
        <h2 className="text-lg font-bold text-white tracking-tight">Department Detail Cards</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Compliance Card */}
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 space-y-6 hover:border-[#2b3d68] transition-colors">
            
            {/* Card Header */}
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#0e1c38] border border-[#1b294a]">
                  <Building2 className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-md font-bold text-white">Compliance</h3>
              </div>
              <span className="text-[10px] font-bold tracking-widest text-red-500 border border-red-500/30 px-2 py-0.5 rounded bg-red-500/5 uppercase">
                CRITICAL
              </span>
            </div>

            {/* Readiness Score Progress */}
            <div className="space-y-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Readiness Score</span>
                <span className="font-bold text-red-500">25/100</span>
              </div>
              <div className="h-2 bg-[#0e1c38] rounded-full overflow-hidden border border-[#1b294a]/50">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "25%" }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-red-500" 
                />
              </div>
            </div>

            {/* Stats Metrics Grid */}
            <div className="grid grid-cols-2 gap-4">
              
              {/* Total Obligations */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-slate-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">21</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Total Obligations</p>
                </div>
              </div>

              {/* Compliant */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-emerald-500">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">0</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Compliant</p>
                </div>
              </div>

              {/* Overdue */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-red-500">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">0</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Overdue</p>
                </div>
              </div>

              {/* Missing Evidence */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-amber-500">
                  <FolderDown className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">21</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Missing Evidence</p>
                </div>
              </div>

            </div>

          </div>

          {/* IT Card */}
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 space-y-6 hover:border-[#2b3d68] transition-colors">
            
            {/* Card Header */}
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#0e1c38] border border-[#1b294a]">
                  <Building2 className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-md font-bold text-white">IT</h3>
              </div>
              <span className="text-[10px] font-bold tracking-widest text-red-500 border border-red-500/30 px-2 py-0.5 rounded bg-red-500/5 uppercase">
                CRITICAL
              </span>
            </div>

            {/* Readiness Score Progress */}
            <div className="space-y-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Readiness Score</span>
                <span className="font-bold text-red-500">25/100</span>
              </div>
              <div className="h-2 bg-[#0e1c38] rounded-full overflow-hidden border border-[#1b294a]/50">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "25%" }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-red-500" 
                />
              </div>
            </div>

            {/* Stats Metrics Grid */}
            <div className="grid grid-cols-2 gap-4">
              
              {/* Total Obligations */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-slate-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">1</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Total Obligations</p>
                </div>
              </div>

              {/* Compliant */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-emerald-500">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">0</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Compliant</p>
                </div>
              </div>

              {/* Overdue */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-red-500">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">0</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Overdue</p>
                </div>
              </div>

              {/* Missing Evidence */}
              <div className="bg-[#080f1e] border border-[#1b294a]/60 rounded-lg p-3.5 flex items-center gap-3 hover:bg-[#0c162e] transition-colors">
                <div className="p-2 rounded-md bg-[#0f1c37] text-amber-500">
                  <FolderDown className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xl font-bold text-white leading-tight">1</h4>
                  <p className="text-[10px] text-slate-400 font-medium">Missing Evidence</p>
                </div>
              </div>

            </div>

          </div>

        </div>
      </div>

    </div>
  );
}
