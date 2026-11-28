"use client";

import { useState, useEffect, useRef } from "react";
import { 
  X, CheckCircle2, AlertTriangle, AlertCircle, Code, 
  Terminal, ShieldCheck, FileText, Calendar, Building, Sparkles,
  Clock, FileImage, UploadCloud, Activity, Check, Building2, Shield
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { submitEvidence, uploadEvidence } from "@/lib/api";
import api from "@/lib/api-client";

interface TaskDetailModalProps {
  task: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onNotification: (notif: { type: 'success' | 'error'; message: string } | null) => void;
}

function isPassVerdict(verdict: string | undefined): boolean {
  return verdict === "PASS" || verdict === "VERIFIED_PASS";
}

function getActionTypeBadge(type: string | undefined) {
  switch (type) {
    case "SYSTEM_CHANGE":
      return <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">System Change</span>;
    case "PROCEDURAL":
      return <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">Procedural</span>;
    case "REPORTING":
      return <span className="bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">Reporting</span>;
    default:
      return <span className="bg-slate-50 text-slate-600 border border-slate-200 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">{type || "N/A"}</span>;
  }
}

export function TaskDetailModal({ task, isOpen, onClose, onSuccess, onNotification }: TaskDetailModalProps) {
  // Unified submission states
  const [actionTaken, setActionTaken] = useState("");
  const [sqlQuery, setSqlQuery] = useState("");
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [visionResponse, setVisionResponse] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const dept = task.assigned_departments?.[0] || "Unassigned";

  // Extract AI proposal details
  const proposals = task.execution_proposals || [];
  const latestProposal = proposals[proposals.length - 1] || null;
  const aiReasoning = latestProposal?.proposal?.rationale || latestProposal?.reasoning || 
    (Array.isArray(latestProposal?.proposal?.manual_steps) ? latestProposal?.proposal?.manual_steps.join('\n') : latestProposal?.proposal?.manual_steps) || 
    "No automated action suggested. Please outline evidence manually.";
  const aiSqlRaw = latestProposal?.proposal?.proposed_sql;
  const aiSql = Array.isArray(aiSqlRaw) ? aiSqlRaw.join('\n') : (typeof aiSqlRaw === 'string' ? aiSqlRaw : (latestProposal?.sql_query || ""));
  const manualSteps = latestProposal?.proposal?.manual_steps || [];

  // Reset states when task changes
  useEffect(() => {
    if (task) {
      setActionTaken("");
      setSqlQuery("");
      setEvidenceFile(null);
      setVisionResponse(null);
    }
  }, [task]);

  const handleSubmitEvidence = async () => {
    const actionText = actionTaken.trim();
    if (!actionText) return;
    const currentTaskId = task.id;
    const currentSqlQuery = sqlQuery.trim();
    const currentEvidenceFile = evidenceFile;

    // Close the modal immediately
    onClose();

    // Reset local modal form inputs
    setActionTaken("");
    setSqlQuery("");
    setEvidenceFile(null);
    setVisionResponse(null);

    // Run the request in the background
    try {
      const res = await submitEvidence(
        currentTaskId,
        actionText,
        currentSqlQuery || undefined,
        currentEvidenceFile
      );
      
      if (currentEvidenceFile) {
        onNotification({
          type: res.verdict === 'VERIFIED_PASS' ? 'success' : 'error',
          message: `Vision Audit: ${res.verdict?.replace(/_/g, ' ') || 'Unknown'}. ${res.rationale || ''}`
        });
        setTimeout(() => onNotification(null), 8000);
      } else {
        onNotification({
          type: 'success',
          message: 'Evidence submitted successfully. Swarming consensus audit has been triggered!'
        });
        setTimeout(() => onNotification(null), 5000);
      }
      onSuccess();
    } catch (err) {
      console.error("Failed to submit evidence", err);
      onNotification({ type: 'error', message: 'Failed to submit evidence.' });
      setTimeout(() => onNotification(null), 5000);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING_ROUTING":
      case "PENDING_PROPOSAL":
        return <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase select-none">To Do</span>;
      case "PENDING_HUMAN_APPROVAL":
        return (
          <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            In Progress
          </span>
        );
      case "PENDING_VERIFICATION":
        return (
          <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
            In Review
          </span>
        );
      case "VERIFIED_PASS":
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase select-none">Done: PASS</span>;
      case "VERIFIED_FAIL":
        return <span className="bg-rose-50 text-rose-700 border border-rose-100 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase select-none">Done: FAIL</span>;
      case "VERIFICATION_ERROR":
        return <span className="bg-red-50 text-red-700 border border-red-100 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase select-none">Done: Error</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-full text-xs font-mono font-bold uppercase select-none">{status}</span>;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-4xl w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden p-0 gap-0 select-text">
        {/* Modal Header */}
        <DialogHeader className="p-4.5 border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between pr-12 shrink-0 select-none">
          <DialogTitle className="text-xs font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-500" /> Swarm Action Point Auditing & Verification
          </DialogTitle>
          <div className="flex items-center gap-3">
            {getStatusBadge(task.status)}
          </div>
        </DialogHeader>

        <div className="flex flex-col md:flex-row max-h-[75vh] overflow-hidden select-text">
          
          {/* LEFT COLUMN: Obligation Details & Swarm Outcomes (55% width) */}
          <div className="w-full md:w-[55%] border-r border-slate-100 p-5 overflow-y-auto space-y-5 scrollbar-thin select-text">
            
            {/* Obligation description block */}
            <div className="space-y-4">
              <div className="flex justify-between items-start gap-4 select-none">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block font-mono">Assigned Swap Lead</span>
                  <span className="text-[11px] font-bold text-slate-700">{dept}</span>
                </div>
                <div className="space-y-0.5 text-right">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block font-mono">Audit Due Date</span>
                  <span className="text-[11px] font-extrabold text-slate-700 font-mono">{task.due_date || "Immediate"}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-100 py-3 text-xs select-none">
                <div>
                  <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-400 block mb-1 font-mono">Clause Reference</span>
                  <span className="font-mono text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 text-[11px] font-medium inline-block">{task.clause_reference || "N/A"}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-400 block mb-1 font-mono">Action Type</span>
                  <div className="inline-block mt-0.5">{getActionTypeBadge(task.action_type)}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none font-mono">Requirement Obligation</h5>
                <p className="text-[11.5px] font-semibold text-slate-700 leading-relaxed bg-slate-50/55 p-3.5 rounded-lg border border-slate-200/60 select-text">
                  {task.requirement}
                </p>
              </div>

              <div className="space-y-1.5">
                <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none font-mono">Compliance Criteria</h5>
                <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50/55 p-3.5 rounded-lg border border-slate-200/60 select-text">
                  {task.verification_criteria || "No custom criteria defined for this obligation."}
                </p>
              </div>

              {task.evidence_type && (
                <div className="space-y-1.5">
                  <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none font-mono">Expected Evidence Type</h5>
                  <p className="text-[11px] text-slate-700 leading-relaxed bg-slate-50/50 p-3 rounded-lg border border-slate-200 select-text font-medium">
                    {task.evidence_type}
                  </p>
                </div>
              )}

              {task.success_metric && (
                <div className="space-y-1.5">
                  <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none font-mono">Success Metric</h5>
                  <p className="text-[11px] text-blue-900 leading-relaxed bg-blue-50/20 p-3 rounded-lg border border-blue-100/50 select-text font-semibold">
                    🎯 {task.success_metric}
                  </p>
                </div>
              )}
            </div>

            {/* Coordinator Justification */}
            {task.routing_reasoning && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5 shadow-3xs select-text">
                <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-450 flex items-center gap-1 select-none font-mono">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Coordinator routing justification
                </h5>
                <p className="text-[11px] text-slate-600 leading-relaxed font-semibold">
                  {task.routing_reasoning}
                </p>
              </div>
            )}

            {/* Swarm verifier verdict cards */}
            {(task.verification_result || task.status.startsWith("VERIFIED") || task.status === "PENDING_VERIFICATION") && (
              <div className="border-t border-slate-100 pt-4.5 space-y-3.5 select-text">
                <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 select-none font-mono">
                  <Shield className="w-3.5 h-3.5 text-blue-500" /> Auditor Consensus Outcomes
                </h5>
                
                <div className="space-y-2.5">
                  {/* Regulatory Auditor */}
                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1 hover:border-slate-300 transition-colors">
                    <div className="flex justify-between items-center select-none">
                      <span className="text-[10.5px] font-bold text-slate-700">Regulatory swarming audit</span>
                      <span className={`text-[8px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                        task.verification_result?.regulatory_verdict === 'VERIFIED_PASS'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {task.verification_result?.regulatory_verdict?.replace('VERIFIED_', '') || 'PENDING'}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 leading-relaxed select-text">
                      {task.verification_result?.regulatory_rationale || "Consensus verification is currently pending."}
                    </p>
                  </div>

                  {/* Operational Auditor */}
                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1 hover:border-slate-300 transition-colors">
                    <div className="flex justify-between items-center select-none">
                      <span className="text-[10.5px] font-bold text-slate-700">Operational swarm audit</span>
                      <span className={`text-[8px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                        task.verification_result?.operational_verdict === 'VERIFIED_PASS'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {task.verification_result?.operational_verdict?.replace('VERIFIED_', '') || 'PENDING'}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-500 leading-relaxed select-text">
                      {task.verification_result?.operational_rationale || "Consensus verification is currently pending."}
                    </p>
                  </div>

                  {/* Final Swarm Verdict */}
                  <div className="bg-blue-50/5 p-3.5 rounded-lg border border-blue-200/50 space-y-1.5 hover:border-blue-200 transition-colors">
                    <div className="flex justify-between items-center select-none">
                      <span className="text-[10.5px] font-bold text-blue-800">Final Swarm Verdict</span>
                      <span className={`text-[8px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                        task.verification_result?.final_verdict === 'VERIFIED_PASS' || task.status === 'VERIFIED_PASS'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-250'
                          : 'bg-rose-100 text-rose-800 border-rose-250'
                      }`}>
                        {(task.verification_result?.final_verdict || task.status)?.replace('VERIFIED_', '') || 'PENDING'}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-600 font-semibold leading-relaxed select-text">
                      {task.verification_result?.final_rationale || "Swarm consensus is currently waiting for operational logs."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* AI Suggested Proposal */}
            {latestProposal && task.status === "PENDING_HUMAN_APPROVAL" && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 shadow-3xs select-text">
                <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 border-b border-slate-100 pb-2 select-none font-mono">
                  <Terminal className="w-3.5 h-3.5 text-blue-600" /> AI Agent Proposal ({latestProposal.department} Agent)
                </h5>
                <div className="space-y-3">
                  <div className="text-xs text-slate-650 leading-relaxed">
                    <p className="font-semibold text-slate-700 mb-1">Execution Rationale:</p>
                    <p className="bg-slate-50 border border-slate-200/50 rounded-lg p-3 text-[11px] font-mono leading-relaxed text-slate-600 whitespace-pre-line">
                      {aiReasoning}
                    </p>
                  </div>
                  
                  {manualSteps && manualSteps.length > 0 && (
                    <div className="text-xs">
                      <p className="font-semibold text-slate-700 mb-1">Manual Procedures:</p>
                      <ul className="list-disc pl-5 space-y-1 text-slate-600 text-[11px]">
                        {Array.isArray(manualSteps) ? (
                          manualSteps.map((step: string, idx: number) => (
                            <li key={idx}>{step}</li>
                          ))
                        ) : (
                          <li>{manualSteps}</li>
                        )}
                      </ul>
                    </div>
                  )}

                  {aiSql && (
                    <div className="space-y-1.5 pt-1.5">
                      <div className="flex justify-between items-center">
                        <p className="text-[10px] font-bold text-slate-450 uppercase tracking-wider flex items-center gap-1 font-mono">
                          <Code className="w-3.5 h-3.5 text-slate-400" /> Proposed SQL Query
                        </p>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(aiSql);
                            alert("SQL query copied to clipboard!");
                          }}
                          className="text-[9px] text-blue-600 hover:text-blue-700 font-bold border border-blue-200 bg-blue-50/50 px-2 py-0.5 rounded cursor-pointer transition-colors"
                        >
                          Copy Query
                        </button>
                      </div>
                      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#0f172a] p-4 text-slate-100 font-mono text-[11px]">
                        <pre className="overflow-x-auto whitespace-pre-wrap text-left">
                          <code>{aiSql}</code>
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

          {/* RIGHT COLUMN: Evidence logs & submission forms (45% width) */}
          <div className="w-full md:w-[45%] p-5 overflow-y-auto space-y-5 bg-slate-50/30 border-l border-slate-100 scrollbar-thin select-text">
            
            {/* Timeline Evidence Logs */}
            <div className="space-y-2.5 select-text">
              <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 select-none font-mono">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Evidence Audit Trail
              </h5>
              
              {proposals.length > 0 ? (
                <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1 scrollbar-thin select-text">
                  {proposals.map((prop: any, pIdx: number) => (
                    <div key={pIdx} className="bg-white p-3 rounded-lg border border-slate-200 space-y-1 shadow-3xs">
                      <div className="flex justify-between items-center text-[9px] font-extrabold text-slate-400 select-none font-mono">
                        <span>[{prop.department || "Agent"}] Operator</span>
                        {prop.status && <span className="uppercase text-[8px] px-1 border rounded">{prop.status}</span>}
                      </div>
                      <p className="text-[10.5px] text-slate-600 leading-normal font-semibold select-text">{prop.action_taken}</p>
                      {prop.sql_query && (
                        <div className="relative rounded-lg overflow-hidden border border-slate-800 bg-[#0f172a] p-2 text-slate-100 font-mono text-[9px] mt-1.5 text-left">
                          <code>{prop.sql_query}</code>
                        </div>
                      )}
                      {prop.evidence_file_path && (
                        <div className="flex items-center gap-1 text-[8.5px] font-mono font-extrabold text-blue-600 mt-2 select-none">
                          <FileImage className="w-3.5 h-3.5 text-blue-500" />
                          <a href={`${api.defaults.baseURL}/${prop.evidence_file_path}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            Attachment Evidence
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[10.5px] text-slate-400 italic bg-white p-3.5 rounded-lg border border-slate-200 select-none">
                  No evidence has been logged yet for this obligation.
                </p>
              )}
            </div>

            {/* Evidence Submission Area (Visible ONLY in PENDING_HUMAN_APPROVAL) */}
            {task.status === "PENDING_HUMAN_APPROVAL" && (
              <div className="border-t border-slate-100 pt-4.5 space-y-4">
                <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 select-none font-mono">Submit Audit Proof</h5>
                
                <div className="space-y-4 bg-white p-4 rounded-xl border border-slate-200 shadow-3xs">
                  {/* Note / Action Taken input */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 font-mono flex items-center justify-between">
                      <span>Log Audit Actions / Notes <span className="text-rose-500">*</span></span>
                      <span className="text-[8px] text-slate-400 lowercase font-normal">required</span>
                    </label>
                    <textarea 
                      placeholder="Describe the actions taken to comply with this requirement..."
                      value={actionTaken}
                      onChange={(e) => setActionTaken(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-500 rounded-lg p-2.5 text-[10.5px] placeholder-slate-400 focus:outline-none transition-colors font-semibold text-slate-800 resize-none min-h-[75px]"
                    />
                  </div>

                  {/* Proposed SQL Query input */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 font-mono flex items-center justify-between">
                      <span>Executed SQL Query</span>
                      <span className="text-[8px] text-slate-400 lowercase font-normal">optional</span>
                    </label>
                    <textarea 
                      placeholder="SELECT * FROM table WHERE condition = true;"
                      value={sqlQuery}
                      onChange={(e) => setSqlQuery(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-500 rounded-lg p-2.5 text-[10.5px] placeholder-slate-400 focus:outline-none transition-colors font-mono text-slate-800 resize-none min-h-[55px]"
                    />
                  </div>

                  {/* Attachment input */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 font-mono flex items-center justify-between">
                      <span>Screenshot Attachment</span>
                      <span className="text-[8px] text-slate-400 lowercase font-normal">optional</span>
                    </label>
                    <div className="flex flex-col gap-2">
                      <input 
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          if (file) setEvidenceFile(file);
                        }}
                      />
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg py-2 px-3 flex items-center justify-center gap-2 text-[10.5px] font-bold text-slate-600 cursor-pointer shadow-3xs"
                      >
                        <FileImage className="w-4 h-4 text-slate-400" />
                        {evidenceFile ? evidenceFile.name : "Select evidence image"}
                      </button>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button 
                    disabled={uploadingEvidence || !actionTaken.trim()}
                    onClick={handleSubmitEvidence}
                    className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[9.5px] font-bold uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    {uploadingEvidence ? <Activity className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
                    {evidenceFile ? "Verify Visual & Text Proof" : "Submit & Verify Text Proof"}
                  </button>

                  {visionResponse && (
                    <div className="mt-2.5 p-3 rounded-lg border space-y-1 bg-slate-50 border-slate-200">
                      <div className="flex justify-between items-center select-none font-mono">
                        <span className="text-[9.5px] font-extrabold text-slate-705">Vision Agent Outcome</span>
                        <span className={`text-[7.5px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                          visionResponse.verdict === 'VERIFIED_PASS' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
                        }`}>
                          {visionResponse.verdict?.replace('VERIFIED_', '') || 'FAIL'}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed font-semibold select-text text-left font-sans">
                        {visionResponse.rationale || "No reasoning details returned by Vision agent."}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
}
