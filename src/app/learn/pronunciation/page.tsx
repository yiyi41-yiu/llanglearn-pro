"use client";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Mic, Volume2, RefreshCw, Sparkles, Check, X } from "lucide-react";

const MINIMAL_PAIRS = [
  { pair: ["ship", "sheep"], phoneme: "/ɪ/ vs /iː/", tip: "短音放松 vs 长音紧张" },
  { pair: ["bed", "bad"], phoneme: "/e/ vs /æ/", tip: "嘴型从半开到全开" },
  { pair: ["thin", "sin"], phoneme: "/θ/ vs /s/", tip: "舌尖触上齿 vs 舌尖近上颚" },
  { pair: ["pull", "pool"], phoneme: "/ʊ/ vs /uː/", tip: "短松 vs 长紧圆唇" },
  { pair: ["hat", "hot"], phoneme: "/æ/ vs /ɒ/", tip: "前开 vs 后开圆唇" },
  { pair: ["light", "right"], phoneme: "/l/ vs /r/", tip: "舌尖顶上颚 vs 卷舌" },
  { pair: ["vet", "wet"], phoneme: "/v/ vs /w/", tip: "上齿咬唇 vs 双唇圆撮" },
  { pair: ["cup", "cap"], phoneme: "/ʌ/ vs /æ/", tip: "中央 vs 前部开口" },
];

export default function PronunciationPage() {
  const { isLoggedIn, addToast } = useStore();
  const router = useRouter();
  const [pairIdx, setPairIdx] = useState(0);
  const [targetWord, setTargetWord] = useState(0);
  const [recognized, setRecognized] = useState("");
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  if (!isLoggedIn) return null;

  const pair = MINIMAL_PAIRS[pairIdx];
  const word = pair.pair[targetWord];

  const speakWord = (w: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(w);
    u.lang = "en-US"; u.rate = 0.7;
    window.speechSynthesis.speak(u);
  };

  const startListening = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { addToast("需要 Chrome 或 Edge", "error"); return; }
    setListening(true); setRecognized(""); setResult(null);
    const rec = new SR(); rec.lang = "en-US"; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const heard = e.results[0][0].transcript.toLowerCase().trim();
      setRecognized(heard);
      setResult(heard === word.toLowerCase() ? "correct" : "wrong");
      setListening(false);
    };
    rec.onerror = () => { setListening(false); addToast("识别失败，请重试", "error"); };
    rec.start();
    setTimeout(() => { try { rec.stop(); } catch {} }, 3000);
  };

  const nextWord = () => {
    if (targetWord === 0) { setTargetWord(1); } else { setTargetWord(0); setPairIdx(i => (i + 1) % MINIMAL_PAIRS.length); }
    setResult(null); setRecognized("");
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-extrabold mb-2">发音专项训练</h1>
      <p className="text-sm text-[var(--muted)] mb-8">Minimal Pairs · 最小对立词对 · 音素级辨别</p>

      <div className="glass rounded-2xl p-8 text-center mb-6 hover-glow group">
        <div className="text-xs text-[var(--primary)] font-semibold uppercase tracking-wider mb-2">
          {pair.phoneme} · {pair.tip}
        </div>
        <div className="flex items-center justify-center gap-8 mb-8">
          {pair.pair.map((w, i) => (
            <button key={w} onClick={() => speakWord(w)}
              className={`px-6 py-4 rounded-2xl border-2 transition-all duration-200 ${targetWord === i ? "border-[var(--primary)] bg-[var(--primary)]/10 scale-110" : "border-[var(--border)] hover:border-[var(--primary)]/30"}`}>
              <p className="text-2xl font-extrabold mb-1">{w}</p>
              <p className="text-xs text-[var(--muted)] flex items-center justify-center gap-1"><Volume2 size={10} /> 听发音</p>
            </button>
          ))}
        </div>

        <p className="text-sm text-[var(--muted)] mb-6">请跟读：<span className="text-xl font-extrabold text-[var(--primary-light)]">{word}</span></p>

        <button onClick={listening ? undefined : startListening} disabled={listening}
          className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto transition-all duration-200 ${listening ? "bg-[var(--accent-red)] animate-pulse pulse-ring" : result === "correct" ? "bg-[var(--accent-green)]" : result === "wrong" ? "bg-[var(--accent-red)]" : "bg-[var(--primary)] hover:opacity-90"}`}>
          {listening ? <Sparkles size={32} /> : result === "correct" ? <Check size={32} className="text-white" /> : result === "wrong" ? <X size={32} className="text-white" /> : <Mic size={32} className="text-white" />}
        </button>

        {result && (
          <div className={`mt-4 text-sm font-semibold ${result === "correct" ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}`}>
            {result === "correct" ? "✓ 发音正确！" : `✗ 识别为 "${recognized}"，请重试`}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={nextWord} className="flex-1 py-3 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
          <RefreshCw size={14} className="inline mr-1" /> 下一组
        </button>
      </div>

      {/* Progress grid */}
      <div className="mt-8 grid grid-cols-4 gap-2">
        {MINIMAL_PAIRS.map((p, i) => (
          <button key={i} onClick={() => { setPairIdx(i); setTargetWord(0); setResult(null); }}
            className={`p-2 rounded-xl text-xs border transition-all duration-200 ${i === pairIdx ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/30"}`}>
            <span className="text-[10px] text-[var(--muted)]">{p.phoneme}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
