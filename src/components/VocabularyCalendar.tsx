"use client";
import { useMemo } from "react";
import { Calendar } from "lucide-react";
import type { VocabWord } from "@/lib/store";

export default function VocabularyCalendar({ words }: { words: VocabWord[] }) {
  const { grid, maxCount, today } = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    // Build last 20 weeks (140 days) grid
    const days: Array<{ date: string; count: number; level: number; isToday: boolean }> = [];
    for (let i = 139; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const count = words.filter(w => w.lastReviewed?.slice(0, 10) === dateStr).length;
      days.push({ date: dateStr, count, level: 0, isToday: dateStr === todayStr });
    }

    const maxC = Math.max(1, ...days.map(d => d.count));
    days.forEach(d => {
      if (d.count === 0) d.level = 0;
      else if (d.count <= maxC * 0.25) d.level = 1;
      else if (d.count <= maxC * 0.5) d.level = 2;
      else if (d.count <= maxC * 0.75) d.level = 3;
      else d.level = 4;
    });

    return { grid: days, maxCount: maxC, today: todayStr };
  }, [words]);

  // Future prediction (next 7 days)
  const futureDays = useMemo(() => {
    const now = Date.now();
    const result: Array<{ label: string; count: number }> = [];
    for (let i = 0; i < 7; i++) {
      const target = new Date(now + (i + 1) * 86400000);
      const count = words.filter(w => {
        if (!w.lastReviewed) return true;
        const nextReview = new Date(w.lastReviewed).getTime() + w.interval * 86400000;
        return nextReview <= target.getTime();
      }).length;
      const dayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
      result.push({ label: dayNames[target.getDay()], count });
    }
    return result;
  }, [words]);

  const weeks: Array<typeof grid> = [];
  for (let i = 0; i < grid.length; i += 7) {
    weeks.push(grid.slice(i, i + 7));
  }

  const levelColors = ["var(--surface-hover)", "#3d2a1a", "#6b3a20", "#c25a30", "#BE9F89"];
  const monthNames = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];

  // Build month labels
  const monthLabels: Array<{ label: string; col: number }> = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const d = new Date(week[0]?.date || "");
    const m = d.getMonth();
    if (m !== lastMonth) {
      monthLabels.push({ label: monthNames[m], col: wi });
      lastMonth = m;
    }
  });

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Calendar size={16} className="text-[var(--primary)]" />
          <h3 className="font-bold">📅 复习日历</h3>
        </div>
      </div>
      <div className="p-5 space-y-4">
        {/* Legend */}
        <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
          <span>少</span>
          {levelColors.map((c, i) => (
            <div key={i} className="w-3 h-3 rounded-sm" style={{ background: c, border: i === 0 ? "1px solid var(--border)" : "none" }} />
          ))}
          <span>多</span>
          <span className="ml-2">最多 {maxCount} 词/天</span>
        </div>

        {/* Grid */}
        <div className="overflow-x-auto">
          <div className="inline-flex gap-0.5 min-w-max">
            {/* Month labels */}
            <div className="flex flex-col gap-0.5 mr-1">
              <div className="text-[9px] text-[var(--muted)] h-3" />
              <div className="flex flex-col gap-0.5">
                {["一","二","三","四","五","六","日"].map(d => (
                  <div key={d} className="w-3 h-3 flex items-center text-[8px] text-[var(--muted)]">{d}</div>
                ))}
              </div>
            </div>
            {/* Month header row */}
            <div className="flex gap-0.5">
              {weeks.map((_, wi) => {
                const ml = monthLabels.find(m => m.col === wi);
                return <div key={wi} className="w-3 h-3 text-[8px] text-[var(--muted)]">{ml?.label || ""}</div>;
              })}
            </div>
          </div>
          <div className="flex gap-0.5 mt-0.5">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-0.5">
                {week.map(day => (
                  <div key={day.date}
                    className="w-3 h-3 rounded-sm transition-colors relative group"
                    style={{ background: levelColors[day.level] }}
                    title={`${day.date}: ${day.count} 词`}
                  >
                    {day.isToday && (
                      <div className="absolute inset-0 rounded-sm ring-1 ring-white/30" />
                    )}
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] text-[9px] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-20 transition-opacity">
                      {day.count} 词 · {day.date.slice(5)}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Future prediction */}
        <div>
          <p className="text-xs text-[var(--muted)] mb-2">未来 7 天预计需复习</p>
          <div className="flex items-end gap-1 h-12">
            {futureDays.map((d, i) => {
              const maxF = Math.max(1, ...futureDays.map(f => f.count));
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[9px] font-semibold text-[var(--primary)]">{d.count}</span>
                  <div className="w-full rounded-t transition-all" style={{
                    height: `${Math.max(4, (d.count / maxF) * 100)}%`,
                    background: d.count > 0 ? "var(--primary)" : "var(--border)",
                    opacity: d.count > 0 ? 0.7 : 0.2,
                  }} />
                  <span className="text-[8px] text-[var(--muted)]">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
