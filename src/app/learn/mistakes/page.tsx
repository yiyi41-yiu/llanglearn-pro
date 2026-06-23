"use client";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Search, Trash2, CheckCircle2, Filter, BookOpen, X, Sparkles } from "lucide-react";
import Link from "next/link";

export default function MistakesPage() {
  const { isLoggedIn, mistakes, addMistake, reviewMistake, clearMistakes, addToast, checkAchievements } = useStore();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filterModule, setFilterModule] = useState<string>("all");
  const [filterReviewed, setFilterReviewed] = useState<"all" | "pending" | "reviewed">("all");

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);

  // Seed demo mistakes if empty
  useEffect(() => {
    if (mistakes.length === 0) {
      const demos = [
        { module: "语法", question: "If I ___ you, I would go.", answer: "was", correctAnswer: "were", tags: ["虚拟语气", "B2"] },
        { module: "词汇", question: "What does 'ephemeral' mean?", answer: "永恒的", correctAnswer: "短暂的", tags: ["形容词", "B2"] },
        { module: "写作", question: "more easier", answer: "more easier", correctAnswer: "easier", tags: ["比较级", "语法错误"] },
        { module: "阅读", question: "What is the main topic?", answer: "technology", correctAnswer: "AI in education", tags: ["理解题", "B2"] },
        { module: "语法", question: "The man which lives there", answer: "which", correctAnswer: "who", tags: ["关系代词", "B1"] },
        { module: "词汇", question: "Spell: 'absolutely'", answer: "absolutly", correctAnswer: "absolutely", tags: ["拼写", "B1"] },
      ];
      demos.forEach(d => addMistake(d));
    }
  }, []);

  if (!isLoggedIn) return null;

  const modules = ["all", ...Array.from(new Set(mistakes.map(m => m.module)))];

  const filtered = mistakes.filter(m => {
    if (filterModule !== "all" && m.module !== filterModule) return false;
    if (filterReviewed === "pending" && m.reviewed) return false;
    if (filterReviewed === "reviewed" && !m.reviewed) return false;
    if (search && !m.question.toLowerCase().includes(search.toLowerCase()) && !m.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))) return false;
    return true;
  });

  const pendingCount = mistakes.filter(m => !m.reviewed).length;
  const reviewedCount = mistakes.filter(m => m.reviewed).length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-extrabold">错题本</h1>
        <div className="flex gap-2">
          <button onClick={() => { clearMistakes(); addToast("错题本已清空", "info"); }}
            className="px-3 py-1.5 rounded-xl text-xs border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-1">
            <Trash2 size={12} /> 清空
          </button>
        </div>
      </div>
      <p className="text-sm text-[var(--muted)] mb-8">
        跨模块联动 · 语法/词汇/写作/阅读错误自动汇聚 · 已复习 {reviewedCount} · 待复习 {pendingCount}
      </p>

      {/* Stats bar */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {modules.filter(m => m !== "all").map(mod => {
          const count = mistakes.filter(m => m.module === mod).length;
          return (
            <button key={mod} onClick={() => setFilterModule(filterModule === mod ? "all" : mod)}
              className={`p-3 rounded-xl border text-center transition-all duration-200 ${
                filterModule === mod ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/30"
              }`}>
              <div className="text-lg font-extrabold">{count}</div>
              <div className="text-[10px] text-[var(--muted)]">{mod}</div>
            </button>
          );
        })}
      </div>

      {/* Search & Filter */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="搜索错题或标签..."
            className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl pl-9 pr-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200" />
        </div>
        <div className="flex gap-2">
          {[{ id: "all" as const, label: "全部" }, { id: "pending" as const, label: "待复习" }, { id: "reviewed" as const, label: "已复习" }].map(f => (
            <button key={f.id} onClick={() => setFilterReviewed(f.id)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                filterReviewed === f.id ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              }`}>{f.label}</button>
          ))}
        </div>
      </div>

      {/* Mistakes list */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 glass rounded-2xl hover-glow group">
          <CheckCircle2 size={40} className="mx-auto mb-4 text-[var(--accent-green)]" />
          <p className="text-sm font-semibold">没有错题！</p>
          <p className="text-xs text-[var(--muted)] mt-1">继续保持，错题会自动汇总到这里</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(mistake => (
            <div key={mistake.id}
              className={`bg-[var(--surface)] border rounded-xl p-4 transition-all duration-200 ${
                mistake.reviewed ? "border-[var(--border)] opacity-70" : "border-[var(--border)] hover:border-[var(--primary)]/30"
              }`}>
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[var(--surface-hover)]">{mistake.module}</span>
                    {mistake.tags.map(tag => (
                      <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--primary)]/10 text-[var(--primary-light)]">{tag}</span>
                    ))}
                    <span className="text-[10px] text-[var(--muted)] ml-auto">{new Date(mistake.date).toLocaleDateString("zh-CN")}</span>
                  </div>
                  <p className="text-sm font-medium">{mistake.question}</p>
                  <div className="flex items-center gap-3 mt-2 text-sm">
                    <span className="text-[var(--accent-red)] line-through">❌ {mistake.answer}</span>
                    <span className="text-[var(--accent-green)] font-semibold">✓ {mistake.correctAnswer}</span>
                  </div>
                </div>
                {!mistake.reviewed && (
                  <button onClick={() => { reviewMistake(mistake.id); addToast("已标记为已复习", "success"); checkAchievements(); }}
                    className="p-2 rounded-xl bg-[var(--accent-green)]/10 text-[var(--accent-green)] hover:bg-[var(--accent-green)]/20 transition-all duration-200 flex-shrink-0"
                    title="标记已复习">
                    <CheckCircle2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick links to practice */}
      <div className="mt-8 p-6 glass rounded-2xl hover-glow group">
        <h3 className="font-bold mb-3 flex items-center gap-2">
          <Sparkles size={16} className="text-[var(--primary)]" /> 针对性练习
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { href: "/learn/grammar", label: "语法练习", icon: "📖" },
            { href: "/learn/vocabulary", label: "词汇复习", icon: "🔤" },
            { href: "/learn/writing", label: "写作批改", icon: "✍️" },
            { href: "/learn/reading", label: "阅读理解", icon: "📚" },
          ].map(link => (
            <Link key={link.href} href={link.href}
              className="p-3 rounded-xl border border-[var(--border)] text-center hover:border-[var(--primary)]/30 hover:bg-[var(--surface-hover)] transition-all duration-200">
              <div className="text-2xl mb-1">{link.icon}</div>
              <div className="text-xs font-medium">{link.label}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
