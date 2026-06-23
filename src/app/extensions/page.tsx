"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Search, Download, Trash2, Star, Shield, Code, Package, User, Settings,
  ExternalLink
} from "lucide-react";

export default function ExtensionsPage() {
  const { isLoggedIn, plugins, installPlugin, uninstallPlugin, addToast } = useStore();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "content" | "tool" | "ai" | "installed">("all");
  const [selectedPlugin, setSelectedPlugin] = useState<string | null>(null);

  useEffect(() => { if (!isLoggedIn) router.push("/dashboard"); }, [isLoggedIn, router]);
  if (!isLoggedIn) return null;

  const filtered = plugins.filter((p) => {
    if (filter === "installed" && !p.installed) return false;
    if (filter !== "all" && filter !== "installed" && p.type !== filter) return false;
    if (search && !p.name.includes(search) && !p.description.includes(search)) return false;
    return true;
  });

  const selectedData = plugins.find((p) => p.id === selectedPlugin);

  const typeLabel = (type: string) => {
    switch (type) {
      case "content": return { text: "内容", color: "var(--accent-blue)" };
      case "tool": return { text: "工具", color: "var(--accent-green)" };
      case "ai": return { text: "AI", color: "var(--accent-purple)" };
      default: return { text: type, color: "var(--muted)" };
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">🧩 插件市场</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            已安装 {plugins.filter((p) => p.installed).length} 个插件 · 内容 / 工具 / AI 三大类
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索插件..."
            className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {[
            { id: "all" as const, label: "全部" },
            { id: "content" as const, label: "📦 内容" },
            { id: "tool" as const, label: "🔧 工具" },
            { id: "ai" as const, label: "🤖 AI" },
            { id: "installed" as const, label: "✅ 已安装" },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                filter === f.id
                  ? "bg-[var(--primary)]/15 border border-[var(--primary)]/30 text-[var(--primary-light)]"
                  : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Plugin Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((plugin) => {
          const t = typeLabel(plugin.type);
          return (
            <div
              key={plugin.id}
              onClick={() => setSelectedPlugin(plugin.id === selectedPlugin ? null : plugin.id)}
              className={`glass rounded-xl p-5 cursor-pointer transition-all hover:-translate-y-1 hover-glow card-lift group ${
                selectedPlugin === plugin.id ? "border-[var(--primary)]/40 ring-1 ring-[var(--primary)]/20" : "border-[var(--border)] hover:border-[var(--primary)]/30"
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--surface-hover)] flex items-center justify-center text-xl">
                    {plugin.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">{plugin.name}</h3>
                    <p className="text-[10px] text-[var(--muted)]">{plugin.author}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Star size={12} className="text-[var(--primary)]" fill="currentColor" />
                  <span className="text-xs font-medium">{plugin.rating}</span>
                </div>
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed mb-4">{plugin.description}</p>
              <div className="flex items-center justify-between">
                <span
                  className="text-[10px] px-2 py-0.5 rounded font-medium"
                  style={{ background: `${t.color}15`, color: t.color }}
                >
                  {t.text}
                </span>
                {plugin.installed ? (
                  <button
                    onClick={(e) => { e.stopPropagation(); uninstallPlugin(plugin.id); }}
                    className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-[var(--accent-red)]/10 text-[var(--accent-red)] hover:bg-[var(--accent-red)]/20 transition-all duration-200"
                  >
                    <Trash2 size={10} /> 卸载
                  </button>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); installPlugin(plugin.id); }}
                    className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-[var(--primary)]/15 text-[var(--primary-light)] hover:bg-[var(--primary)]/25 transition-all duration-200"
                  >
                    <Download size={10} /> 安装
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Package size={40} className="mx-auto mb-4 text-[var(--muted)]" />
          <p className="text-[var(--muted)] text-sm">没有找到匹配的插件</p>
        </div>
      )}

      {/* Plugin Detail Modal */}
      {selectedData && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass rounded-2xl p-6 w-full max-w-lg shadow-2xl hover-glow animate-fade-in group">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-[var(--surface-hover)] flex items-center justify-center text-3xl">
                {selectedData.icon}
              </div>
              <div>
                <h3 className="text-lg font-bold">{selectedData.name}</h3>
                <p className="text-sm text-[var(--muted)]">{selectedData.author}</p>
                <div className="flex items-center gap-1 mt-1">
                  <Star size={14} className="text-[var(--primary)]" fill="currentColor" />
                  <span className="text-sm font-medium">{selectedData.rating}</span>
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed mb-6">{selectedData.description}</p>

            {/* Permissions */}
            <div className="bg-[var(--surface-hover)] rounded-xl p-4 mb-6">
              <h4 className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Shield size={12} /> 权限申请
              </h4>
              <div className="space-y-2 text-sm">
                {[
                  "读取词卡数据",
                  "写入学习记录",
                  selectedData.type === "ai" ? "调用 LLM API" : null,
                  selectedData.type === "tool" ? "UI 操作权限" : null,
                ].filter(Boolean).map((perm, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="accent-[var(--primary)]" />
                    <span className="text-xs text-[var(--muted)]">{perm}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Developer info */}
            <div className="bg-[var(--surface-hover)] rounded-xl p-4 mb-6">
              <h4 className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Code size={12} /> 开发者信息
              </h4>
              <p className="text-xs text-[var(--muted)]">SDK 版本: v1.2.0 · 沙箱: Web Worker · 最后更新: 2026-06-10</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setSelectedPlugin(null)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200"
              >
                关闭
              </button>
              {selectedData.installed ? (
                <button
                  onClick={() => { uninstallPlugin(selectedData.id); setSelectedPlugin(null); }}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[var(--accent-red)] hover:opacity-90 transition-all duration-200"
                >
                  卸载插件
                </button>
              ) : (
                <button
                  onClick={() => { installPlugin(selectedData.id); setSelectedPlugin(null); }}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
                  style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
                >
                  安装插件
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
