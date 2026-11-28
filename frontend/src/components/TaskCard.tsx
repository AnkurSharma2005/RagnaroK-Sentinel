"use client";

import { CheckCircle, AlertTriangle, AlertCircle, FileText, User } from "lucide-react";

interface TaskCardProps {
  task: any;
  onClick: () => void;
}

export function TaskCard({ task, onClick }: TaskCardProps) {
  const dept = task.assigned_departments?.[0] || "Unassigned";

  // Colors for each department
  const getDeptColor = (d: string) => {
    switch (d.trim().toLowerCase()) {
      case "it security":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      case "risk management":
        return "bg-purple-50 text-purple-700 border-purple-100";
      case "operations":
        return "bg-amber-50 text-amber-700 border-amber-100";
      case "compliance":
        return "bg-blue-50 text-blue-700 border-blue-100";
      default:
        return "bg-slate-50 text-slate-700 border-slate-100";
    }
  };

  // Avatar initials based on department
  const getDeptInitials = (d: string) => {
    if (d.toLowerCase().includes("it")) return "IT";
    if (d.toLowerCase().includes("risk")) return "RM";
    if (d.toLowerCase().includes("ops") || d.toLowerCase().includes("operations")) return "OP";
    if (d.toLowerCase().includes("compliance")) return "CO";
    return "UA";
  };

  const getStatusIcon = (status: string) => {
    if (status === "VERIFIED_PASS") return <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />;
    if (status === "VERIFIED_FAIL") return <AlertTriangle className="w-3.5 h-3.5 text-red-500" />;
    if (status === "VERIFICATION_ERROR") return <AlertCircle className="w-3.5 h-3.5 text-rose-500" />;
    return null;
  };

  const getActionTypeBadge = (type: string | undefined) => {
    if (!type) return null;
    switch (type) {
      case "SYSTEM_CHANGE":
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-100/80 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase leading-none">Sys</span>;
      case "PROCEDURAL":
        return <span className="bg-blue-50 text-blue-700 border border-blue-100/80 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase leading-none">Proc</span>;
      case "REPORTING":
        return <span className="bg-amber-50 text-amber-700 border border-amber-100/80 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase leading-none">Rep</span>;
      default:
        return <span className="bg-slate-50 text-slate-650 border border-slate-200 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase leading-none">{type.slice(0, 4)}</span>;
    }
  };

  return (
    <div
      onClick={onClick}
      className="bg-white border border-slate-200/80 rounded-sm p-4 shadow-sm hover:shadow-md hover:border-blue-400 transition-all duration-200 cursor-pointer flex flex-col gap-3 group relative select-none"
    >
      {/* Department & Status tag row */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${getDeptColor(
              dept
            )}`}
          >
            {dept.toUpperCase()}
          </span>
          {getActionTypeBadge(task.action_type)}
        </div>
        <div className="flex items-center gap-1.5">
          {getStatusIcon(task.status)}
        </div>
      </div>

      {/* Directive & Clause Reference Info Pill */}
      {(task.circular_ref || task.clause_reference) && (
        <div className="flex items-center gap-1.5 text-[9px] font-mono font-semibold text-slate-400 bg-slate-50/80 px-2 py-0.5 rounded border border-slate-100 w-fit max-w-full">
          {task.circular_ref && (
            <span className="truncate max-w-[100px]" title={task.circular_ref}>
              {task.circular_ref}
            </span>
          )}
          {task.circular_ref && task.clause_reference && <span className="text-slate-300 font-bold">•</span>}
          {task.clause_reference && (
            <span className="truncate max-w-[110px] text-slate-500 font-bold" title={task.clause_reference}>
              Ref: {task.clause_reference}
            </span>
          )}
        </div>
      )}

      {/* Requirement text */}
      <p className="text-slate-800 text-xs font-semibold leading-relaxed line-clamp-3 group-hover:text-slate-900">
        {task.requirement}
      </p>

      {/* Card Footer */}
      <div className="flex justify-between items-center border-t border-slate-100/80 pt-2.5 mt-1">
        <div className="flex items-center gap-1.5 text-slate-400">
          <FileText className="w-3.5 h-3.5 text-slate-300" />
          <span className="text-[10px] font-mono font-bold tracking-tight text-slate-400">
            MAP-{task.id}
          </span>
        </div>
        
        {/* Avatar circle */}
        <div
          className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-bold text-white shadow-inner shrink-0 ${
            dept.trim().toLowerCase() === "it security"
              ? "bg-emerald-500"
              : dept.trim().toLowerCase() === "risk management"
              ? "bg-purple-500"
              : dept.trim().toLowerCase() === "operations"
              ? "bg-amber-500"
              : "bg-blue-500"
          }`}
          title={`Assigned to ${dept}`}
        >
          {getDeptInitials(dept)}
        </div>
      </div>
    </div>
  );
}
