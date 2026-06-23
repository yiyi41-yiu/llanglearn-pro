"use client";
import { useMemo } from "react";
import { Brain, Clock, Calendar, TrendingUp, Target, BarChart3 } from "lucide-react";
import type { VocabWord } from "@/lib/store";

export default function VocabStats({
  words,
  todayReviewed,
  dailyGoal,
}: {
  words: VocabWord[];
  todayReviewed: number;
  dailyGoal: number;
}) {
  const stats = useMemo(() => {
    const now = Date.now();
    const due = words.filter(w => {
      if (!w.lastReviewed) return true;
      const nextReview = new Date(w.lastReviewed).getTime() + w.interval * 86400000;
      return now >= nextReview;
    });
    const mastered = words.filter(w => w.ease >= 3.0 && (w.interval >= 21));
    const newWords = words.filter(w => !w.lastReviewed);
    const avgEase = words.length > 0 ? words.reduce((s, w) => s + w.ease, 0) / words.length : 0;

    // Interval distribution
    const intervals = { new: newWords.length, day1: 0, day3: 0, day7: 0, day14: 0, day30: 0 };
    words.forEach(w => {
      if (!w.lastReviewed) return;
      const iv = w.interval;
      if (iv <= 2) intervals.day1++;
      else if (iv <= 5) intervals.day3++;
      else if (iv <= 10) intervals.day7++;
      else if (iv <= 20) intervals.day14++;
      else intervals.day30++;
    });

    // 7-day activity
    const last7 = new Array(7).fill(0);
    for (let i = 0; i < 7; i++) {
      const d = new Date(now - i * 86400000).toISOString().slice(0, 10);
      last7[6 - i] = words.filter(w => w.lastReviewed?.slice(0, 10) === d).length;
    }

    return { due: due.length, mastered: mastered.length, avgEase: Math.round(avgEase * 10) / 10, intervals, last7, total: words.length };
  }, [words]);

  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((todayReviewed / dailyGoal) * 100)) : 0;

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <BarChart3 size={18} className="text-[var(--primary)]" />
          <h3 className="font-bold">📊 词汇学习仪表盘</h3>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Top stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "总词库", value: stats.total, icon: <Brain size={14} />, color: "var(--accent-blue)" },
            { label: "待复习", value: stats.due, icon: <Clock size={14} />, color: "var(--accent-red)" },
            { label: "已掌握", value: stats.mastered, icon: <Target size={14} />, color: "var(--accent-green)" },
            { label: "平均易度", value: stats.avgEase, icon: <TrendingUp size={14} />, color: "var(--primary)" },
          ].map(s => (
            <div key={s.label} className="bg-[var(--surface-hover)] rounded-xl p-3 text-center">
              <div className="text-lg font-extrabold" style={{ color: s.color }}>{s.value}</div>
              <div className="text-[10px] text-[var(--muted)] mt-0.5 flex items-center justify-center gap-1">
                {s.icon} {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Daily goal progress */}
        <div>
          <div className="flex justify-between text-xs text-[var(--muted)] mb-2">
            <span>今日目标 {todayReviewed}/{dailyGoal}</span>
            <span>{goalPct}%</span>
          </div>
          <div className="h-2 bg-[var(--border)] rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{
              width: `${goalPct}%`,
              background: goalPct >= 100 ? "var(--accent-green)" : "linear-gradient(90deg, var(--primary), var(--primary-light))",
            }} />
          </div>
        </div>

        {/* 7-day activity */}
        <div>
          <p className="text-xs text-[var(--muted)] mb-2">近 7 日复习量</p>
          <div className="flex items-end gap-1 h-16">
            {stats.last7.map((count, i) => {
              const max = Math.max(1, ...stats.last7);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full rounded-t transition-all" style={{
                    height: `${Math.max(4, (count / max) * 100)}%`,
                    background: count > 0 ? "var(--primary)" : "var(--border)",
                    opacity: count > 0 ? 0.8 : 0.3,
                  }} />
                  <span className="text-[9px] text-[var(--muted)]">{["日","一","二","三","四","五","六"][i]}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interval tiers */}
        <div>
          <p className="text-xs text-[var(--muted)] mb-2">间隔分布（SM-2 层级）</p>
          <div className="space-y-1">
            {[
              { label: "新词", count: stats.intervals.new, color: "var(--accent-red)" },
              { label: "1-2天", count: stats.intervals.day1, color: "var(--accent-red)" },
              { label: "3-5天", count: stats.intervals.day3, color: "var(--primary)" },
              { label: "7-10天", count: stats.intervals.day7, color: "var(--primary)" },
              { label: "14-20天", count: stats.intervals.day14, color: "var(--accent-green)" },
              { label: "30+天", count: stats.intervals.day30, color: "var(--accent-green)" },
            ].map(tier => (
              <div key={tier.label} className="flex items-center gap-2 text-xs">
                <span className="w-14 text-[var(--muted)]">{tier.label}</span>
                <div className="flex-1 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{
                    width: `${stats.total > 0 ? (tier.count / stats.total) * 100 : 0}%`,
                    background: tier.color,
                  }} />
                </div>
                <span className="w-6 text-right font-medium">{tier.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Algorithm info */}
        <p className="text-[10px] text-[var(--muted)] leading-relaxed border-t border-[var(--border)] pt-3">
          基于 SM-2 算法（SuperMemo）：评分 0-5 调整易度和间隔。下次复习 = 当前间隔 × 易度。掌握标准：易度 ≥ 3.0 且间隔 ≥ 21 天。
          {" "}参考：Kim & Webb (2022) 间隔效应 g=0.74。
        </p>
      </div>
    </div>
  );
}
