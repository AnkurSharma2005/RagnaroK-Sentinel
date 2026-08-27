"use client";

import { useState } from "react";
import { Network, Info, CheckCircle2, ShieldAlert, FileText, Building2 } from "lucide-react";
import { motion } from "framer-motion";

export default function KnowledgeGraphPage() {
  const [selectedNode, setSelectedNode] = useState<any>(null);

  const nodes = [
    { id: "c1", label: "RBI Master Direction", type: "regulation", cx: 100, cy: 50, desc: "RBI Master Direction on Digital Payments Security, 2026." },
    { id: "o1", label: "Multi-Factor Auth Policy", type: "obligation", cx: 60, cy: 120, desc: "MFA for digital transactions and internet banking platforms." },
    { id: "o2", label: "Daily Limit Auditing", type: "obligation", cx: 140, cy: 120, desc: "Establishing strict thresholds on automated transaction nodes." },
    { id: "d1", label: "IT Security Department", type: "department", cx: 60, cy: 200, desc: "Department supervising system credentials and encryption configurations." },
    { id: "d2", label: "Operations Division", type: "department", cx: 140, cy: 200, desc: "Supervising operational flow limit configurations and compliance checks." }
  ];

  const links = [
    { source: "c1", target: "o1" },
    { source: "c1", target: "o2" },
    { source: "o1", target: "d1" },
    { source: "o2", target: "d2" }
  ];

  const handleNodeClick = (node: any) => {
    setSelectedNode(node);
  };

  const getActiveLinkColor = (link: any) => {
    if (!selectedNode) return "#1c2b50";
    if (selectedNode.id === link.source || selectedNode.id === link.target) {
      return "#3b82f6";
    }
    return "#15203d";
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <Network className="w-6 h-6 text-blue-500" /> Compliance Knowledge Graph
        </h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">Interactive link maps charting relations between Regulations, Obligations, and Departments.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Interactive SVG Graph Area */}
        <div className="lg:col-span-2 bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col justify-center items-center min-h-[450px] relative">
          <div className="absolute top-4 left-4 flex gap-4 text-[10px] text-slate-400 font-semibold uppercase">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span> Regulation</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Obligation</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Department</span>
          </div>

          <svg viewBox="0 0 200 250" className="w-full max-h-[380px] overflow-visible">
            {/* Render Links */}
            {links.map((link, idx) => {
              const sourceNode = nodes.find(n => n.id === link.source)!;
              const targetNode = nodes.find(n => n.id === link.target)!;
              const color = getActiveLinkColor(link);
              return (
                <line
                  key={idx}
                  x1={sourceNode.cx}
                  y1={sourceNode.cy}
                  x2={targetNode.cx}
                  y2={targetNode.cy}
                  stroke={color}
                  strokeWidth={color === "#3b82f6" ? 1.5 : 0.8}
                  className="transition-colors duration-300"
                />
              );
            })}

            {/* Render Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              const color = 
                node.type === "regulation" ? "fill-indigo-500 stroke-indigo-400" :
                node.type === "obligation" ? "fill-blue-500 stroke-blue-400" :
                "fill-emerald-500 stroke-emerald-400";

              return (
                <g 
                  key={node.id} 
                  className="cursor-pointer group"
                  onClick={() => handleNodeClick(node)}
                >
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={isSelected ? 7.5 : 5.5}
                    className={`${color} stroke-[1.5] transition-all group-hover:scale-125`}
                  />
                  <text
                    x={node.cx}
                    y={node.cy - 10}
                    textAnchor="middle"
                    className={`text-[6.5px] font-bold transition-colors ${
                      isSelected ? "fill-white" : "fill-slate-400 group-hover:fill-white"
                    }`}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Details Side Card */}
        <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-white mb-4 flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-400" /> Node Inspector
            </h3>

            {selectedNode ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded tracking-wide uppercase">
                    {selectedNode.type}
                  </span>
                  <h4 className="text-sm font-semibold text-white pt-2">{selectedNode.label}</h4>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed bg-[#080f1e] p-3.5 rounded-lg border border-[#1b294a]/80">
                  {selectedNode.desc}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic bg-[#080f1e] p-3.5 rounded-lg border border-[#1b294a]/30">
                Click any graph node to inspect metadata and dependency chains.
              </p>
            )}
          </div>

          {selectedNode && (
            <div className="pt-6 border-t border-[#1b294a]/30">
              <div className="flex gap-2">
                <button className="flex-1 px-3 py-1.5 bg-[#0d2246] hover:bg-blue-600 border border-blue-500/30 text-blue-400 hover:text-white rounded-lg text-xs font-semibold transition-all">
                  Show Documents
                </button>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
