"use client";

import { useEffect, useState } from "react";
import { fetchReadiness, recomputeReadiness } from "@/lib/api";
import {
  Shield,
  Activity,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  FileText,
  Clock,
  Building2,
  TrendingUp,
  AlertCircle
} from "lucide-react";

export default function ReadinessDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    try {
      const stats = await fetchReadiness();
      setData(stats);
      setError(null);
    } catch (err) {
      console.error("Failed to load readiness data", err);
      setError("Failed to retrieve readiness telemetry.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleRecompute = async () => {
    setRecomputing(true);
    try {
      await recomputeReadiness();
      await loadData();
    } catch (err) {
      console.error("Recomputation failed", err);
      alert("Verification cycle recomputation failed.");
    } finally {
      setRecomputing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen text-slate-800">
        <Activity className="w-8 h-8 animate-spin text-blue-600" />
        <p className="mt-4 text-slate-500 text-sm font-medium font-mono uppercase tracking-wider">
          Initializing Telemetry Core...
        </p>
      </div>
    );
  }

  const departments = data?.departments || [];
  const overallReadiness = data?.overall_readiness ?? 0;
  const healthyDepartments = data?.healthy_departments ?? 0;
  const criticalDepartments = data?.critical_departments ?? 0;
  const departmentsAssessed = data?.departments_assessed ?? 0;

  // Radar Chart Calculations
  const cx = 150;
  const cy = 135;
  const R = 85;
  const N = departments.length;

  const radarAxes = departments.map((d: any, idx: number) => {
    const angle = (idx * 2 * Math.PI) / (N || 1) - Math.PI / 2;
    const name = d.name === "IT Security" ? "IT" : d.name;
    return {
      name,
      angle,
      x1: cx,
      y1: cy,
      x2: cx + R * Math.cos(angle),
      y2: cy + R * Math.sin(angle),
      textX: cx + (R + 25) * Math.cos(angle),
      textY: cy + (R + 12) * Math.sin(angle) + 4
    };
  });

  const radarPolygonPoints = N > 0 
    ? departments.map((d: any, idx: number) => {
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

  // Radial progress calculations for Overall Readiness
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (overallReadiness / 100) * circumference;

  return (
    <div className="flex-1 overflow-auto bg-slate-50 flex flex-col min-h-screen text-slate-800">
      
      {/* Premium Header */}
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center sticky top-0 z-20 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-600" />
            Compliance Readiness Scoring
          </h2>
          <p className="text-[11px] text-slate-505 font-medium mt-0.5">
            AI-computed departmental readiness scores based on obligations, evidence, and audit gaps.
          </p>
        </div>
        <div>
          <button
            onClick={handleRecompute}
            disabled={recomputing}
            className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wider uppercase flex items-center gap-2 border transition-all duration-300 transform active:scale-95 select-none cursor-pointer ${
              recomputing
                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                : "bg-blue-50 hover:bg-blue-100 text-blue-600 border-blue-200 hover:border-blue-300 shadow-xs"
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recomputing ? "animate-spin text-slate-400" : "text-blue-600"}`} />
            {recomputing ? "Recomputing..." : "Recompute"}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto p-8 max-w-7xl mx-auto w-full space-y-8">
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-red-600 text-xs">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Card 1: Overall Readiness */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between hover:border-slate-300 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Overall Readiness</span>
              <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{overallReadiness}%</h3>
              <p className="text-[9px] text-emerald-600 font-semibold flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> ↑ from last month
              </p>
            </div>
            <div className="relative flex items-center justify-center shrink-0">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  stroke="#f1f5f9"
                  strokeWidth="5"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  stroke={overallReadiness < 50 ? "#ef4444" : overallReadiness < 80 ? "#f59e0b" : "#10b981"}
                  strokeWidth="5"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500 ease-out"
                />
              </svg>
              <div className="absolute text-[10px] font-bold text-slate-600">
                <Shield className={`w-5 h-5 ${overallReadiness < 70 ? "text-rose-500" : "text-emerald-500"}`} />
              </div>
            </div>
          </div>

          {/* Card 2: Healthy Departments */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between hover:border-slate-300 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Healthy Departments</span>
              <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{healthyDepartments}</h3>
              <p className="text-[9px] text-slate-500 font-medium">of {departmentsAssessed} total assessed</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>

          {/* Card 3: Critical Departments */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between hover:border-slate-300 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Critical Departments</span>
              <h3 className={`text-3xl font-extrabold tracking-tight ${criticalDepartments > 0 ? "text-rose-600" : "text-slate-900"}`}>{criticalDepartments}</h3>
              <p className="text-[9px] text-slate-500 font-medium">require immediate action</p>
            </div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
              criticalDepartments > 0 
                ? "bg-rose-50 text-rose-600 border-rose-100" 
                : "bg-slate-50 text-slate-400 border-slate-200"
            }`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>

          {/* Card 4: Departments Assessed */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between hover:border-slate-300 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Departments Assessed</span>
              <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{departmentsAssessed}</h3>
              <p className="text-[9px] text-slate-500 font-medium">across the institution</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
              <Building2 className="w-5 h-5" />
            </div>
          </div>

        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Radar Chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-slate-300 transition-colors">
            <h4 className="text-sm font-bold text-slate-700 tracking-wide mb-4">Department Readiness Radar</h4>
            
            <div className="flex items-center justify-center h-72">
              {N > 0 ? (
                <svg className="w-80 h-72" viewBox="0 0 300 270">
                  {/* Concentric grids */}
                  {radarGridPaths.map((points: string, gridIdx: number) => (
                    <polygon
                      key={gridIdx}
                      points={points}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  ))}
                  
                  {/* Outer Grid Circle Labels */}
                  <circle cx={cx} cy={cy} r={R} fill="none" stroke="#e2e8f0" strokeWidth="1" />
                  <circle cx={cx} cy={cy} r={R * 0.75} fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
                  <circle cx={cx} cy={cy} r={R * 0.5} fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
                  <circle cx={cx} cy={cy} r={R * 0.25} fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
                  
                  {/* Percentage grid annotations */}
                  <text x={cx + 3} y={cy - R + 10} fill="#64748b" fontSize="7" fontWeight="bold">100</text>
                  <text x={cx + 3} y={cy - R * 0.75 + 10} fill="#64748b" fontSize="7" fontWeight="bold">75</text>
                  <text x={cx + 3} y={cy - R * 0.5 + 10} fill="#64748b" fontSize="7" fontWeight="bold">50</text>
                  <text x={cx + 3} y={cy - R * 0.25 + 10} fill="#64748b" fontSize="7" fontWeight="bold">25</text>
                  
                  {/* Axes lines */}
                  {radarAxes.map((axis: any, idx: number) => (
                    <line
                      key={idx}
                      x1={axis.x1}
                      y1={axis.y1}
                      x2={axis.x2}
                      y2={axis.y2}
                      stroke="#e2e8f0"
                      strokeWidth="1.5"
                    />
                  ))}

                  {/* Filled score polygon */}
                  <polygon
                    points={radarPolygonPoints}
                    fill="rgba(59, 130, 246, 0.06)"
                    stroke="#3b82f6"
                    strokeWidth="2.5"
                    className="transition-all duration-500 ease-out"
                  />

                  {/* Outer vertices labels */}
                  {radarAxes.map((axis: any, idx: number) => (
                    <text
                      key={idx}
                      x={axis.textX}
                      y={axis.textY}
                      fill="#64748b"
                      fontSize="9"
                      fontWeight="bold"
                      textAnchor="middle"
                      className="font-mono tracking-tight"
                    >
                      {axis.name}
                    </text>
                  ))}

                  {/* Small dots on score points */}
                  {departments.map((d: any, idx: number) => {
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
                        r="4"
                        fill="#3b82f6"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="transition-all duration-500 ease-out"
                      />
                    );
                  })}
                </svg>
              ) : (
                <p className="text-slate-400 text-xs italic">No department coordinates loaded.</p>
              )}
            </div>
          </div>

          {/* Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-slate-300 transition-colors flex flex-col justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-700 tracking-wide mb-6">Score by Department</h4>
              
              <div className="space-y-6 py-2">
                {departments.map((d: any, idx: number) => {
                  const score = d.readiness_score || 0;
                  const displayName = d.name === "IT Security" ? "IT" : d.name;
                  
                  return (
                    <div key={idx} className="flex items-center gap-4">
                      {/* Name Label */}
                      <span className="w-24 text-right text-xs font-semibold text-slate-505 font-mono tracking-tight">
                        {displayName}
                      </span>
                      
                      {/* Bar Container */}
                      <div className="flex-1 relative flex items-center">
                        {/* Horizontal background scale gridlines */}
                        <div className="absolute inset-0 flex justify-between pointer-events-none">
                          <span className="border-r border-slate-100 h-full w-[1px]"></span>
                          <span className="border-r border-slate-100 h-full w-[1px]"></span>
                          <span className="border-r border-slate-100 h-full w-[1px]"></span>
                          <span className="border-r border-slate-100 h-full w-[1px]"></span>
                          <span className="border-r border-slate-100 h-full w-[1px]"></span>
                        </div>

                        {/* Actual progress bar */}
                        <div className="w-full bg-slate-100 h-3.5 rounded-md overflow-hidden relative border border-slate-200/50">
                          <div
                            className={`h-full rounded-md transition-all duration-700 ease-out ${
                              score < 50 
                                ? "bg-gradient-to-r from-rose-600/80 to-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.15)]" 
                                : score < 80 
                                ? "bg-gradient-to-r from-amber-600/80 to-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.15)]" 
                                : "bg-gradient-to-r from-emerald-600/80 to-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.15)]"
                            }`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                      </div>

                      {/* Numeric Label */}
                      <span className="w-10 text-xs font-bold text-slate-655 font-mono text-left">
                        {score}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grid ticks values label at bottom */}
            <div className="flex justify-between pl-[112px] pr-[56px] text-[9px] font-bold text-slate-400 font-mono mt-4">
              <span>0</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>

        </div>

        {/* Detailed Cards Section */}
        <div>
          <h4 className="text-sm font-bold text-slate-700 tracking-wide mb-6">Department Detail Cards</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {departments.map((d: any, idx: number) => {
              const score = d.readiness_score || 0;
              const status = d.status || "HEALTHY";
              const displayName = d.name === "IT Security" ? "IT" : d.name;
              
              return (
                <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-slate-300 transition-all duration-305 flex flex-col space-y-6">
                  
                  {/* Card Title & Status Badge */}
                  <div className="flex justify-between items-center">
                    <h5 className="text-sm font-bold text-slate-800 flex items-center gap-2 tracking-tight">
                      <Building2 className="w-4 h-4 text-slate-500" />
                      {displayName}
                    </h5>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold border ${
                      status === "CRITICAL"
                        ? "bg-rose-50 text-rose-600 border-rose-200"
                        : "bg-emerald-50 text-emerald-600 border-emerald-200"
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${status === "CRITICAL" ? "bg-rose-500 animate-pulse" : "bg-emerald-500"}`}></span>
                      {status}
                    </span>
                  </div>

                  {/* Readiness Score Progress */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-end text-xs font-mono">
                      <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Readiness Score</span>
                      <span className="text-slate-600 font-bold">
                        <span className="text-base font-extrabold text-slate-800">{score}</span>/100
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-750 ease-out ${
                          score < 50 ? "bg-rose-500" : score < 80 ? "bg-amber-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>

                  {/* Score breakdown metrics grid */}
                  <div className="grid grid-cols-2 gap-4 pt-1">
                    
                    {/* Item 1: Total Obligations */}
                    <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <FileText className="w-4 h-4 text-blue-500" />
                      <div>
                        <span className="text-slate-800 text-xs font-extrabold block font-mono">{d.total_obligations}</span>
                        <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Total Obligations</span>
                      </div>
                    </div>

                    {/* Item 2: Compliant */}
                    <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <div>
                        <span className="text-slate-800 text-xs font-extrabold block font-mono">{d.compliant}</span>
                        <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Compliant</span>
                      </div>
                    </div>

                    {/* Item 3: Overdue */}
                    <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <Clock className="w-4 h-4 text-rose-505" />
                      <div>
                        <span className="text-slate-805 text-xs font-extrabold block font-mono">{d.overdue}</span>
                        <span className="text-[9px] font-semibold text-slate-404 uppercase tracking-wider block">Overdue</span>
                      </div>
                    </div>

                    {/* Item 4: Missing Evidence */}
                    <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <AlertTriangle className="w-4 h-4 text-amber-505" />
                      <div>
                        <span className="text-slate-805 text-xs font-extrabold block font-mono">{d.missing_evidence}</span>
                        <span className="text-[9px] font-semibold text-slate-404 uppercase tracking-wider block">Missing Evidence</span>
                      </div>
                    </div>

                  </div>

                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
