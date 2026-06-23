"use client";
import { useState, useMemo, useCallback } from "react";
import { Shuffle, Zap, Check, X, Trophy, ArrowRight } from "lucide-react";

interface QuizQuestion {
  grammarId: string;
  grammarTitle: string;
  q: string;
  options: string[];
  correct: number;
  explanation: string;
}

export default function InterleavedQuiz({
  grammarData,
  mastery,
  onClose,
}: {
  grammarData: Array<{
    id: string;
    title: string;
    level: string;
    exercises: Array<{ q: string; options: string[]; correct: number; explanation: string }>;
  }>;
  mastery: Record<string, number>;
  onClose: () => void;
}) {
  // Collect questions from studied grammar points, weight by mastery (lower mastery = more likely to appear)
  const allQuestions = useMemo(() => {
    const qs: QuizQuestion[] = [];
    grammarData.forEach(g => {
      const m = mastery[g.id] || 0;
      // Only include if some mastery (>0), weight inversely
      const weight = m === 0 ? 0 : Math.max(1, Math.ceil((100 - m) / 20));
      for (let w = 0; w < weight; w++) {
        g.exercises.forEach(ex => {
          qs.push({ grammarId: g.id, grammarTitle: g.title, ...ex });
        });
      }
    });
    // Shuffle
    for (let i = qs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [qs[i], qs[j]] = [qs[j], qs[i]];
    }
    return qs.slice(0, 15); // max 15 questions
  }, [grammarData, mastery]);

  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  if (allQuestions.length === 0) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center animate-fade-in">
        <Zap size={40} className="mx-auto mb-4 text-[var(--muted)]" />
        <p className="text-sm text-[var(--muted)]">还没有学习过任何语法点</p>
        <p className="text-xs text-[var(--muted)] mt-1">请先完成一些语法练习后再来挑战</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">返回</button>
      </div>
    );
  }

  const q = allQuestions[idx];
  if (!q) return null;

  const handleSubmit = () => {
    if (answer === null) return;
    setSubmitted(true);
    if (answer === q.correct) setScore(s => s + 1);
  };

  const next = () => {
    if (idx + 1 >= allQuestions.length) {
      setFinished(true);
    } else {
      setIdx(i => i + 1);
      setAnswer(null);
      setSubmitted(false);
    }
  };

  if (finished) {
    const pct = Math.round((score / allQuestions.length) * 100);
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center animate-fade-in">
        <Trophy size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <div className="text-5xl font-extrabold mb-2" style={{ color: pct >= 80 ? "var(--accent-green)" : pct >= 50 ? "var(--primary)" : "var(--accent-red)" }}>
          {score}/{allQuestions.length}
        </div>
        <p className="text-sm text-[var(--muted)] mb-1">正确率 {pct}%</p>
        <p className="text-xs text-[var(--muted)] mb-6">
          涵盖 {new Set(allQuestions.map(q => q.grammarTitle)).size} 个语法点 · 交错练习模式
        </p>
        <button onClick={onClose} className="px-6 py-2.5 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">返回</button>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Shuffle size={16} className="text-[var(--primary)]" />
          <h3 className="font-bold">⚡ 交错混合练习</h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span>{idx + 1}/{allQuestions.length}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-hover)]">{q.grammarTitle}</span>
          <span>得分: <span className="font-bold text-[var(--primary)]">{score}</span></span>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <p className="text-sm font-medium">{idx + 1}. {q.q}</p>
        <div className="grid grid-cols-2 gap-2">
          {q.options.map((opt, oi) => {
            const isSelected = answer === oi;
            const isCorrect = oi === q.correct;
            let cls = "border-[var(--border)] hover:bg-[var(--surface-hover)]";
            if (submitted && isSelected) cls = isCorrect ? "border-[var(--accent-green)] bg-[var(--accent-green)]/5" : "border-[var(--accent-red)] bg-[var(--accent-red)]/5";
            else if (isSelected) cls = "border-[var(--primary)]/40 bg-[var(--primary)]/5";
            return (
              <button
                key={oi}
                disabled={submitted}
                onClick={() => setAnswer(oi)}
                className={`p-3 rounded-lg border text-sm text-left transition-all ${cls}`}
              >
                {String.fromCharCode(65 + oi)}. {opt}
                {submitted && isSelected && (isCorrect ? <Check size={14} className="inline ml-1 text-[var(--accent-green)]" /> : <X size={14} className="inline ml-1 text-[var(--accent-red)]" />)}
              </button>
            );
          })}
        </div>
        {submitted && answer !== q.correct && (
          <p className="text-xs text-[var(--muted)] bg-[var(--surface-hover)] p-3 rounded-lg">{q.explanation}</p>
        )}

        <div className="flex gap-3 pt-2">
          {!submitted ? (
            <button onClick={handleSubmit} disabled={answer === null}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>提交</button>
          ) : (
            <button onClick={next}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 flex items-center justify-center gap-2"
              style={{ background: "var(--accent-green)" }}>
              {idx + 1 < allQuestions.length ? <><ArrowRight size={14} /> 下一题</> : "查看结果"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
