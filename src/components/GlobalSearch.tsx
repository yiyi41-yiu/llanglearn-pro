"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Search, X, CornerDownLeft } from "lucide-react";
import Link from "next/link";

interface SearchItem { label: string; href: string; icon: string; category: string; keywords: string[] }

const INDEX: SearchItem[] = [
  { label: "词汇闪卡", href: "/learn/vocabulary", icon: "🔤", category: "学习", keywords: ["vocabulary","flashcard","单词","词卡","记忆"] },
  { label: "语法练习", href: "/learn/grammar", icon: "📖", category: "学习", keywords: ["grammar","语法","虚拟语气","时态","从句"] },
  { label: "阅读理解", href: "/learn/reading", icon: "📚", category: "学习", keywords: ["reading","阅读","文章","AI生成"] },
  { label: "写作批改", href: "/learn/writing", icon: "✍️", category: "学习", keywords: ["writing","写作","作文","批改","IELTS"] },
  { label: "翻译练习", href: "/learn/translation", icon: "🌐", category: "学习", keywords: ["translate","翻译","DeepL","多引擎"] },
  { label: "口语练习", href: "/learn/speaking", icon: "🎤", category: "学习", keywords: ["speaking","口语","发音","录音","评分"] },
  { label: "听力练习", href: "/learn/listening", icon: "🎧", category: "学习", keywords: ["listening","听力","TED","听写","TTS"] },
  { label: "对话练习", href: "/learn/conversation", icon: "💬", category: "学习", keywords: ["conversation","对话","AI","角色扮演"] },
  { label: "模拟考试", href: "/learn/exam", icon: "📝", category: "学习", keywords: ["exam","考试","IELTS","TOEFL","四级","六级"] },
  { label: "发音训练", href: "/learn/pronunciation", icon: "🔊", category: "学习", keywords: ["pronunciation","发音","minimal pairs","音素"] },
  { label: "错题本", href: "/learn/mistakes", icon: "❌", category: "学习", keywords: ["mistake","错题","复习","错误"] },
  { label: "仪表盘", href: "/dashboard", icon: "📊", category: "导航", keywords: ["dashboard","首页","统计","进度","热力图"] },
  { label: "API Hub", href: "/api-hub", icon: "⚡", category: "配置", keywords: ["API","OpenAI","Claude","配置","路由"] },
  { label: "插件市场", href: "/extensions", icon: "🧩", category: "配置", keywords: ["plugin","插件","市场","安装"] },
  { label: "设置", href: "/settings", icon: "⚙️", category: "配置", keywords: ["settings","设置","LLM","API Key","偏好"] },
  { label: "每日挑战", href: "/daily-challenge", icon: "🎯", category: "导航", keywords: ["challenge","挑战","每日","打卡"] },
  { label: "虚拟语气", href: "/learn/grammar", icon: "📖", category: "知识点", keywords: ["subjunctive","were","if","假设"] },
  { label: "被动语态", href: "/learn/grammar", icon: "📖", category: "知识点", keywords: ["passive","被动","be done"] },
  { label: "条件句", href: "/learn/grammar", icon: "📖", category: "知识点", keywords: ["conditional","if","would","条件"] },
  { label: "SM-2算法", href: "/learn/vocabulary", icon: "🔤", category: "知识点", keywords: ["SM2","间隔重复","遗忘曲线","复习"] },
];

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const results = useMemo(() => {
    if (!query.trim()) return INDEX.slice(0, 8);
    const q = query.toLowerCase();
    return INDEX.filter(item =>
      item.label.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.keywords.some(k => k.includes(q))
    ).slice(0, 8);
  }, [query]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); setOpen(true); setTimeout(() => inputRef.current?.focus(), 100); }
      if (e.key === "Escape") { setOpen(false); setQuery(""); }
      if (!open) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, results.length - 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setSelectedIdx(i => Math.max(0, i - 1)); }
      if (e.key === "Enter" && results[selectedIdx]) { router.push(results[selectedIdx].href); setOpen(false); setQuery(""); }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [open, results, selectedIdx, router]);

  useEffect(() => { setSelectedIdx(0); }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-start justify-center pt-[15vh] bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
          <Search size={18} className="text-[var(--muted)]" />
          <input ref={inputRef} type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="搜索功能、知识点、页面..."
            className="flex-1 bg-transparent border-none outline-none text-sm" />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-hover)] text-[var(--muted)]">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto py-2">
          {results.map((item, i) => (
            <Link key={item.label + i} href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 mx-1 rounded-lg transition-colors ${i === selectedIdx ? "bg-[var(--primary)]/10 text-[var(--primary-light)]" : "hover:bg-[var(--surface-hover)]"}`}>
              <span className="text-lg w-7 text-center">{item.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.label}</p>
                <p className="text-[10px] text-[var(--muted)]">{item.category}</p>
              </div>
              {i === selectedIdx && <CornerDownLeft size={14} className="text-[var(--muted)]" />}
            </Link>
          ))}
          {results.length === 0 && (
            <div className="text-center py-8 text-sm text-[var(--muted)]">未找到结果</div>
          )}
        </div>
      </div>
    </div>
  );
}
