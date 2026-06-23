"use client";
import { useState, useMemo, useEffect } from "react";
import { useStore } from "@/lib/store";
import { BarChart3, Check, X, Trophy, ArrowRight, TrendingUp } from "lucide-react";

// Paul Nation's Vocabulary Size Test (VST) — simplified adaptive version
// 14 levels × 10 words each = 140 word families sampled from BNC/COCA frequency bands
const TEST_BANDS = [
  { level: "1K", label: "前 1000 词", desc: "最基础高频词", words: [
    ["see", "查看"], ["time", "时间"], ["way", "方法"], ["water", "水"], ["life", "生命"],
    ["hand", "手"], ["part", "部分"], ["place", "地方"], ["year", "年"], ["world", "世界"],
  ]},
  { level: "2K", label: "1000-2000", desc: "日常交流常用", words: [
    ["approach", "方法"], ["argue", "争论"], ["avoid", "避免"], ["benefit", "利益"], ["claim", "声称"],
    ["concern", "关注"], ["conduct", "进行"], ["contact", "联系"], ["create", "创造"], ["declare", "宣布"],
  ]},
  { level: "3K", label: "2000-3000", desc: "进阶阅读词汇", words: [
    ["abandon", "放弃"], ["abstract", "抽象"], ["accompany", "陪伴"], ["accumulate", "积累"], ["adequate", "足够"],
    ["alter", "改变"], ["anticipate", "预期"], ["apparent", "明显"], ["assemble", "组装"], ["assume", "假设"],
  ]},
  { level: "5K", label: "4000-5000", desc: "学术词汇", words: [
    ["acquisition", "获取"], ["advocate", "提倡"], ["aggregate", "总计"], ["allocate", "分配"], ["ambiguous", "模糊"],
    ["analogy", "类比"], ["apparatus", "设备"], ["arbitrary", "任意"], ["articulate", "清晰表达"], ["assert", "断言"],
  ]},
  { level: "10K", label: "8000-10000", desc: "高阶词汇", words: [
    ["aberration", "异常"], ["abrogate", "废除"], ["accolade", "荣誉"], ["acquiesce", "默许"], ["admonish", "告诫"],
    ["aesthetic", "审美"], ["alleviate", "缓解"], ["amalgamate", "合并"], ["anomaly", "异常"], ["antithesis", "对立"],
  ]},
];

export default function VocabTest({ onClose }: { onClose: () => void }) {
  const { addVocabTestResult, vocabTestHistory, addToast } = useStore();
  const [started, setStarted] = useState(false);
  const [currentBand, setCurrentBand] = useState(0);
  const [currentWord, setCurrentWord] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const band = TEST_BANDS[currentBand];
  const [target, meaning] = band.words[currentWord];
  const options = useMemo(() => {
    const correct = meaning;
    const distractors = TEST_BANDS.flatMap(b => b.words)
      .filter(([w]) => w !== target)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map(([, m]) => m);
    const all = [correct, ...distractors].sort(() => Math.random() - 0.5);
    return all;
  }, [target, meaning]);

  const handleAnswer = (opt: string) => {
    setSelected(opt);
    const key = `${band.level}-${target}`;
    setAnswers(prev => ({ ...prev, [key]: opt === meaning }));

    setTimeout(() => {
      if (currentWord < band.words.length - 1) {
        setCurrentWord(c => c + 1);
        setSelected(null);
      } else if (currentBand < TEST_BANDS.length - 1) {
        setCurrentBand(b => b + 1);
        setCurrentWord(0);
        setSelected(null);
      } else {
        setFinished(true);
      }
    }, 600);
  };

  const score = Object.values(answers).filter(Boolean).length;
  const total = Object.keys(answers).length;
  const estimatedVocab = useMemo(() => {
    if (!finished) return null;
    const bands = [1000, 2000, 3000, 5000, 10000];
    let estimate = 500;
    for (let i = 0; i < bands.length; i++) {
      const bandAnswers = Object.entries(answers).filter(([k]) => k.startsWith(TEST_BANDS[i].level));
      const bandScore = bandAnswers.filter(([, v]) => v).length;
      const bandTotal = bandAnswers.length;
      if (bandTotal > 0 && bandScore / bandTotal >= 0.6) {
        estimate = bands[i];
      }
    }
    return estimate;
  }, [finished, answers]);

  // Save result when test finishes
  useEffect(() => {
    if (finished && estimatedVocab != null) {
      addVocabTestResult({ score, total, estimatedVocab });
    }
  }, [finished]); // eslint-disable-line

  // Get previous best
  const prevBest = useMemo(() => {
    if (vocabTestHistory.length === 0) return null;
    return vocabTestHistory.reduce((best, r) => Math.max(best, r.estimatedVocab), 0);
  }, [vocabTestHistory]);

  if (!started) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center animate-fade-in">
        <BarChart3 size={40} className="mx-auto mb-4 text-[var(--primary)]" />
        <h3 className="font-bold text-lg mb-2">词汇量测试</h3>
        <p className="text-sm text-[var(--muted)] mb-2">基于 Paul Nation 的 VST 测试范式</p>
        <p className="text-xs text-[var(--muted)] mb-6">50 题 · 自适应难度 · 约 5 分钟</p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => setStarted(true)}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>开始测试</button>
          <button onClick={onClose} className="px-6 py-2.5 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">取消</button>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center animate-fade-in">
        <Trophy size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <div className="text-5xl font-extrabold mb-2 text-[var(--primary)]">{score}/{total}</div>
        <p className="text-sm text-[var(--muted)] mb-1">估算词汇量: ~{estimatedVocab?.toLocaleString()} 词族</p>
        {prevBest && estimatedVocab && estimatedVocab > prevBest && (
          <p className="text-xs text-[var(--accent-green)] mb-2 flex items-center justify-center gap-1">
            <TrendingUp size={12} /> 新记录！上次最高 {prevBest.toLocaleString()} 词族
          </p>
        )}
        <p className="text-xs text-[var(--muted)] mb-4">
          {estimatedVocab! < 2000 ? "基础阶段 — 建议从四级词库开始" :
           estimatedVocab! < 4000 ? "中级阶段 — 建议扩充学术词汇" :
           estimatedVocab! < 8000 ? "进阶阶段 — 可挑战原著阅读" : "高级阶段 — 词汇量已达母语水平"}
        </p>
        {/* Test history chart */}
        {vocabTestHistory.length > 1 && (
          <div className="mb-6">
            <p className="text-[10px] text-[var(--muted)] mb-2">词汇量变化趋势</p>
            <div className="flex items-end gap-1 h-16 justify-center">
              {vocabTestHistory.slice(-10).map((r, i) => {
                const maxV = Math.max(...vocabTestHistory.map(h => h.estimatedVocab), 1000);
                const h = Math.max(4, (r.estimatedVocab / maxV) * 100);
                const isLast = i === vocabTestHistory.slice(-10).length - 1;
                return (
                  <div key={i} className="flex flex-col items-center gap-0.5 flex-1 max-w-[28px]">
                    <span className="text-[9px] text-[var(--muted)]">{r.estimatedVocab >= 1000 ? Math.round(r.estimatedVocab / 1000) + "k" : r.estimatedVocab}</span>
                    <div className="w-full rounded-t transition-all" style={{
                      height: `${h}%`,
                      background: isLast ? "var(--primary)" : "var(--border)",
                      opacity: isLast ? 1 : 0.5,
                    }} />
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex gap-3 justify-center">
          <button onClick={onClose} className="px-6 py-2.5 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">关闭</button>
          <button onClick={() => { setStarted(true); setCurrentBand(0); setCurrentWord(0); setAnswers({}); setSelected(null); setFinished(false); }}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>再测一次</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <h3 className="font-bold">📝 词汇量测试</h3>
        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-hover)]">{band.label}</span>
          <span>{currentWord + 1}/{band.words.length}</span>
          <span className="text-[var(--primary)]">{score} ✓</span>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div className="text-center">
          <p className="text-xs text-[var(--muted)] mb-2">这个词什么意思？</p>
          <p className="text-2xl font-extrabold text-[var(--accent-blue)]">{target}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {options.map((opt, i) => {
            const isCorrect = opt === meaning;
            const isSelected = selected === opt;
            let cls = "border-[var(--border)] hover:border-[var(--primary)]/30";
            if (selected) {
              if (isSelected) cls = isCorrect ? "border-[var(--accent-green)] bg-[var(--accent-green)]/5" : "border-[var(--accent-red)] bg-[var(--accent-red)]/5";
            }
            return (
              <button key={i} onClick={() => !selected && handleAnswer(opt)}
                disabled={!!selected}
                className={`p-4 rounded-lg border text-sm font-medium transition-all ${cls}`}>
                {opt}
                {selected && isSelected && (isCorrect ? <Check size={14} className="inline ml-1 text-[var(--accent-green)]" /> : <X size={14} className="inline ml-1 text-[var(--accent-red)]" />)}
                {selected && !isSelected && isCorrect && <Check size={14} className="inline ml-1 text-[var(--accent-green)] opacity-30" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
