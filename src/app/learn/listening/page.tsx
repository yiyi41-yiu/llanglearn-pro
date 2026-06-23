"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Play, Pause, RotateCcw, Volume2, ChevronRight, Sparkles, Check, X, SkipBack, SkipForward, Gauge, AlertTriangle, Download, Search, Shuffle } from "lucide-react";
import { generateQuestions, type TEDQuestion } from "@/lib/ted-data";

interface ListeningClip {
  id: string;
  title: string;
  level: string;
  transcript: string;
  questions: Array<{ q: string; opts: string[]; correct: number }>;
}

const CLIPS: ListeningClip[] = [
  {
    id: "news1",
    title: "BBC News: Global Climate Summit",
    level: "B2",
    transcript: `World leaders have gathered in Geneva for the annual Global Climate Summit, marking what many are calling a pivotal moment in international climate policy. The summit's primary focus is on establishing binding targets for carbon emissions reduction by 2035. Developing nations are calling for increased financial support from wealthier countries, arguing that they bear a disproportionate burden of climate change impacts despite contributing the least to global emissions historically. The UN Secretary-General opened the conference with a stark warning: "We are the last generation that can realistically prevent catastrophic climate change."`,
    questions: [
      { q: "Where is the Global Climate Summit being held?", opts: ["New York", "Geneva", "Paris", "Tokyo"], correct: 1 },
      { q: "What is the target year for carbon emissions reduction?", opts: ["2030", "2035", "2040", "2050"], correct: 1 },
      { q: "What are developing nations requesting?", opts: ["Technology transfer", "Financial support", "Trade agreements", "Military aid"], correct: 1 },
    ],
  },
  {
    id: "talk1",
    title: "TED Talk: The Power of Language Learning",
    level: "B1",
    transcript: `Learning a new language is not just about memorizing vocabulary and grammar rules. It's about rewiring your brain to see the world differently. Studies have shown that bilingual individuals tend to have better cognitive flexibility, improved problem-solving skills, and even delayed onset of dementia by an average of four to five years. What's particularly fascinating is that you don't need to be fluent to reap these benefits — the simple act of trying to learn activates neural pathways that strengthen your brain's executive function.`,
    questions: [
      { q: "What is the main benefit discussed in the talk?", opts: ["Better job prospects", "Cognitive benefits", "Travel opportunities", "Making friends"], correct: 1 },
      { q: "How many years can bilingualism delay dementia?", opts: ["1-2 years", "2-3 years", "4-5 years", "6-7 years"], correct: 2 },
      { q: "Do you need to be fluent to get the brain benefits?", opts: ["Yes", "No, trying to learn is enough", "Only for certain languages", "It depends on age"], correct: 1 },
    ],
  },
  {
    id: "dialog1",
    title: "Daily Conversation: Ordering at a Café",
    level: "A2",
    transcript: `A: Good morning! What can I get for you today? B: Hi, I'd like a medium latte and a blueberry muffin, please. A: Sure! Would you like that for here or to go? B: For here, please. Oh, and could you make it with oat milk? A: Absolutely, no problem. That'll be $6.50. B: Here you go. A: Thank you! Your order will be ready at the end of the counter.`,
    questions: [
      { q: "What did the customer order?", opts: ["Tea and a cookie", "A latte and a muffin", "A cappuccino and a sandwich", "Hot chocolate and a bagel"], correct: 1 },
      { q: "What special request did the customer make?", opts: ["Extra sugar", "Oat milk", "No foam", "Double shot"], correct: 1 },
      { q: "How much was the order?", opts: ["$5.50", "$6.50", "$7.50", "$4.50"], correct: 1 },
    ],
  },
];

// Speech Synthesis wrapper with progress tracking
function useTTS() {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentWordIdx, setCurrentWordIdx] = useState(-1);
  const [rate, setRate] = useState(0.85);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const wordsRef = useRef<string[]>([]);
  const startTimeRef = useRef(0);
  const pauseOffsetRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    if (timerRef.current) clearInterval(timerRef.current);

    const words = text.split(/\s+/).filter(Boolean);
    wordsRef.current = words;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = rate;
    utterance.pitch = 1;

    // Select best voice
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find(v => v.lang.startsWith("en") && v.name.includes("Google")) ||
                     voices.find(v => v.lang.startsWith("en-US")) ||
                     voices.find(v => v.lang.startsWith("en"));
    if (enVoice) utterance.voice = enVoice;

    // Estimate duration (very rough: ~150 words per minute at rate 1)
    const estDuration = (words.length / (150 * rate)) * 60 * 1000;
    setDuration(estDuration);

    // Track word boundaries
    let wordIdx = 0;
    utterance.onboundary = (event) => {
      if (event.charIndex !== undefined && event.charLength !== undefined) {
        // Map character position to word index
        const textBefore = text.substring(0, event.charIndex);
        wordIdx = textBefore.split(/\s+/).filter(Boolean).length;
        setCurrentWordIdx(wordIdx);
      }
    };

    utterance.onstart = () => {
      setPlaying(true);
      setPaused(false);
      startTimeRef.current = Date.now();
      setCurrentTime(0);
      setProgress(0);
      setCurrentWordIdx(0);

      // Timer for progress
      timerRef.current = setInterval(() => {
        setCurrentTime(prev => {
          const elapsed = prev + 100;
          const pct = Math.min(100, (elapsed / estDuration) * 100);
          setProgress(pct);
          return elapsed;
        });
      }, 100);
    };

    utterance.onend = () => {
      setPlaying(false);
      setPaused(false);
      setProgress(100);
      setCurrentWordIdx(-1);
      if (timerRef.current) clearInterval(timerRef.current);
    };

    utterance.onerror = () => {
      setPlaying(false);
      setPaused(false);
      if (timerRef.current) clearInterval(timerRef.current);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    startTimeRef.current = Date.now();
    pauseOffsetRef.current = 0;
  }, [rate]);

  const pause = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.pause();
      setPaused(true);
      setPlaying(false);
      pauseOffsetRef.current = Date.now() - startTimeRef.current + pauseOffsetRef.current;
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, []);

  const resume = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.resume();
      setPlaying(true);
      setPaused(false);
      startTimeRef.current = Date.now();
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setCurrentTime(prev => {
          const elapsed = prev + 100;
          setProgress(Math.min(100, (elapsed / duration) * 100));
          return elapsed;
        });
      }, 100);
    }
  }, [duration]);

  const stop = useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setPlaying(false);
    setPaused(false);
    setProgress(0);
    setCurrentTime(0);
    setCurrentWordIdx(-1);
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return { playing, paused, progress, currentWordIdx, rate, setRate, duration, currentTime, speak, pause, resume, stop };
}

export default function ListeningPage() {
  const { isLoggedIn, addToast } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"standard" | "ted">("standard");
  const [clip, setClip] = useState<ListeningClip>(CLIPS[0]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [hasListened, setHasListened] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [browserSupport, setBrowserSupport] = useState(true);

  // TED states
  const [tedQuestions, setTedQuestions] = useState<TEDQuestion[]>([]);
  const [tedAnswers, setTedAnswers] = useState<Record<number, number>>({});
  const [tedSubmitted, setTedSubmitted] = useState(false);
  const [tedUrl, setTedUrl] = useState("");
  const [scraping, setScraping] = useState(false);
  const [customTed, setCustomTed] = useState<{ title: string; speaker: string; transcript: string } | null>(null);

  const tts = useTTS();

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);

  useEffect(() => {
    if (!window.speechSynthesis) {
      setBrowserSupport(false);
      addToast("浏览器不支持语音合成。请使用 Chrome 或 Edge 浏览器。", "error");
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
  }, []);

  const currentTranscript = mode === "ted" && customTed ? customTed.transcript : clip.transcript;
  const words = currentTranscript.split(/\s+/).filter(Boolean);

  const handlePlay = () => {
    if (tts.paused) {
      tts.resume();
    } else {
      tts.speak(clip.transcript);
      setHasListened(true);
    }
  };

  const switchClip = (c: ListeningClip) => {
    tts.stop();
    setClip(c);
    setAnswers({});
    setSubmitted(false);
    setShowTranscript(false);
    setHasListened(false);
  };

  // TED: generate random questions
  const generateTedQuestions = () => {
    if (!customTed) { addToast("请先获取 TED 演讲内容", "error"); return; }
    const transcript = customTed.transcript;
    const questions = generateQuestions(transcript, 5);
    setTedQuestions(questions);
    setTedAnswers({});
    setTedSubmitted(false);
    addToast(`已生成 ${questions.length} 道随机题目`, "success");
  };

  // TED: scrape a custom URL
  const scrapeTED = async () => {
    if (!tedUrl.trim()) { addToast("请输入 TED 链接", "error"); return; }
    if (!tedUrl.includes("ted.com/talks/")) {
      addToast("请输入有效的 TED.com/talks/ 链接", "error");
      return;
    }
    setScraping(true);
    addToast("正在从 TED 官网获取演讲内容...", "info");
    try {
      // Try our API route first
      const resp = await fetch(`/api/ted?url=${encodeURIComponent(tedUrl.trim())}`);
      if (resp.ok) {
        const data = await resp.json();
        setCustomTed(data);
        setTedQuestions([]);
        setTedAnswers({});
        setTedSubmitted(false);
        tts.stop();
        addToast(`成功获取：${data.title}`, "success");
      } else {
        addToast("无法获取该 TED 链接的内容，请检查链接或使用预载演讲", "error");
      }
    } catch {
      addToast("网络错误，请检查链接后重试", "error");
    }
    setScraping(false);
  };

  // TED: submit quiz
  const submitTedQuiz = () => {
    setTedSubmitted(true);
    const correct = tedQuestions.filter((q, i) => tedAnswers[i] === q.correct).length;
    if (correct === tedQuestions.length) addToast("全部答对！🎉", "success");
    else if (correct >= tedQuestions.length / 2) addToast(`答对 ${correct}/${tedQuestions.length}`, "info");
    else addToast(`答对 ${correct}/${tedQuestions.length}，建议再听一遍`, "error");
  };

  const handleAnswer = (qIdx: number, optIdx: number) => {
    if (submitted) return;
    setAnswers({ ...answers, [qIdx]: optIdx });
  };

  const submitQuiz = () => {
    setSubmitted(true);
    const correct = clip.questions.filter((q, i) => answers[i] === q.correct).length;
    if (correct === clip.questions.length) addToast("全部答对！🎉", "success");
    else if (correct >= clip.questions.length / 2) addToast(`答对 ${correct}/${clip.questions.length}`, "info");
    else addToast(`答对 ${correct}/${clip.questions.length}，建议再听一遍`, "error");
  };

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  if (!isLoggedIn) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-extrabold mb-2">听力练习</h1>
      <p className="text-sm text-[var(--muted)] mb-8">真实 TTS 语音播放 · 变速控制 · 实时字幕高亮 · 理解测验</p>

      {!browserSupport && (
        <div className="mb-8 p-4 rounded-xl bg-[var(--accent-red)]/10 border border-[var(--accent-red)]/30 flex items-start gap-3">
          <AlertTriangle size={18} className="text-[var(--accent-red)] mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[var(--accent-red)]">浏览器不支持语音合成</p>
            <p className="text-xs text-[var(--muted)] mt-1">请使用 <strong>Chrome</strong> 或 <strong>Edge</strong> 浏览器打开。</p>
          </div>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="flex gap-3 mb-8">
        {[
          { id: "standard" as const, label: "📚 标准听力", desc: "分级听力材料" },
          { id: "ted" as const, label: "🎬 TED Talks", desc: "TED 演讲 + 随机出题" },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => { setMode(m.id); tts.stop(); }}
            className={`flex-1 p-4 rounded-xl border text-left transition-all duration-200 ${
              mode === m.id ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/30"
            }`}
          >
            <p className="font-semibold text-sm">{m.label}</p>
            <p className="text-xs text-[var(--muted)] mt-1">{m.desc}</p>
          </button>
        ))}
      </div>

      {/* Clip Selector */}
      {mode === "standard" && (
      <div className="flex gap-3 mb-8 overflow-x-auto pb-2">
        {CLIPS.map((c) => (
          <button
            key={c.id}
            onClick={() => switchClip(c)}
            className={`px-4 py-3 rounded-xl border text-left transition-all duration-200 flex-shrink-0 ${
              clip.id === c.id ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/30"
            }`}
          >
            <div className="text-xs text-[var(--primary)] font-semibold">{c.level}</div>
            <div className="text-sm font-semibold mt-0.5 max-w-[200px] truncate">{c.title}</div>
          </button>
        ))}
      </div>
      )}

      {/* TED Browser */}
      {mode === "ted" && (
        <div className="mb-8 space-y-4">
          {/* Custom URL input */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="text"
                value={tedUrl}
                onChange={(e) => setTedUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") scrapeTED(); }}
                placeholder="粘贴 TED 演讲链接: https://www.ted.com/talks/..."
                className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl pl-9 pr-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200"
              />
            </div>
            <button
              onClick={scrapeTED}
              disabled={scraping}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center gap-2 whitespace-nowrap transition-all duration-200 shine-hover"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
            >
              {scraping ? <><span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> 获取中</> : <><Download size={14} /> 获取</>}
            </button>
          </div>

          {/* Custom TED info */}
          {customTed && (
            <div className="p-3 rounded-xl bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/30 flex items-center gap-2">
              <Check size={14} className="text-[var(--accent-green)]" />
              <span className="text-xs font-medium">{customTed.title}</span>
              <span className="text-xs text-[var(--muted)]">— {customTed.speaker}</span>
            </div>
          )}

          {/* Generate Questions button */}
          <button
            onClick={generateTedQuestions}
            className="w-full py-2.5 rounded-xl text-sm font-semibold border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center justify-center gap-2"
          >
            <Shuffle size={14} /> 随机生成 5 道听力理解题
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Player */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass rounded-2xl p-8 hover-glow group">
            {/* Audio visualizer bars */}
            <div className="flex items-center justify-center gap-1 mb-6 h-20">
              {Array.from({ length: 24 }, (_, i) => {
                const h = tts.playing
                  ? 15 + Math.sin((i * 0.7) + Date.now() / 180) * 35 + Math.random() * 10
                  : 6;
                return (
                  <div
                    key={i}
                    className="w-2 rounded-full transition-all duration-150"
                    style={{
                      height: `${h}px`,
                      background: tts.playing ? "var(--primary)" : "var(--border)",
                      opacity: tts.playing ? 0.85 : 0.35,
                    }}
                  />
                );
              })}
            </div>

            {/* Speed Control */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <Gauge size={14} className="text-[var(--muted)]" />
              {[0.5, 0.75, 0.85, 1, 1.25].map((speed) => (
                <button
                  key={speed}
                  onClick={() => {
                    tts.setRate(speed);
                    addToast(`播放速度: ${speed}x`, "info");
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-all duration-200 ${
                    tts.rate === speed
                      ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30"
                      : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-5 mb-4">
              <button onClick={() => { tts.stop(); tts.speak(clip.transcript); }}
                className="p-2.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 text-[var(--muted)]"
                title="重新播放">
                <SkipBack size={18} />
              </button>
              <button onClick={handlePlay}
                className="p-5 rounded-full text-white hover:opacity-90 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                {tts.playing ? <Pause size={26} /> : tts.paused ? <Play size={26} className="ml-0.5" /> : <Play size={26} className="ml-0.5" />}
              </button>
              <button onClick={tts.stop}
                className="p-2.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 text-[var(--muted)]"
                title="停止">
                <RotateCcw size={18} />
              </button>
              <button
                className="p-2.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 text-[var(--muted)]"
                title="音量">
                <Volume2 size={18} />
              </button>
            </div>

            {/* Progress bar */}
            <div className="h-2 bg-[var(--border)] rounded-full overflow-hidden mb-2 cursor-pointer"
              onClick={(e) => {
                // Seek not natively supported in SpeechSynthesis, but show intent
                addToast("提示：可先停止再重新播放", "info");
              }}>
              <div className="h-full rounded-full transition-all duration-200"
                style={{ width: `${tts.progress}%`, background: "linear-gradient(90deg, var(--primary), var(--primary-light))" }} />
            </div>
            <div className="flex justify-between text-xs text-[var(--muted)]">
              <span>{formatTime(tts.currentTime)}</span>
              <span>{tts.playing ? "▶ 播放中" : tts.paused ? "⏸ 已暂停" : "⏹ 已停止"}</span>
              <span>{formatTime(tts.duration)}</span>
            </div>

            {/* Transcript with word highlighting */}
            <div className="mt-6 pt-6 border-t border-[var(--border)]">
              <button onClick={() => setShowTranscript(!showTranscript)}
                className="flex items-center gap-2 text-sm font-medium text-[var(--primary)] hover:underline">
                {showTranscript ? "隐藏原文" : "显示原文"} <ChevronRight size={14} className={`transition-transform ${showTranscript ? "rotate-90" : ""}`} />
              </button>
              {showTranscript && (
                <div className="mt-4 p-5 bg-[var(--surface-hover)] rounded-xl text-sm leading-8 animate-fade-in">
                  {words.map((word, i) => {
                    const cleanWord = word.replace(/[.,!?;:'"]/g, "");
                    const isCurrent = tts.currentWordIdx === i;
                    const isPast = tts.currentWordIdx > i && tts.currentWordIdx >= 0;
                    return (
                      <span
                        key={i}
                        className={`transition-all duration-150 ${
                          isCurrent ? "bg-[var(--primary)] text-white px-0.5 rounded font-bold" :
                          isPast ? "text-[var(--muted)]" : ""
                        }`}
                      >
                        {word}{" "}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Quiz — Standard Mode */}
          {mode === "standard" && (
          <div className="glass rounded-2xl p-6 hover-glow group">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">📝 听力理解测验</h3>
              {!hasListened && !submitted && (
                <span className="text-xs text-[var(--muted)]">请先听完音频再答题</span>
              )}
            </div>
            {(!hasListened && !submitted) ? (
              <div className="text-center py-8">
                <Volume2 size={32} className="mx-auto mb-3 text-[var(--muted)]" />
                <p className="text-sm text-[var(--muted)]">请先点击播放按钮听完音频</p>
                <p className="text-xs text-[var(--muted)] mt-1">听之前不要看原文，锻炼真实听力能力</p>
              </div>
            ) : (
              <>
                <div className="space-y-5">
                  {clip.questions.map((q, qi) => (
                    <div key={qi}>
                      <p className="text-sm font-medium mb-2">{qi + 1}. {q.q}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {q.opts.map((opt, oi) => {
                          const isSelected = answers[qi] === oi;
                          const isCorrect = oi === q.correct;
                          let cls = "border-[var(--border)] hover:bg-[var(--surface-hover)]";
                          if (submitted && isSelected) cls = isCorrect ? "border-[var(--accent-green)] bg-[var(--accent-green)]/5" : "border-[var(--accent-red)] bg-[var(--accent-red)]/5";
                          else if (isSelected) cls = "border-[var(--primary)]/40 bg-[var(--primary)]/5";
                          return (
                            <button key={oi} disabled={submitted} onClick={() => handleAnswer(qi, oi)}
                              className={`p-3 rounded-xl border text-sm text-left transition-all duration-200 ${cls}`}>
                              {String.fromCharCode(65 + oi)}. {opt}
                              {submitted && isSelected && (isCorrect ? <Check size={14} className="inline ml-1 text-[var(--accent-green)]" /> : <X size={14} className="inline ml-1 text-[var(--accent-red)]" />)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {!submitted ? (
                  <button onClick={submitQuiz}
                    className="mt-6 w-full py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
                    style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                    提交答案
                  </button>
                ) : (
                  <button onClick={() => { setSubmitted(false); setAnswers({}); }}
                    className="mt-4 w-full py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200">
                    重新做题
                  </button>
                )}
              </>
            )}
          </div>
          )}

          {/* Quiz — TED Mode */}
          {mode === "ted" && tedQuestions.length > 0 && (
          <div className="glass rounded-2xl p-6 hover-glow group animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">🎬 TED 随机测验</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--muted)]">基于演讲内容自动生成</span>
                <button onClick={generateTedQuestions}
                  className="px-2 py-1 rounded text-xs border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-1">
                  <Shuffle size={10} /> 换题
                </button>
              </div>
            </div>
            <div className="space-y-5">
              {tedQuestions.map((q, qi) => (
                <div key={qi}>
                  <p className="text-sm font-medium mb-2">{qi + 1}. {q.q}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {q.opts.map((opt, oi) => {
                      const isSelected = tedAnswers[qi] === oi;
                      const isCorrect = oi === q.correct;
                      let cls = "border-[var(--border)] hover:bg-[var(--surface-hover)]";
                      if (tedSubmitted && isSelected) cls = isCorrect ? "border-[var(--accent-green)] bg-[var(--accent-green)]/5" : "border-[var(--accent-red)] bg-[var(--accent-red)]/5";
                      else if (isSelected) cls = "border-[var(--primary)]/40 bg-[var(--primary)]/5";
                      return (
                        <button key={oi} disabled={tedSubmitted}
                          onClick={() => setTedAnswers({ ...tedAnswers, [qi]: oi })}
                          className={`p-3 rounded-xl border text-sm text-left transition-all duration-200 ${cls}`}>
                          {String.fromCharCode(65 + oi)}. {opt.length > 80 ? opt.slice(0, 80) + "..." : opt}
                          {tedSubmitted && isSelected && (isCorrect ? <Check size={14} className="inline ml-1 text-[var(--accent-green)]" /> : <X size={14} className="inline ml-1 text-[var(--accent-red)]" />)}
                        </button>
                      );
                    })}
                  </div>
                  {/* Show source sentence after submission */}
                  {tedSubmitted && tedAnswers[qi] === q.correct && (
                    <p className="text-xs text-[var(--muted)] mt-1 p-2 rounded bg-[var(--surface-hover)]">
                      📖 {q.sourceSentence.slice(0, 150)}...
                    </p>
                  )}
                </div>
              ))}
            </div>
            {!tedSubmitted ? (
              <button onClick={submitTedQuiz}
                className="mt-6 w-full py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                提交答案
              </button>
            ) : (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-semibold text-center">
                  得分：<span className="text-[var(--primary)]">{tedQuestions.filter((q, i) => tedAnswers[i] === q.correct).length}/{tedQuestions.length}</span>
                </p>
                <button onClick={() => { setTedSubmitted(false); setTedAnswers({}); generateTedQuestions(); }}
                  className="w-full py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center justify-center gap-2">
                  <Shuffle size={14} /> 重新出题
                </button>
              </div>
            )}
          </div>
          )}

          {/* TED empty state */}
          {mode === "ted" && tedQuestions.length === 0 && (
            <div className="glass rounded-2xl p-12 text-center hover-glow group">
              <Shuffle size={40} className="mx-auto mb-4 text-[var(--muted)]" />
              <p className="text-sm text-[var(--muted)]">点击「随机生成题目」按钮</p>
              <p className="text-xs text-[var(--muted)] mt-1">AI 将自动分析演讲内容，生成 5 道听力理解选择题</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6 hover-glow group">
            <h3 className="font-bold mb-4">📊 听力统计</h3>
            <div className="space-y-3">
              {[
                { label: "当前片段", val: clip.title },
                { label: "难度等级", val: clip.level },
              ].map((s) => (
                <div key={s.label} className="flex justify-between text-sm">
                  <span className="text-[var(--muted)]">{s.label}</span>
                  <span className="font-semibold">{s.val}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass rounded-2xl p-6 hover-glow group">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Sparkles size={16} className="text-[var(--primary)]" /> 听写模式
            </h3>
            <p className="text-xs text-[var(--muted)] mb-4">逐句听写，打字输入，实时对比纠错</p>
            <DictationPanel transcript={currentTranscript} addToast={addToast} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Dictation mini-game
function DictationPanel({ transcript, addToast }: { transcript: string; addToast: (m: string, t: "success" | "error" | "info") => void }) {
  const sentences = transcript.split(/(?<=[.!?])\s+/).filter(s => s.trim());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [input, setInput] = useState("");
  const [results, setResults] = useState<Array<{ sentence: string; userInput: string; correct: boolean; diff: Array<{ text: string; status: "correct" | "incorrect" | "missing" }> }>>([]);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);

  const currentSentence = sentences[currentIdx] || "";

  const playCurrent = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentSentence);
    utterance.lang = "en-US"; utterance.rate = 0.8;
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find(v => v.lang.startsWith("en") && v.name.includes("Google")) || voices.find(v => v.lang.startsWith("en-US"));
    if (enVoice) utterance.voice = enVoice;
    setPlaying(true);
    utterance.onend = () => setPlaying(false);
    window.speechSynthesis.speak(utterance);
  };

  const checkSentence = () => {
    const cleanInput = input.trim().toLowerCase().replace(/[.,!?]/g, "");
    const cleanTarget = currentSentence.trim().toLowerCase().replace(/[.,!?]/g, "");
    const inputWords = cleanInput.split(/\s+/).filter(Boolean);
    const targetWords = cleanTarget.split(/\s+/).filter(Boolean);
    const diff: Array<{ text: string; status: "correct" | "incorrect" | "missing" }> = [];
    const targetSet = new Set(targetWords);
    let correctCount = 0;
    for (const w of inputWords) {
      if (targetSet.has(w)) { diff.push({ text: w, status: "correct" }); correctCount++; }
      else diff.push({ text: w, status: "incorrect" });
    }
    for (const w of targetWords) {
      if (!inputWords.includes(w)) diff.push({ text: w, status: "missing" });
    }
    const accuracy = correctCount / Math.max(1, targetWords.length);
    setResults([...results, { sentence: currentSentence, userInput: input, correct: accuracy >= 0.6, diff }]);
    setInput("");
    if (currentIdx < sentences.length - 1) {
      setCurrentIdx(currentIdx + 1);
      addToast(accuracy >= 0.6 ? "正确！进入下一句" : "有偏差，继续努力", accuracy >= 0.6 ? "success" : "error");
    } else {
      const totalCorrect = [...results, { sentence: currentSentence, userInput: input, correct: accuracy >= 0.6, diff }].filter(r => r.correct).length;
      addToast(`听写完成！正确 ${totalCorrect}/${sentences.length} 句`, "success");
      setStarted(false);
    }
  };

  if (!started) {
    return (
      <div className="text-center py-4">
        <p className="text-xs text-[var(--muted)] mb-3">逐句播放音频，听写输入</p>
        <button onClick={() => { setStarted(true); setCurrentIdx(0); setResults([]); setInput(""); }}
          className="w-full py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
          开始听写 ({sentences.length} 句)
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Progress */}
      <div className="flex justify-between text-xs text-[var(--muted)]">
        <span>第 {currentIdx + 1}/{sentences.length} 句</span>
        <span>正确 {results.filter(r => r.correct).length}/{results.length || 0}</span>
      </div>
      <div className="h-1 bg-[var(--border)] rounded-full overflow-hidden">
        <div className="h-full bg-[var(--primary)] rounded-full transition-all duration-200" style={{ width: `${((currentIdx) / sentences.length) * 100}%` }} />
      </div>

      {/* Play button */}
      <button onClick={playCurrent} disabled={playing}
        className="w-full py-2 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] disabled:opacity-50 transition-all duration-200 flex items-center justify-center gap-2">
        {playing ? "🔊 播放中..." : "🔊 播放本句"}
      </button>

      {/* Input */}
      <input type="text" value={input} onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") checkSentence(); }}
        placeholder="输入听到的内容..."
        className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200" />

      <button onClick={checkSentence} disabled={!input.trim()}
        className="w-full py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 disabled:opacity-50 transition-all duration-200 shine-hover"
        style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
        ✓ 确认
      </button>

      {/* Recent results */}
      {results.slice(-3).reverse().map((r, i) => (
        <div key={i} className={`p-2 rounded-xl text-xs ${r.correct ? "bg-[var(--accent-green)]/5" : "bg-[var(--accent-red)]/5"}`}>
          <div className="flex flex-wrap gap-1">
            {r.diff.map((d, j) => (
              <span key={j} className={`px-1 rounded ${d.status === "correct" ? "text-[var(--accent-green)]" : d.status === "incorrect" ? "text-[var(--accent-red)] line-through" : "text-yellow-500"}`}>
                {d.text}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
