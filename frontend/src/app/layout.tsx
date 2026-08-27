import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { Search, Bell, Settings } from "lucide-react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Suraksha OS | Compliance AI",
  description: "Suraksha AI Compliance Operating System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex bg-[#080f1e] text-slate-100 overflow-hidden font-sans">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
          {/* Top Global Header Bar */}
          <header className="h-16 border-b border-[#1b294a] bg-[#080f1e]/85 backdrop-blur-md px-8 flex items-center justify-between z-40 shrink-0">
            {/* Search Input Bar */}
            <div className="relative w-80 md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search obligations, MAPs..."
                className="w-full bg-[#0d162d] border border-[#1b294a] rounded-lg pl-10 pr-10 py-1.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 bg-[#172445] px-1.5 py-0.5 rounded text-[10px] text-slate-400 border border-[#2b3c66] font-mono">
                ⌘K
              </kbd>
            </div>

            {/* Right Side Header Items */}
            <div className="flex items-center gap-6">
              <span className="text-sm font-semibold tracking-wide text-slate-300 hidden md:inline-block">
                Suraksha Compliance OS
              </span>
              
              <div className="flex items-center gap-4">
                {/* Notification Bell */}
                <button className="relative p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#0d162d] transition-colors">
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                </button>

                {/* Settings Icon */}
                <button className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#0d162d] transition-colors">
                  <Settings className="w-5 h-5" />
                </button>

                {/* Profile initials bubble */}
                <div className="w-8 h-8 rounded-full bg-[#1e293b] border border-[#3b82f6] flex items-center justify-center font-bold text-sm text-[#3b82f6] hover:bg-[#3b82f6] hover:text-white transition-all cursor-pointer">
                  PS
                </div>
              </div>
            </div>
          </header>
          
          {/* Main scrollable content */}
          <main className="flex-1 overflow-auto bg-[#080f1e]">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

