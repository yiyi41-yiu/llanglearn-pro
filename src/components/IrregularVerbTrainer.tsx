"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { Trophy, RotateCcw, ArrowRight, Check, X, Flame } from "lucide-react";

const IRREGULAR_VERBS = [
  ["be", "was/were", "been"], ["become", "became", "become"], ["begin", "began", "begun"],
  ["break", "broke", "broken"], ["bring", "brought", "brought"], ["build", "built", "built"],
  ["buy", "bought", "bought"], ["catch", "caught", "caught"], ["choose", "chose", "chosen"],
  ["come", "came", "come"], ["cost", "cost", "cost"], ["cut", "cut", "cut"],
  ["do", "did", "done"], ["draw", "drew", "drawn"], ["drink", "drank", "drunk"],
  ["drive", "drove", "driven"], ["eat", "ate", "eaten"], ["fall", "fell", "fallen"],
  ["feel", "felt", "felt"], ["find", "found", "found"], ["fly", "flew", "flown"],
  ["forget", "forgot", "forgotten"], ["get", "got", "gotten"], ["give", "gave", "given"],
  ["go", "went", "gone"], ["grow", "grew", "grown"], ["have", "had", "had"],
  ["hear", "heard", "heard"], ["hide", "hid", "hidden"], ["hit", "hit", "hit"],
  ["hold", "held", "held"], ["keep", "kept", "kept"], ["know", "knew", "known"],
  ["lead", "led", "led"], ["leave", "left", "left"], ["lend", "lent", "lent"],
  ["let", "let", "let"], ["lie", "lay", "lain"], ["lose", "lost", "lost"],
  ["make", "made", "made"], ["mean", "meant", "meant"], ["meet", "met", "met"],
  ["pay", "paid", "paid"], ["put", "put", "put"], ["read", "read", "read"],
  ["ride", "rode", "ridden"], ["ring", "rang", "rung"], ["rise", "rose", "risen"],
  ["run", "ran", "run"], ["say", "said", "said"], ["see", "saw", "seen"],
  ["sell", "sold", "sold"], ["send", "sent", "sent"], ["set", "set", "set"],
  ["shake", "shook", "shaken"], ["shine", "shone", "shone"], ["show", "showed", "shown"],
  ["shut", "shut", "shut"], ["sing", "sang", "sung"], ["sit", "sat", "sat"],
  ["sleep", "slept", "slept"], ["speak", "spoke", "spoken"], ["spend", "spent", "spent"],
  ["stand", "stood", "stood"], ["steal", "stole", "stolen"], ["swim", "swam", "swum"],
  ["take", "took", "taken"], ["teach", "taught", "taught"], ["tell", "told", "told"],
  ["think", "thought", "thought"], ["throw", "threw", "thrown"], ["understand", "understood", "understood"],
  ["wake", "woke", "woken"], ["wear", "wore", "worn"], ["win", "won", "won"],
  ["write", "wrote", "written"],
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export default function IrregularVerbTrainer({ onClose }: { onClose: () => void }) {
  const [pool, setPool] = useState<string[][]>([]);
  const [idx, setIdx] = useState(0);
  const [past, setPast] = useState("");
  const [participle, setParticiple] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const pastRef = useRef<HTMLInputElement>(null);

  const start = useCallback(() => {
    setPool(shuffle(IRREGULAR_VERBS));
    setIdx(0); setScore(0); setTotal(0); setStreak(0); setFinished(false);
    setPast(""); setParticiple(""); setSubmitted(false);
    setTimeout(() => pastRef.current?.focus(), 100);
  }, []);

  useEffect(() => { start(); }, [start]);

  if (!pool.length) return null;
  const verb = pool[idx];
  if (!verb) return null;

  const handleSubmit = () => {
    if (submitted) { nextVerb(); return; }
    setSubmitted(true);
    const pastOk = past.trim().toLowerCase() === verb[1].toLowerCase();
    const partOk = participle.trim().toLowerCase() === verb[2].toLowerCase();
    if (pastOk && partOk) {
      setScore(s => s + 1);
      const newStreak = streak + 1;
      setStreak(newStreak);
      setBestStreak(b => Math.max(b, newStreak));
    } else {
      setStreak(0);
    }
    setTotal(t => t + 1);
  };

  const nextVerb = () => {
    if (idx + 1 >= pool.length) {
      setFinished(true);
    } else {
      setIdx(i => i + 1);
      setPast(""); setParticiple(""); setSubmitted(false);
      setTimeout(() => pastRef.current?.focus(), 100);
    }
  };

  const handleKey = (e: React.KeyboardEvent, field: "past" | "participle") => {
    if (e.key === "Enter") {
      if (field === "past") {
        document.getElementById("participle-input")?.focus();
      } else {
        handleSubmit();
      }
    }
  };

  if (finished) {
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center animate-fade-in">
        <Trophy size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <div className="text-5xl font-extrabold mb-2" style={{ color: pct >= 80 ? "var(--accent-green)" : pct >= 50 ? "var(--primary)" : "var(--accent-red)" }}>
          {score}/{total}
        </div>
        <p className="text-sm text-[var(--muted)] mb-1">正确率 {pct}%</p>
        <p className="text-xs text-[var(--muted)] mb-6">最佳连击: {bestStreak} 🔥</p>
        <div className="flex gap-3 justify-center">
          <button onClick={start} className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>再来一轮</button>
          <button onClick={onClose} className="px-6 py-2.5 rounded-lg border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)]">关闭</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <h3 className="font-bold">🔥 不规则动词训练</h3>
        <div className="flex items-center gap-4 text-xs text-[var(--muted)]">
          <span>{idx + 1}/{pool.length}</span>
          <span>得分: <span className="font-bold text-[var(--primary)]">{score}</span></span>
          {streak >= 3 && <span className="flex items-center gap-1 text-[var(--accent-red)]"><Flame size={12} /> {streak}</span>}
          <button onClick={onClose} className="px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)]">关闭</button>
        </div>
      </div>

      <div className="p-8 text-center space-y-6">
        {/* Base form display */}
        <div>
          <p className="text-xs text-[var(--muted)] mb-2">原形 (Base)</p>
          <p className="text-4xl font-extrabold text-[var(--accent-blue)]">{verb[0]}</p>
        </div>

        {/* Arrow */}
        <ArrowRight size={24} className="mx-auto text-[var(--muted)]" />

        {/* Input fields */}
        <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1.5">过去式</label>
            <input
              ref={pastRef}
              type="text"
              value={past}
              onChange={e => setPast(e.target.value)}
              onKeyDown={e => handleKey(e, "past")}
              disabled={submitted}
              placeholder="past simple"
              className="w-full bg-[var(--background)] border-2 rounded-lg px-4 py-3 text-lg text-center outline-none transition-colors disabled:opacity-60"
              style={{ borderColor: submitted ? (past.trim().toLowerCase() === verb[1].toLowerCase() ? "var(--accent-green)" : "var(--accent-red)") : "var(--border)" }}
            />
            {submitted && (
              <p className={`text-xs mt-1.5 ${past.trim().toLowerCase() === verb[1].toLowerCase() ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}`}>
                {past.trim().toLowerCase() === verb[1].toLowerCase() ? <Check size={12} className="inline mr-0.5" /> : <X size={12} className="inline mr-0.5" />}
                {verb[1]}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1.5">过去分词</label>
            <input
              id="participle-input"
              type="text"
              value={participle}
              onChange={e => setParticiple(e.target.value)}
              onKeyDown={e => handleKey(e, "participle")}
              disabled={submitted}
              placeholder="past participle"
              className="w-full bg-[var(--background)] border-2 rounded-lg px-4 py-3 text-lg text-center outline-none transition-colors disabled:opacity-60"
              style={{ borderColor: submitted ? (participle.trim().toLowerCase() === verb[2].toLowerCase() ? "var(--accent-green)" : "var(--accent-red)") : "var(--border)" }}
            />
            {submitted && (
              <p className={`text-xs mt-1.5 ${participle.trim().toLowerCase() === verb[2].toLowerCase() ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}`}>
                {participle.trim().toLowerCase() === verb[2].toLowerCase() ? <Check size={12} className="inline mr-0.5" /> : <X size={12} className="inline mr-0.5" />}
                {verb[2]}
              </p>
            )}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          className="px-8 py-3 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition-opacity"
          style={{ background: submitted ? "var(--accent-green)" : "linear-gradient(135deg, #5399A0, #3d7a80)" }}
        >
          {submitted ? "下一题 →" : "提交答案"}
        </button>
      </div>
    </div>
  );
}
