"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Upload, 
  FileText, 
  Scale, 
  Kanban, 
  Network, 
  Activity, 
  ShieldCheck, 
  FolderOpen, 
  Zap, 
  History, 
  BarChart3, 
  FileSpreadsheet, 
  Settings,
  ChevronLeft
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/upload", label: "Upload", icon: Upload },
    { href: "/documents", label: "Documents", icon: FileText },
    { href: "/obligations", label: "Obligations", icon: Scale },
    { href: "/map-board", label: "MAP Board", icon: Kanban },
    { href: "/knowledge-graph", label: "Knowledge Graph", icon: Network },
    { href: "/drift-analyzer", label: "Drift Analyzer", icon: Activity },
    { href: "/readiness", label: "Readiness", icon: ShieldCheck },
    { href: "/evidence", label: "Evidence", icon: FolderOpen },
    { href: "/impact", label: "Impact", icon: Zap },
    { href: "/audit-trail", label: "Audit Trail", icon: History },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/reports", label: "Reports", icon: FileSpreadsheet },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside className="w-64 bg-[#050a16] text-slate-300 flex flex-col hidden md:flex border-r border-[#1b294a] h-screen sticky top-0 shrink-0 z-50">
      {/* Branding Header */}
      <div className="p-6 border-b border-[#1b294a] flex items-center gap-3">
        <div className="p-1.5 rounded-lg bg-blue-600/10 border border-blue-500/20">
          <ShieldCheck className="w-7 h-7 text-blue-500" />
        </div>
        <div>
          <h1 className="text-md font-bold tracking-wider text-white uppercase leading-none">Suraksha OS</h1>
          <p className="text-[9px] font-semibold text-blue-400 tracking-widest uppercase mt-1">AI Compliance</p>
        </div>
      </div>
      
      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5 scrollbar-thin scrollbar-thumb-slate-800">
        {links.map((link) => {
          const Icon = link.icon;
          // Active if pathname matches or if it's the root matching dashboard
          const isActive = pathname === link.href || (link.href === "/dashboard" && pathname === "/");
          
          return (
            <Link 
              key={link.href} 
              href={link.href}
              className={`group flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive 
                  ? "bg-[#0d162d]/80 text-white border-r-[3px] border-blue-500" 
                  : "hover:bg-[#0d162d]/40 hover:text-slate-100 text-slate-400"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-[18px] h-[18px] transition-colors ${
                  isActive ? "text-blue-400" : "text-slate-500 group-hover:text-slate-300"
                }`} />
                <span>{link.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>
      
      {/* Footer / Profile Collapsed indicator */}
      <div className="p-4 border-t border-[#1b294a] bg-[#03060f] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#1e293b] border border-[#1b294a] flex items-center justify-center font-bold text-xs text-white">
            N
          </div>
          <div className="text-xs">
            <p className="font-semibold text-slate-200">Compliance Unit</p>
            <p className="text-slate-500 text-[10px]">Sentinel Node</p>
          </div>
        </div>
        <button className="p-1.5 rounded-md text-slate-500 hover:text-slate-200 hover:bg-[#0d162d] transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
