"use client";

import React, { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { fetchStats, fetchCirculars, uploadDocument, uploadEvidence, submitEvidence } from '@/lib/api';
import { formatRefNum, formatDate, formatStatus } from '@/lib/format';
import api from '@/lib/api-client';
import { 
  FileText, 
  AlertTriangle, 
  Eye, 
  RefreshCw,
  Filter,
  FilePlus,
  Shield,
  Search,
  UploadCloud,
  X,
  Building2,
  Activity,
  Download,
  CheckCircle,
  FileImage,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  Check,
  Plus,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function ComplianceLibraryContent() {
  const [stats, setStats] = useState<any>(null);
  const [circulars, setCirculars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSource, setSelectedSource] = useState("ALL");
  const [selectedVerdict, setSelectedVerdict] = useState("ALL");

  // Selected Circular State
  const [selectedCircularId, setSelectedCircularId] = useState<string>("");

  // Ingest Document State (Inline Banner)
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Selected MAP Detail Modal State
  const [selectedMap, setSelectedMap] = useState<any | null>(null);

  // Unified submission states
  const [actionTaken, setActionTaken] = useState("");
  const [sqlQuery, setSqlQuery] = useState("");

  // Vision File Evidence State
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [visionResponse, setVisionResponse] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Read URL query params
  const searchParams = useSearchParams();
  const docParam = searchParams.get('selectDoc');
  const mapParam = searchParams.get('selectMap');

  useEffect(() => {
    async function loadData() {
      try {
        const [statsData, circularsData] = await Promise.all([
          fetchStats(),
          fetchCirculars()
        ]);
        setStats(statsData);
        setCirculars(circularsData);
        if (circularsData && circularsData.length > 0) {
          if (!docParam) {
            setSelectedCircularId(circularsData[0].circular_id);
          }
        }
      } catch (err) {
        console.error("Failed to load library data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [docParam]);

  useEffect(() => {
    if (circulars && circulars.length > 0 && docParam) {
      setSelectedCircularId(docParam);
      
      if (mapParam) {
        const foundCirc = circulars.find(c => c.circular_id === docParam);
        if (foundCirc && foundCirc.maps) {
          const foundMap = foundCirc.maps.find((m: any) => String(m.id) === mapParam);
          if (foundMap) {
            setSelectedMap(foundMap);
            setEvidenceFile(null);
            setVisionResponse(null);
          }
        }
      }
    }
  }, [circulars, docParam, mapParam]);

  useEffect(() => {
    setActionTaken("");
    setSqlQuery("");
    setEvidenceFile(null);
    setVisionResponse(null);
  }, [selectedMap]);

  const reloadTelemetry = async () => {
    try {
      const [statsData, circularsData] = await Promise.all([
        fetchStats(),
        fetchCirculars()
      ]);
      setStats(statsData);
      setCirculars(circularsData);

      if (circularsData && circularsData.length > 0) {
        const stillExists = circularsData.some((c: any) => c.circular_id === selectedCircularId);
        if (!stillExists) {
          setSelectedCircularId(circularsData[0].circular_id);
        }
      }
    } catch (err) {
      console.error("Failed to reload data", err);
    }
  };

  const getSourceDisplay = (url: string) => {
    if (!url) return { label: 'LOCAL', style: 'bg-slate-100 text-slate-600 border-slate-200' };
    try {
      const hostname = new URL(url).hostname.toUpperCase();
      if (hostname.includes('RBI.GOV.IN')) return { label: 'RBI Authority', style: 'bg-blue-50 text-blue-700 border-blue-100' };
      if (hostname.includes('SEBI')) return { label: 'SEBI API', style: 'bg-amber-50 text-amber-700 border-amber-100' };
      return { label: hostname, style: 'bg-blue-50 text-blue-700 border-blue-100' };
    } catch {
      return { label: 'External Link', style: 'bg-slate-100 text-slate-650 border-slate-200' };
    }
  };

  const getStatusDisplay = (circ: any) => {
    if (!circ.maps || circ.maps.length === 0) {
      return { 
        label: 'Awaiting Audit', 
        dot: 'bg-slate-400', 
        pill: 'bg-slate-50 text-slate-600 border-slate-200', 
        icon: <FileText className="w-4 h-4 text-slate-400" />
      };
    }
    
    const hasFailures = circ.maps.some((m: any) => m.status.includes('FAIL') || m.status.includes('REJECTED'));
    const isVerified = circ.maps.every((m: any) => m.status === 'VERIFIED_PASS');

    if (hasFailures) {
      return { 
        label: 'Failed Audit', 
        dot: 'bg-rose-500', 
        pill: 'bg-rose-50 text-rose-700 border-rose-100', 
        icon: <AlertTriangle className="w-4 h-4 text-rose-500" />
      };
    }
    if (isVerified) {
      return { 
        label: 'Verified Pass', 
        dot: 'bg-emerald-500', 
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-100', 
        icon: <CheckCircle className="w-4 h-4 text-emerald-500" />
      };
    }
    
    return { 
      label: 'Pending Review', 
      dot: 'bg-amber-500', 
      pill: 'bg-amber-50 text-amber-700 border-amber-100', 
      icon: <FileText className="w-4 h-4 text-amber-500" />
    };
  };

  const getActionTypeBadge = (type: string | undefined) => {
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
  };

  const downloadPDFReport = async (circularId: string, refNum: string) => {
    try {
      const response = await api.get(`/api/circulars/${circularId}/export-pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const safeTitle = refNum?.replace(/[\/\s]/g, '_') || 'compliance_report';
      link.setAttribute('download', `compliance_report_${safeTitle}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download PDF report", err);
    }
  };

  const viewOriginalPDF = async (circularId: string) => {
    try {
      const response = await api.get(`/api/circulars/${circularId}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      console.error("Failed to open original PDF", err);
    }
  };



  const handleSubmitEvidence = async () => {
    if (!selectedMap || !actionTaken.trim()) return;
    const currentMapId = selectedMap.id;
    const currentActionTaken = actionTaken.trim();
    const currentSqlQuery = sqlQuery.trim();
    const currentEvidenceFile = evidenceFile;

    // Close the modal immediately
    setSelectedMap(null);

    // Reset local inputs
    setActionTaken("");
    setSqlQuery("");
    setEvidenceFile(null);
    setVisionResponse(null);

    // Run the request in the background
    try {
      await submitEvidence(
        currentMapId,
        currentActionTaken,
        currentSqlQuery || undefined,
        currentEvidenceFile
      );
      await reloadTelemetry();
    } catch (err) {
      console.error("Failed to submit evidence", err);
    }
  };

  const filteredCirculars = circulars.filter(circ => {
    const matchesSearch = circ.ref_num?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          circ.circular_id?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const sourceDisplay = getSourceDisplay(circ.url);
    const matchesSource = selectedSource === "ALL" || 
                          (selectedSource === "RBI" && sourceDisplay.label.includes("RBI")) ||
                          (selectedSource === "SEBI" && sourceDisplay.label.includes("SEBI")) ||
                          (selectedSource === "LOCAL" && sourceDisplay.label === "LOCAL");

    const statusDisplay = getStatusDisplay(circ);
    const matchesVerdict = selectedVerdict === "ALL" || 
                           (selectedVerdict === "VERIFIED" && statusDisplay.label === "Verified Pass") ||
                           (selectedVerdict === "FAILED" && statusDisplay.label === "Failed Audit") ||
                           (selectedVerdict === "PENDING" && statusDisplay.label === "Pending Review");

    return matchesSearch && matchesSource && matchesVerdict;
  });

  const selectedCircular = circulars.find(c => c.circular_id === selectedCircularId);

  return (
    <div className="flex-1 overflow-hidden bg-slate-50/50 flex flex-col h-screen select-none">
      
      {/* Top Header Panel */}
      <header className="bg-white border-b border-slate-200 px-8 py-4.5 flex justify-between items-center z-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600/5 flex items-center justify-center border border-blue-600/10 shadow-sm">
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Compliance Library & Parser</h2>
            <p className="text-[9px] text-slate-400 font-medium font-mono uppercase tracking-wider mt-0.5">
              Ingest Directives & Swarm Consensus Obligations
            </p>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout Split */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Column (Document Registry) */}
        <aside className="w-80 border-r border-slate-200 bg-white flex flex-col shrink-0 overflow-hidden">
          
          {/* Ingest Circular PDF Section */}
          <div className="p-4 border-b border-slate-200 bg-slate-50/20 shrink-0 space-y-2.5 text-left">
            <h3 className="text-xs font-bold text-slate-800 tracking-tight flex items-center gap-1.5 select-none">
              <UploadCloud className="w-4 h-4 text-blue-600" /> Ingest Circular PDF
            </h3>
            
            <div className="border border-dashed border-slate-200 hover:border-blue-500 rounded-xl p-4 flex flex-col items-center justify-center text-center bg-white relative group cursor-pointer min-h-[95px] transition-all duration-200">
              <input 
                type="file" 
                accept="application/pdf"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
              {selectedFile ? (
                <div className="space-y-2 w-full z-20">
                  <p className="text-blue-600 font-mono text-[9px] font-bold truncate px-2 max-w-full">
                    {selectedFile.name}
                  </p>
                  <button 
                    disabled={uploading}
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!selectedFile) return;
                      setUploading(true);
                      try {
                        const res = await uploadDocument(selectedFile);
                        setSelectedFile(null);
                        await reloadTelemetry();
                        if (res && res.filename) {
                          const newRef = res.filename.replace(".pdf", "");
                          const latestCirc = await fetchCirculars();
                          const newlyAdded = latestCirc.find((c: any) => c.ref_num === newRef);
                          if (newlyAdded) {
                            setSelectedCircularId(newlyAdded.circular_id);
                          }
                        }
                      } catch (err) {
                        console.error("Failed to upload document", err);
                      } finally {
                        setUploading(false);
                      }
                    }}
                    className="w-full py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[8.5px] font-bold uppercase tracking-wider transition-colors disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {uploading ? <Activity className="w-3 h-3 animate-spin" /> : <UploadCloud className="w-3 h-3" />}
                    Parse Directive
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center select-none">
                  <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-blue-500 mb-1 transition-colors" />
                  <span className="text-slate-700 text-[10px] font-bold mb-0.5">Click or drag policy file</span>
                  <span className="text-slate-400 text-[7.5px] font-mono">PDF formats up to 10MB</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Registry Search & Filter Panel */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/30 space-y-3 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text"
                placeholder="Search directives..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-500 rounded-xl py-2 pl-9 pr-3 text-xs focus:outline-none transition-colors font-medium text-slate-800"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Source</label>
                <select 
                  value={selectedSource}
                  onChange={(e) => setSelectedSource(e.target.value)}
                  className="w-full bg-slate-50/50 border border-slate-200 hover:border-slate-300 rounded-lg p-1.5 text-[10px] font-bold text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="ALL">All Sources</option>
                  <option value="RBI">RBI</option>
                  <option value="SEBI">SEBI</option>
                  <option value="LOCAL">Local PDFs</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Verdict</label>
                <select 
                  value={selectedVerdict}
                  onChange={(e) => setSelectedVerdict(e.target.value)}
                  className="w-full bg-slate-50/50 border border-slate-200 hover:border-slate-300 rounded-lg p-1.5 text-[10px] font-bold text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="ALL">All Verdicts</option>
                  <option value="VERIFIED">Verified Pass</option>
                  <option value="FAILED">Failed Audit</option>
                  <option value="PENDING">Pending Review</option>
                </select>
              </div>
            </div>
          </div>

          {/* Document list cards */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 scrollbar-thin">
            {filteredCirculars.map((circ) => {
              const source = getSourceDisplay(circ.url);
              const status = getStatusDisplay(circ);
              const isSelected = circ.circular_id === selectedCircularId;

              return (
                <div 
                  key={circ.circular_id}
                  onClick={() => setSelectedCircularId(circ.circular_id)}
                  className={`p-4 text-left cursor-pointer transition-all duration-200 border-l-[3px] select-none ${
                    isSelected 
                      ? 'bg-blue-50/10 border-blue-600' 
                      : 'border-transparent hover:bg-slate-50/50'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <h4 className={`font-bold text-xs truncate max-w-[150px] ${isSelected ? 'text-blue-600' : 'text-slate-800'}`} title={circ.ref_num}>
                      {formatRefNum(circ.ref_num, 20) || "Directive Doc"}
                    </h4>
                    <span className={`inline-flex px-1.5 py-0.2 rounded text-[7.5px] font-mono font-bold border uppercase shrink-0 ${source.style}`}>
                      {source.label}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center mt-3">
                    <span className="text-[9px] font-bold text-slate-400 font-mono">{formatDate(circ.date)}</span>
                    <span className={`inline-flex items-center gap-1 text-[8px] font-mono font-bold px-2 py-0.5 rounded-full border ${status.pill}`}>
                      <span className={`w-1 h-1 rounded-full ${status.dot}`}></span>
                      {status.label}
                    </span>
                  </div>
                </div>
              );
            })}

            {filteredCirculars.length === 0 && (
              <div className="p-8 text-center text-slate-400 font-mono italic text-[11px] select-none">
                No matching documents found.
              </div>
            )}
          </div>
        </aside>

        {/* Center Workspace (Ingestion Banner & MAP Card Grid) */}
        <main className="flex-1 bg-slate-50/50 flex flex-col overflow-hidden">
          <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
            
            {selectedCircular ? (
              <div className="flex-1 flex flex-col overflow-hidden min-h-0 space-y-4">
                
                {/* Document Overview Metadata Panel */}
                <div className="bg-white border border-slate-200 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 shadow-sm">
                  <div className="space-y-1 max-w-xl text-left">
                    <div className="flex items-center gap-2">
                      <span className="bg-blue-50 text-blue-700 border border-blue-100 font-mono text-[8px] px-2 py-0.5 rounded font-bold uppercase select-none">
                        Active Ingestion ID
                      </span>
                      <span className="font-mono text-[9px] text-slate-400 truncate max-w-xs">{selectedCircular.circular_id}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-800 tracking-tight mt-1">{selectedCircular.ref_num}</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Ingested: {formatDate(selectedCircular.date)}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto select-none">
                    <button 
                      onClick={() => viewOriginalPDF(selectedCircular.circular_id)}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[9.5px] font-bold uppercase tracking-wider text-slate-700 shadow-sm cursor-pointer select-none transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" /> Original PDF
                    </button>
                    <button 
                      onClick={() => downloadPDFReport(selectedCircular.circular_id, selectedCircular.ref_num)}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white border border-blue-500/20 rounded-lg text-[9.5px] font-bold uppercase tracking-wider shadow-sm cursor-pointer select-none transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Audit Report PDF
                    </button>
                  </div>
                </div>

                {/* Shadcn-Style Action points / MAP Cards grid */}
                <div className="flex-1 overflow-y-auto min-h-0 space-y-3.5 scrollbar-thin pr-1">
                  <div className="flex items-center gap-2 select-none text-left">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Extracted Action Points (MAPs)</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {selectedCircular.maps?.map((mapItem: any, idx: number) => {
                      const isPass = mapItem.status === 'VERIFIED_PASS';
                      const isFail = mapItem.status === 'VERIFIED_FAIL';
                      
                      return (
                        <div 
                          key={mapItem.id}
                          className="rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xs hover:border-slate-300 transition-colors flex flex-col justify-between p-5 space-y-3 text-left relative overflow-hidden pl-6"
                        >
                          <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                            isPass ? "bg-emerald-500" : isFail ? "bg-rose-500" : "bg-amber-500"
                          }`} />

                          <div className="space-y-2.5">
                            <div className="flex justify-between items-start select-none">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-widest">MAP POINT #{idx + 1}</span>
                                {mapItem.clause_reference && (
                                  <span className="text-[9px] font-mono font-bold text-slate-500 bg-slate-50 border border-slate-200 px-1.5 py-0.2 rounded w-fit mt-0.5">
                                    Ref: {mapItem.clause_reference}
                                  </span>
                                )}
                              </div>
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[8.5px] font-mono font-bold uppercase transition-colors ${
                                isPass ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                isFail ? 'bg-rose-50 text-rose-700 border-rose-100' :
                                'bg-amber-50 text-amber-700 border-amber-100'
                              }`}>
                                {formatStatus(mapItem.status)}
                              </span>
                            </div>
                            
                            <p className="text-xs font-semibold text-slate-700 leading-relaxed line-clamp-4">
                              {mapItem.requirement}
                            </p>
                          </div>
                          
                          <div className="flex flex-col gap-2 pt-3 border-t border-slate-100 select-none">
                            <div className="flex flex-wrap gap-1.5 items-center">
                              {mapItem.action_type && getActionTypeBadge(mapItem.action_type)}
                              {mapItem.assigned_departments?.slice(0, 3).map((d: string) => (
                                <span key={d} className="inline-flex items-center rounded-md border border-transparent bg-slate-100 px-1.5 py-0.5 text-[8px] font-mono font-bold text-slate-600">
                                  {d}
                                </span>
                              ))}
                            </div>
                            <div className="flex justify-end mt-1">
                              <button 
                                onClick={() => {
                                  setSelectedMap(mapItem);
                                  setEvidenceFile(null);
                                  setVisionResponse(null);
                                }}
                                className="inline-flex items-center justify-center rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors bg-blue-600 hover:bg-blue-700 text-white h-8 px-3.5 cursor-pointer shadow-sm"
                              >
                                Verify
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {(!selectedCircular.maps || selectedCircular.maps.length === 0) && (
                      <div className="col-span-3 bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400 font-mono italic text-xs select-none">
                        No Action Points (MAPs) extracted for this directive yet.
                      </div>
                    )}
                  </div>
                </div>

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-slate-400 bg-slate-50/20 rounded-2xl border border-slate-200 select-none">
                <ShieldAlert className="w-10 h-10 text-slate-350 mb-3" />
                <p className="font-bold text-slate-700 text-xs">No Policy Selected</p>
                <p className="text-[10px] text-slate-400 mt-1">Please select an ingested circular directive from the registry column.</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Spacious 2-Column MAP Verdict Overlay Popup Modal */}
      <Dialog open={selectedMap !== null} onOpenChange={(open) => { if(!open) setSelectedMap(null); }}>
        <DialogContent className="sm:max-w-4xl w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden p-0 gap-0 select-text">
          
          {/* Modal Header */}
          <DialogHeader className="p-4.5 border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between pr-10 shrink-0 select-none">
            <DialogTitle className="text-xs font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-500" /> Swarm Action Point Auditing
            </DialogTitle>
          </DialogHeader>

          {selectedMap && (
            <div className="flex flex-col md:flex-row max-h-[75vh] overflow-hidden select-text">
              
              {/* LEFT COLUMN: Obligation Details & Swarm Outcomes (55% width) */}
              <div className="w-full md:w-[55%] border-r border-slate-100 p-5 overflow-y-auto space-y-5 scrollbar-thin select-text">
                
                {/* Obligation description block */}
                <div className="space-y-4">
                  <div className="flex justify-between items-start gap-4 select-none">
                    <div className="space-y-0.5">
                      <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Assigned Swap Lead</span>
                      <span className="text-[11px] font-bold text-slate-700">{selectedMap.original_department}</span>
                    </div>
                    <div className="space-y-0.5 text-right">
                      <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Audit Due Date</span>
                      <span className="text-[11px] font-extrabold text-slate-700 font-mono">{selectedMap.due_date || "Immediate"}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-100 py-3 text-xs select-none">
                    <div>
                      <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-400 block mb-1">Clause Reference</span>
                      <span className="font-mono text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 text-[11px] font-medium inline-block">{selectedMap.clause_reference || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-400 block mb-1">Action Type</span>
                      <div className="inline-block mt-0.5">{getActionTypeBadge(selectedMap.action_type)}</div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none">Requirement Obligation</h5>
                    <p className="text-[11.5px] font-semibold text-slate-700 leading-relaxed bg-slate-50/55 p-3.5 rounded-lg border border-slate-200/60 select-text">
                      {selectedMap.requirement}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none">Compliance Criteria</h5>
                    <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50/55 p-3.5 rounded-lg border border-slate-200/60 select-text">
                      {selectedMap.verification_criteria || "No custom criteria defined for this obligation."}
                    </p>
                  </div>

                  {selectedMap.evidence_type && (
                    <div className="space-y-1.5">
                      <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none">Expected Evidence Type</h5>
                      <p className="text-[11px] text-slate-700 leading-relaxed bg-slate-50/50 p-3 rounded-lg border border-slate-200 select-text font-medium">
                        {selectedMap.evidence_type}
                      </p>
                    </div>
                  )}

                  {selectedMap.success_metric && (
                    <div className="space-y-1.5">
                      <h5 className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 select-none">Success Metric</h5>
                      <p className="text-[11px] text-blue-900 leading-relaxed bg-blue-50/20 p-3 rounded-lg border border-blue-100/50 select-text font-semibold">
                        🎯 {selectedMap.success_metric}
                      </p>
                    </div>
                  )}
                </div>

                {/* Swarm verifier verdict cards */}
                <div className="border-t border-slate-100 pt-4.5 space-y-3.5">
                  <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 select-none">
                    <Shield className="w-3.5 h-3.5 text-blue-500" /> Auditor Consensus Outcomes
                  </h5>
                  
                  <div className="space-y-2.5">
                    {/* Regulatory Auditor */}
                    <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1 hover:border-slate-300 transition-colors">
                      <div className="flex justify-between items-center select-none">
                        <span className="text-[10.5px] font-bold text-slate-700">Regulatory swarming audit</span>
                        <span className={`text-[8px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                          selectedMap.verification_result?.regulatory_verdict === 'VERIFIED_PASS'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : 'bg-rose-50 text-rose-700 border-rose-100'
                        }`}>
                          {selectedMap.verification_result?.regulatory_verdict?.replace('VERIFIED_', '') || 'PENDING'}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed select-text">
                        {selectedMap.verification_result?.regulatory_rationale || "Consensus verification is currently pending."}
                      </p>
                    </div>

                    {/* Operational Auditor */}
                    <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1 hover:border-slate-300 transition-colors">
                      <div className="flex justify-between items-center select-none">
                        <span className="text-[10.5px] font-bold text-slate-700">Operational swarm audit</span>
                        <span className={`text-[8px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                          selectedMap.verification_result?.operational_verdict === 'VERIFIED_PASS'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : 'bg-rose-50 text-rose-700 border-rose-100'
                        }`}>
                          {selectedMap.verification_result?.operational_verdict?.replace('VERIFIED_', '') || 'PENDING'}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed select-text">
                        {selectedMap.verification_result?.operational_rationale || "Consensus verification is currently pending."}
                      </p>
                    </div>

                    {/* CCO Override */}
                    <div className="bg-blue-50/5 p-3.5 rounded-lg border border-blue-200/50 space-y-1.5 hover:border-blue-200 transition-colors">
                      <div className="flex justify-between items-center select-none">
                        <span className="text-[10.5px] font-bold text-blue-800">Final Swarm Verdict</span>
                        <span className={`text-[8px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                          selectedMap.verification_result?.final_verdict === 'VERIFIED_PASS'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-250'
                            : 'bg-rose-100 text-rose-800 border-rose-250'
                        }`}>
                          {selectedMap.verification_result?.final_verdict?.replace('VERIFIED_', '') || 'PENDING'}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-600 font-semibold leading-relaxed select-text">
                        {selectedMap.verification_result?.final_rationale || "Swarm consensus is currently waiting for operational logs."}
                      </p>
                    </div>
                  </div>
                </div>

              </div>

              {/* RIGHT COLUMN: Evidence logs & submission forms (45% width) */}
              <div className="w-full md:w-[45%] p-5 overflow-y-auto space-y-5 bg-slate-50/30 border-l border-slate-100 scrollbar-thin select-text">
                
                {/* Timeline Evidence Logs */}
                <div className="space-y-2.5">
                  <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 select-none">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> Evidence Audit Trail
                  </h5>
                  
                  {selectedMap.execution_proposals && selectedMap.execution_proposals.length > 0 ? (
                    <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1 scrollbar-thin select-text">
                      {selectedMap.execution_proposals.map((prop: any, pIdx: number) => (
                        <div key={pIdx} className="bg-white p-3 rounded-lg border border-slate-200 space-y-1 shadow-3xs">
                          <div className="flex justify-between items-center text-[9px] font-extrabold text-slate-400 select-none font-mono">
                            <span>[{prop.department}] Operator</span>
                          </div>
                          <p className="text-[10.5px] text-slate-600 leading-normal font-semibold select-text">{prop.action_taken}</p>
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

                {/* Evidence Submission Area */}
                <div className="border-t border-slate-100 pt-4.5 space-y-4">
                  <h5 className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 select-none">Submit Audit Proof</h5>
                  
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
                          <span className="text-[9.5px] font-extrabold text-slate-700 font-mono">Vision Agent Outcome</span>
                          <span className={`text-[7.5px] font-mono font-extrabold px-1.5 py-0.2 rounded border uppercase ${
                            visionResponse.verdict === 'VERIFIED_PASS' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
                          }`}>
                            {visionResponse.verdict?.replace('VERIFIED_', '') || 'FAIL'}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-500 leading-relaxed font-semibold select-text font-sans">
                          {visionResponse.rationale || "No reasoning details returned by Vision agent."}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ComplianceLibrary() {
  return (
    <Suspense fallback={
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen">
        <Activity className="w-8 h-8 animate-spin text-blue-600" />
        <p className="mt-4 text-slate-500 text-[10px] font-bold font-mono uppercase tracking-wider">
          Hydrating Swarm Registry...
        </p>
      </div>
    }>
      <ComplianceLibraryContent />
    </Suspense>
  );
}
