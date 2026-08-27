"use client";

import { useState } from "react";
import { submitEvidence } from "@/lib/api";
import { FolderOpen, Send, CheckCircle2, ShieldAlert, FileCode, Layers, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function EvidencePage() {
  const [mapId, setMapId] = useState("1");
  const [dept, setDept] = useState("IT Security");
  const [sql, setSql] = useState("SELECT * FROM mfa_policies WHERE status = 'active';");
  const [action, setAction] = useState("Applied MFA requirement configs across user access gateways.");
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState("");
  const [status, setStatus] = useState<"success" | "error" | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResultMsg("");
    setStatus(null);

    try {
      await submitEvidence(parseInt(mapId), {
        department: dept,
        sql_query: sql,
        action_taken: action
      });
      setStatus("success");
      setResultMsg("Evidence submitted successfully. Target MAP status has transitioned to PENDING_VERIFICATION.");
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setResultMsg("Failed to submit evidence. Please ensure the backend server is online and MAP ID is valid.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <FolderOpen className="w-6 h-6 text-blue-500" /> Evidence Management Workspace
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">Submit and verify audit logs, system evidence, and query results matching action points.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Form area */}
        <div className="lg:col-span-2 bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 space-y-6">
          <h3 className="text-sm font-semibold text-white">Upload New Evidence / Attestation</h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* MAP ID */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase">Target MAP ID</label>
                <input
                  type="number"
                  required
                  value={mapId}
                  onChange={(e) => setMapId(e.target.value)}
                  className="w-full bg-[#080f1e] border border-[#1b294a] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Department */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase">Submitting Department</label>
                <select
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  className="w-full bg-[#080f1e] border border-[#1b294a] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="IT Security">IT Security</option>
                  <option value="Risk Management">Risk Management</option>
                  <option value="Operations">Operations</option>
                  <option value="Compliance">Compliance</option>
                </select>
              </div>
            </div>

            {/* Action Taken Description */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase">Action Taken / Execution Reasoning</label>
              <textarea
                required
                rows={3}
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="Explain what compliance steps were executed..."
                className="w-full bg-[#080f1e] border border-[#1b294a] rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 placeholder-slate-600"
              />
            </div>

            {/* SQL Query / Evidence Script */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase flex items-center gap-1.5">
                <FileCode className="w-4 h-4 text-blue-400" /> Evidence Verification Query (SQL / Script)
              </label>
              <textarea
                rows={4}
                value={sql}
                onChange={(e) => setSql(e.target.value)}
                placeholder="Enter SQL verification query or config script..."
                className="w-full bg-[#080f1e] border border-[#1b294a] rounded-lg px-3.5 py-2 font-mono text-xs text-emerald-400 focus:outline-none focus:border-blue-500 placeholder-slate-700"
              />
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold tracking-wider uppercase transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4.5 h-4.5" />
              {submitting ? "Submitting Evidence..." : "Submit to Verification Engine"}
            </button>
          </form>

          {/* Toast / Message */}
          <AnimatePresence>
            {status && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`p-4 rounded-lg border text-xs font-medium flex items-start gap-2.5 ${
                  status === "success" 
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                    : "bg-red-500/10 border-red-500/20 text-red-400"
                }`}
              >
                {status === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <ShieldAlert className="w-4 h-4 shrink-0" />}
                <span>{resultMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Verification Engine specs */}
        <div className="space-y-6">
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6">
            <h3 className="text-md font-bold text-white mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-400" /> Evidence Pipeline
            </h3>

            <div className="space-y-4.5 text-xs text-slate-400 leading-relaxed">
              <p>
                When evidence is submitted, RagnaroK Sentinel invokes the designated database connections to evaluate the truth of the SQL query.
              </p>
              <div className="bg-[#080f1e] p-3 rounded-lg border border-[#1b294a] font-mono text-[10px] text-blue-400">
                AI Agent validation: RUNNING
              </div>
              <p>
                Approved statements are signed into the immutable ledger and mapped to active audit checkpoints.
              </p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
