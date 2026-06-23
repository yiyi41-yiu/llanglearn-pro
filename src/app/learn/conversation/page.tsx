"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Mic, MicOff, Send, Loader2, Copy, Bot, User, Volume2, VolumeX, ArrowLeft, MessageCircle, BarChart3 } from "lucide-react";

type Phase = "select" | "chat";
type State = "idle" | "recording" | "thinking";

interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  timestamp: number;
  score?: SpeakScore;
}

interface SpeakScore {
  fluency: number;       // Fluency & Coherence 1-9
  vocabulary: number;    // Lexical Resource 1-9
  grammar: number;       // Grammatical Range & Accuracy 1-9
  overall: number;       // Overall band 1-9
  level: string;         // CEFR level label
  feedback: string;      // Short improvement tip
}

interface Scenario {
  id: string; icon: string; title: string; desc: string; prompt: string; starter: string;
}

const SCENARIOS: Scenario[] = [
  { id: "coffee", icon: "☕", title: "咖啡店点单", desc: "点饮品、闲聊天气", prompt: "You are a friendly barista. Use natural conversational English, respond in 2-4 sentences.", starter: "Good morning! What can I get for you today?" },
  { id: "restaurant", icon: "🍽️", title: "餐厅用餐", desc: "预订、点菜、买单", prompt: "You are a waiter at a nice restaurant. Be polite and helpful.", starter: "Good evening! Here's your menu. Any questions about our specials?" },
  { id: "airport", icon: "✈️", title: "机场出行", desc: "值机、安检、登机", prompt: "You are a check-in agent at the airport. Professional but friendly.", starter: "Hello! May I see your passport and booking reference, please?" },
  { id: "hotel", icon: "🏨", title: "酒店入住", desc: "预订、入住、礼宾服务", prompt: "You are a hotel receptionist. Welcoming and helpful with local tips.", starter: "Welcome to the Grand Hotel! Do you have a reservation with us?" },
  { id: "shopping", icon: "🛍️", title: "商场购物", desc: "试穿、询价、退货", prompt: "You are a shop assistant in a clothing store. Helpful but not pushy.", starter: "Hi there! Looking for anything in particular, or just browsing?" },
  { id: "doctor", icon: "🏥", title: "医院看诊", desc: "描述症状、问诊", prompt: "You are a caring doctor. Ask about symptoms professionally.", starter: "Hello, I'm Dr. Chen. What seems to be the problem today?" },
  { id: "interview", icon: "💼", title: "求职面试", desc: "自我介绍、回答提问", prompt: "You are a friendly hiring manager. Professional and encouraging.", starter: "Thanks for coming in! Tell me a bit about yourself." },
  { id: "taxi", icon: "🚕", title: "打车出行", desc: "目的地、路线、闲聊", prompt: "You are a friendly taxi driver. Make casual small talk about the city.", starter: "Hop in! Where can I take you today?" },
  { id: "campus", icon: "🎓", title: "校园生活", desc: "选课、社团、日常", prompt: "You are a friendly classmate. Chat about courses and campus life.", starter: "Hey! I think we're in the same econ class. How are you finding it?" },
  { id: "travel", icon: "🏖️", title: "旅行社咨询", desc: "目的地、行程规划", prompt: "You are an enthusiastic travel agent.", starter: "Welcome! Where have you been dreaming of traveling to?" },
  { id: "pharmacy", icon: "💊", title: "药店买药", desc: "症状描述、用药咨询", prompt: "You are a knowledgeable pharmacist.", starter: "Good afternoon! How can I help you today?" },
  { id: "gym", icon: "🏋️", title: "健身私教", desc: "训练计划、动作指导", prompt: "You are a motivating personal trainer.", starter: "Ready for a great workout? Tell me about your fitness goals!" },
  { id: "bank", icon: "🏦", title: "银行办事", desc: "开户、转账、咨询", prompt: "You are a professional bank advisor.", starter: "Good afternoon! Welcome to First National. How can I assist you?" },
  { id: "party", icon: "🎉", title: "聚会社交", desc: "认识新朋友、闲聊", prompt: "You are a friendly person at a party. Casual and fun.", starter: "Hey! I'm Alex — friend of the host. How do you know them?" },
  { id: "museum", icon: "🏛️", title: "博物馆参观", desc: "看展、讨论艺术品", prompt: "You are a passionate museum guide.", starter: "Welcome to the modern art gallery! Which piece catches your eye?" },
];

// ═══ Heuristic Scoring (IELTS 1-9 scale, no API needed) ═══
function scoreText(text: string): SpeakScore {
  const words = text.split(/\s+/).filter(Boolean);
  const wc = words.length;
  const sentences = text.split(/[.!?]+/).filter(Boolean);
  const sc = sentences.length || 1;
  const uniqueWords = new Set(words.map(w => w.toLowerCase()));
  const uniqueRatio = uniqueWords.size / Math.max(1, wc);

  // Connectors & discourse markers
  const connectors = /\b(however|therefore|moreover|furthermore|although|because|meanwhile|instead|otherwise|finally|firstly|secondly|also|then|so|but|and|or|yet|while|since|unless|if|when|which|that|who)\b/gi;

  // Complex structure markers
  const complexMarkers = /\b(if|because|although|unless|whereas|despite|while|since|whenever|whether|until|after|before)\b/gi;

  // ── Fluency & Coherence (based on length, connectors, flow) ──
  let fluency: number;
  if (wc >= 40) fluency = 8 + Math.min(1, (uniqueRatio - 0.5) * 2);
  else if (wc >= 25) fluency = 7;
  else if (wc >= 15) fluency = 6;
  else if (wc >= 8) fluency = 5;
  else if (wc >= 4) fluency = 4;
  else fluency = 3;

  const connectorCount = (text.match(connectors) || []).length;
  if (connectorCount >= 4) fluency = Math.min(9, fluency + 1);
  if (sc >= 3 && uniqueRatio > 0.6) fluency = Math.min(9, fluency + 0.5);

  // ── Lexical Resource (vocabulary diversity & sophistication) ──
  let vocabulary: number;
  if (uniqueRatio >= 0.85) vocabulary = 8;
  else if (uniqueRatio >= 0.7) vocabulary = 7;
  else if (uniqueRatio >= 0.55) vocabulary = 6;
  else if (uniqueRatio >= 0.4) vocabulary = 5;
  else vocabulary = 4;

  // Longer words = more sophisticated vocab
  const avgWordLen = words.reduce((s, w) => s + w.length, 0) / Math.max(1, wc);
  if (avgWordLen >= 5.5) vocabulary = Math.min(9, vocabulary + 1);
  if (wc >= 20) vocabulary = Math.min(9, vocabulary + 0.5);

  // ── Grammatical Range & Accuracy ──
  let grammar: number;
  const complexCount = (text.match(complexMarkers) || []).length;
  if (complexCount >= 3 && sc >= 3) grammar = 7 + Math.min(2, complexCount * 0.3);
  else if (complexCount >= 1 && sc >= 2) grammar = 6;
  else if (sc >= 2) grammar = 5;
  else grammar = 4;

  // Bonus for longer sentences (range indicator)
  const avgSentLen = wc / sc;
  if (avgSentLen >= 10) grammar = Math.min(9, grammar + 0.5);
  if (wc >= 30) grammar = Math.min(9, grammar + 0.5);

  // ── Overall ──
  const overall = Math.round((fluency + vocabulary + grammar) / 3 * 2) / 2;
  const band = Math.round(overall * 2) / 2;

  // ── CEFR level mapping ──
  const level = band >= 8 ? "C2" : band >= 7 ? "C1" : band >= 6 ? "B2" : band >= 5 ? "B1" : band >= 4 ? "A2" : "A1";

  // ── Feedback ──
  const tips: string[] = [];
  if (fluency < 6) tips.push("Try longer responses for better fluency");
  if (vocabulary < 6) tips.push("Use more varied vocabulary");
  if (grammar < 6) tips.push("Add complex sentences (if/because/although)");
  if (wc < 8) tips.push("Speak more — short answers limit your score");

  return {
    fluency: Math.round(fluency * 2) / 2,
    vocabulary: Math.round(vocabulary * 2) / 2,
    grammar: Math.round(grammar * 2) / 2,
    overall: band,
    level,
    feedback: tips[0] || (band >= 7 ? "Great work! Keep pushing for variety." : "Good start! Focus on expanding your answers."),
  };
}

// ═══ LLM Scoring (when API available) ═══
async function llmScore(text: string, llmConfig: any, messages: { role: string; content: string }[]): Promise<SpeakScore | null> {
  try {
    const resp = await fetch("/api/conversation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: `You are an IELTS speaking examiner. Score the student's LAST message only on a 1-9 scale across 3 criteria (pronunciation is N/A for text). Return ONLY valid JSON, no other text. Format: {"fluency":7,"vocabulary":6.5,"grammar":6,"overall":6.5,"level":"B2","feedback":"Use more discourse markers like however/therefore to improve coherence."}

Scoring reference:
- Fluency & Coherence: response length, logical flow, connector use (however/therefore/also)
- Lexical Resource: vocabulary range, precision, paraphrase attempts, idiomatic language
- Grammatical Range & Accuracy: sentence complexity (if/because/although/when), tense variety, error frequency
- Overall: average of the three, rounded to nearest 0.5` },
          ...messages.slice(-4),
        ],
        scenarioPrompt: "You are an IELTS examiner. Only output JSON scores. No chit-chat.",
        config: llmConfig,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!data.reply) return null;
    // Parse JSON from reply
    const json = JSON.parse(data.reply);
    return {
      fluency: Number(json.fluency) || 5,
      vocabulary: Number(json.vocabulary) || 5,
      grammar: Number(json.grammar) || 5,
      overall: Number(json.overall) || 5,
      level: json.level || "B1",
      feedback: json.feedback || "",
    };
  } catch { return null; }
}

export default function ConversationPage() {
  const { isLoggedIn, addToast } = useStore();
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>("select");
  const [scenario, setScenario] = useState<Scenario>(SCENARIOS[0]);
  const [state, setState] = useState<State>("idle");
  const [transcript, setTranscript] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [speakerOn, setSpeakerOn] = useState(true);
  const [sessionAvg, setSessionAvg] = useState<SpeakScore | null>(null);

  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stateRef = useRef<State>("idle");
  const transcriptRef = useRef("");
  const finalTranscriptRef = useRef("");
  const scenarioRef = useRef(scenario);
  const messagesRef = useRef(messages);
  const speakerRef = useRef(speakerOn);
  const silenceTimerRef = useRef<any>(null);
  const stopRecordingRef = useRef<() => void>(() => {});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { scenarioRef.current = scenario; }, [scenario]);
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { speakerRef.current = speakerOn; }, [speakerOn]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, state]);
  useEffect(() => { return () => cleanup(); }, []);

  // Update session average whenever messages change
  useEffect(() => {
    const scored = messages.filter(m => m.role === "user" && m.score);
    if (scored.length === 0) { setSessionAvg(null); return; }
    const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const oa = Math.round(avg(scored.map(m => m.score!.overall)) * 2) / 2;
    setSessionAvg({
      fluency: Math.round(avg(scored.map(m => m.score!.fluency)) * 2) / 2,
      vocabulary: Math.round(avg(scored.map(m => m.score!.vocabulary)) * 2) / 2,
      grammar: Math.round(avg(scored.map(m => m.score!.grammar)) * 2) / 2,
      overall: oa,
      level: oa >= 8 ? "C2" : oa >= 7 ? "C1" : oa >= 6 ? "B2" : oa >= 5 ? "B1" : oa >= 4 ? "A2" : "A1",
      feedback: "",
    });
  }, [messages]);

  const cleanup = useCallback(() => {
    if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
    if (recognitionRef.current) { try { recognitionRef.current.abort(); } catch {} recognitionRef.current = null; }
    if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    stateRef.current = "idle"; setState("idle");
  }, []);

  const startViz = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128; analyser.smoothingTimeConstant = 0.3;
      ctx.createMediaStreamSource(stream).connect(analyser);
      audioCtxRef.current = ctx;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteFrequencyData(data);
        setAudioLevel(Math.min(100, Math.round(data.reduce((a, b) => a + b, 0) / data.length * 1.8)));
        requestAnimationFrame(loop);
      };
      loop();
    } catch {}
  }, []);

  const speak = useCallback((text: string) => {
    if (!speakerRef.current || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1")
      .replace(/`{1,3}[^`]*`{1,3}/g, "").replace(/\[(.+?)\]\(.+?\)/g, "$1")
      .replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "en-US"; u.rate = 0.9; u.pitch = 1.0;
    window.speechSynthesis.speak(u);
  }, []);

  const startChat = useCallback((s: Scenario) => {
    cleanup();
    setScenario(s); scenarioRef.current = s;
    setMessages([]); setState("idle"); stateRef.current = "idle";
    setSessionAvg(null);
    setPhase("chat");
    setTimeout(() => {
      const starterMsg: Message = { id: "s-" + Date.now().toString(36), role: "ai", text: s.starter, timestamp: Date.now() };
      setMessages([starterMsg]);
      speak(s.starter);
    }, 400);
  }, [cleanup, speak]);

  // ── Scoring helper ──
  const scoreAndUpdate = useCallback((userMsgId: string, text: string) => {
    // Always do heuristic scoring first (instant)
    const heuristic = scoreText(text);
    setMessages(prev => prev.map(m => m.id === userMsgId ? { ...m, score: heuristic } : m));

    // If LLM is configured, get AI-powered score too (replaces heuristic)
    const llmConfig = useStore.getState().getActiveLLM();
    if (llmConfig?.apiKey && llmConfig?.enabled) {
      llmScore(text, llmConfig, messagesRef.current.map(m => ({
        role: m.role === "ai" ? "assistant" : "user",
        content: m.text,
      }))).then(llmResult => {
        if (llmResult) {
          setMessages(prev => prev.map(m => m.id === userMsgId ? { ...m, score: llmResult } : m));
        }
      }).catch(() => {});
    }
  }, []);

  // ── Speech Recognition ──
  const resetSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => {
      if (stateRef.current === "recording") stopRecordingRef.current();
    }, 3000);
  }, []);

  const startRecording = useCallback(() => {
    if (stateRef.current !== "idle") return;
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) { addToast("语音识别仅支持 Chrome / Edge", "error"); return; }
    if (recognitionRef.current) { try { recognitionRef.current.abort(); } catch {} recognitionRef.current = null; }
    const r = new Ctor();
    r.lang = "en-US"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    finalTranscriptRef.current = ""; transcriptRef.current = ""; setTranscript("");
    stateRef.current = "recording"; setState("recording");
    recognitionRef.current = r;
    r.onresult = (e: any) => {
      let finals = "", interims = "";
      for (let i = 0; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal) finals += result[0].transcript;
        else interims += result[0].transcript;
      }
      if (finals) { finalTranscriptRef.current = (finalTranscriptRef.current + " " + finals).trim(); }
      const display = (finalTranscriptRef.current + " " + interims).trim();
      transcriptRef.current = display; setTranscript(display);
      resetSilenceTimer();
    };
    r.onerror = (e: any) => {
      if (e.error === "aborted") return;
      if (e.error === "no-speech") {
        if (stateRef.current === "recording" && recognitionRef.current === r) {
          setTimeout(() => { if (stateRef.current === "recording" && recognitionRef.current === r) { try { r.start(); } catch {} } }, 300);
        }
        return;
      }
      if (e.error === "not-allowed") { addToast("麦克风权限被拒绝", "error"); stateRef.current = "idle"; setState("idle"); return; }
      if (e.error === "audio-capture") { addToast("未检测到麦克风设备", "error"); stateRef.current = "idle"; setState("idle"); return; }
    };
    r.onend = () => {
      if (stateRef.current === "recording" && recognitionRef.current === r) {
        try { r.start(); } catch {
          if (stateRef.current === "recording") { stateRef.current = "idle"; setState("idle"); }
        }
      }
    };
    startViz();
    try { r.start(); resetSilenceTimer(); } catch { addToast("麦克风启动失败", "error"); stateRef.current = "idle"; setState("idle"); }
  }, [startViz, addToast, resetSilenceTimer]);

  const stopRecording = useCallback(() => {
    if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
    if (stateRef.current !== "recording") return;
    stateRef.current = "idle"; setState("idle");
    const rec = recognitionRef.current; recognitionRef.current = null;
    if (rec) {
      const text = transcriptRef.current.trim() || finalTranscriptRef.current.trim();
      try { rec.stop(); } catch {}
      if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
      if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null; }
      setTranscript(""); transcriptRef.current = ""; finalTranscriptRef.current = "";
      if (!text) return;
      const userMsg: Message = { id: Date.now().toString(36), role: "user", text, timestamp: Date.now() };
      setMessages(prev => [...prev, userMsg]);
      setState("thinking");
      // Score the user's speech
      scoreAndUpdate(userMsg.id, text);
      // Send to AI
      (async () => {
        try {
          const llmConfig = useStore.getState().getActiveLLM();
          if (!llmConfig?.apiKey || !llmConfig?.enabled) {
            await new Promise(r => setTimeout(r, 600));
            const aiMsg: Message = { id: (Date.now() + 1).toString(36), role: "ai", text: `I heard: "${text}".\n\n💡 Tip: Configure an LLM API key in Settings for AI-powered conversation and scoring.`, timestamp: Date.now() };
            setMessages(prev => [...prev, aiMsg]);
            speak(aiMsg.text);
          } else {
            const apiMessages = [...messagesRef.current, userMsg].map(m => ({
              role: m.role === "ai" ? "assistant" : "user", content: m.text,
            }));
            const resp = await fetch("/api/conversation", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ messages: apiMessages, scenarioPrompt: scenarioRef.current.prompt, config: llmConfig }),
              signal: AbortSignal.timeout(15000),
            });
            if (resp.ok) {
              const data = await resp.json();
              if (data.reply) {
                setMessages(prev => [...prev, { id: (Date.now() + 1).toString(36), role: "ai", text: data.reply, timestamp: Date.now() }]);
                speak(data.reply);
              } else { addToast(data.error || "AI 无响应", "error"); }
            } else { addToast(`API 请求失败 (${resp.status})`, "error"); }
          }
        } catch { addToast("网络错误", "error"); }
        setState("idle");
      })();
    }
  }, [speak, addToast, scoreAndUpdate]);
  stopRecordingRef.current = stopRecording; // keep ref fresh for silence timer

  const toggleMic = useCallback(() => {
    if (stateRef.current === "idle") startRecording();
    else if (stateRef.current === "recording") stopRecording();
  }, [startRecording, stopRecording]);

  const handleTextSubmit = useCallback(() => {
    const text = inputText.trim();
    if (!text || state !== "idle") return;
    setInputText("");
    const userMsg: Message = { id: Date.now().toString(36), role: "user", text, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setState("thinking");
    scoreAndUpdate(userMsg.id, text);
    (async () => {
      try {
        const llmConfig = useStore.getState().getActiveLLM();
        if (!llmConfig?.apiKey || !llmConfig?.enabled) {
          await new Promise(r => setTimeout(r, 600));
          setMessages(prev => [...prev, { id: (Date.now() + 1).toString(36), role: "ai", text: `I heard: "${text}".\n\n💡 Configure an LLM API key in Settings for AI conversation and scoring.`, timestamp: Date.now() }]);
        } else {
          const apiMessages = [...messagesRef.current, userMsg].map(m => ({
            role: m.role === "ai" ? "assistant" : "user", content: m.text,
          }));
          const resp = await fetch("/api/conversation", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: apiMessages, scenarioPrompt: scenarioRef.current.prompt, config: llmConfig }),
            signal: AbortSignal.timeout(15000),
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data.reply) {
              setMessages(prev => [...prev, { id: (Date.now() + 1).toString(36), role: "ai", text: data.reply, timestamp: Date.now() }]);
              speak(data.reply);
            } else { addToast(data.error || "AI 无响应", "error"); }
          } else { addToast(`API 请求失败 (${resp.status})`, "error"); }
        }
      } catch { addToast("网络错误", "error"); }
      setState("idle");
    })();
  }, [inputText, state, speak, addToast, scoreAndUpdate]);

  const copyMessage = (text: string) => {
    navigator.clipboard.writeText(text).then(() => addToast("已复制", "success")).catch(() => {});
  };

  const hasSR = !!(typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));

  if (!isLoggedIn) return null;

  // ═══════════ SCENARIO SELECT ═══════════
  if (phase === "select") {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 pt-20">
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent-blue)] flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[var(--primary)]/20">
            <MessageCircle size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-extrabold mb-2">对话练习</h1>
          <p className="text-sm text-[var(--muted)]">选择情景 · 语音对话 · AI 评分</p>
          {!hasSR && (
            <p className="text-xs text-[var(--accent-red)] mt-3 bg-[var(--accent-red)]/5 inline-block px-3 py-1.5 rounded-lg">
              ⚠️ 语音识别需要 Chrome / Edge，当前可使用文字输入
            </p>
          )}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SCENARIOS.map(s => (
            <button key={s.id} onClick={() => startChat(s)}
              className="glass rounded-2xl p-5 hover-glow card-lift group text-left transition-all duration-200">
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">{s.icon}</div>
              <h3 className="font-bold mb-1">{s.title}</h3>
              <p className="text-xs text-[var(--muted)]">{s.desc}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ═══════════ CHAT ═══════════
  const scoreColor = (v: number) => v >= 7 ? "var(--accent-green)" : v >= 5 ? "var(--primary)" : "var(--accent-red)";

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 pt-20 flex flex-col" style={{ minHeight: "calc(100vh - 80px)" }}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 flex-shrink-0">
        <button onClick={() => { cleanup(); setPhase("select"); }}
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--surface-hover)] transition-colors">
          <ArrowLeft size={18} className="text-[var(--muted)]" />
        </button>
        <div className="flex-1">
          <h2 className="font-bold text-sm">{scenario.icon} {scenario.title}</h2>
          <p className="text-[10px] text-[var(--muted)]">{scenario.desc}</p>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
          {messages.filter(m => m.role === "user").length} 轮
          {sessionAvg && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: scoreColor(sessionAvg.overall) + "20", color: scoreColor(sessionAvg.overall) }}>
              均分 {sessionAvg.overall}
            </span>
          )}
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 min-h-0">
        {messages.map(m => (
          <div key={m.id}>
            <div className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`flex gap-2 max-w-[80%] ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  m.role === "user" ? "bg-[var(--primary)]/20" : "bg-[var(--accent-blue)]/20"
                }`}>
                  {m.role === "user" ? <User size={12} className="text-[var(--primary)]" /> : <Bot size={12} className="text-[var(--accent-blue)]" />}
                </div>
                <div className="group relative">
                  <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-[var(--primary)]/15 text-[var(--foreground)] rounded-tr-md"
                      : "bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] rounded-tl-md"
                  }`}>
                    {m.text}
                  </div>
                  <button onClick={() => copyMessage(m.text)}
                    className="absolute -bottom-5 right-0 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-[var(--muted)] hover:text-[var(--foreground)] flex items-center gap-0.5">
                    <Copy size={10} /> 复制
                  </button>
                </div>
              </div>
            </div>

            {/* Score card (below user messages) */}
            {m.role === "user" && m.score && (
              <div className="flex justify-end mt-1">
                <div className="max-w-[80%] w-64 glass rounded-xl px-3 py-2 text-[10px] animate-fade-in">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-[var(--foreground)] flex items-center gap-1">
                      <BarChart3 size={11} className="text-[var(--primary)]" /> 口语评分
                    </span>
                    <span className="px-1.5 py-0.5 rounded font-bold" style={{ background: scoreColor(m.score.overall) + "20", color: scoreColor(m.score.overall) }}>
                      {m.score.overall} · {m.score.level}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-1.5">
                    {[
                      { l: "流利度", v: m.score.fluency },
                      { l: "词汇", v: m.score.vocabulary },
                      { l: "语法", v: m.score.grammar },
                    ].map(d => (
                      <div key={d.l} className="text-center">
                        <div className="text-xs font-bold" style={{ color: scoreColor(d.v) }}>{d.v}</div>
                        <div className="text-[9px] text-[var(--muted)]">{d.l}</div>
                      </div>
                    ))}
                  </div>
                  {m.score.feedback && (
                    <p className="text-[var(--muted)] leading-relaxed">💡 {m.score.feedback}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Live transcript */}
        {transcript && state === "recording" && (
          <div className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl rounded-tr-md px-4 py-2.5 text-sm bg-[var(--primary)]/10 italic text-[var(--muted)]">
              {transcript}
              <span className="inline-block w-0.5 h-4 bg-[var(--primary)] ml-0.5 animate-pulse align-middle" />
            </div>
          </div>
        )}

        {/* Thinking */}
        {state === "thinking" && (
          <div className="flex justify-start">
            <div className="flex gap-2">
              <div className="w-7 h-7 rounded-full bg-[var(--accent-blue)]/20 flex items-center justify-center flex-shrink-0">
                <Bot size={12} className="text-[var(--accent-blue)]" />
              </div>
              <div className="rounded-2xl rounded-tl-md px-4 py-2.5 bg-[var(--surface)] border border-[var(--border)]">
                <Loader2 size={14} className="animate-spin text-[var(--muted)]" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Waveform */}
      {state === "recording" && (
        <div className="flex items-end justify-center gap-[2px] h-10 mb-3 flex-shrink-0">
          {Array.from({ length: 21 }).map((_, i) => {
            const seed = Math.sin((i / 20) * Math.PI);
            const h = Math.max(3, (audioLevel * seed * 0.5) + (Math.random() * 10 * seed));
            return <div key={i} className="w-[3px] rounded-full transition-all" style={{
              height: `${h}px`, minHeight: "3px", background: "var(--primary)", opacity: 0.8, transitionDuration: "80ms",
            }} />;
          })}
        </div>
      )}

      {/* Input Bar */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <button onClick={() => setSpeakerOn(!speakerOn)}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
            speakerOn ? "bg-[var(--surface-hover)] text-[var(--foreground)]" : "bg-[var(--accent-red)]/10 text-[var(--accent-red)]"
          }`} title={speakerOn ? "AI 语音开" : "AI 语音关"}>
          {speakerOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
        <button onClick={toggleMic} disabled={state === "thinking"}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0 ${
            state === "thinking" ? "bg-[var(--border)] text-[var(--muted)] cursor-not-allowed"
            : state === "recording" ? "bg-[var(--accent-red)] text-white shadow-lg shadow-[var(--accent-red)]/30"
            : "bg-[var(--primary)] text-white shadow-lg shadow-[var(--primary)]/30 hover:scale-105 active:scale-95"
          }`}>
          {state === "recording" ? <MicOff size={20} /> : <Mic size={20} />}
        </button>
        <div className="flex-1 relative">
          <input type="text" value={inputText} onChange={e => setInputText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleTextSubmit()}
            placeholder={state === "recording" ? "🎙️ 录音中..." : "输入文字，或点击麦克风说话..."}
            disabled={state === "recording"}
            className="w-full px-4 py-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--primary)]/40 disabled:opacity-50" />
          <button onClick={handleTextSubmit} disabled={!inputText.trim() || state !== "idle"}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center disabled:opacity-30 transition-all hover:bg-[var(--primary)]/25">
            <Send size={14} />
          </button>
        </div>
      </div>

      <p className="text-[10px] text-[var(--muted)] text-center mt-3 flex-shrink-0">
        {state === "recording" ? "正在聆听... 停止说话 3 秒自动结束并评分" :
         state === "thinking" ? "AI 正在思考..." :
         `说英语 → 即时评分 → AI 回复${speakerOn ? "" : "（已静音）"}`}
      </p>
    </div>
  );
}
