"use client";

import { useEffect, useState } from "react";
import { fetchStats, fetchCirculars } from "@/lib/api";
import {
  FileText,
  CheckCircle,
  AlertCircle,
  Clock,
  Activity,
  ArrowRight,
  TrendingUp,
  ShieldAlert
} from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [circulars, setCirculars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [statsData, circularsData] = await Promise.all([
          fetchStats(),
          fetchCirculars()
        ]);
        setStats(statsData);
        setCirculars(circularsData);
      } catch (err) {
        console.error("Failed to load dashboard data", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] bg-[#080f1e]">
        <div className="flex flex-col items-center text-blue-500">
          <Activity className="w-8 h-8 animate-spin" />
          <p className="mt-4 text-slate-400 font-medium">Loading RagnaroK Sentinel...</p>
        </div>
      </div>
    );
  }

  const verifiedMaps = stats?.map_status_breakdown?.['VERIFIED_PASS'] || 0;
  const pendingMaps = stats?.total_maps - verifiedMaps || 0;

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="flex justify-between items-center border-b border-[#1b294a] pb-5">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Executive Overview</h2>
          <p className="text-sm text-slate-400 mt-1">Real-time status of ingested RBI regulations and extracted action points.</p>
        </div>
        <div className="flex items-center gap-2 bg-[#0b1426] border border-[#1b294a] px-3.5 py-1.5 rounded-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-xs font-semibold text-slate-300">System Node: ACTIVE</span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Circulars */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-blue-500/20 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Total Ingested Circulars</p>
              <h3 className="text-3xl font-bold text-white tracking-tight">{stats?.total_circulars || 0}</h3>
            </div>
            <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Pending MAPs */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-amber-500/20 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Pending MAP Action Points</p>
              <h3 className="text-3xl font-bold text-amber-500 tracking-tight">{pendingMaps}</h3>
            </div>
            <div className="p-3 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Verified Compliant */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-emerald-500/20 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Verified Compliant MAPs</p>
              <h3 className="text-3xl font-bold text-emerald-500 tracking-tight">{verifiedMaps}</h3>
            </div>
            <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Active Circulars Feed */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-lg font-bold text-white tracking-tight">Recent Regulatory Circulars</h3>

          {circulars.map((circ, index) => (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              key={circ.circular_id} 
              className="bg-[#0b1426] border border-[#1b294a] rounded-xl overflow-hidden shadow-lg shadow-black/20"
            >
              <div className="p-5 border-b border-[#1b294a]/60 bg-[#0e172c]/40 flex justify-between items-center">
                <div>
                  <h4 className="text-md font-bold text-blue-400">{circ.ref_num}</h4>
                  <p className="text-[11px] text-slate-400 mt-1">ID: {circ.circular_id}</p>
                </div>
                <span className="text-xs font-semibold text-slate-300 bg-[#080f1e] border border-[#1b294a] px-2.5 py-1 rounded">
                  {circ.date}
                </span>
              </div>

              <div className="divide-y divide-[#1b294a]/40">
                {circ.maps?.map((map: any) => (
                  <div key={map.id} className="p-5 hover:bg-[#0d162d]/40 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-3 flex-1">
                        <h5 className="text-sm font-semibold text-slate-200">
                          Requirement: {map.requirement}
                        </h5>
                        <div className="flex flex-wrap items-center gap-2">
                          {map.assigned_departments?.map((dept: string) => (
                            <span key={dept} className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#0d2246] text-blue-400 border border-blue-500/20">
                              {dept}
                            </span>
                          ))}

                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            map.status === 'VERIFIED_PASS' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            map.status === 'PENDING_HUMAN_APPROVAL' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-[#0d162d] text-slate-400 border-[#1b294a]'
                          }`}>
                            {map.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                      <button className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 shrink-0">
                        Details <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {(!circ.maps || circ.maps.length === 0) && (
                  <div className="p-5 text-center text-sm text-slate-400">
                    No MAPs extracted for this circular yet.
                  </div>
                )}
              </div>
            </motion.div>
          ))}

          {circulars.length === 0 && (
            <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-12 text-center">
              <AlertCircle className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white">No Circulars Found</h3>
              <p className="text-slate-400 mt-1 text-sm">Trigger the backend pipeline to ingest new RBI circulars.</p>
            </div>
          )}
        </div>

        {/* Pipeline Status Sidebar */}
        <div className="space-y-6">
          
          {/* Pipeline Status Card */}
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6">
            <h3 className="text-md font-bold text-white tracking-tight mb-4">Pipeline Status</h3>

            <div className="space-y-3">
              {Object.entries(stats?.map_status_breakdown || {}).map(([status, count]: [string, any]) => (
                <div key={status} className="flex justify-between items-center border-b border-[#1b294a]/30 pb-2.5 last:border-0 last:pb-0">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{status.replace(/_/g, ' ')}</span>
                  <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-[11px] font-bold bg-[#0d162d] text-blue-400 border border-[#1b294a] min-w-[2rem]">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Department Status Card */}
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6">
            <h3 className="text-md font-bold text-white tracking-tight mb-4">Department Registry</h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-2 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> IT Security
                </span>
                <span className="font-semibold text-slate-200">Online</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-2 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Risk Management
                </span>
                <span className="font-semibold text-slate-200">Online</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-2 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Operations
                </span>
                <span className="font-semibold text-slate-200">Online</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-2 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Compliance
                </span>
                <span className="font-semibold text-slate-200">Online</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
