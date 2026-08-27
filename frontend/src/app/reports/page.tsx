"use client";

import { useState } from "react";
import { FileSpreadsheet, Download, FileText, CheckCircle2, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ReportsPage() {
  const [generating, setGenerating] = useState(false);
  const [success, setSuccess] = useState(false);

  const triggerReport = () => {
    setGenerating(true);
    setSuccess(false);
    setTimeout(() => {
      setGenerating(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    }, 2000);
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <FileSpreadsheet className="w-6 h-6 text-blue-500" /> Compliance Audit Reports
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">Generate comprehensive compliance, readiness scoring, and evidence audit files for regulators.</p>
      </div>

      {/* Reports Config Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Configurations Card */}
        <div className="lg:col-span-2 bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 space-y-5">
          <h3 className="text-sm font-semibold text-white">Generate Audit Package</h3>
          
          <div className="space-y-4">
            {/* Format choice */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase">Export File Format</label>
              <div className="grid grid-cols-2 gap-4">
                <button className="flex items-center justify-center gap-2.5 p-4 rounded-lg bg-[#080f1e] border border-blue-500/30 text-blue-400 font-semibold text-xs">
                  <FileText className="w-4 h-4" /> PDF Document (.pdf)
                </button>
                <button className="flex items-center justify-center gap-2.5 p-4 rounded-lg bg-[#080f1e] border border-[#1b294a] hover:border-slate-600 text-slate-300 hover:text-white font-semibold text-xs transition-colors">
                  <FileSpreadsheet className="w-4 h-4" /> Excel Sheet (.xlsx)
                </button>
              </div>
            </div>

            {/* Scope select */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase">Audit Scope</label>
              <select className="w-full bg-[#080f1e] border border-[#1b294a] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500">
                <option value="all">Complete Bank Assessment (All Departments)</option>
                <option value="it">IT Security Gaps Only</option>
                <option value="ops">Operations & Transactions Limits Only</option>
              </select>
            </div>

            {/* Trigger Button */}
            <button
              onClick={triggerReport}
              disabled={generating}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold tracking-wider uppercase transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {generating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Compiling Report Elements...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Compile and Download Package
                </>
              )}
            </button>
          </div>

          <AnimatePresence>
            {success && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Report compiled successfully. Download started.</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* History log column */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Recent Generated Packages</h3>
            <div className="space-y-3.5 text-xs text-slate-400">
              <div className="flex justify-between items-start border-b border-[#1b294a]/30 pb-2.5">
                <div>
                  <p className="font-semibold text-slate-300">RBI_MFA_Audit_Package.pdf</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">2026-06-12 • 4.5 MB</p>
                </div>
                <button className="text-blue-400 hover:text-blue-300">Retrieve</button>
              </div>
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold text-slate-300">Q2_ReadyScore_Matrix.xlsx</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">2026-06-08 • 1.2 MB</p>
                </div>
                <button className="text-blue-400 hover:text-blue-300">Retrieve</button>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
