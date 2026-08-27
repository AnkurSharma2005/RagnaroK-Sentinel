"use client";

import { useState } from "react";
import { Settings, Cpu, HardDrive, Bell, CheckCircle2, ShieldAlert, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function SettingsPage() {
  const [model, setModel] = useState("gemini-3.5-flash");
  const [apiBase, setApiBase] = useState("http://localhost:8000/api");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`${apiBase}/stats`, { method: "GET" });
      if (res.ok) {
        setTestResult({ status: "success", msg: "Connection successful. FastAPI backend is online." });
      } else {
        setTestResult({ status: "error", msg: `Server responded with status code ${res.status}.` });
      }
    } catch (err: any) {
      setTestResult({ status: "error", msg: "Failed to connect. Ensure your backend server is active at the specified port." });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-blue-500" /> System Configurations & Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">Manage model selections, backend endpoints, and general security settings.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Core settings */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* AI Settings */}
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-400" /> Compliance LLM Engine
            </h3>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400 uppercase">Primary Analysis Model</label>
                <select 
                  value={model} 
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-[#080f1e] border border-[#1b294a] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="gemini-3.5-flash">Gemini 3.5 Flash (Medium) [Selected]</option>
                  <option value="gemini-3.5-pro">Gemini 3.5 Pro (Heavy)</option>
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash (Fast)</option>
                </select>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Models evaluate policy requirements and suggest Management Action Plans (MAPs). Pro modes provide heavier cross-correlation but higher token usage.
              </p>
            </div>
          </div>

          {/* Backend Connections */}
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-blue-400" /> Pipeline Database & Endpoints
            </h3>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400 uppercase">FastAPI Backend URL</label>
                <input 
                  type="text" 
                  value={apiBase} 
                  onChange={(e) => setApiBase(e.target.value)}
                  className="w-full bg-[#080f1e] border border-[#1b294a] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={testConnection}
                  disabled={testing}
                  className="px-4 py-2 bg-[#0d2246] border border-blue-500/30 text-blue-400 hover:text-white rounded-lg text-xs font-semibold transition-all hover:scale-[1.02] flex items-center gap-2 disabled:opacity-50"
                >
                  {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                  Test Server Connectivity
                </button>
              </div>

              <AnimatePresence>
                {testResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`p-3.5 rounded-lg border text-xs font-medium flex items-start gap-2.5 ${
                      testResult.status === "success"
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                        : "bg-red-500/10 border-red-500/20 text-red-400"
                    }`}
                  >
                    {testResult.status === "success" ? <CheckCircle2 className="w-4.5 h-4.5 shrink-0" /> : <ShieldAlert className="w-4.5 h-4.5 shrink-0" />}
                    <span>{testResult.msg}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

        </div>

        {/* Info card column */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-400" /> Notifications Settings
          </h3>

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#1b294a]/30">
              <span className="text-slate-400 font-semibold uppercase">Email alerts on failure</span>
              <span className="text-emerald-500 font-bold">Enabled</span>
            </div>
            <div className="flex items-center justify-between pb-3 border-b border-[#1b294a]/30">
              <span className="text-slate-400 font-semibold uppercase">Slack channel status alerts</span>
              <span className="text-slate-500 font-semibold">Disabled</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
