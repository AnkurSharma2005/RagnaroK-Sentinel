"use client";

import { useEffect, useState, useRef } from "react";
import { fetchStats, fetchCirculars, fetchAuditLogs, fetchReadiness, uploadDocument } from "@/lib/api";
import { formatRefNum, formatDate, formatStatus, timeAgo } from "@/lib/format";
import {
  FileText,
  CheckCircle,
  Clock,
  ShieldCheck,
  Building2,
  Activity,
  ArrowRight,
  ShieldAlert,
  Server,
  UploadCloud,
  Eye,
  History,
  TrendingUp,
  AlertCircle,
  Check,
  Plus
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

const getActionTypeBadge = (type: string | undefined) => {
  if (!type) return null;
  switch (type) {
    case "SYSTEM_CHANGE":
      return <span className="bg-emerald-50 text-emerald-700 border border-emerald-100/60 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold uppercase leading-none">System</span>;
    case "PROCEDURAL":
      return <span className="bg-blue-50 text-blue-700 border border-blue-100/60 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold uppercase leading-none">Procedural</span>;
    case "REPORTING":
      return <span className="bg-amber-50 text-amber-700 border border-amber-100/60 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold uppercase leading-none">Reporting</span>;
    default:
      return <span className="bg-slate-50 text-slate-600 border border-slate-200/60 px-1.5 py-0.2 rounded text-[8px] font-mono font-bold uppercase leading-none">{type}</span>;
  }
};

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [circulars, setCirculars] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [readinessData, setReadinessData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Ingestion Widget State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function loadTelemetry() {
    try {
      const [statsData, circularsData, logsData, readinessStats] = await Promise.all([
        fetchStats(),
        fetchCirculars(),
        fetchAuditLogs(),
        fetchReadiness()
      ]);
      setStats(statsData);
      setCirculars(circularsData);
      setAuditLogs(logsData.slice(0, 4)); // Show top 4 logs
      setReadinessData(readinessStats);
    } catch (err) {
      console.error("Failed to load dashboard telemetry", err);
    }
  }

  useEffect(() => {
    async function initData() {
      setLoading(true);
      await loadTelemetry();
      setLoading(false);
    }
    initData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      setSelectedFile(file);
      setUploadSuccess(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadSuccess(false);
    try {
      const res = await uploadDocument(selectedFile);
      setUploadSuccess(true);
      setSelectedFile(null);
      await loadTelemetry();
      
      setTimeout(() => {
        if (res && res.filename) {
          const newRef = res.filename.replace(".pdf", "");
          const newlyAdded = circulars.find((c: any) => c.ref_num === newRef);
          if (newlyAdded) {
            router.push(`/library?selectDoc=${newlyAdded.circular_id}`);
          } else {
            router.push(`/library`);
          }
        } else {
          router.push(`/library`);
        }
      }, 1500);
    } catch (err) {
      console.error("Failed to upload policy PDF", err);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50 min-h-screen">
        <div className="flex flex-col items-center animate-fade-in-up">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-4 ring-1 ring-blue-100">
            <Activity className="w-6 h-6 animate-spin text-blue-600" />
          </div>
          <p className="text-slate-400 text-[11px] font-semibold font-mono uppercase tracking-wider">
            Loading System Telemetry…
          </p>
        </div>
      </div>
    );
  }

  // Calculations for trust/progress metrics
  const verifiedMaps = stats?.map_status_breakdown?.['VERIFIED_PASS'] || 0;
  const totalMaps = stats?.total_maps || 0;
  const trustScore = totalMaps > 0 ? Math.min(100, Math.round((verifiedMaps / totalMaps) * 100)) : null;

  const overallReadiness = readinessData?.overall_readiness ?? 0;
  const departments = readinessData?.departments || [];

  // Extract outstanding tasks (status !== VERIFIED_PASS) from circulars
  const outstandingTasks: any[] = [];
  circulars.forEach((circ: any) => {
    if (circ.maps && circ.maps.length > 0) {
      circ.maps.forEach((m: any) => {
        if (m.status !== 'VERIFIED_PASS') {
          outstandingTasks.push({
            ...m,
            circular_ref: circ.ref_num,
            circular_id: circ.circular_id,
            circular_date: circ.date
          });
        }
      });
    }
  });

  const getLogIcon = (action: string) => {
    const actionLower = action.toLowerCase();
    if (actionLower.includes("upload") || actionLower.includes("ingest")) return <UploadCloud className="w-3.5 h-3.5" />;
    if (actionLower.includes("evidence")) return <Eye className="w-3.5 h-3.5" />;
    if (actionLower.includes("routed")) return <Server className="w-3.5 h-3.5" />;
    if (actionLower.includes("verification")) return <ShieldCheck className="w-3.5 h-3.5" />;
    return <Activity className="w-3.5 h-3.5" />;
  };

  const getLogColorClass = (action: string) => {
    const actionLower = action.toLowerCase();
    if (actionLower.includes("upload") || actionLower.includes("ingest")) return "bg-blue-50 text-blue-600 ring-1 ring-blue-200/60";
    if (actionLower.includes("evidence")) return "bg-cyan-50 text-cyan-600 ring-1 ring-cyan-200/60";
    if (actionLower.includes("routed")) return "bg-purple-50 text-purple-600 ring-1 ring-purple-200/60";
    if (actionLower.includes("verification")) return "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60";
    return "bg-slate-50 text-slate-500 ring-1 ring-slate-200/60";
  };

  return (
    <div className="flex-1 overflow-auto bg-slate-50/30 flex flex-col min-h-screen">
      {/* Header Panel */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/60 px-8 py-4 flex justify-between items-center sticky top-0 z-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-md shadow-blue-600/15">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-slate-900 tracking-tight">Compliance Console</h2>
            <p className="text-[9px] text-slate-400 font-medium font-mono uppercase tracking-wider mt-0.5">Control Center Telemetry</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="gap-1.5 py-1 px-3 text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50/80 border-emerald-200/60 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Agent Network Active
          </Badge>
        </div>
      </header>

      {/* Main Hierarchical Fluid Grid */}
      <div className="flex-1 p-8 w-full space-y-6">
        
        {/* Double Column Grid: 70% Left Workspace, 30% Right Sidebar */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          
          {/* LEFT MAIN WORKSPACE (70% width) - Primary Action Focus */}
          <div className="w-full lg:w-[70%] space-y-6">
            
            {/* Primary Focus Card: Outstanding Compliance Backlog */}
            <Card className="animate-fade-in-up shadow-sm hover:shadow-md transition-shadow duration-300">
              <CardHeader className="pb-3 border-b border-slate-100">
                <div className="flex justify-between items-center w-full">
                  <div>
                    <CardTitle className="text-[15px] font-bold text-slate-800 tracking-tight flex items-center gap-2">
                      <ShieldAlert className="w-4.5 h-4.5 text-blue-600" /> Outstanding Compliance Backlog
                    </CardTitle>
                    <CardDescription className="text-[11px] mt-0.5">
                      Obligations requiring active evidence logs or verifications
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="text-[10px] font-mono font-bold rounded-md">
                    {outstandingTasks.length} pending
                  </Badge>
                </div>
              </CardHeader>

              <CardContent>
                {/* Scrollable backlog table */}
                <div className="overflow-y-auto max-h-[320px] pr-2 select-none">
                  {outstandingTasks.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-slate-600 text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                            <th className="pb-3 font-semibold w-[60%]">Obligation / Requirement</th>
                            <th className="pb-3 font-semibold w-[20%]">Directive Ref</th>
                            <th className="pb-3 font-semibold w-[15%]">Status</th>
                            <th className="pb-3 font-semibold text-right w-[5%]">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100/60">
                          {outstandingTasks.map((task) => (
                            <tr key={task.id} className="hover:bg-slate-50/30 transition-colors group">
                              <td className="py-3 pr-4 align-top">
                                <div className="space-y-1.5">
                                  <p className="font-semibold text-slate-700 leading-relaxed text-[12px] group-hover:text-blue-600 transition-colors">
                                    {task.requirement}
                                  </p>
                                  <div className="flex flex-wrap gap-1.5 items-center">
                                    {task.clause_reference && (
                                      <span className="text-[8.5px] font-mono font-bold text-slate-500 bg-slate-50 border border-slate-200 px-1.5 py-0.2 rounded leading-none">
                                        Ref: {task.clause_reference}
                                      </span>
                                    )}
                                    {getActionTypeBadge(task.action_type)}
                                    {task.assigned_departments?.map((d: string) => (
                                      <Badge key={d} variant="secondary" className="text-[8px] font-mono font-bold rounded px-1.5 py-0.2 bg-slate-100 text-slate-500 border border-slate-200/40">
                                        {d}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 pr-4 align-top">
                                <div className="space-y-1">
                                  <span className="font-mono text-[9px] font-bold text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/60 block w-fit truncate max-w-[130px]" title={task.circular_ref}>
                                    {formatRefNum(task.circular_ref, 18)}
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-400 font-semibold block pl-0.5">
                                    {formatDate(task.circular_date)}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 pr-4 align-top">
                                <Badge 
                                  variant="outline" 
                                  className={`text-[8.5px] font-mono font-bold rounded px-1.5 py-0.5 mt-0.5 uppercase tracking-wider block w-fit ${
                                    task.status === 'VERIFIED_FAIL' ? 'bg-red-50 text-red-600 border-red-200/60' :
                                    task.status === 'PENDING_HUMAN_APPROVAL' ? 'bg-amber-50 text-amber-600 border-amber-200/60' :
                                    task.status === 'PENDING_VERIFICATION' ? 'bg-indigo-50 text-indigo-600 border-indigo-200/60' :
                                    task.status === 'PENDING_PROPOSAL' ? 'bg-blue-50 text-blue-600 border-blue-200/60' :
                                    'bg-slate-50 text-slate-600 border-slate-200/60'
                                  }`}
                                >
                                  {task.status.replace(/_/g, ' ')}
                                </Badge>
                              </td>
                              <td className="py-3 align-top text-right">
                                <Link 
                                  href={`/library?selectDoc=${task.circular_id}&selectMap=${task.id}`}
                                  className="inline-flex items-center gap-0.5 text-blue-600 hover:text-blue-700 font-bold uppercase tracking-wider text-[9px] mt-1 shrink-0"
                                >
                                  Audit <ArrowRight className="w-3 h-3 transform group-hover:translate-x-0.5 transition-transform" />
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="py-24 text-center flex flex-col items-center justify-center text-slate-400">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-3 ring-1 ring-emerald-100">
                        <CheckCircle className="w-6 h-6 text-emerald-500" />
                      </div>
                      <p className="font-bold text-slate-600 text-xs">All tasks verified!</p>
                      <p className="text-[10px] text-slate-400 mt-1">No outstanding compliance actions detected.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Split Row beneath Backlog: System Statistics and System Activity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Executive Telemetry metrics card */}
              <Card className="animate-fade-in-up shadow-sm hover:shadow-md transition-shadow duration-300" style={{ animationDelay: '100ms' }}>
                <CardHeader className="pb-2 border-b border-slate-100">
                  <CardTitle className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-blue-500" /> System Statistics
                  </CardTitle>
                  <CardDescription className="text-[10px]">Key compliance indicators</CardDescription>
                </CardHeader>

                <CardContent className="pt-4">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-5">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Consensus Trust</span>
                      <span className="text-xl font-black text-blue-600 block mt-1 tabular-nums">{trustScore !== null ? `${trustScore}%` : "—"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Overall Readiness</span>
                      <span className="text-xl font-black text-emerald-600 block mt-1 tabular-nums">{overallReadiness}%</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Directives</span>
                      <span className="text-xl font-black text-slate-800 block mt-1 tabular-nums">{stats?.total_circulars || 0}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Tasks</span>
                      <span className={`text-xl font-black block mt-1 tabular-nums ${outstandingTasks.length > 0 ? "text-rose-600" : "text-slate-800"}`}>
                        {outstandingTasks.length}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* System Activity feed */}
              <Card className="animate-fade-in-up shadow-sm hover:shadow-md transition-shadow duration-300" style={{ animationDelay: '150ms' }}>
                <CardHeader className="pb-2 border-b border-slate-100">
                  <div className="flex justify-between items-center w-full">
                    <div>
                      <CardTitle className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                        <History className="w-4 h-4 text-blue-500" /> Recent Activity
                      </CardTitle>
                    </div>
                    <Link href="/audit" className="text-[9.5px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 transition-colors">
                      View Logs <ArrowRight className="w-2.5 h-2.5" />
                    </Link>
                  </div>
                </CardHeader>

                <CardContent className="pt-2">
                  <div className="divide-y divide-slate-100/80 overflow-y-auto max-h-[160px] pr-1">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="py-2.5 first:pt-1 last:pb-0 flex gap-2.5 items-start">
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${getLogColorClass(log.action)}`}>
                          {getLogIcon(log.action)}
                        </div>
                        <div className="flex-1 min-w-0 text-[11px] leading-normal">
                          <div className="text-slate-600">
                            <span className="font-bold text-slate-800">{log.actor}</span>{" "}
                            <span>{log.action}</span>
                          </div>
                          <span className="text-[8.5px] font-mono text-slate-400 font-semibold block mt-0.5">{timeAgo(log.timestamp)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

            </div>

          </div>

          {/* TELEMETRY SIDEBAR (30% width) - Status & Metadata Focus */}
          <div className="w-full lg:w-[30%] space-y-6">
            
            {/* PDF Ingestion widget */}
            <Card className="animate-fade-in-up shadow-sm hover:shadow-md transition-shadow duration-300" style={{ animationDelay: '50ms' }}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4 text-blue-600" /> Ingest Circular PDF
                </CardTitle>
                <CardDescription className="text-[10px]">Parse new policy circular documents directly</CardDescription>
              </CardHeader>

              <CardContent>
                <div className="space-y-3">
                  <div className="border border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-5 flex flex-col items-center justify-center text-center bg-slate-50/30 group relative cursor-pointer min-h-[110px] transition-all duration-300 hover:bg-blue-50/20">
                    <input 
                      type="file" 
                      accept="application/pdf"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    />
                    <UploadCloud className="w-7 h-7 text-slate-300 mb-1.5 group-hover:text-blue-500 transition-colors duration-300" />
                    {selectedFile ? (
                      <div className="text-blue-600 font-mono text-[10px] font-bold break-all px-2">
                        {selectedFile.name}
                      </div>
                    ) : (
                      <>
                        <div className="text-slate-600 text-xs font-bold mb-0.5">Click or drag policy file</div>
                        <div className="text-slate-400 text-[8px] font-mono">PDF formats up to 10MB</div>
                      </>
                    )}
                  </div>

                  {uploadSuccess && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 ring-1 ring-emerald-200/60 text-emerald-700 text-[10px] font-bold text-center flex items-center justify-center gap-1.5">
                      <Check className="w-3.5 h-3.5" /> Ingested successfully. Redirecting…
                    </div>
                  )}

                  <button 
                    disabled={uploading || !selectedFile}
                    onClick={handleUpload}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer"
                  >
                    {uploading ? (
                      <>
                        <Activity className="w-3.5 h-3.5 animate-spin" /> Ingesting…
                      </>
                    ) : (
                      "Upload & Analyze"
                    )}
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Department Scorecard progress bars */}
            <Card className="animate-fade-in-up shadow-sm hover:shadow-md transition-shadow duration-300" style={{ animationDelay: '100ms' }}>
              <CardHeader className="pb-2 border-b border-slate-100">
                <CardTitle className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-500" /> Department Health
                </CardTitle>
                <CardDescription className="text-[10px]">Readiness progress status</CardDescription>
              </CardHeader>

              <CardContent className="pt-3">
                <div className="space-y-4">
                  {departments.map((d: any) => {
                    const total = d.total_obligations || 1;
                    const percent = Math.round((d.compliant / total) * 100);
                    const isCrit = d.status === "CRITICAL";

                    return (
                      <div key={d.name} className="space-y-2">
                        <div className="flex justify-between items-center text-[11px] font-bold text-slate-700">
                          <span className="truncate max-w-[140px]">{d.name}</span>
                          <Badge 
                            variant={isCrit ? "destructive" : "outline"} 
                            className={`text-[8px] font-mono font-bold rounded-md px-1.5 py-0 ${!isCrit ? 'text-emerald-700 bg-emerald-50 border-emerald-200/60' : ''}`}
                          >
                            {d.readiness_score}%
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Progress 
                            value={percent} 
                            className={`h-1.5 flex-1 ${isCrit ? '[&>[data-slot=progress-indicator]]:bg-rose-500' : '[&>[data-slot=progress-indicator]]:bg-emerald-500'}`}
                          />
                          <span className="text-[8.5px] font-mono text-slate-400 font-semibold w-8 text-right shrink-0 tabular-nums">
                            {d.compliant}/{d.total_obligations}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Agent Telemetry Monitor status nodes */}
            <Card className="animate-fade-in-up shadow-sm hover:shadow-md transition-shadow duration-300" style={{ animationDelay: '150ms' }}>
              <CardHeader className="pb-2 border-b border-slate-100">
                <CardTitle className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                  <Server className="w-4 h-4 text-blue-500" /> Swarm Nodes
                </CardTitle>
                <CardDescription className="text-[10px]">Active LangGraph services status</CardDescription>
              </CardHeader>

              <CardContent className="pt-3">
                <div className="space-y-3">
                  {[
                    { name: "Parser Agent", desc: "PDF structure extraction" },
                    { name: "Router Agent", desc: "Dynamic routing assignments" },
                    { name: "Verifier Agent", desc: "Consensus evidence audit" }
                  ].map((agent, index) => (
                    <div key={index} className="flex justify-between items-start gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-700 truncate">{agent.name}</p>
                        <p className="text-[8.5px] text-slate-400 font-mono mt-0.5 truncate">{agent.desc}</p>
                      </div>
                      <Badge variant="outline" className="gap-1 px-1.5 py-0 text-[8.5px] font-bold uppercase font-mono text-emerald-600 bg-emerald-50 border-emerald-200/60 rounded-md shrink-0">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping" />
                        Online
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

          </div>

        </div>

      </div>
    </div>
  );
}
