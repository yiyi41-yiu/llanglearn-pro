"use client";
import { useStore } from "@/lib/store";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";

export default function Toasts() {
  const { toasts, removeToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 p-4 rounded-lg border shadow-xl animate-fade-in ${
            toast.type === "success"
              ? "bg-[#0d2818] border-[var(--accent-green)]/30 text-[var(--accent-green)]"
              : toast.type === "error"
              ? "bg-[#2d1015] border-[var(--accent-red)]/30 text-[var(--accent-red)]"
              : "bg-[var(--surface)] border-[var(--border)] text-[var(--foreground)]"
          }`}
        >
          {toast.type === "success" ? <CheckCircle size={16} className="mt-0.5 flex-shrink-0" /> :
           toast.type === "error" ? <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> :
           <Info size={16} className="mt-0.5 flex-shrink-0" />}
          <p className="text-sm flex-1">{toast.message}</p>
          <button onClick={() => removeToast(toast.id)} className="opacity-50 hover:opacity-100 flex-shrink-0">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
