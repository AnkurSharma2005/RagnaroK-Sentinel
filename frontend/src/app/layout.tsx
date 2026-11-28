import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { PQCProvider } from "@/components/PQCProvider";
import { AuthGuard } from "@/components/AuthGuard";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "RagnaroK Sentinel — Compliance Intelligence",
  description: "Multi-agent compliance automation platform with consensus-driven verification and post-quantum security.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased")}
    >
      <body className="min-h-full flex bg-[#f8fafc]">
        <TooltipProvider>
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            <PQCProvider>
              <AuthGuard>
                {children}
              </AuthGuard>
            </PQCProvider>
          </div>
        </TooltipProvider>
      </body>
    </html>
  );
}
