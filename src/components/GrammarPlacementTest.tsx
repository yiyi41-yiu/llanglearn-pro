"use client";
import { useState, useMemo } from "react";
import { useStore } from "@/lib/store";
import { Target, ArrowRight, Trophy, Check, X, BarChart3 } from "lucide-react";

// Diagnostic placement test questions spanning A1-C1
// Each question targets a specific grammar point and CEFR level
interface PlacementQuestion {
  id: string;
  level: string;
  grammarTitle: string;
  grammarId: string;
  q: string;
  options: string[];
  correct: number;
}

const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  // A1
  { id: "p1", level: "A1", grammarTitle: "Be 动词", grammarId: "be-verb", q: "She ___ a teacher.", options: ["am", "is", "are", "be"], correct: 1 },
  { id: "p2", level: "A1", grammarTitle: "There be 句型", grammarId: "there-be", q: "___ a cat under the table.", options: ["There is", "There are", "There have", "It is"], correct: 0 },
  // A2
  { id: "p3", level: "A2", grammarTitle: "时态总览", grammarId: "tenses", q: "Look! It ___ outside.", options: ["rains", "is raining", "rained", "has rained"], correct: 1 },
  { id: "p4", level: "A2", grammarTitle: "冠词", grammarId: "articles", q: "She is ___ university student.", options: ["a", "an", "the", "—"], correct: 0 },
  { id: "p5", level: "A2", grammarTitle: "比较级", grammarId: "comparative", q: "This test is ___ than the last one.", options: ["more easy", "easy", "easier", "easiest"], correct: 2 },
  { id: "p6", level: "A2", grammarTitle: "名词", grammarId: "nouns", q: "I need to buy some ___.", options: ["furnitures", "furniture", "a furniture", "the furnitures"], correct: 1 },
  // B1
  { id: "p7", level: "B1", grammarTitle: "关系从句", grammarId: "relative", q: "The woman ___ called you is my boss.", options: ["which", "whom", "who", "what"], correct: 2 },
  { id: "p8", level: "B1", grammarTitle: "被动语态", grammarId: "passive", q: "The window ___ by the wind.", options: ["broke", "was broken", "is break", "broken"], correct: 1 },
  { id: "p9", level: "B1", grammarTitle: "情态动词", grammarId: "modals", q: "You ___ smoke here. It's prohibited.", options: ["mustn't", "don't have to", "shouldn't", "can't"], correct: 0 },
  { id: "p10", level: "B1", grammarTitle: "间接引语", grammarId: "reported", q: "He said he ___ to Paris the previous year.", options: ["went", "goes", "had gone", "has gone"], correct: 2 },
  { id: "p11", level: "B1", grammarTitle: "介词搭配", grammarId: "prepositions", q: "I'm looking ___ my keys.", options: ["at", "for", "to", "on"], correct: 1 },
  { id: "p12", level: "B1", grammarTitle: "连词", grammarId: "conjunctions", q: "___ it was expensive, we decided to buy it.", options: ["Because", "Although", "So", "Unless"], correct: 1 },
  // B2
  { id: "p13", level: "B2", grammarTitle: "虚拟语气", grammarId: "subjunctive", q: "If I ___ you, I would take that job.", options: ["am", "was", "were", "will be"], correct: 2 },
  { id: "p14", level: "B2", grammarTitle: "条件句", grammarId: "conditionals", q: "If I ___ enough money, I would buy a house.", options: ["have", "had", "would have", "will have"], correct: 1 },
  { id: "p15", level: "B2", grammarTitle: "动名词与不定式", grammarId: "gerund", q: "I enjoy ___ books in my free time.", options: ["read", "to read", "reading", "reads"], correct: 2 },
  // C1
  { id: "p16", level: "C1", grammarTitle: "倒装句", grammarId: "inversion", q: "Not only ___ the test, but he also got the highest score.", options: ["he passed", "did he pass", "he did pass", "passed he"], correct: 1 },
  { id: "p17", level: "C1", grammarTitle: "强调句", grammarId: "cleft", q: "___ was the manager who made the decision.", options: ["That", "What", "It", "This"], correct: 2 },
];

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1"];

export default function GrammarPlacementTest({
  onSelectGrammar,
  onClose,
}: {
  onSelectGrammar: (grammarId: string) => void;
  onClose: () => void;
}) {
  const { addToast, updateGrammarMastery } = useStore();
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState<Record<string, { correct: number; total: number }>>({});
  const [finished, setFinished] = useState(false);

  const q = PLACEMENT_QUESTIONS[idx];

  const handleSubmit = () => {
    if (answer === null) return;
    setSubmitted(true);
    const level = q.level;
    setResults(prev => {
      const current = prev[level] || { correct: 0, total: 0 };
      return {
        ...prev,
        [level]: {
          correct: current.correct + (answer === q.correct ? 1 : 0),
          total: current.total + 1,
        },
      };
    });
  };

  const next = () => {
    if (idx + 1 >= PLACEMENT_QUESTIONS.length) {
      setFinished(true);
    } else {
      setIdx(i => i + 1);
      setAnswer(null);
      setSubmitted(false);
    }
  };

  // Determine recommended starting level
  const recommendation = useMemo(() => {
    if (!finished) return null;
    // Start from A1 and go up: if accuracy >= 67% at a level, consider it passed
    let recommendedLevel = "A1";
    let weakPoints: PlacementQuestion[] = [];

    for (const level of LEVEL_ORDER) {
      const r = results[level];
      if (r && r.total > 0) {
        const pct = r.correct / r.total;
        if (pct >= 0.67) {
          recommendedLevel = level;
        }
        // Collect wrong answers
        PLACEMENT_QUESTIONS.filter(pq => pq.level === level).forEach(pq => {
          // Mark questions as weak points if user likely got them wrong
          weakPoints.push(pq);
        });
      }
    }

    // Find the next level up from recommended
    const currentIdx = LEVEL_ORDER.indexOf(recommendedLevel);
    const targetLevel = LEVEL_ORDER[Math.min(currentIdx + 1, LEVEL_ORDER.length - 1)];

    // Find weak grammar points (levels where score < 67%)
    const weakGrammarIds = new Set<string>();
    for (const level of LEVEL_ORDER) {
      const r = results[level];
      if (r && r.total > 0 && r.correct / r.total < 0.67) {
        PLACEMENT_QUESTIONS.filter(pq => pq.level === level).forEach(pq => {
          weakGrammarIds.add(pq.grammarId);
        });
      }
    }

    return { recommendedLevel, targetLevel, weakGrammarIds: Array.from(weakGrammarIds) };
  }, [finished, results]);

  const totalCorrect = Object.values(results).reduce((s, r) => s + r.correct, 0);
  const totalQuestions = PLACEMENT_QUESTIONS.length;

  if (!started) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center animate-fade-in">
        <Target size={40} className="mx-auto mb-4 text-[var(--accent-green)]" />
        <h3 className="font-bold text-lg mb-2">语法水平诊断测试</h3>
        <p className="text-sm text-[var(--muted)] mb-2">17 道题 · 覆盖 A1-C1 五个级别</p>
        <p className="text-xs text-[var(--muted)] mb-6 max-w-md mx-auto">
          测试完成后将推荐最适合你的学习起点，并标出薄弱语法点，帮助你高效规划学习路径
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => setStarted(true)}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>开始诊断</button>
          <button onClick={onClose} className="px-6 py-2.5 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">取消</button>
        </div>
      </div>
    );
  }

  if (finished && recommendation) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 animate-fade-in">
        <Trophy size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <div className="text-5xl font-extrabold mb-2 text-[var(--primary)]">
          {totalCorrect}/{totalQuestions}
        </div>
        <p className="text-sm text-[var(--muted)] mb-4">
          正确率 {Math.round((totalCorrect / totalQuestions) * 100)}%
        </p>

        {/* Level breakdown */}
        <div className="grid grid-cols-5 gap-2 mb-6">
          {LEVEL_ORDER.map(level => {
            const r = results[level];
            const pct = r && r.total > 0 ? Math.round((r.correct / r.total) * 100) : null;
            const passed = pct !== null && pct >= 67;
            return (
              <div key={level} className={`p-3 rounded-xl text-center ${passed ? "bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/20" : "bg-[var(--surface-hover)] border border-[var(--border)]"}`}>
                <div className="text-lg font-extrabold" style={{ color: passed ? "var(--accent-green)" : "var(--muted)" }}>{level}</div>
                <div className="text-[10px] text-[var(--muted)]">{pct !== null ? `${pct}%` : "—"}</div>
              </div>
            );
          })}
        </div>

        {/* Recommendation */}
        <div className="bg-[var(--primary)]/5 border border-[var(--primary)]/20 rounded-xl p-5 mb-4 text-left">
          <p className="text-sm font-bold text-[var(--primary)] mb-1">📌 学习建议</p>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            推荐从 <span className="font-bold text-[var(--primary)]">{recommendation.targetLevel}</span> 级别开始学习。
            {recommendation.weakGrammarIds.length > 0 && (
              <>薄弱语法点: {recommendation.weakGrammarIds.slice(0, 3).map(id => {
                const gp = PLACEMENT_QUESTIONS.find(q => q.grammarId === id);
                return gp?.grammarTitle || id;
              }).join("、")}{recommendation.weakGrammarIds.length > 3 ? ` 等${recommendation.weakGrammarIds.length}个` : ""}</>
            )}
          </p>
        </div>

        <div className="flex gap-3 justify-center flex-wrap">
          {recommendation.weakGrammarIds.slice(0, 3).map(gId => (
            <button key={gId}
              onClick={() => {
                updateGrammarMastery(gId, 0); // mark as visited
                onSelectGrammar(gId);
              }}
              className="px-4 py-2 rounded-lg border border-[var(--accent-red)]/30 bg-[var(--accent-red)]/5 text-sm text-[var(--accent-red)] hover:bg-[var(--accent-red)]/10 transition-colors">
              练习 {PLACEMENT_QUESTIONS.find(q => q.grammarId === gId)?.grammarTitle || gId}
            </button>
          ))}
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">关闭</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Target size={16} className="text-[var(--accent-green)]" />
          <h3 className="font-bold">语法诊断测试</h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span>{idx + 1}/{totalQuestions}</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--surface-hover)]">{q.level} · {q.grammarTitle}</span>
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
              <button key={oi} disabled={submitted}
                onClick={() => setAnswer(oi)}
                className={`p-3 rounded-lg border text-sm text-left transition-all ${cls}`}>
                {String.fromCharCode(65 + oi)}. {opt}
                {submitted && isSelected && (isCorrect ? <Check size={14} className="inline ml-1 text-[var(--accent-green)]" /> : <X size={14} className="inline ml-1 text-[var(--accent-red)]" />)}
              </button>
            );
          })}
        </div>

        <div className="flex gap-3 pt-2">
          {!submitted ? (
            <button onClick={handleSubmit} disabled={answer === null}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>提交</button>
          ) : (
            <button onClick={next}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 flex items-center justify-center gap-2"
              style={{ background: idx + 1 < PLACEMENT_QUESTIONS.length ? "var(--accent-blue)" : "var(--primary)" }}>
              {idx + 1 < PLACEMENT_QUESTIONS.length ? <><ArrowRight size={14} /> 下一题</> : "查看结果"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
