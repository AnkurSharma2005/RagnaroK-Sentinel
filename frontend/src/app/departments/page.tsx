"use client";

import { useEffect, useState } from "react";
import { fetchDepartments } from "@/lib/api";
import { Building2, CheckCircle2, ShieldAlert, Activity } from "lucide-react";

export default function Departments() {
  const [registry, setRegistry] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await fetchDepartments();
        setRegistry(data);
      } catch (err) {
        console.error("Failed to load departments", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Activity className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const departments = registry?.departments || {};

  return (
    <div className="flex-1 overflow-auto bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center z-10 sticky top-0">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-semibold text-slate-800">Department Workspace Registry</h2>
        </div>
      </header>

      <div className="p-8 max-w-5xl mx-auto w-full space-y-6">
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8">
          <h3 className="text-lg font-medium text-slate-900 mb-2">Institutional Grounding Database</h3>
          <p className="text-slate-600 text-sm">
            This registry acts as the dynamic memory for our LangGraph agents. When the CCO agent issues a <code>VERIFIED_PASS</code> verdict, the department's "completed tasks" array is updated here. Future routing and planning agents use this context to make smarter, historically grounded decisions without needing to be re-prompted.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.entries(departments).map(([deptName, deptInfo]: [string, any]) => (
            <div key={deptName} className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <h4 className="text-xl font-bold text-slate-800">{deptName}</h4>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                    Online
                  </span>
                </div>
                
                <div className="mb-4">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Role</p>
                  <p className="text-sm text-slate-700">{deptInfo.role}</p>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Core Responsibilities</p>
                  <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                    {deptInfo.responsibilities.map((resp: string, idx: number) => (
                      <li key={idx} className="truncate">{resp}</li>
                    ))}
                  </ul>
                </div>
              </div>
              
              <div className="p-6 bg-white border-t border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Completed Action Points (Memory)</p>
                
                {deptInfo.completed_tasks && deptInfo.completed_tasks.length > 0 ? (
                  <div className="space-y-3">
                    {deptInfo.completed_tasks.map((task: any, idx: number) => (
                      <div key={idx} className="flex gap-3 text-sm">
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        <div>
                          <p className="text-slate-800 font-medium line-clamp-2">{task.requirement}</p>
                          <p className="text-slate-500 text-xs mt-1">Circular: {task.circular_id}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-slate-500 italic">
                    <ShieldAlert className="w-4 h-4" /> No verified tasks yet.
                  </div>
                )}
              </div>
            </div>
          ))}

          {Object.keys(departments).length === 0 && (
            <div className="col-span-2 text-center py-12 text-slate-500">
              Registry data not found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
