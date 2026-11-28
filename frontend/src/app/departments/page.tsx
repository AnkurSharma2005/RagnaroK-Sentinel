"use client";

import { useEffect, useState } from "react";
import { fetchDepartments, fetchReadiness, recomputeReadiness } from "@/lib/api";
import { 
  Building2, 
  CheckCircle2, 
  ShieldAlert, 
  Activity, 
  Check, 
  Heart,
  TrendingUp,
  RefreshCw,
  Award,
  Zap,
  Clock,
  Sparkles
} from "lucide-react";

export default function Departments() {
  const [registry, setRegistry] = useState<any>(null);
  const [readinessData, setReadinessData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);

  async function loadAllTelemetry() {
    try {
      const [registryData, readinessStats] = await Promise.all([
        fetchDepartments(),
        fetchReadiness()
      ]);
      setRegistry(registryData);
      setReadinessData(readinessStats);
    } catch (err) {
      console.error("Failed to load departments telemetry", err);
    }
  }

  useEffect(() => {
    async function initData() {
      setLoading(true);
      await loadAllTelemetry();
      setLoading(false);
    }
    initData();
  }, []);

  const handleRecompute = async () => {
    setRecomputing(true);
    try {
      await recomputeReadiness();
      await loadAllTelemetry();
    } catch (err) {
      console.error("Failed to recompute readiness stats", err);
    } finally {
      setRecomputing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50 min-h-screen">
        <Activity className="w-8 h-8 animate-spin text-blue-600" />
        <p className="mt-4 text-slate-500 text-xs font-semibold font-mono uppercase tracking-wider">
          Retrieving Institutional Registry...
        </p>
      </div>
    );
  }

  const deptRegistry = registry?.departments || {};
  const deptReadiness = readinessData?.departments || [];

  // Overall statistics
  const overallReadiness = readinessData?.overall_readiness ?? 0;
  const healthyDepts = readinessData?.healthy_departments ?? 0;
  const totalDepts = readinessData?.departments_assessed ?? 0;

  // Radar Chart Calculations
  const cx = 130;
  const cy = 130;
  const R = 80;
  const N = deptReadiness.length;

  const radarAxes = deptReadiness.map((d: any, idx: number) => {
    const angle = (idx * 2 * Math.PI) / (N || 1) - Math.PI / 2;
    const name = d.name === "IT Security" ? "IT" : d.name;
    return {
      name,
      x1: cx,
      y1: cy,
      x2: cx + R * Math.cos(angle),
      y2: cy + R * Math.sin(angle),
      textX: cx + (R + 22) * Math.cos(angle),
      textY: cy + (R + 10) * Math.sin(angle) + 3
    };
  });

  const radarPolygonPoints = N > 0 
    ? deptReadiness.map((d: any, idx: number) => {
        const angle = (idx * 2 * Math.PI) / N - Math.PI / 2;
        const score = d.readiness_score || 0;
        const r = R * (score / 100);
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        return `${x},${y}`;
      }).join(" ")
    : "";

  const radarGridPaths = N > 0 
    ? [0.25, 0.5, 0.75, 1.0].map((ratio) => {
        return Array.from({ length: N }).map((_, idx) => {
          const angle = (idx * 2 * Math.PI) / N - Math.PI / 2;
          const r = R * ratio;
          const x = cx + r * Math.cos(angle);
          const y = cy + r * Math.sin(angle);
          return `${x},${y}`;
        }).join(" ");
      })
    : [];

  return (
    <div className="flex-1 overflow-auto bg-slate-50/50 flex flex-col min-h-screen">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-8 py-5 flex justify-between items-center sticky top-0 z-20 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/5 flex items-center justify-center border border-blue-600/10 shadow-sm">
            <Building2 className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Departments Workspace & Health</h2>
            <p className="text-[10px] text-slate-400 font-medium font-mono uppercase tracking-wider mt-0.5">Specialist roles & operational compliance rating</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            disabled={recomputing}
            onClick={handleRecompute}
            className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-sm select-none cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recomputing ? 'animate-spin' : ''}`} />
            {recomputing ? "Recomputing..." : "Recompute Readiness"}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="p-8 max-w-7xl mx-auto w-full space-y-8 flex-1 overflow-auto">
        
        {/* Top Section: Visual Graphics Telemetry */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Radar Chart Visual (Left - 2/3 Width) */}
          <div className="bg-white/75 backdrop-blur-md border border-white/40 shadow-sm rounded-2xl p-6 hover:shadow transition-all duration-300 lg:col-span-2 flex flex-col md:flex-row items-center justify-around gap-6">
            <div className="flex-1 space-y-4 text-center md:text-left">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 border border-blue-100 text-blue-700 text-[10px] font-bold uppercase font-mono select-none">
                <Sparkles className="w-3.5 h-3.5" /> Telemetry Overview
              </span>
              <h3 className="text-base font-extrabold text-slate-800 tracking-tight">Department-wise Readiness Score</h3>
              <p className="text-slate-500 text-xs leading-relaxed max-w-sm">
                Each axis represents an operational department. Scores are calculated by evaluating completed compliance actions against total assigned circular obligations.
              </p>
              
              <div className="pt-2 grid grid-cols-2 gap-4 text-left max-w-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Assessed</span>
                  <span className="text-lg font-black text-slate-800 mt-1 block">{totalDepts} Departments</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Healthy Rating</span>
                  <span className="text-lg font-black text-emerald-600 mt-1 block">{healthyDepts} compliant</span>
                </div>
              </div>
            </div>

            <div className="shrink-0 flex items-center justify-center">
              {N > 0 ? (
                <svg className="w-72 h-64" viewBox="0 0 260 260">
                  {/* Concentric Ticks */}
                  {radarGridPaths.map((points: string, gridIdx: number) => (
                    <polygon
                      key={gridIdx}
                      points={points}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                  ))}
                  <circle cx={cx} cy={cy} r={R} fill="none" stroke="#e2e8f0" strokeWidth="1" />
                  
                  {/* Axis lines */}
                  {radarAxes.map((axis: any, idx: number) => (
                    <line
                      key={idx}
                      x1={axis.x1}
                      y1={axis.y1}
                      x2={axis.x2}
                      y2={axis.y2}
                      stroke="#f1f5f9"
                      strokeWidth="1.5"
                    />
                  ))}

                  {/* Score Polygon Shape */}
                  <polygon
                    points={radarPolygonPoints}
                    fill="rgba(37, 99, 235, 0.08)"
                    stroke="#2563eb"
                    strokeWidth="2"
                    className="transition-all duration-700 ease-out"
                  />

                  {/* Axis Text Labels */}
                  {radarAxes.map((axis: any, idx: number) => (
                    <text
                      key={idx}
                      x={axis.textX}
                      y={axis.textY}
                      fill="#64748b"
                      fontSize="9.5"
                      fontWeight="bold"
                      textAnchor="middle"
                      className="font-sans tracking-tight"
                    >
                      {axis.name}
                    </text>
                  ))}

                  {/* dots */}
                  {deptReadiness.map((d: any, idx: number) => {
                    const angle = (idx * 2 * Math.PI) / N - Math.PI / 2;
                    const score = d.readiness_score || 0;
                    const r = R * (score / 100);
                    const x = cx + r * Math.cos(angle);
                    const y = cy + r * Math.sin(angle);
                    return (
                      <circle
                        key={idx}
                        cx={x}
                        cy={y}
                        r="3.5"
                        fill="#2563eb"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="transition-all duration-700 ease-out"
                      />
                    );
                  })}
                </svg>
              ) : (
                <p className="text-slate-400 text-xs italic">Readiness matrix empty.</p>
              )}
            </div>
          </div>

          {/* Bar Chart Visual (Right - 1/3 Width) */}
          <div className="bg-white/75 backdrop-blur-md border border-white/40 shadow-sm rounded-2xl p-6 hover:shadow transition-all duration-300 lg:col-span-1 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-500" /> Compliance Distribution
              </h3>
              <p className="text-[10px] text-slate-400 font-medium font-mono uppercase tracking-wider mt-1">Obligations by Status</p>
            </div>
            
            <div className="space-y-4 py-4 flex-1 flex flex-col justify-center">
              {deptReadiness.map((d: any) => {
                const total = d.total_obligations || 1;
                const compPercent = Math.round((d.compliant / total) * 100);
                const overduePercent = Math.round((d.overdue / total) * 100);
                const missingPercent = Math.round((d.missing_evidence / total) * 100);
                const shortName = d.name === "IT Security" ? "IT" : d.name;

                return (
                  <div key={d.name} className="space-y-1.5">
                    <div className="flex justify-between items-center text-[10.5px] font-bold text-slate-700">
                      <span>{shortName}</span>
                      <span className="font-mono text-slate-500">{d.compliant}/{d.total_obligations} passed</span>
                    </div>
                    {/* Multi-segmented horizontal progress bar */}
                    <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex border border-slate-200/40">
                      <div style={{ width: `${compPercent}%` }} className="h-full bg-emerald-500 transition-all duration-500" title={`Compliant: ${compPercent}%`} />
                      <div style={{ width: `${overduePercent}%` }} className="h-full bg-rose-500 transition-all duration-500" title={`Overdue: ${overduePercent}%`} />
                      <div style={{ width: `${missingPercent}%` }} className="h-full bg-amber-500 transition-all duration-500" title={`Missing Evidence: ${missingPercent}%`} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-around items-center pt-2 border-t border-slate-100 text-[9px] font-mono font-bold uppercase text-slate-400 select-none">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-500" /> Passed</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-rose-500" /> Overdue</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-500" /> Missing</span>
            </div>
          </div>

        </div>

        {/* Dynamic Grounded registry Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.entries(deptRegistry).map(([deptName, deptInfo]: [string, any]) => {
            // Find matched readiness details
            const matchedStats = deptReadiness.find((d: any) => d.name === deptName) || {
              readiness_score: 100,
              total_obligations: 0,
              compliant: 0,
              overdue: 0,
              missing_evidence: 0,
              status: "HEALTHY"
            };

            const isCritical = matchedStats.status === "CRITICAL";

            return (
              <div 
                key={deptName} 
                className="bg-white/75 backdrop-blur-md rounded-2xl border border-white/40 shadow-sm overflow-hidden flex flex-col hover:border-slate-350 hover:shadow transition-all duration-300"
              >
                {/* Header Block */}
                <div className="p-6 border-b border-slate-100 flex-1 space-y-5">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-800 tracking-tight">{deptName}</h4>
                      <span className="text-[9.5px] font-mono font-medium text-slate-400 block mt-0.5">Specialist Registry Profile</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase select-none ${
                        isCritical ? "bg-rose-50 border-rose-100 text-rose-700" : "bg-emerald-50 border-emerald-100 text-emerald-700"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isCritical ? "bg-rose-500" : "bg-emerald-500"} animate-pulse`} />
                        {matchedStats.status}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-blue-50 border border-blue-100 text-blue-700 select-none">
                        {matchedStats.readiness_score}% score
                      </span>
                    </div>
                  </div>

                  {/* Specialist Role */}
                  <div className="space-y-1 bg-slate-50/50 p-3 rounded-xl border border-slate-100/50">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Specialist Role Description</span>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">{deptInfo.role}</p>
                  </div>

                  {/* Score breakdown metrics block */}
                  <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Obligations</span>
                      <span className="text-sm font-black text-slate-800 mt-1 block">{matchedStats.total_obligations}</span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Compliant</span>
                      <span className="text-sm font-black text-emerald-600 mt-1 block">{matchedStats.compliant}</span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Overdue</span>
                      <span className={`text-sm font-black mt-1 block ${matchedStats.overdue > 0 ? "text-rose-600" : "text-slate-800"}`}>{matchedStats.overdue}</span>
                    </div>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Missing</span>
                      <span className={`text-sm font-black mt-1 block ${matchedStats.missing_evidence > 0 ? "text-amber-600" : "text-slate-800"}`}>{matchedStats.missing_evidence}</span>
                    </div>
                  </div>

                  {/* Core Responsibilities */}
                  <div className="space-y-2">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Operational Responsibilities</span>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {deptInfo.responsibilities.map((resp: string, idx: number) => (
                        <li key={idx} className="text-[11px] text-slate-600 flex items-start gap-1.5 leading-normal">
                          <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Timeline Grounded Memory Footer */}
                <div className="p-6 bg-slate-50/50 border-t border-slate-100/60 flex-1 flex flex-col justify-between">
                  <div>
                    <h5 className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Grounded Action timeline (Memory)
                    </h5>

                    {deptInfo.completed_tasks && deptInfo.completed_tasks.length > 0 ? (
                      <div className="space-y-4 max-h-48 overflow-y-auto pr-1">
                        {deptInfo.completed_tasks.map((task: any, idx: number) => (
                          <div key={idx} className="flex gap-3 items-start">
                            <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800 leading-snug line-clamp-2">{task.requirement}</p>
                              <p className="text-[9.5px] font-mono text-slate-400 mt-1">Circular: {task.circular_id}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-mono italic py-2">
                        <ShieldAlert className="w-4 h-4" /> No grounded actions logged in memory.
                      </div>
                    )}
                  </div>
                </div>

              </div>
            );
          })}

          {Object.keys(deptRegistry).length === 0 && (
            <div className="col-span-2 text-center py-16 text-slate-400 bg-white border border-slate-200 rounded-2xl shadow-sm">
              Registry data not initialized.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
