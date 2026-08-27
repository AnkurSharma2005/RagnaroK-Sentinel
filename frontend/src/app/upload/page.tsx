"use client";

import { useState } from "react";
import { Upload, File, CheckCircle2, AlertCircle, RefreshCw, Layers } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function UploadPage() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [files, setFiles] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
    }
  };

  const addFiles = (newFiles: File[]) => {
    const fileObjects = newFiles.map(file => ({
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
      status: "pending",
      progress: 0
    }));
    setFiles(prev => [...prev, ...fileObjects]);
  };

  const startUpload = () => {
    if (files.length === 0) return;
    setIsUploading(true);
    
    // Simulate upload progress for each file
    files.forEach((file, idx) => {
      let currentProgress = 0;
      const interval = setInterval(() => {
        currentProgress += Math.floor(Math.random() * 15) + 5;
        if (currentProgress >= 100) {
          currentProgress = 100;
          clearInterval(interval);
          setFiles(prev => {
            const next = [...prev];
            next[idx].progress = 100;
            next[idx].status = "completed";
            return next;
          });
          if (idx === files.length - 1) {
            setIsUploading(false);
          }
        } else {
          setFiles(prev => {
            const next = [...prev];
            next[idx].progress = currentProgress;
            next[idx].status = "uploading";
            return next;
          });
        }
      }, 150);
    });
  };

  const clearFiles = () => {
    setFiles([]);
  };

  return (
    <div className="p-8 space-y-8 bg-[#080f1e] min-h-full text-slate-200">
      {/* Header */}
      <div className="border-b border-[#1b294a] pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight">Upload Circulars & Documents</h1>
        <p className="text-sm text-slate-400 mt-1 font-medium">
          Submit new regulatory policies or compliance evidence for automated AI extraction.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Upload Interface */}
        <div className="lg:col-span-2 space-y-6">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isDragOver 
                ? "border-blue-500 bg-blue-500/5 shadow-[0_0_15px_rgba(59,130,246,0.15)]" 
                : "border-[#1b294a] bg-[#0b1426] hover:border-blue-500/40 hover:bg-[#0c162e]"
            }`}
            onClick={() => document.getElementById("file-input")?.click()}
          >
            <input
              id="file-input"
              type="file"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="p-4 rounded-full bg-[#0f1d37] border border-blue-500/20 text-blue-400 mb-4 group-hover:scale-110 transition-transform">
              <Upload className="w-8 h-8" />
            </div>
            <h3 className="text-md font-semibold text-white">Drag & drop files here</h3>
            <p className="text-xs text-slate-400 mt-1.5 max-w-sm">
              Supports PDF, DOCX, XLSX, and PNG images up to 50MB. AI processes text, structural links, and tables.
            </p>
            <button className="mt-5 px-4 py-2 bg-[#0d2246] border border-blue-500/30 text-blue-400 rounded-lg text-xs font-semibold hover:bg-blue-600 hover:text-white transition-colors">
              Browse Files
            </button>
          </div>

          {/* File Queue List */}
          {files.length > 0 && (
            <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-[#1b294a]/30">
                <h4 className="text-sm font-semibold text-white">Selected Documents ({files.length})</h4>
                <div className="flex gap-3">
                  <button 
                    onClick={clearFiles} 
                    className="text-xs text-slate-400 hover:text-white transition-colors"
                  >
                    Clear All
                  </button>
                  <button 
                    onClick={startUpload}
                    disabled={isUploading}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors disabled:opacity-50"
                  >
                    Upload and Analyze
                  </button>
                </div>
              </div>

              <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                <AnimatePresence>
                  {files.map((file, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="bg-[#080f1e] border border-[#1b294a]/50 rounded-lg p-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="p-2 rounded bg-[#0d162d] text-blue-400">
                          <File className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs font-semibold text-slate-200 truncate">{file.name}</p>
                          <p className="text-[10px] text-slate-400">{file.size}</p>
                        </div>
                      </div>

                      {/* Progress / Status Indicators */}
                      <div className="flex items-center gap-3 shrink-0">
                        {file.status === "uploading" && (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400 font-semibold">{file.progress}%</span>
                            <div className="w-12 h-1 bg-[#152345] rounded-full overflow-hidden">
                              <div className="h-full bg-blue-500" style={{ width: `${file.progress}%` }} />
                            </div>
                          </div>
                        )}
                        {file.status === "completed" && (
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3" /> Ready
                          </span>
                        )}
                        {file.status === "pending" && (
                          <span className="text-[10px] font-bold uppercase text-slate-400 bg-slate-500/10 border border-slate-500/20 px-2 py-0.5 rounded">
                            Queued
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>

        {/* Process Status Sidebar */}
        <div className="space-y-6">
          <div className="bg-[#0b1426] border border-[#1b294a] rounded-xl p-6">
            <h3 className="text-md font-bold text-white mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-400" /> Ingestion Engine
            </h3>

            <div className="space-y-4 text-xs">
              <div className="space-y-2 border-l-2 border-[#1b294a] pl-4 relative">
                <div className="absolute w-2 h-2 rounded-full bg-blue-500 -left-[5px] top-1"></div>
                <h4 className="font-semibold text-slate-300">1. OCR & Structural Ingestion</h4>
                <p className="text-slate-400">Extract text, layouts, footers, tables, and references from the raw file structure.</p>
              </div>
              <div className="space-y-2 border-l-2 border-[#1b294a] pl-4 relative">
                <div className="absolute w-2 h-2 rounded-full bg-[#1b294a] -left-[5px] top-1"></div>
                <h4 className="font-semibold text-slate-300">2. RAG Chunking & Embeddings</h4>
                <p className="text-slate-400">Perform semantic chunking, and index vectors to both dense and sparse vector spaces.</p>
              </div>
              <div className="space-y-2 border-l-2 border-[#1b294a] pl-4 relative">
                <div className="absolute w-2 h-2 rounded-full bg-[#1b294a] -left-[5px] top-1"></div>
                <h4 className="font-semibold text-slate-300">3. Action Point Extraction (MAPs)</h4>
                <p className="text-slate-400">Run LLM validation to outline explicit regulatory actions and assign respective units.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
