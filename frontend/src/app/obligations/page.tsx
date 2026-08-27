"use client";

import { useState } from "react";
import { Scale, CheckCircle2, AlertCircle, Clock, ShieldAlert, Search, Filter } from "lucide-react";

export default function ObligationsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const obligations = [
    {
      id: "OBL-001",
      regulation: "Digital Payments Security MD 2026 Sec 4.1",
      obligation: "Implement Multi-Factor Authentication (MFA) for all digital transactions including mobile banking and UPI nodes.",
      department: "IT Security",
      status: "Compliant",
      criticality: "High"
    },
    {
      id: "OBL-002",
      regulation: "Digital Payments Security MD 2026 Sec 5.3",
      obligation: "Mandatory daily transaction limit configurations for high-risk corporate internet banking accounts.",
      department: "Operations",
      status: "Pending Evidence",
      criticality: "High"
    },
    {
      id: "OBL-003",
      regulation: "Cybersecurity Audit Framework Sec 12",
      obligation: "Conduct bi-annual external vulnerability assessment and penetration testing (VAPT) on core databases.",
      department: "IT Security",
      status: "Compliant",
      criticality: "Critical"
    },
    {
      id: "OBL-004",
      regulation: "RBI BCP Guidelines 2025 Sec 2",
      obligation: "Maintain secondary data center (DR Site) switchover testing logs with RTO < 2 hours.",
      department: "Risk Management",
      status: "Pending Evidence",
      criticality: "Critical"
    },
    {
      id: "OBL-005",
      regulation: "SEBI Governance Policy Sec 8.4",
      obligation: "Provide mandatory quarterly cybersecurity awareness training to all Board of Directors.",
      department: "Compliance",
      status: "Non-Compliant",
      criticality: "Medium"
    }
  ];

  const filteredObligations = obligations.filter(obl => {
    const matchesStatus = statusFilter === "all" || obl.status.toLowerCase().replace(/ /g, "-") === statusFilter;
    const matchesSearch = obl.obligation.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          obl.regulation.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          obl.department.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <Scale className="w-6 h-6 text-blue-500" /> Regulatory Compliance Obligations
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">
          List of audited rules and operational directives active across bank departments.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by regulation, department or text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0d162d] border border-[#1b294a] rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Status filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {["all", "compliant", "pending-evidence", "non-compliant"].map((stat) => (
            <button
              key={stat}
              onClick={() => setStatusFilter(stat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize transition-all ${
                statusFilter === stat
                  ? "bg-blue-600 border-blue-500 text-white"
                  : "bg-[#0b1426] border-[#1b294a] text-slate-400 hover:text-white"
              }`}
            >
              {stat.replace(/-/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Obligations Grid/List */}
      <div className="space-y-4">
        {filteredObligations.map((obl) => (
          <div key={obl.id} className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 hover:border-slate-700 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[10px] font-bold bg-[#0e1c38] text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded tracking-wide uppercase">
                  {obl.id}
                </span>
                <span className="text-xs text-slate-400 font-semibold">{obl.regulation}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                  obl.criticality === "Critical" ? "bg-red-500/10 text-red-400 border-red-500/20" :
                  obl.criticality === "High" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                  "bg-slate-500/10 text-slate-400 border-slate-500/20"
                }`}>
                  {obl.criticality} Priority
                </span>
              </div>
              <h3 className="text-sm font-semibold text-white leading-relaxed">{obl.obligation}</h3>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-slate-400 uppercase">Department:</span>
                <span className="text-[10px] font-bold text-slate-300 bg-[#080f1e] px-2 py-0.5 rounded border border-[#1b294a]">{obl.department}</span>
              </div>
            </div>

            {/* Status Button */}
            <div className="shrink-0 flex items-center gap-3">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase border ${
                obl.status === "Compliant" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                obl.status === "Pending Evidence" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                "bg-red-500/10 text-red-400 border-red-500/20"
              }`}>
                {obl.status === "Compliant" && <CheckCircle2 className="w-4 h-4" />}
                {obl.status === "Pending Evidence" && <Clock className="w-4 h-4" />}
                {obl.status === "Non-Compliant" && <ShieldAlert className="w-4 h-4" />}
                {obl.status}
              </span>
            </div>
          </div>
        ))}

        {filteredObligations.length === 0 && (
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-12 text-center text-slate-500 text-sm">
            No compliance obligations found matching your criteria.
          </div>
        )}
      </div>

    </div>
  );
}
