"use client";
import { Component, ReactNode, useState, useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props { children: ReactNode; fallback?: ReactNode }
interface State { hasError: boolean; error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="flex items-center justify-center min-h-[300px] p-8">
          <div className="text-center max-w-md">
            <AlertTriangle size={40} className="mx-auto mb-4 text-[var(--accent-red)]" />
            <h3 className="font-bold mb-2">出错了</h3>
            <p className="text-sm text-[var(--muted)] mb-1">{this.state.error?.message || "未知错误"}</p>
            <button onClick={() => this.setState({ hasError: false, error: null })}
              className="mt-4 px-4 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-90 flex items-center gap-2 mx-auto">
              <RefreshCw size={14} /> 重试
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Simple offline detector
export function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const go = () => setOffline(true); const back = () => setOffline(false);
    window.addEventListener("offline", go); window.addEventListener("online", back);
    return () => { window.removeEventListener("offline", go); window.removeEventListener("online", back); };
  }, []);
  if (!offline) return null;
  return <div className="fixed top-14 left-0 right-0 z-40 bg-[var(--accent-red)] text-white text-center py-2 text-xs font-medium">⚠️ 网络已断开，部分功能不可用</div>;
}
