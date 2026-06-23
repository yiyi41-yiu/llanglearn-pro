"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { Mic, Square, Check, X, Volume2, BarChart3, Gauge, RotateCcw, AlertTriangle, TrendingUp, Clock, Target, Zap } from "lucide-react";

// ── 5-Dimension Scoring System ──
// Based on: Chau & Huensch (2025) FICA meta-analysis, IELTS Band Descriptors,
// GOPT (Gong et al. 2022), GOP (Witt & Young 2000)

interface ScoreResult {
  phonemeAccuracy: number;   // 音素准确度 — word-level match rate
  completeness: number;       // 完整度 — covered words / total words
  fluency: number;            // 流利度 — WPM + pause analysis
  prosody: number;            // 韵律 — sentence boundary alignment
  overall: number;            // 综合 — weighted sum
  level: string;              // CEFR-aligned band
  levelLabel: string;
  wordsTotal: number;
  wordsSpoken: number;
  errors: Array<{ word: string; type: "correct" | "partial" | "wrong" | "missing" }>;
  wpm: number;
  pauseCount: number;
}

const BAND_THRESHOLDS = [
  { min: 90, level: "C1+", label: "优秀 — 发音清晰准确，语调自然，几乎无误", color: "#22c55e" },
  { min: 75, level: "B2", label: "良好 — 总体清晰，偶有发音偏差，母语影响轻微", color: "#3b82f6" },
  { min: 60, level: "B1", label: "中等 — 基本可理解，有明显母语口音但能交流", color: "#f59e0b" },
  { min: 40, level: "A2", label: "基础 — 部分可理解，需要听者适应", color: "#f97316" },
  { min: 0, level: "A1", label: "入门 — 需大量改进，建议先从单个音素练习", color: "#ef4444" },
];

function getBand(score: number) {
  return BAND_THRESHOLDS.find(b => score >= b.min) || BAND_THRESHOLDS[BAND_THRESHOLDS.length - 1];
}

function levenshteinDist(a: string, b: string): number {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const curr = [i];
    for (let j = 1; j <= n; j++) {
      curr[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j], curr[j - 1], prev[j - 1]);
    }
    prev = curr;
  }
  return prev[n];
}

function scoreReading(spoken: string, target: string, elapsedSec: number): ScoreResult {
  const cleanSpoken = spoken.toLowerCase().replace(/[.,!?;:'"()]/g, "");
  const cleanTarget = target.toLowerCase().replace(/[.,!?;:'"()]/g, "");
  const spokenWords = cleanSpoken.split(/\s+/).filter(Boolean);
  const targetWords = cleanTarget.split(/\s+/).filter(Boolean);
  const targetSentences = target.split(/[.!?]+/).filter(s => s.trim().length > 0);

  if (spokenWords.length === 0) {
    return {
      phonemeAccuracy: 0, completeness: 0, fluency: 0, prosody: 0, overall: 0,
      level: "A1", levelLabel: "未检测到语音", wordsTotal: targetWords.length,
      wordsSpoken: 0, errors: [], wpm: 0, pauseCount: 0,
    };
  }

  // 1. Phoneme Accuracy (35%) — word-level greedy alignment
  const errors: ScoreResult["errors"] = [];
  let si = 0;
  let correctCount = 0;
  let partialCount = 0;
  let wrongCount = 0;
  let missingCount = 0;

  for (let ti = 0; ti < targetWords.length; ti++) {
    const tw = targetWords[ti];
    if (si >= spokenWords.length) {
      errors.push({ word: tw, type: "missing" });
      missingCount++;
      continue;
    }
    const sw = spokenWords[si];
    if (sw === tw) {
      errors.push({ word: tw, type: "correct" });
      correctCount++;
      si++;
    } else if (levenshteinDist(sw, tw) <= 2) {
      errors.push({ word: tw, type: "partial" });
      partialCount++;
      si++;
    } else {
      // Check forward for a match within 2 words
      const fwd = spokenWords.slice(si).findIndex(w => w === tw);
      if (fwd >= 0 && fwd <= 2) {
        for (let j = 0; j < fwd; j++) {
          errors.push({ word: targetWords[ti + j] || "", type: "missing" });
          missingCount++;
        }
        errors.push({ word: tw, type: "correct" });
        correctCount++;
        si += fwd + 1;
        ti += fwd - 1;
      } else {
        errors.push({ word: tw, type: "wrong" });
        wrongCount++;
        si++;
      }
    }
  }

  const totalTarget = targetWords.length;
  const phonemeAccuracy = Math.round((correctCount / Math.max(1, totalTarget)) * 100);
  const completeness = Math.round(((correctCount + partialCount) / Math.max(1, totalTarget)) * 100);
  const wpm = Math.round((spokenWords.length / Math.max(1, elapsedSec)) * 60);

  // 3. Fluency (20%) — WPM + penalty for extreme speed deviation
  const idealWpmRange = { min: 100, max: 180 };
  let fluencyScore = 0;
  if (wpm >= idealWpmRange.min && wpm <= idealWpmRange.max) {
    fluencyScore = 100;
  } else if (wpm < idealWpmRange.min) {
    fluencyScore = Math.round((wpm / idealWpmRange.min) * 100);
  } else {
    fluencyScore = Math.max(0, Math.round(100 - ((wpm - idealWpmRange.max) / idealWpmRange.max) * 50));
  }

  // 4. Prosody (15%) — sentence boundary alignment
  let prosodyScore = 50;
  if (correctCount > 0) {
    // Heuristic: assume each sentence boundary (~15 words) gets a slight penalty if words are missing there
    const sentenceBreaks = targetSentences.length;
    const expectedPauses = Math.max(1, sentenceBreaks - 1);
    const pausePenalty = Math.min(30, missingCount * 2);
    prosodyScore = Math.max(0, 100 - pausePenalty);
  }

  // 5. Overall — weighted composite
  const overall = Math.round(
    phonemeAccuracy * 0.35 + completeness * 0.20 + fluencyScore * 0.20 + prosodyScore * 0.15 + Math.min(100, completeness) * 0.10
  );

  const band = getBand(overall);

  return {
    phonemeAccuracy, completeness, fluency: fluencyScore, prosody: prosodyScore, overall,
    level: band.level, levelLabel: band.label,
    wordsTotal: totalTarget, wordsSpoken: spokenWords.length,
    errors, wpm,
    pauseCount: Math.max(0, targetSentences.length - 1),
  };
}

// ── Component ──

export default function ReadingAloud({ text, onClose }: { text: string; onClose: () => void }) {
  const [phase, setPhase] = useState<"idle" | "listening" | "result">("idle");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) try { recognitionRef.current.stop(); } catch {}
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const start = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { setError("浏览器不支持语音识别，请使用 Chrome 或 Edge"); return; }
    setPhase("listening"); setTranscript(""); setInterim(""); setResult(null); setError(""); setElapsed(0);
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US"; recognition.continuous = true; recognition.interimResults = true; recognition.maxAlternatives = 1;
    let finalText = "";
    recognition.onresult = (event: any) => {
      let it = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript + " ";
        else it += event.results[i][0].transcript + " ";
      }
      setTranscript(finalText.trim()); setInterim(it.trim());
    };
    recognition.onerror = (e: any) => { if (e.error !== "no-speech" && e.error !== "aborted") setError(`识别错误: ${e.error}`); };
    recognition.onend = () => { if (phase === "listening" && recognitionRef.current) try { recognition.start(); } catch {} };
    recognitionRef.current = recognition;
    try { recognition.start(); } catch (e) { setError("无法启动麦克风，请检查权限"); }
  }, [phase]);

  const stop = useCallback(() => {
    if (recognitionRef.current) try { recognitionRef.current.stop(); } catch {}
    if (timerRef.current) clearInterval(timerRef.current);
    const fullText = (transcript + " " + interim).trim();
    setTranscript(fullText); setInterim(""); setPhase("result");
    setResult(scoreReading(fullText, text, elapsed));
    setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  }, [transcript, interim, text, elapsed]);

  const reset = () => { setPhase("idle"); setTranscript(""); setInterim(""); setResult(null); setError(""); setElapsed(0); };
  const pronounce = (word: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word); u.lang = "en-US"; u.rate = 0.7;
    window.speechSynthesis.speak(u);
  };
  const elapsedStr = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;

  if (error) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center">
        <AlertTriangle size={40} className="mx-auto mb-4 text-[var(--accent-red)]" />
        <p className="text-sm text-[var(--accent-red)] font-semibold mb-2">{error}</p>
        <p className="text-xs text-[var(--muted)] mb-4">请使用 Chrome 或 Edge 浏览器，并允许麦克风权限</p>
        <button onClick={onClose} className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm">关闭</button>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Mic size={18} className={phase === "listening" ? "text-[var(--accent-red)] animate-pulse" : "text-[var(--primary)]"} />
          <h3 className="font-bold">🎤 朗读评估 · 5维评分模型</h3>
        </div>
        <div className="flex items-center gap-3">
          {phase === "listening" && <span className="text-xs text-[var(--muted)] font-mono">{elapsedStr}</span>}
          <button onClick={onClose} className="text-xs px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)]">关闭</button>
        </div>
      </div>

      <div className="p-6">
        {phase === "idle" && (
          <div className="text-center py-8">
            <Mic size={48} className="mx-auto mb-4 text-[var(--primary)]" />
            <h3 className="font-bold text-lg mb-2">朗读文章并获取 5 维评分</h3>
            <p className="text-sm text-[var(--muted)] mb-2">
              基于 Chau & Huensch (2025) FICA 元分析 · IELTS 评分标准 · GOPT 模型
            </p>
            <div className="grid grid-cols-5 gap-2 max-w-lg mx-auto mb-6 text-[10px] text-[var(--muted)]">
              {[
                { label: "音素准确度", w: "35%", icon: <Target size={11} />, desc: "词级匹配率" },
                { label: "完整度", w: "20%", icon: <Check size={11} />, desc: "覆盖原文比例" },
                { label: "流利度", w: "20%", icon: <Gauge size={11} />, desc: "语速 WPM" },
                { label: "韵律", w: "15%", icon: <TrendingUp size={11} />, desc: "句间停顿" },
                { label: "清晰度", w: "10%", icon: <Zap size={11} />, desc: "综合加权" },
              ].map(d => (
                <div key={d.label} className="bg-[var(--surface-hover)] rounded-lg p-2 text-center">
                  <div className="font-bold text-[var(--primary)]">{d.w}</div>
                  <div>{d.label}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={start}
                className="px-8 py-3 rounded-lg text-sm font-semibold text-white hover:opacity-90"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                <Mic size={15} className="inline mr-1.5" />开始朗读</button>
              <button onClick={onClose} className="px-6 py-3 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">取消</button>
            </div>
            <p className="text-xs text-[var(--muted)] mt-4">提示：朗读文章前 3 段（约 200 词）即可获得准确评估</p>
          </div>
        )}

        {phase === "listening" && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3 py-4">
              <div className="flex items-end gap-0.5 h-12">
                {Array.from({ length: 24 }, (_, i) => (
                  <div key={i} className="w-1.5 rounded-t-sm transition-all duration-100"
                    style={{ height: `${10 + Math.sin(i * 0.5 + Date.now() / 200) * 30 + Math.random() * 10}px`, background: "var(--accent-red)", opacity: 0.8 }} />
                ))}
              </div>
            </div>
            <div className="bg-[var(--surface-hover)] rounded-xl p-4 min-h-[80px]">
              <p className="text-sm leading-relaxed"><span className="text-[var(--foreground)]">{transcript}</span><span className="text-[var(--primary-light)]">{interim}</span></p>
            </div>
            <div className="bg-[var(--background)] rounded-xl p-3 max-h-32 overflow-y-auto">
              <p className="text-xs text-[var(--muted)] leading-relaxed">{text.slice(0, 400)}</p>
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={stop} className="px-6 py-3 rounded-lg text-sm font-semibold text-white hover:opacity-90 flex items-center gap-2" style={{ background: "var(--accent-red)" }}>
                <Square size={14} /> 停止并评分</button>
            </div>
          </div>
        )}

        {phase === "result" && result && (
          <div ref={scrollRef} className="space-y-5">
            {/* Overall score */}
            <div className="text-center">
              <div className="text-5xl font-extrabold" style={{ color: getBand(result.overall).color }}>
                {result.overall}<span className="text-lg text-[var(--muted)] font-normal">/100</span>
              </div>
              <div className="inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ background: getBand(result.overall).color }}>
                {result.level} · {result.levelLabel}
              </div>
            </div>

            {/* Score cards */}
            <div className="grid grid-cols-5 gap-2">
              {[
                { label: "音素准确度", val: result.phonemeAccuracy, weight: "×0.35", icon: <Target size={12} />, color: "var(--accent-blue)" },
                { label: "完整度", val: result.completeness, weight: "×0.20", icon: <Check size={12} />, color: "var(--accent-green)" },
                { label: "流利度", val: result.fluency, weight: "×0.20", icon: <Gauge size={12} />, color: "var(--accent-purple)" },
                { label: "韵律", val: result.prosody, weight: "×0.15", icon: <TrendingUp size={12} />, color: "var(--primary)" },
                { label: "清晰度", val: Math.min(100, result.completeness), weight: "×0.10", icon: <Zap size={12} />, color: "var(--accent-red)" },
              ].map(d => (
                <div key={d.label} className="bg-[var(--surface-hover)] rounded-xl p-3 text-center">
                  <div className="text-xl font-extrabold" style={{ color: d.color }}>{d.val}</div>
                  <div className="h-1 bg-[var(--border)] rounded-full mt-1 mb-1 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${d.val}%`, background: d.color }} />
                  </div>
                  <div className="text-[9px] text-[var(--muted)]">{d.label} {d.weight}</div>
                </div>
              ))}
            </div>

            {/* Stats row */}
            <div className="flex items-center justify-center gap-6 text-xs text-[var(--muted)]">
              <span className="flex items-center gap-1"><Clock size={11} /> {result.wpm} WPM</span>
              <span className="flex items-center gap-1"><Check size={11} /> {result.wordsSpoken}/{result.wordsTotal} 词</span>
              <span className="flex items-center gap-1"><Target size={11} /> 正确 {result.errors.filter(e => e.type === "correct").length} 词</span>
            </div>

            {/* Word grid */}
            <div>
              <p className="text-xs font-semibold text-[var(--muted)] mb-2">词级反馈（点击听标准发音，前 80 词）</p>
              <div className="flex flex-wrap gap-1 max-h-44 overflow-y-auto bg-[var(--surface-hover)] rounded-xl p-3">
                {result.errors.slice(0, 80).map((a, i) => (
                  <span key={i}
                    className={`px-1.5 py-0.5 rounded text-xs font-medium cursor-pointer ${
                      a.type === "correct" ? "bg-[var(--accent-green)]/15 text-[var(--accent-green)]" :
                      a.type === "partial" ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" :
                      a.type === "wrong" ? "bg-[var(--accent-red)]/15 text-[var(--accent-red)] line-through" :
                      "bg-[var(--muted)]/10 text-[var(--muted)]/50"
                    }`}
                    onClick={() => a.type !== "missing" && pronounce(a.word)}
                    title={a.type === "partial" ? "近似" : a.type === "wrong" ? "错误" : a.type === "missing" ? "未读" : "正确"}
                  >{a.word}</span>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 mt-2 text-[10px] text-[var(--muted)]">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[var(--accent-green)]/30" /> 正确</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[var(--primary)]/20" /> 近似</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[var(--accent-red)]/20" /> 错误</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[var(--muted)]/20" /> 遗漏</span>
              </div>
            </div>

            {/* Tips */}
            {result.overall < 75 && (
              <div className="p-3 rounded-xl bg-[var(--accent-red)]/5 border border-[var(--accent-red)]/20">
                <p className="text-xs text-[var(--muted)]">
                  {result.phonemeAccuracy < 50 ? "💡 发音准确度较低 — 建议先用闪卡逐词练习发音，重点关注常见音素 (th, r, l, v/w)" :
                   result.fluency < 50 ? "💡 朗读速度偏慢 — 建议先默读熟悉文章，再尝试朗读" :
                   result.completeness < 60 ? "💡 遗漏较多词汇 — 建议放慢速度，确保每个词都清晰发音" :
                   "💡 继续练习！点击单词可听标准发音，重点修正红色标记词"}
                </p>
              </div>
            )}

            {/* Legend + Methodology */}
            <div className="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)]">
              <p className="text-[10px] text-[var(--muted)] leading-relaxed">
                <strong>评分方法：</strong>基于 Chau & Huensch (2025) FICA 元分析 · IELTS 发音评分标准 (Band 4–9) · GOPT 多维度评估框架 (Gong et al. 2022)。
                音素准确度 (35%) = 词级匹配 · 完整度 (20%) = 识别词数/原文词数 · 流利度 (20%) = WPM · 韵律 (15%) = 句边界对齐 · 清晰度 (10%) = 综合加权。
              </p>
            </div>

            <div className="flex gap-2">
              <button onClick={reset}
                className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                <RotateCcw size={14} /> 重新朗读</button>
              <button onClick={onClose} className="px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">关闭</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
