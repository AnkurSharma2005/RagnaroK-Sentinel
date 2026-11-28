"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Building2,
  ShieldCheck,
  MessageSquare,
  Inbox,
  History,
  Workflow,
  FileText,
  ChevronLeft,
  ChevronRight,
  Search
} from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const PUBLIC_ROUTES = ["/login", "/register", "/land"];

function SidebarShell({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <aside
      className={`bg-slate-50 hidden md:flex shrink-0 border-r border-slate-200 h-screen sticky top-0 print:hidden ${
        collapsed ? "w-16" : "w-64"
      }`}
      aria-hidden="true"
    />
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  if (PUBLIC_ROUTES.includes(pathname)) {
    return null;
  }

  if (!mounted) {
    return <SidebarShell collapsed={isCollapsed} />;
  }
  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/tasks", label: "Task Inbox", icon: Inbox },
    { href: "/debate", label: "Agent Debate", icon: MessageSquare },
    { href: "/departments", label: "Departments", icon: Building2 },
    { href: "/audit", label: "Audit Trail", icon: History },
    { href: "/library", label: "Compliance Library", icon: FileText },
    { href: "/rag", label: "RAG Explorer", icon: Search },
    { href: "/workflow", label: "Workflow", icon: Workflow },
  ];

  return (
    <aside
      className={`bg-white text-slate-800 flex flex-col hidden md:flex border-r border-slate-200/80 h-screen sticky top-0 transition-all duration-300 ease-in-out print:hidden ${isCollapsed ? "w-[68px]" : "w-64"
        }`}
    >
      {/* Header / Logo */}
      <div className={`p-4 flex items-center justify-between ${isCollapsed ? "justify-center" : ""}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-md shadow-blue-600/20 shrink-0">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <h1 className="text-[15px] font-bold tracking-tight text-slate-900 truncate">
                RagnaroK
              </h1>
              <p className="text-[9px] font-medium text-slate-400 uppercase tracking-widest font-mono">
                Sentinel
              </p>
            </div>
          )}
        </div>
        {!isCollapsed && (
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      <Separator className="opacity-60" />

      {/* Toggle Button when Collapsed */}
      {isCollapsed && (
        <div className="flex justify-center py-2.5">
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;

          const linkContent = (
            <Link
              key={link.href}
              href={link.href}
              className={`group relative flex items-center rounded-lg text-[13px] font-medium transition-all duration-200 ${isCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5"
                } ${isActive
                  ? "bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-200/60"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-blue-600 transition-all duration-300" />
              )}
              <Icon className={`w-[18px] h-[18px] shrink-0 transition-colors duration-200 ${isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"}`} />
              {!isCollapsed && <span className="truncate">{link.label}</span>}
            </Link>
          );

          if (isCollapsed) {
            return (
              <Tooltip key={link.href}>
                <TooltipTrigger render={linkContent} />
                <TooltipContent side="right" sideOffset={8}>
                  {link.label}
                </TooltipContent>
              </Tooltip>
            );
          }

          return linkContent;
        })}
      </nav>

      <Separator className="opacity-60" />

      {/* User Footer */}
      <div className={`p-4 ${isCollapsed ? "flex justify-center" : ""}`}>
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="w-8 h-8 shrink-0">
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-bold">
              AD
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="text-sm min-w-0">
              <p className="font-semibold text-slate-800 truncate text-[13px]">Admin User</p>
              <p className="text-slate-400 text-[11px] truncate">Chief Compliance</p>
            </div>
          )}
        </div>
        {!isCollapsed ? (
          <button
            onClick={handleLogout}
            className="w-full mt-2 flex items-center justify-center gap-2 py-1.5 px-3 border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-600 rounded-lg text-xs font-semibold transition-colors cursor-pointer select-none"
          >
            <div className="w-3.5 h-3.5" /> Sign Out
          </button>
        ) : (
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="mt-2 p-1.5 border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-600 rounded-lg transition-colors cursor-pointer"
          >
            <div className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
}
