"use client";

import { useEffect, useState } from "react";
import { fetchAuditLogs, fetchCirculars } from "@/lib/api";
import { formatStatus } from "@/lib/format";
import type { AuditLog, Circular } from "@/lib/types";
import api from "@/lib/api-client";
import {
  History,
  Filter,
  Download,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Eye,
  Pencil,
  Network,
  ShieldCheck,
  ShieldAlert,
  Search,
  Activity,
  FileText,
  Clock,
  ExternalLink,
  ChevronRight,
  Sparkles,
  ArrowRight
} from "lucide-react";
import Link from "next/link";

export default function AuditTrail() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [selectedCircularId, setSelectedCircularId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"circular-report" | "activity-logs">("circular-report");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actorFilter, setActorFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [logsData, circularsData] = await Promise.all([
          fetchAuditLogs(),
          fetchCirculars()
        ]);
        setLogs(logsData);
        setCirculars(circularsData);
        
        if (circularsData && circularsData.length > 0) {
          setSelectedCircularId(circularsData[0].circular_id);
        }
      } catch (err) {
        console.error("Failed to load audit data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const selectedCircular = circulars.find(c => c.circular_id === selectedCircularId);

  const getSubtitle = (log: AuditLog) => {
    const actionLower = log.action.toLowerCase();
    if (actionLower.includes("deleted")) {
      return null;
    }
    if (log.action.includes(":")) {
      const parts = log.action.split(":");
      const suffix = parts.slice(1).join(":").trim();
      
      const words = suffix.split(" ");
      if (words.length >= 2 && words[0] === words[1]) {
        return words[0];
      }
      
      const halfLen = Math.floor(words.length / 2);
      if (words.length > 1 && words.length % 2 === 0 && words.slice(0, halfLen).join(" ") === words.slice(halfLen).join(" ")) {
        return words.slice(0, halfLen).join(" ");
      }
      return suffix;
    }
    return null;
  };

  const downloadPDFReport = async () => {
    if (!selectedCircularId) return;
    try {
      const response = await api.get(`/api/circulars/${selectedCircularId}/export-pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const safeTitle = selectedCircular?.ref_num?.replace(/[\/\s]/g, '_') || 'compliance_report';
      link.setAttribute('download', `compliance_report_${safeTitle}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download PDF report", err);
    }
  };

  const viewOriginalPDF = async () => {
    if (!selectedCircularId) return;
    try {
      const response = await api.get(`/api/circulars/${selectedCircularId}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      console.error("Failed to open original PDF", err);
    }
  };

  const exportLogsToJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "ragnarok_audit_logs.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getIconProps = (action: string, finalVerdict?: string) => {
    const actionLower = action.toLowerCase();
    
    if (actionLower.includes("upload") || actionLower.includes("ingest")) {
      return {
        icon: UploadCloud,
        colorClass: "border-blue-100 text-blue-600 bg-blue-50",
        dotColorClass: "bg-blue-550"
      };
    } else if (actionLower.includes("delete")) {
      return {
        icon: CheckCircle2,
        colorClass: "border-emerald-100 text-emerald-750 bg-emerald-50",
        dotColorClass: "bg-emerald-550"
      };
    } else if (actionLower.includes("evidence added")) {
      return {
        icon: Eye,
        colorClass: "border-cyan-100 text-cyan-700 bg-cyan-50",
        dotColorClass: "bg-cyan-550"
      };
    } else if (actionLower.includes("created map card") || actionLower.includes("manually created") || actionLower.includes("updated obligation fields") || actionLower.includes("updated")) {
      return {
        icon: Pencil,
        colorClass: "border-amber-100 text-amber-705 bg-amber-50",
        dotColorClass: "bg-amber-550"
      };
    } else if (actionLower.includes("routed")) {
      return {
        icon: Network,
        colorClass: "border-purple-100 text-purple-700 bg-purple-50",
        dotColorClass: "bg-purple-550"
      };
    } else if (actionLower.includes("completed verification")) {
      if (finalVerdict === "VERIFIED_PASS") {
        return {
          icon: ShieldCheck,
          colorClass: "border-emerald-100 text-emerald-750 bg-emerald-50",
          dotColorClass: "bg-emerald-550"
        };
      } else {
        return {
          icon: ShieldAlert,
          colorClass: "border-rose-100 text-rose-700 bg-rose-50",
          dotColorClass: "bg-rose-550"
        };
      }
    }
    
    return {
      icon: Activity,
      colorClass: "border-slate-200 text-slate-650 bg-slate-50",
      dotColorClass: "bg-slate-550"
    };
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.actor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.target_type.toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesActor = 
      actorFilter === "ALL" || 
      (actorFilter === "SYSTEM" && (log.actor.includes("System") || log.actor.includes("AI") || log.actor.includes("Planner"))) ||
      (actorFilter === "HUMAN" && !log.actor.includes("System") && !log.actor.includes("AI") && !log.actor.includes("Planner"));
      
    const matchesType =
      typeFilter === "ALL" ||
      log.target_type.toUpperCase() === typeFilter;

    return matchesSearch && matchesActor && matchesType;
  });

  const uniqueTypes = Array.from(new Set(logs.map(l => l.target_type.toUpperCase())));

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen">
        <div className="flex flex-col items-center">
          <Activity className="w-8 h-8 animate-spin text-blue-600" />
          <p className="mt-4 text-slate-500 text-sm font-semibold font-mono uppercase tracking-wider">
            Loading compliance logs...
          </p>
        </div>
      </div>
    );
  }

  const totalMAPs = selectedCircular?.maps?.length || 0;
  const passedMAPs = selectedCircular?.maps?.filter(m => m.status === 'VERIFIED_PASS').length || 0;
  const failedMAPs = selectedCircular?.maps?.filter(m => m.status === 'VERIFIED_FAIL').length || 0;
  const pendingMAPs = selectedCircular?.maps?.filter(m => !m.status.includes('VERIFIED')).length || 0;
  const passRate = totalMAPs > 0 ? Math.round((passedMAPs / totalMAPs) * 100) : 0;

  return (
    <div className="flex-1 bg-slate-50 text-slate-800 flex flex-col h-screen overflow-hidden print:bg-white print:text-slate-900 print:h-auto print:overflow-visible print:p-0">
      
      {/* Header Panel */}
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center z-20 shrink-0 sticky top-0 print:hidden">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2.5 tracking-tight">
            <History className="w-5 h-5 text-blue-600" /> Compliance Audit Trail
          </h2>
          <p className="text-[10px] text-slate-400 font-medium">Browse regulatory reports or view chronological system activity logs</p>
        </div>
        <div className="flex items-center bg-slate-100 p-1 rounded-xl shrink-0 select-none">
          <button
            onClick={() => setActiveTab("circular-report")}
            className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
              activeTab === "circular-report" 
                ? "bg-white text-slate-800 shadow-sm" 
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Circular Reports
          </button>
          <button
            onClick={() => setActiveTab("activity-logs")}
            className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
              activeTab === "activity-logs" 
                ? "bg-white text-slate-800 shadow-sm" 
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Activity Logs
          </button>
        </div>
      </header>

      {/* Main Fluid Full-Width Container */}
      <div className="flex-1 overflow-auto p-8 w-full flex flex-col gap-6 print:p-0 print:overflow-visible print:h-auto print:gap-4">
        
        {/* TAB 1: CIRCULAR COMPLIANCE REPORT */}
        {activeTab === "circular-report" && (
          <>
            {/* Consolidated Toolbar Ribbon */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row gap-4 items-center justify-between print:hidden">
              <div className="flex items-center gap-2 w-full lg:w-auto">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 select-none">Circular:</span>
                <select
                  value={selectedCircularId}
                  onChange={(e) => setSelectedCircularId(e.target.value)}
                  className="bg-slate-50 text-slate-800 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-500 font-semibold cursor-pointer max-w-xs truncate"
                >
                  <option value="">-- Choose a circular --</option>
                  {circulars.map(c => (
                    <option key={c.circular_id} value={c.circular_id}>
                      {c.ref_num}
                    </option>
                  ))}
                </select>
                {selectedCircular?.url && (
                  <a
                    href={selectedCircular.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-blue-600 p-1 rounded hover:bg-slate-50 transition-colors"
                    title="Source Authority URL"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {selectedCircular && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-semibold text-slate-500 select-none">
                  <div>
                    <span className="text-slate-400 uppercase font-bold text-[9px] tracking-wider mr-1">Obligations:</span>
                    <span className="text-slate-800 font-bold font-mono">{totalMAPs}</span>
                  </div>
                  <div className="hidden sm:block w-[1px] h-3.5 bg-slate-200" />
                  <div>
                    <span className="text-slate-400 uppercase font-bold text-[9px] tracking-wider mr-1">Pass Rate:</span>
                    <span className={`font-mono font-bold ${passRate === 100 ? "text-emerald-600" : "text-amber-600"}`}>{passRate}%</span>
                  </div>
                  <div className="hidden sm:block w-[1px] h-3.5 bg-slate-200" />
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 uppercase font-bold text-[9px] tracking-wider mr-1">Status:</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      failedMAPs > 0 ? "bg-rose-500" : (pendingMAPs > 0 ? "bg-amber-500" : "bg-emerald-500")
                    }`} />
                    <span className="text-slate-800 uppercase font-bold text-[9px]">
                      {failedMAPs > 0 ? "Non-Compliant" : (pendingMAPs > 0 ? "In Progress" : "Compliant")}
                    </span>
                  </div>
                  <div className="hidden sm:block w-[1px] h-3.5 bg-slate-200" />
                  <div>
                    <span className="text-slate-400 uppercase font-bold text-[9px] tracking-wider mr-1">Seal:</span>
                    <span className="font-mono text-[9px] bg-slate-100 text-slate-600 border border-slate-200 px-1 rounded">{selectedCircular.circular_id}-SECURE</span>
                  </div>
                </div>
              )}

              {selectedCircular && (
                <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
                  <button
                    onClick={viewOriginalPDF}
                    className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[9px] font-bold uppercase tracking-wider text-slate-700 transition-colors shadow-sm cursor-pointer select-none"
                  >
                    Original PDF
                  </button>
                  <button
                    onClick={downloadPDFReport}
                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 border border-blue-500/20 rounded-lg text-[9px] font-bold uppercase tracking-wider text-white transition-colors shadow-sm cursor-pointer select-none"
                  >
                    Export PDF
                  </button>
                </div>
              )}
            </div>

            {selectedCircular ? (
              <div className="space-y-6 print:space-y-4">
                {/* Print Banner */}
                <div className="hidden print:block border-b border-slate-200 pb-4 mb-4">
                  <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">RAGnarok Sentinel</p>
                  <h1 className="text-2xl font-black text-slate-900 mt-1 uppercase tracking-tight">Regulatory Compliance Audit Report</h1>
                  <p className="text-xs text-slate-500 italic mt-0.5">Automated Compliance Verification, Swarm Consensus, and CCO Verdict Resolution</p>
                </div>

                {/* High Density Table replacing massive nested cards */}
                <div className="space-y-4 print:break-inside-auto">
                  <div className="flex items-center gap-2 pt-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-slate-900">
                      Extracted Action Points (MAPs) Overview
                    </h3>
                  </div>

                  <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden print:border-slate-300 print:shadow-none">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50 border-b border-slate-200 text-[9.5px] font-bold uppercase tracking-wider text-slate-400 select-none">
                            <th className="py-3 px-5">MAP #</th>
                            <th className="py-3 px-5">Requirement Obligation</th>
                            <th className="py-3 px-5">Assigned Department</th>
                            <th className="py-3 px-5 text-center">Swarm Consensus</th>
                            <th className="py-3 px-5 text-center">Final Status</th>
                            <th className="py-3 px-5 text-right print:hidden">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {selectedCircular.maps && selectedCircular.maps.length > 0 ? (
                            selectedCircular.maps.map((mapItem, idx) => {
                              const isPass = mapItem.status === 'VERIFIED_PASS';
                              const isFail = mapItem.status === 'VERIFIED_FAIL';
                              
                              const regVerdict = mapItem.verification_result?.regulatory_verdict?.replace('VERIFIED_', '') || 'PENDING';
                              const opVerdict = mapItem.verification_result?.operational_verdict?.replace('VERIFIED_', '') || 'PENDING';

                              return (
                                <tr key={mapItem.id} className="hover:bg-slate-50/25 transition-colors">
                                  <td className="py-4 px-5 font-mono font-bold text-slate-400">
                                    #{idx + 1}
                                  </td>
                                  <td className="py-4 px-5 font-medium text-slate-700 max-w-md">
                                    <p className="line-clamp-2" title={mapItem.requirement}>
                                      {mapItem.requirement}
                                    </p>
                                  </td>
                                  <td className="py-4 px-5">
                                    <span className="inline-flex px-1.5 py-0.2 rounded text-[8px] font-mono font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                      {Array.isArray(mapItem.assigned_departments) 
                                        ? mapItem.assigned_departments.join(", ") 
                                        : String(mapItem.assigned_departments || mapItem.original_department || "N/A")}
                                    </span>
                                  </td>
                                  <td className="py-4 px-5">
                                    <div className="flex items-center justify-center gap-1 text-[8px] font-mono font-bold">
                                      <span className={`px-1 py-0.2 rounded border ${
                                        regVerdict === 'PASS' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                        regVerdict === 'FAIL' ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-50 text-slate-400 border-slate-200'
                                      }`}>
                                        REG: {regVerdict}
                                      </span>
                                      <span className={`px-1 py-0.2 rounded border ${
                                        opVerdict === 'PASS' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                        opVerdict === 'FAIL' ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-50 text-slate-400 border-slate-200'
                                      }`}>
                                        OP: {opVerdict}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-4 px-5 text-center">
                                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[8.5px] font-mono font-bold border uppercase ${
                                      isPass ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                      isFail ? 'bg-rose-50 text-rose-700 border-rose-100' :
                                      'bg-amber-50 text-amber-700 border-amber-100'
                                    }`}>
                                      {formatStatus(mapItem.status)}
                                    </span>
                                  </td>
                                  <td className="py-4 px-5 text-right print:hidden select-none">
                                    <Link 
                                      href={`/library?selectDoc=${selectedCircular.circular_id}&selectMap=${mapItem.id}`}
                                      className="inline-flex items-center gap-0.5 text-blue-600 hover:text-blue-700 text-[10px] font-bold uppercase tracking-wider"
                                    >
                                      Verify <ArrowRight className="w-2.5 h-2.5" />
                                    </Link>
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-400 italic">
                                No obligations found for this circular in database.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Print Sign-off block */}
                <div className="hidden print:block pt-16 break-inside-avoid">
                  <div className="grid grid-cols-2 gap-12 text-xs">
                    <div className="space-y-8">
                      <p className="text-slate-500">Prepared and Audited By: <b>RAGnarok Compliance Swarm</b></p>
                      <div className="border-b border-slate-400 w-48 h-5" />
                      <p className="text-slate-700">Audit Timestamp: {datetimeString()}</p>
                    </div>
                    <div className="space-y-8">
                      <p className="text-slate-700">Reviewed and Authorized By: <b>Chief Compliance Officer</b></p>
                      <div className="border-b border-slate-400 w-48 h-5" />
                      <p className="text-slate-500">Authorized Signature & Seal</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-sm select-none">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="font-semibold text-slate-500">No circular selected</p>
                <p className="text-xs text-slate-400 mt-1">Please select an ingested circular from the registry above.</p>
              </div>
            )}
          </>
        )}

        {/* TAB 2: SYSTEM ACTIVITY LOGS (TIMELINE) */}
        {activeTab === "activity-logs" && (
          <>
            {/* Toolbar search & filters */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-center print:hidden select-none">
              <div className="relative max-w-md w-full">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input 
                  type="text"
                  placeholder="Search logs by action, actor, or target..."
                  className="w-full bg-white border border-slate-200/80 hover:border-slate-300 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500/80 transition-colors shadow-sm font-medium"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                <div className="relative">
                  <button 
                    onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-700 transition-colors shadow-sm cursor-pointer"
                  >
                    <Filter className="w-3.5 h-3.5 text-slate-500" /> Filter
                  </button>
                  
                  {showFilterDropdown && (
                    <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-30">
                      <h4 className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-3">Filter Logs</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Actor Type</label>
                          <select 
                            value={actorFilter}
                            onChange={(e) => setActorFilter(e.target.value)}
                            className="w-full bg-slate-50 text-slate-700 border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                          >
                            <option value="ALL">All Actors</option>
                            <option value="HUMAN">Human Operators</option>
                            <option value="SYSTEM">AI & System Agents</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Target Type</label>
                          <select 
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            className="w-full bg-slate-50 text-slate-700 border border-slate-200 rounded-lg p-1.5 text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                          >
                            <option value="ALL">All Types</option>
                            {uniqueTypes.map(t => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                        <button 
                          onClick={() => { setActorFilter("ALL"); setTypeFilter("ALL"); setSearchQuery(""); }}
                          className="w-full text-center text-[10px] text-blue-600 hover:text-blue-700 font-bold pt-1 cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <button 
                  onClick={exportLogsToJSON}
                  className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-700 transition-colors shadow-sm cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" /> Export JSON
                </button>
              </div>
            </div>

            {/* Timeline container */}
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm flex flex-col flex-1 print:border-none print:bg-white print:shadow-none print:h-auto print:overflow-visible print:p-0">
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 print:bg-white print:border-slate-200 print:px-0 print:py-2 select-none">
                <h3 className="text-xs font-bold text-slate-700 flex items-center gap-2 print:text-slate-900">
                  <Clock className="w-4 h-4 text-slate-500" /> Activity Timeline
                </h3>
                <span className="text-xs text-slate-500 font-semibold print:text-slate-600">
                  {filteredLogs.length} entries
                </span>
              </div>

              <div className="p-6 overflow-y-auto flex-1 relative bg-transparent print:p-0 print:overflow-visible print:h-auto">
                {filteredLogs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-slate-400 select-none">
                    <AlertCircle className="w-12 h-12 text-slate-300 mb-3" />
                    <p className="font-semibold text-slate-500">No audit logs found</p>
                    <p className="text-xs text-slate-400 mt-1">Try resetting filters or trigger the RAG pipeline steps.</p>
                  </div>
                ) : (
                  <div className="relative">
                    {/* Vertical connecting line */}
                    <div className="absolute left-[19px] top-6 bottom-6 w-[2px] bg-slate-100 print:bg-slate-200" />

                    <div className="space-y-0">
                      {filteredLogs.map((log) => {
                        const finalVerdict = log.details?.final_verdict;
                        const { icon: Icon, colorClass, dotColorClass } = getIconProps(log.action, finalVerdict);
                        const subtitle = getSubtitle(log);
                        
                        return (
                          <div key={log.id} className="relative flex gap-6 items-start border-b border-slate-100 pb-5 mb-5 last:border-b-0 last:pb-0 last:mb-0 print:border-slate-200 print:pb-4 print:mb-4">
                            {/* Timeline Icon */}
                            <div className={`relative z-10 w-9 h-9 rounded-full border flex items-center justify-center shrink-0 shadow-sm print:shadow-none ${colorClass}`}>
                              <Icon className="w-4 h-4" />
                            </div>

                            {/* Details text block */}
                            <div className="flex-1 min-w-0 pr-4">
                              <div className="flex justify-between items-start gap-4">
                                <div className="min-w-0">
                                  {/* Actor + Action */}
                                  <div className="text-xs text-slate-650 leading-relaxed font-sans print:text-slate-800">
                                    <span className="font-bold text-slate-900 mr-1.5 print:text-slate-950">{log.actor}</span>
                                    <span>{log.action}</span>
                                  </div>
                                  
                                  {/* Subtitle */}
                                  {subtitle && (
                                    <div className="text-xs font-bold text-slate-850 mt-1 font-sans print:text-slate-900">
                                      {subtitle}
                                    </div>
                                  )}
                                </div>
                                
                                {/* Timestamp & indicator dot */}
                                <div className="text-[9.5px] text-slate-500 font-mono flex flex-col items-end shrink-0 gap-1.5 select-none print:text-slate-600">
                                  <span>{log.timestamp}</span>
                                  <div className={`w-2 h-2 rounded-full print:border print:border-slate-300 ${dotColorClass}`} />
                                </div>
                              </div>

                              {/* Compact inline detail badges instead of block JSON cards */}
                              {log.details && Object.keys(log.details).length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-2.5 select-none">
                                  {Object.entries(log.details).map(([key, value]) => {
                                    if (!value) return null;
                                    
                                    if (key === "assigned_departments" && Array.isArray(value)) {
                                      return (
                                        <span key={key} className="bg-slate-100 border border-slate-200 text-slate-600 text-[9px] px-1.5 py-0.2 rounded font-mono font-medium flex items-center print:bg-slate-50">
                                          <span className="text-slate-500 font-bold uppercase text-[8px] mr-1">Depts:</span>
                                          <span className="text-slate-700 font-semibold">{value.join(", ")}</span>
                                        </span>
                                      );
                                    }

                                    if (key === "final_verdict" || key === "regulatory_verdict" || key === "operational_verdict") {
                                      const isPass = String(value).includes("PASS");
                                      return (
                                        <span 
                                          key={key} 
                                          className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-medium border ${
                                            isPass 
                                              ? "bg-emerald-50 border-emerald-100 text-emerald-700" 
                                              : "bg-rose-50 border-rose-100 text-rose-700"
                                          }`}
                                        >
                                          <span className="text-slate-500 font-bold uppercase text-[8px] mr-1">
                                            {key.replace("_verdict", "")}:
                                          </span>
                                          <span className="font-semibold">{String(value).replace(/_/g, ' ')}</span>
                                        </span>
                                      );
                                    }

                                    return (
                                      <span key={key} className="bg-slate-100 border border-slate-200 text-slate-600 text-[9px] px-1.5 py-0.2 rounded font-mono font-medium flex items-center print:bg-slate-50">
                                        <span className="text-slate-500 font-bold uppercase text-[8px] mr-1">{key.replace(/_/g, ' ')}:</span>
                                        <span className="text-slate-700 font-semibold">{String(value)}</span>
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function datetimeString() {
  return new Date().toLocaleString();
}
