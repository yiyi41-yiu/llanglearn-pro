"use client";
import { useStore } from "@/lib/store";
import { AlertTriangle, CheckCircle } from "lucide-react";

// Shows API connection status badge
export default function SimulationBadge() {
  const { customLLM } = useStore();

  if (customLLM.enabled && customLLM.apiKey) {
    return (
      <div className="fixed bottom-20 lg:bottom-4 right-4 z-[90] bg-[var(--accent-green)]/90 text-white text-xs font-medium px-3 py-2 rounded-lg shadow-lg backdrop-blur flex items-center gap-2 animate-fade-in">
        <CheckCircle size={12} />
        <span>API 已连接</span>
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 lg:bottom-4 right-4 z-[90] bg-[var(--accent-red)]/90 text-white text-xs font-medium px-3 py-2 rounded-lg shadow-lg backdrop-blur flex items-center gap-2 animate-fade-in">
      <AlertTriangle size={12} />
      <span>未配置 API · 请设置LLM API</span>
    </div>
  );
}
