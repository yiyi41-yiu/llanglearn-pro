"use client";
import { useState, useEffect, useCallback } from "react";
import { Brain, Calendar, Clock, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";

// Spaced repetition schedule based on research-backed intervals
// Ebbinghaus curve: review at 1, 3, 7, 14, 30 days for optimal retention
const SPACED_INTERVALS = [
  { level: 0, label: "立即复习", hours: 0 },
  { level: 1, label: "1天后", hours: 24 },
  { level: 2, label: "3天后", hours: 72 },
  { level: 3, label: "7天后", hours: 168 },
  { level: 4, label: "14天后", hours: 336 },
  { level: 5, label: "30天后", hours: 720 },
];

interface ReviewItem {
  grammarId: string;
  title: string;
  level: string;
  lastReviewed: number; // timestamp
  reviewLevel: number; // 0-5, index into SPACED_INTERVALS
  mastery: number;
}

function getReviewItems(
  grammarData: Array<{ id: string; title: string; level: string }>,
  mastery: Record<string, number>,
  reviewLog: Record<string, { ts: number; lvl: number }>
): ReviewItem[] {
  return grammarData
    .map(g => {
      const log = reviewLog[g.id];
      const mScore = mastery[g.id] || 0;
      // Only suggest review for items with some mastery but not mastered (80+)
      if (mScore === 0 || mScore >= 80) return null;

      const lastTs = log?.ts || Date.now() - 1000 * 3600 * 24; // default: 1 day ago
      const currentLvl = log?.lvl ?? 0;
      const targetInterval = SPACED_INTERVALS[Math.min(currentLvl, 5)].hours;
      const hoursSinceReview = (Date.now() - lastTs) / (1000 * 3600);

      if (hoursSinceReview >= targetInterval) {
        return {
          grammarId: g.id,
          title: g.title,
          level: g.level,
          lastReviewed: lastTs,
          reviewLevel: currentLvl,
          mastery: mScore,
        };
      }
      return null;
    })
    .filter(Boolean) as ReviewItem[];
}

export default function GrammarReview({
  grammarData,
  mastery,
  reviewLog,
  onReview,
  onUpdateLog,
}: {
  grammarData: Array<{ id: string; title: string; level: string }>;
  mastery: Record<string, number>;
  reviewLog: Record<string, { ts: number; lvl: number }>;
  onReview: (grammarId: string) => void;
  onUpdateLog: (grammarId: string, newLvl: number) => void;
}) {
  const [items, setItems] = useState<ReviewItem[]>([]);

  useEffect(() => {
    setItems(getReviewItems(grammarData, mastery, reviewLog));
  }, [grammarData, mastery, reviewLog]);

  const completeReview = (grammarId: string) => {
    const current = reviewLog[grammarId] || { ts: 0, lvl: 0 };
    const newLvl = Math.min(5, current.lvl + 1);
    onUpdateLog(grammarId, newLvl);
    const updated = {
      ...reviewLog,
      [grammarId]: { ts: Date.now(), lvl: newLvl },
    };
    setItems(getReviewItems(grammarData, mastery, updated));
    onReview(grammarId);
  };

  if (items.length === 0) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 text-center">
        <Brain size={32} className="mx-auto mb-3 text-[var(--muted)]" />
        <p className="text-sm font-semibold text-[var(--muted)]">暂无需要复习的语法点</p>
        <p className="text-xs text-[var(--muted)] mt-1">根据间隔重复算法，当前没有到期复习项</p>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Brain size={18} className="text-[var(--accent-purple)]" />
          <h3 className="font-bold">🧠 间隔重复复习计划</h3>
        </div>
        <p className="text-xs text-[var(--muted)] mt-1">
          基于艾宾浩斯遗忘曲线：复习间隔 1→3→7→14→30 天，{items.length} 个语法点待复习
        </p>
      </div>

      <div className="p-4 space-y-2 max-h-[350px] overflow-y-auto">
        {items.sort((a, b) => a.reviewLevel - b.reviewLevel).map(item => {
          const nextInterval = SPACED_INTERVALS[Math.min(item.reviewLevel, 5)];
          const isOverdue = item.reviewLevel === 0;
          return (
            <div
              key={item.grammarId}
              className="flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer hover:border-[var(--primary)]/40 hover:bg-[var(--surface-hover)] group"
              style={{ borderColor: isOverdue ? "var(--accent-red)" : "var(--border)" }}
              onClick={() => completeReview(item.grammarId)}
            >
              <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                isOverdue ? "bg-[var(--accent-red)]/10" : "bg-[var(--accent-purple)]/10"
              }`}>
                {isOverdue ? (
                  <AlertCircle size={18} className="text-[var(--accent-red)]" />
                ) : (
                  <Clock size={18} className="text-[var(--accent-purple)]" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{item.title}</p>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                    item.level === "C1" ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]" :
                    item.level === "B2" || item.level === "B1" ? "bg-[var(--primary)]/10 text-[var(--primary-light)]" :
                    "bg-[var(--accent-green)]/10 text-[var(--accent-green)]"
                  }`}>{item.level}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-1 bg-[var(--border)] rounded-full overflow-hidden max-w-[120px]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, (item.reviewLevel / 5) * 100)}%`,
                        background: item.reviewLevel >= 4 ? "var(--accent-green)" : item.reviewLevel >= 2 ? "var(--primary)" : "var(--accent-red)",
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--muted)]">Lv.{item.reviewLevel} · {nextInterval.label}</span>
                </div>
              </div>

              <div className="flex-shrink-0 flex items-center gap-2">
                <span className="text-xs font-bold" style={{ color: "var(--primary)" }}>{item.mastery}%</span>
                <ArrowRight size={14} className="text-[var(--muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-hover)]/30 text-[10px] text-[var(--muted)]">
        依据：Ebbinghaus (1885) 遗忘曲线 · spaced repetition η²=0.63 (Kryukova et al., 2024) · 3.5-7天间隔最优 (He & Suzuki, 2024)
      </div>
    </div>
  );
}
