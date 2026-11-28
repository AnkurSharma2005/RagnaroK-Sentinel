"use client";

import { useEffect, useState } from "react";
import { fetchCirculars } from "@/lib/api";
import { TaskCard } from "@/components/TaskCard";
import { TaskDetailModal } from "@/components/TaskDetailModal";
import { 
  Activity, Search, Filter, RefreshCw, 
  CheckCircle, Briefcase, HelpCircle, Layers,
  Code, AlertCircle, UploadCloud, X
} from "lucide-react";

export default function TaskBoard() {
  const [circulars, setCirculars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("All");
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const data = await fetchCirculars();
      setCirculars(data);
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading && circulars.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <Activity className="w-8 h-8 animate-spin text-blue-600" />
          <p className="text-xs font-semibold text-slate-500">Loading Compliance Board...</p>
        </div>
      </div>
    );
  }

  // Flatten MAPs from all circulars and attach metadata
  const allTasks = circulars.flatMap(c => 
    (c.maps || []).map((m: any) => ({
      ...m,
      circular_ref: c.ref_num,
      circular_date: c.date
    }))
  );

  // Apply search query and department filter
  const filteredTasks = allTasks.filter(t => {
    const matchesSearch = 
      t.requirement.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.circular_ref && t.circular_ref.toLowerCase().includes(searchQuery.toLowerCase())) ||
      `map-${t.id}`.includes(searchQuery.toLowerCase());
      
    const dept = t.assigned_departments?.[0] || "Unassigned";
    const matchesDept = selectedDept === "All" || dept.trim().toLowerCase() === selectedDept.trim().toLowerCase();
    
    return matchesSearch && matchesDept;
  });

  // Categorize tasks into Kanban Columns
  const todoTasks = filteredTasks.filter(t => t.status === "PENDING_ROUTING" || t.status === "PENDING_PROPOSAL");
  const inProgressTasks = filteredTasks.filter(t => t.status === "PENDING_HUMAN_APPROVAL");
  const inReviewTasks = filteredTasks.filter(t => t.status === "PENDING_VERIFICATION");
  const doneTasks = filteredTasks.filter(t => t.status === "VERIFIED_PASS" || t.status === "VERIFIED_FAIL" || t.status === "VERIFICATION_ERROR");

  const selectedTask = allTasks.find(t => t.id === selectedTaskId) || null;
  const activeTask = selectedTask;

  const departments = ["All", "Compliance", "Risk Management", "Operations", "IT Security"];

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 relative">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-20 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Projects</span>
              <span className="text-slate-300 text-xs">/</span>
              <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">RAGnarok Sentinel</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight mt-0.5">Regulatory Compliance Board</h2>
          </div>
        </div>

        {/* Board Stats */}
        <div className="flex items-center gap-6 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-[11px] font-medium shadow-inner">
          <div className="flex items-center gap-1.5 text-slate-500">
            <span className="w-2 h-2 rounded-full bg-slate-400"></span>
            To Do: <strong className="text-slate-800">{allTasks.filter(t => t.status === "PENDING_ROUTING" || t.status === "PENDING_PROPOSAL").length}</strong>
          </div>
          <div className="w-px h-3.5 bg-slate-200" />
          <div className="flex items-center gap-1.5 text-amber-600">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            In Progress: <strong className="text-slate-800">{allTasks.filter(t => t.status === "PENDING_HUMAN_APPROVAL").length}</strong>
          </div>
          <div className="w-px h-3.5 bg-slate-200" />
          <div className="flex items-center gap-1.5 text-blue-600">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            In Review: <strong className="text-slate-800">{allTasks.filter(t => t.status === "PENDING_VERIFICATION").length}</strong>
          </div>
          <div className="w-px h-3.5 bg-slate-200" />
          <div className="flex items-center gap-1.5 text-emerald-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Done: <strong className="text-slate-800">{allTasks.filter(t => t.status.startsWith("VERIFIED")).length}</strong>
          </div>
        </div>
      </header>

      {/* Notification Toast */}
      {notification && (
        <div className={`mx-6 mt-3 p-3 rounded-xl border flex items-start gap-3 text-xs font-semibold animate-fade-in-up ${
          notification.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
          <span className="flex-1 leading-relaxed">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Control Bar: Filters, Search & Refresh */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
        {/* Search & Dept dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Search by ID, text or circular..."
              className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 bg-slate-50/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-2 py-1 rounded-lg">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mr-1">Owner:</span>
            <div className="flex items-center gap-1">
              {departments.map((dept) => (
                <button
                  key={dept}
                  onClick={() => setSelectedDept(dept)}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                    selectedDept === dept
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-600 hover:text-slate-850 hover:bg-slate-50 border-slate-200"
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Refresh button */}
        <button 
          onClick={loadData}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer select-none self-end md:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Sync Board
        </button>
      </div>

      {/* Board Layout Grid */}
      <main className="flex-1 overflow-x-auto overflow-y-hidden p-6">
        <div className="flex gap-6 h-full min-w-[1000px]">
          
          {/* Column 1: TO DO */}
          <div className="flex-1 flex flex-col bg-slate-100/60 rounded-xl border border-slate-200/60 min-w-[240px] max-w-[320px] h-full shadow-inner">
            <div className="p-3.5 flex justify-between items-center border-b border-slate-200 shrink-0">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-slate-400" /> To Do
              </h3>
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold">{todoTasks.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100">
              {todoTasks.map(task => (
                <TaskCard key={task.id} task={task} onClick={() => setSelectedTaskId(task.id)} />
              ))}
              {todoTasks.length === 0 && (
                <div className="h-24 flex items-center justify-center border-2 border-dashed border-slate-200 rounded-xl text-[10px] text-slate-400 text-center p-4">
                  No tasks to do
                </div>
              )}
            </div>
          </div>

          {/* Column 2: IN PROGRESS */}
          <div className="flex-1 flex flex-col bg-amber-50/15 rounded-xl border border-amber-100 min-w-[240px] max-w-[320px] h-full shadow-inner">
            <div className="p-3.5 flex justify-between items-center border-b border-amber-100 shrink-0 bg-amber-50/20">
              <h3 className="text-xs font-bold text-amber-800 uppercase tracking-widest flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-amber-550 animate-pulse" /> In Progress
              </h3>
              <span className="bg-amber-100/80 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">{inProgressTasks.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100">
              {inProgressTasks.map(task => (
                <TaskCard key={task.id} task={task} onClick={() => setSelectedTaskId(task.id)} />
              ))}
              {inProgressTasks.length === 0 && (
                <div className="h-24 flex items-center justify-center border-2 border-dashed border-amber-200/50 rounded-xl text-[10px] text-amber-600/70 text-center p-4">
                  No tasks in progress
                </div>
              )}
            </div>
          </div>

          {/* Column 3: IN REVIEW */}
          <div className="flex-1 flex flex-col bg-blue-50/15 rounded-xl border border-blue-100 min-w-[240px] max-w-[320px] h-full shadow-inner">
            <div className="p-3.5 flex justify-between items-center border-b border-blue-100 shrink-0 bg-blue-50/20">
              <h3 className="text-xs font-bold text-blue-800 uppercase tracking-widest flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-blue-550" /> In Review
              </h3>
              <span className="bg-blue-100/80 text-blue-800 px-2 py-0.5 rounded text-[10px] font-bold">{inReviewTasks.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100">
              {inReviewTasks.map(task => (
                <TaskCard key={task.id} task={task} onClick={() => setSelectedTaskId(task.id)} />
              ))}
              {inReviewTasks.length === 0 && (
                <div className="h-24 flex items-center justify-center border-2 border-dashed border-blue-200/50 rounded-xl text-[10px] text-blue-600/70 text-center p-4">
                  No tasks in review
                </div>
              )}
            </div>
          </div>

          {/* Column 4: DONE */}
          <div className="flex-1 flex flex-col bg-emerald-50/15 rounded-xl border border-emerald-100 min-w-[240px] max-w-[320px] h-full shadow-inner">
            <div className="p-3.5 flex justify-between items-center border-b border-emerald-100 shrink-0 bg-emerald-50/20">
              <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-widest flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-650" /> Done
              </h3>
              <span className="bg-emerald-100/80 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">{doneTasks.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100">
              {doneTasks.map(task => (
                <TaskCard key={task.id} task={task} onClick={() => setSelectedTaskId(task.id)} />
              ))}
              {doneTasks.length === 0 && (
                <div className="h-24 flex items-center justify-center border-2 border-dashed border-emerald-200/50 rounded-xl text-[10px] text-emerald-600/70 text-center p-4">
                  No completed tasks
                </div>
              )}
            </div>
          </div>

        </div>
      </main>

      {/* Spacious 2-Column MAP Verdict Overlay Popup Modal */}
      {selectedTask && (
        <TaskDetailModal 
          task={selectedTask}
          isOpen={selectedTaskId !== null}
          onClose={() => setSelectedTaskId(null)}
          onSuccess={loadData}
          onNotification={setNotification}
        />
      )}
    </div>
  );
}
