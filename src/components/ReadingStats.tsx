"use client";
import { useMemo } from "react";
import { BarChart3, TrendingUp, Clock, BookOpen, Target, Calendar, Brain } from "lucide-react";
import type { VocabWord } from "@/lib/store";

interface ReadingSession {
  date: string;
  words: number;
  wpm: number;
  title: string;
  level: string;
  coverage: number;
}

const CEFR_DESCRIPTORS: Record<string, { name: string; desc: string; color: string; recLevel: string }> = {
  A1: { name: "入门", desc: "非常基础的简单文本", color: "var(--accent-green)", recLevel: "A1-A2" },
  A2: { name: "基础", desc: "日常话题的简短文本", color: "var(--accent-green)", recLevel: "A2-B1" },
  B1: { name: "中级", desc: "熟悉话题的清晰文本", color: "var(--primary)", recLevel: "B1-B2" },
  B2: { name: "中高级", desc: "较复杂话题的详细文本", color: "var(--primary-light)", recLevel: "B2-C1" },
  C1: { name: "高级", desc: "复杂抽象话题的长文本", color: "var(--accent-red)", recLevel: "C1-C2" },
  C2: { name: "精通", desc: "几乎所有书面材料的轻松理解", color: "var(--accent-red)", recLevel: "C2" },
};

// Simple readability estimate based on word frequency + sentence length
function estimateCEFR(text: string): string {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const avgSentenceLen = words.length / Math.max(1, sentences.length);
  const avgWordLen = words.reduce((s, w) => s + w.length, 0) / Math.max(1, words.length);

  // Simple heuristic based on research
  if (avgSentenceLen < 8 && avgWordLen < 3.8) return "A1";
  if (avgSentenceLen < 12 && avgWordLen < 4.2) return "A2";
  if (avgSentenceLen < 18 && avgWordLen < 4.8) return "B1";
  if (avgSentenceLen < 25 && avgWordLen < 5.3) return "B2";
  if (avgSentenceLen < 35 && avgWordLen < 5.8) return "C1";
  return "C2";
}

function recommendLevel(vocabWords: VocabWord[]): { current: string; next: string; pct: number } {
  const total = vocabWords.length;
  if (total < 50) return { current: "A1", next: "A2", pct: 0 };
  const mastered = vocabWords.filter(w => w.ease >= 3.0).length;
  const pct = Math.round((mastered / Math.max(1, total)) * 100);
  if (pct < 20) return { current: "A1", next: "A2", pct };
  if (pct < 40) return { current: "A2", next: "B1", pct };
  if (pct < 60) return { current: "B1", next: "B2", pct };
  if (pct < 80) return { current: "B2", next: "C1", pct };
  return { current: "C1", next: "C2", pct };
}

export default function ReadingStats({
  vocabWords,
  history,
  articleLevel,
}: {
  vocabWords: VocabWord[];
  history: ReadingSession[];
  articleLevel: string;
}) {
  const levelInfo = CEFR_DESCRIPTORS[articleLevel] || CEFR_DESCRIPTORS["B1"];
  const recommendation = useMemo(() => recommendLevel(vocabWords), [vocabWords]);
  const estLevel = useMemo(() => {
    if (!history.length) return articleLevel;
    const lastArticle = history[history.length - 1];
    // Use the actual article level if available
    return lastArticle.level || articleLevel;
  }, [history, articleLevel]);

  // Calculate reading progress
  const totalWords = history.reduce((s, h) => s + h.words, 0);
  const avgWpm = history.length > 0 ? Math.round(history.reduce((s, h) => s + h.wpm, 0) / history.length) : 0;
  const sessionsThisWeek = history.filter(h => {
    const d = new Date(h.date);
    const now = new Date();
    return (now.getTime() - d.getTime()) < 7 * 86400000;
  }).length;

  return (
    <div className="space-y-4">
      {/* CEFR Level Card */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Target size={14} className="text-[var(--primary)]" /> 文章难度
          </h3>
          <span className="text-xs px-2 py-1 rounded-full font-bold text-white"
            style={{ background: levelInfo.color }}>{articleLevel}</span>
        </div>
        <p className="text-xs text-[var(--muted)] mb-3">CEFR 等级 · {levelInfo.desc}</p>
        <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
          <div className="h-full rounded-full" style={{
            width: `${((["A1","A2","B1","B2","C1","C2"].indexOf(articleLevel) + 1) / 6) * 100}%`,
            background: `linear-gradient(90deg, var(--accent-green), var(--primary), var(--accent-red))`,
          }} />
        </div>
        <div className="flex justify-between text-[9px] text-[var(--muted)] mt-1">
          <span>A1</span><span>A2</span><span>B1</span><span>B2</span><span>C1</span><span>C2</span>
        </div>
      </div>

      {/* Recommendation Card */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5">
        <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
          <Brain size={14} className="text-[var(--accent-purple)]" /> 推荐难度
        </h3>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-[var(--muted)]">基于你的词汇量</span>
          <span className="text-xs font-bold" style={{ color: CEFR_DESCRIPTORS[recommendation.next]?.color }}>
            {recommendation.next}
          </span>
        </div>
        <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden mb-1">
          <div className="h-full rounded-full" style={{
            width: `${recommendation.pct}%`,
            background: recommendation.pct >= 60 ? "var(--accent-green)" : recommendation.pct >= 30 ? "var(--primary)" : "var(--accent-red)",
          }} />
        </div>
        <p className="text-[10px] text-[var(--muted)]">掌握率 {recommendation.pct}% · 推荐阅读 {recommendation.next} 级别文章</p>
      </div>

      {/* Reading Progress */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5">
        <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
          <TrendingUp size={14} className="text-[var(--accent-green)]" /> 阅读统计
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "累计词数", val: totalWords.toLocaleString(), icon: <BookOpen size={12} /> },
            { label: "平均速度", val: `${avgWpm} WPM`, icon: <Clock size={12} /> },
            { label: "本周阅读", val: `${sessionsThisWeek} 篇`, icon: <Calendar size={12} /> },
            { label: "当前等级", val: recommendation.current, icon: <Target size={12} /> },
          ].map(s => (
            <div key={s.label} className="bg-[var(--surface-hover)] rounded-xl p-3 text-center">
              <div className="text-lg font-extrabold text-[var(--primary)]">{s.val}</div>
              <div className="text-[10px] text-[var(--muted)] mt-0.5 flex items-center justify-center gap-1">{s.icon}{s.label}</div>
            </div>
          ))}
        </div>
        {/* 7-day mini chart */}
        {history.length > 0 && (
          <div className="mt-3 pt-3 border-t border-[var(--border)]">
            <p className="text-[10px] text-[var(--muted)] mb-2">近 7 日阅读量</p>
            <div className="flex items-end gap-0.5 h-10">
              {Array.from({ length: 7 }, (_, i) => {
                const d = new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10);
                const day = history.filter(h => h.date === d);
                const words = day.reduce((s, h) => s + h.words, 0);
                const max = Math.max(1, ...history.map(h => h.words));
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                    <div className="w-full rounded-t" style={{
                      height: `${Math.max(3, (words / Math.max(1, max)) * 100)}%`,
                      background: words > 0 ? "var(--primary)" : "var(--border)",
                      opacity: words > 0 ? 0.8 : 0.3,
                    }} />
                    <span className="text-[8px] text-[var(--muted)]">{["日","一","二","三","四","五","六"][i]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
