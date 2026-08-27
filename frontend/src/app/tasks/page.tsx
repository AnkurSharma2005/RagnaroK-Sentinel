"use client";

import { useEffect, useState } from "react";
import { fetchCirculars, submitEvidence } from "@/lib/api";
import { Inbox, CheckCircle, Activity, Code } from "lucide-react";

export default function TaskInbox() {
  const [circulars, setCirculars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<number | null>(null);

  // Form states keyed by map id
  const [evidenceForms, setEvidenceForms] = useState<Record<number, { action_taken: string, sql_query: string }>>({});

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const data = await fetchCirculars();
      setCirculars(data);
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setLoading(false);
    }
  }

  const handleEvidenceChange = (mapId: number, field: string, value: string) => {
    setEvidenceForms(prev => ({
      ...prev,
      [mapId]: {
        ...prev[mapId] || { action_taken: "", sql_query: "" },
        [field]: value
      }
    }));
  };

  const handleSubmit = async (mapId: number) => {
    setSubmitting(mapId);
    try {
      const payload = evidenceForms[mapId] || { action_taken: "Manual evidence submitted", sql_query: "" };
      await submitEvidence(mapId, payload);
      // Reload data to reflect status change
      await loadData();
    } catch (err) {
      console.error("Submission failed", err);
      alert("Failed to submit evidence");
    } finally {
      setSubmitting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Activity className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Filter down to only MAPs that are PENDING_HUMAN_APPROVAL
  const pendingTasks = circulars.flatMap(c => 
    (c.maps || [])
      .filter((m: any) => m.status === 'PENDING_HUMAN_APPROVAL')
      .map((m: any) => ({ ...m, circular_ref: c.ref_num }))
  );

  return (
    <div className="flex-1 overflow-auto bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center z-10 sticky top-0">
        <div className="flex items-center gap-3">
          <Inbox className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-semibold text-slate-800">Task Inbox</h2>
        </div>
      </header>

      <div className="p-8 max-w-4xl mx-auto w-full space-y-8">
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h3 className="text-lg font-medium text-slate-900 mb-2">Human-in-the-Loop Execution</h3>
          <p className="text-slate-600 text-sm">
            Review the AI-proposed execution plans below. You can override the SQL queries or simply provide text evidence of the manual actions you took to satisfy the regulatory requirement. Submitting evidence will send the task to the LLM-as-a-Judge jury for final verification.
          </p>
        </div>

        {pendingTasks.length === 0 ? (
          <div className="text-center py-12 text-slate-500 bg-white border border-slate-200 rounded-lg">
            <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <p className="text-lg font-medium">You're all caught up!</p>
            <p className="text-sm">No tasks currently require human approval.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {pendingTasks.map((task) => {
              const aiProposals = task.execution_proposals || [];
              const latestProposal = aiProposals.length > 0 ? aiProposals[aiProposals.length - 1] : null;
              
              const aiReasoning = latestProposal?.proposal?.rationale || latestProposal?.reasoning || (Array.isArray(latestProposal?.proposal?.manual_steps) ? latestProposal?.proposal?.manual_steps.join('\n') : latestProposal?.proposal?.manual_steps) || "No automated action suggested. Please provide manual execution evidence.";
              const aiSqlRaw = latestProposal?.proposal?.proposed_sql;
              const aiSql = Array.isArray(aiSqlRaw) ? aiSqlRaw.join('\n') : (typeof aiSqlRaw === 'string' ? aiSqlRaw : (latestProposal?.sql_query || ""));
              
              return (
                <div key={task.id} className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{task.circular_ref}</p>
                    <h4 className="text-lg font-medium text-slate-900">{task.requirement}</h4>
                  </div>
                  
                  <div className="p-6 space-y-6">
                    {/* AI Proposal Section */}
                    {latestProposal && (
                      <div className="bg-blue-50/50 p-4 rounded-md border border-blue-100">
                        <p className="text-xs font-bold text-blue-600 uppercase mb-2">AI Suggested Action ({latestProposal.department})</p>
                        <p className="text-sm text-slate-700 mb-3">{aiReasoning}</p>
                        {aiSql && (
                          <div className="relative">
                            <Code className="w-4 h-4 text-slate-400 absolute top-3 left-3" />
                            <pre className="bg-slate-900 text-slate-100 p-3 pl-10 rounded text-xs overflow-x-auto">
                              <code>{aiSql}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Human Evidence Form */}
                    <div className="space-y-4">
                      <p className="text-sm font-semibold text-slate-800 border-b pb-2">Provide Execution Evidence</p>
                      
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">SQL Query Executed (Optional)</label>
                        <textarea 
                          className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                          rows={3}
                          placeholder="e.g. UPDATE loans SET status = 'paused' WHERE ..."
                          value={evidenceForms[task.id]?.sql_query || ""}
                          onChange={(e) => handleEvidenceChange(task.id, "sql_query", e.target.value)}
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Actions Taken / Verification Notes (Required)</label>
                        <textarea 
                          className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          rows={3}
                          placeholder="Describe the steps you took to satisfy this requirement..."
                          value={evidenceForms[task.id]?.action_taken || ""}
                          onChange={(e) => handleEvidenceChange(task.id, "action_taken", e.target.value)}
                        />
                      </div>
                      
                      <div className="flex justify-end pt-2">
                        <button 
                          onClick={() => handleSubmit(task.id)}
                          disabled={submitting === task.id || !(evidenceForms[task.id]?.action_taken)}
                          className={`px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 transition-colors ${
                            submitting === task.id || !(evidenceForms[task.id]?.action_taken)
                              ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                              : "bg-blue-600 text-white hover:bg-blue-700"
                          }`}
                        >
                          {submitting === task.id ? (
                            <><Activity className="w-4 h-4 animate-spin" /> Submitting...</>
                          ) : (
                            <><CheckCircle className="w-4 h-4" /> Submit for Verification</>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
