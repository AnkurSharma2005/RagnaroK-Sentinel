"use client";

import { useState } from "react";
import { FileText, Filter, Download, ArrowUpRight, Search, FileDown } from "lucide-react";

export default function DocumentsPage() {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const docs = [
    { id: "DOC-2026-001", name: "RBI/2025-26/102 Master Direction on Digital Payments Security", type: "Circular", date: "2026-05-12", size: "2.4 MB", status: "Extracted", maps: 15 },
    { id: "DOC-2026-002", name: "SEBI Cybersecurity Audit & Governance Policy for Intermediaries", type: "Circular", date: "2026-04-18", size: "1.8 MB", status: "Extracted", maps: 8 },
    { id: "EVI-IT-102", name: "Firewall Policy Review & Audit Report Q1 2026", type: "Evidence", date: "2026-06-01", size: "4.2 MB", status: "Verified", maps: 1 },
    { id: "EVI-RM-044", name: "Business Continuity Plan (BCP) Core Banking System", type: "Evidence", date: "2026-05-28", size: "12.1 MB", status: "Pending Verification", maps: 2 },
    { id: "MAP-IT-009", name: "Management Action Plan - Multi-Factor Authentication", type: "MAP Document", date: "2026-05-15", size: "850 KB", status: "Under Execution", maps: 4 }
  ];

  const filteredDocs = docs.filter(doc => {
    const matchesFilter = filter === "all" || doc.type.toLowerCase() === filter.toLowerCase() || (filter === "evidence" && doc.type === "Evidence");
    const matchesSearch = doc.name.toLowerCase().includes(search.toLowerCase()) || doc.id.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1b294a] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Compliance Document Repository</h1>
          <p className="text-sm text-slate-400 mt-1 font-medium">Browse regulatory policy circulars, action plans, and audit evidence files.</p>
        </div>
        <button className="flex items-center gap-2 bg-[#0e2246] hover:bg-[#122e5e] text-blue-400 hover:text-white px-4 py-2 border border-blue-500/20 rounded-lg text-sm font-semibold transition-colors shrink-0">
          <Download className="w-4 h-4" /> Export Repository Index
        </button>
      </div>

      {/* Filter Options */}
      <div className="flex flex-col md:flex-row justify-between gap-4">
        
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#0d162d] border border-[#1b294a] rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <button 
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              filter === "all" 
                ? "bg-blue-600 border-blue-500 text-white" 
                : "bg-[#0b1426] border-[#1b294a] text-slate-400 hover:text-white"
            }`}
          >
            All Documents
          </button>
          <button 
            onClick={() => setFilter("circular")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              filter === "circular" 
                ? "bg-blue-600 border-blue-500 text-white" 
                : "bg-[#0b1426] border-[#1b294a] text-slate-400 hover:text-white"
            }`}
          >
            RBI/SEBI Circulars
          </button>
          <button 
            onClick={() => setFilter("evidence")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              filter === "evidence" 
                ? "bg-blue-600 border-blue-500 text-white" 
                : "bg-[#0b1426] border-[#1b294a] text-slate-400 hover:text-white"
            }`}
          >
            Submitted Evidence
          </button>
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl overflow-hidden shadow-lg shadow-black/25">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1b294a] bg-[#0e172c]/40 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                <th className="py-4 px-6">ID / Type</th>
                <th className="py-4 px-6">Name</th>
                <th className="py-4 px-6">Date Ingested</th>
                <th className="py-4 px-6">Size</th>
                <th className="py-4 px-6">Extraction Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b294a]/30 text-xs">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-[#0d162d]/40 transition-colors">
                  <td className="py-4.5 px-6 whitespace-nowrap">
                    <div className="space-y-1">
                      <span className="font-semibold text-white">{doc.id}</span>
                      <p className="text-[10px] text-blue-400 font-medium">{doc.type}</p>
                    </div>
                  </td>
                  <td className="py-4.5 px-6 font-medium text-slate-200">
                    <div className="flex items-center gap-2 max-w-[350px] md:max-w-[500px]">
                      <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                      <span className="truncate">{doc.name}</span>
                    </div>
                  </td>
                  <td className="py-4.5 px-6 text-slate-400 whitespace-nowrap">{doc.date}</td>
                  <td className="py-4.5 px-6 text-slate-400 whitespace-nowrap">{doc.size}</td>
                  <td className="py-4.5 px-6 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                      doc.status === 'Verified' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      doc.status === 'Extracted' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-4.5 px-6 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-3.5">
                      <button className="text-slate-400 hover:text-white transition-colors" title="Download Original">
                        <FileDown className="w-4 h-4" />
                      </button>
                      <button className="text-blue-400 hover:text-blue-300 transition-colors" title="Open Map Points">
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredDocs.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-500 text-sm">
                    No documents found matching search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
