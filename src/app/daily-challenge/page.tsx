"use client";
import { useState, useEffect, useMemo } from "react";
import { useStore, STAGE_CONFIG, type LearningStage } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Zap, Check, X, Trophy, Clock, Sparkles, TrendingUp } from "lucide-react";

interface Question { id: number; type: "vocab" | "grammar" | "listening"; q: string; opts: string[]; correct: number; stages: LearningStage[] }

// Pool of 50+ questions, each tagged with appropriate learning stages
const QUESTION_POOL: Question[] = [
  // ── Primary-friendly (also in higher stages for review) ──
  { id: 1, type: "vocab", q: "\"苹果\" 的英文是？", opts: ["Banana", "Apple", "Orange", "Grape"], correct: 1, stages: ["primary"] },
  { id: 2, type: "grammar", q: "She ___ a student.", opts: ["am", "is", "are", "be"], correct: 1, stages: ["primary", "junior"] },
  { id: 3, type: "vocab", q: "What color is the sky on a clear day?", opts: ["Red", "Green", "Blue", "Yellow"], correct: 2, stages: ["primary", "junior"] },
  { id: 4, type: "grammar", q: "There ___ a book on the desk.", opts: ["is", "are", "have", "has"], correct: 0, stages: ["primary", "junior"] },
  // ── Junior / Senior ──
  { id: 5, type: "vocab", q: "What does 'generous' mean?", opts: ["慷慨的", "自私的", "懒惰的", "勇敢的"], correct: 0, stages: ["junior", "senior", "cet4"] },
  { id: 6, type: "grammar", q: "I ___ my homework yet.", opts: ["don't finish", "didn't finish", "haven't finished", "won't finish"], correct: 2, stages: ["junior", "senior", "cet4"] },
  { id: 7, type: "vocab", q: "Choose the correct spelling:", opts: ["beautiful", "beautifull", "beutiful", "beautifal"], correct: 0, stages: ["junior", "senior", "cet4", "cet6"] },
  { id: 8, type: "grammar", q: "If it ___ tomorrow, we'll cancel the picnic.", opts: ["rains", "rained", "will rain", "would rain"], correct: 0, stages: ["junior", "senior", "cet4"] },
  { id: 9, type: "listening", q: "Which sentence is correct?", opts: ["He go to school.", "He goes to school.", "He going to school.", "He gone to school."], correct: 1, stages: ["junior", "senior", "cet4"] },
  { id: 10, type: "vocab", q: "\"重要的\" 用英语怎么说？", opts: ["Interesting", "Important", "Impossible", "Intelligent"], correct: 1, stages: ["junior", "senior", "cet4", "cet6"] },
  // ── Senior / CET4 ──
  { id: 11, type: "vocab", q: "What does 'inevitable' mean?", opts: ["可避免的", "不可避免的", "不可见的", "难以置信的"], correct: 1, stages: ["senior", "cet4", "cet6", "ielts", "toefl"] },
  { id: 12, type: "grammar", q: "Not only ___ the test, but he also got the highest score.", opts: ["he passed", "did he pass", "he did pass", "passed he"], correct: 1, stages: ["senior", "cet4", "cet6", "tem4", "ielts", "toefl"] },
  { id: 13, type: "vocab", q: "Choose the correct collocation:", opts: ["make a decision", "do a decision", "take a decision", "have a decision"], correct: 0, stages: ["senior", "cet4", "cet6", "ielts", "toefl", "tem4"] },
  { id: 14, type: "grammar", q: "The window ___ by the wind.", opts: ["broke", "was broken", "is break", "broken"], correct: 1, stages: ["senior", "cet4", "cet6", "tem4"] },
  { id: 15, type: "listening", q: "Pick the correct passive voice:", opts: ["The letter was send.", "The letter was sent.", "The letter sent.", "The letter is send."], correct: 1, stages: ["senior", "cet4", "cet6", "tem4"] },
  // ── CET4/CET6 ──
  { id: 16, type: "vocab", q: "What does 'ambiguous' mean?", opts: ["明确的", "模糊的", "积极的", "消极的"], correct: 1, stages: ["cet4", "cet6", "tem4", "ielts", "toefl"] },
  { id: 17, type: "grammar", q: "If I ___ you, I would take that job.", opts: ["am", "was", "were", "will be"], correct: 2, stages: ["cet4", "cet6", "tem4", "ielts", "toefl", "tem8"] },
  { id: 18, type: "vocab", q: "Choose the correct spelling:", opts: ["absolutly", "absolutely", "absolutley", "absoluttely"], correct: 1, stages: ["cet4", "cet6", "tem4", "ielts", "toefl"] },
  { id: 19, type: "grammar", q: "She suggested ___ earlier.", opts: ["leave", "to leave", "leaving", "left"], correct: 2, stages: ["cet4", "cet6", "tem4", "ielts", "toefl"] },
  { id: 20, type: "vocab", q: "\"Congratulations\" 的中文意思是？", opts: ["遗憾", "祝贺", "道歉", "感谢"], correct: 1, stages: ["cet4", "cet6", "tem4", "ielts", "toefl"] },
  // ── CET6 / TEM4 / TEM8 ──
  { id: 21, type: "vocab", q: "What does 'ephemeral' mean?", opts: ["永恒的", "短暂的", "强大的", "复杂的"], correct: 1, stages: ["cet6", "tem4", "tem8", "ielts", "toefl"] },
  { id: 22, type: "grammar", q: "___ had I sat down when the phone rang.", opts: ["No sooner", "No sooner than", "Hardly", "Not only"], correct: 0, stages: ["cet6", "tem4", "tem8", "ielts"] },
  { id: 23, type: "vocab", q: "What does 'ubiquitous' mean?", opts: ["稀有的", "无处不在的", "独特的", "昂贵的"], correct: 1, stages: ["cet6", "tem4", "tem8", "ielts", "toefl"] },
  { id: 24, type: "grammar", q: "It is essential that he ___ on time.", opts: ["arrives", "arrive", "arrived", "arriving"], correct: 1, stages: ["tem4", "tem8", "ielts", "toefl"] },
  { id: 25, type: "vocab", q: "\"Pragmatic\" means:", opts: ["务实的", "理想的", "浪漫的", "理论的"], correct: 0, stages: ["tem4", "tem8", "ielts", "toefl", "business"] },
  // ── IELTS / TOEFL ──
  { id: 26, type: "vocab", q: "What does 'deteriorate' mean?", opts: ["改善", "恶化", "变化", "加速"], correct: 1, stages: ["ielts", "toefl", "tem4", "tem8", "cet6"] },
  { id: 27, type: "grammar", q: "So beautiful ___ that everyone stopped to look.", opts: ["she was", "was she", "she is", "is she"], correct: 1, stages: ["ielts", "toefl", "tem8"] },
  { id: 28, type: "vocab", q: "Choose the correct collocation:", opts: ["conduct research", "make research", "do researching", "take research"], correct: 0, stages: ["ielts", "toefl", "tem4", "tem8"] },
  { id: 29, type: "listening", q: "Which sentence is the most formal?", opts: ["Can you help?", "Could you assist me?", "Help me please!", "Give me a hand."], correct: 1, stages: ["ielts", "toefl", "business", "tem8"] },
  { id: 30, type: "vocab", q: "\"Sustainable development\" 的中文是？", opts: ["快速发展", "可持续发展", "经济发展", "稳定发展"], correct: 1, stages: ["ielts", "toefl", "cet6", "tem4", "tem8", "business"] },
  // ── Business ──
  { id: 31, type: "vocab", q: "What does 'revenue' mean?", opts: ["支出", "收入", "税收", "利润"], correct: 1, stages: ["business", "cet6", "ielts", "toefl"] },
  { id: 32, type: "grammar", q: "The report ___ by Friday.", opts: ["will finish", "will be finished", "finishes", "is finishing"], correct: 1, stages: ["business", "cet4", "cet6", "ielts"] },
  { id: 33, type: "vocab", q: "\"Negotiation\" 的中文意思是？", opts: ["谈判", "协商", "通知", "否决"], correct: 0, stages: ["business", "cet6", "ielts"] },
  { id: 34, type: "listening", q: "Which is the most professional email closing?", opts: ["Bye!", "See ya", "Best regards", "Later"], correct: 2, stages: ["business", "ielts", "toefl", "cet6"] },
  { id: 35, type: "vocab", q: "\"Stakeholder\" 在商务英语中指的是？", opts: ["股东", "利益相关者", "投资人", "经理"], correct: 1, stages: ["business", "tem8"] },
  // ── Adult general ──
  { id: 36, type: "vocab", q: "What's the opposite of \"expensive\"?", opts: ["Cheap", "Expensive", "Big", "Small"], correct: 0, stages: ["adult", "primary", "junior"] },
  { id: 37, type: "grammar", q: "I ___ to the store yesterday.", opts: ["go", "went", "gone", "going"], correct: 1, stages: ["adult", "junior", "senior"] },
  { id: 38, type: "vocab", q: "How do you say \"谢谢\" in English?", opts: ["Sorry", "Please", "Thank you", "Hello"], correct: 2, stages: ["adult"] },
  { id: 39, type: "grammar", q: "She ___ coffee every morning.", opts: ["drink", "drinks", "drinking", "drank"], correct: 1, stages: ["adult", "junior", "senior"] },
  { id: 40, type: "vocab", q: "\"Reservation\" 的中文意思是？", opts: ["预订", "保存", "保留", "观察"], correct: 0, stages: ["adult", "junior", "senior", "cet4"] },
  // ── Extra ──
  { id: 41, type: "grammar", q: "You ___ smoke here. It's prohibited.", opts: ["mustn't", "don't have to", "shouldn't", "can't"], correct: 0, stages: ["senior", "cet4", "cet6", "ielts", "toefl"] },
  { id: 42, type: "vocab", q: "\"Phenomenon\" 的复数形式是？", opts: ["Phenomenons", "Phenomena", "Phenomenas", "Phenomeni"], correct: 1, stages: ["cet6", "tem4", "ielts", "toefl"] },
  { id: 43, type: "grammar", q: "I enjoy ___ books in my free time.", opts: ["read", "to read", "reading", "reads"], correct: 2, stages: ["junior", "senior", "cet4", "cet6"] },
  { id: 44, type: "vocab", q: "\"Conspicuous\" 的意思是？", opts: ["明显的", "隐蔽的", "持续的", "混乱的"], correct: 0, stages: ["tem8", "ielts", "toefl"] },
  { id: 45, type: "grammar", q: "___ it was expensive, we decided to buy it.", opts: ["Because", "Although", "So", "Unless"], correct: 1, stages: ["senior", "cet4", "cet6", "ielts"] },
  { id: 46, type: "vocab", q: "\"Elaborate\" 作为动词的意思是？", opts: ["简化", "详细阐述", "取消", "复制"], correct: 1, stages: ["tem4", "tem8", "ielts", "toefl"] },
  { id: 47, type: "listening", q: "Pick the sentence with correct third-person singular:", opts: ["She walk to school.", "She walks to school.", "She walking to school.", "She walked to school everyday."], correct: 1, stages: ["primary", "junior", "adult"] },
  { id: 48, type: "grammar", q: "I'm looking ___ my keys.", opts: ["at", "for", "to", "on"], correct: 1, stages: ["junior", "senior", "cet4", "adult"] },
  { id: 49, type: "vocab", q: "\"Procrastinate\" 的意思是？", opts: ["提前", "拖延", "加速", "完成"], correct: 1, stages: ["cet6", "tem4", "ielts", "toefl"] },
  { id: 50, type: "grammar", q: "He asked if I ___ help him.", opts: ["can", "will", "could", "should"], correct: 2, stages: ["senior", "cet4", "cet6", "tem4"] },
];

// Deterministic shuffle using date as seed
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function DailyChallengePage() {
  const { isLoggedIn, addToast, checkAchievements, addMistake, user } = useStore();
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [startTime] = useState(Date.now());

  const stage: LearningStage = (user?.learningStage || "cet4") as LearningStage;

  // Pick today's questions based on date seed + stage
  const questions = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10); // "2026-06-21"
    const seed = today.split("-").reduce((s, n) => s + parseInt(n, 10), 0);

    // Filter questions suitable for this stage
    const suitable = QUESTION_POOL.filter(q => q.stages.includes(stage) || q.stages.includes("adult"));

    // If not enough, include all questions
    const pool = suitable.length >= 5 ? suitable : QUESTION_POOL;

    // Deterministically shuffle and pick 5
    const shuffled = seededShuffle(pool, seed);
    return shuffled.slice(0, 5).map((q, i) => ({ ...q, id: i + 1 }));
  }, [stage]);

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  if (!isLoggedIn) return null;

  const correctCount = questions.filter(q => answers[q.id] === q.correct).length;
  const timeTaken = Math.round((Date.now() - startTime) / 1000);

  const today = new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" });
  const stageInfo = STAGE_CONFIG[stage];

  const submit = () => {
    setSubmitted(true);
    // Push wrong answers to mistake book
    questions.forEach(q => {
      if (answers[q.id] !== undefined && answers[q.id] !== q.correct) {
        addMistake({
          module: "每日挑战",
          question: q.q,
          answer: q.opts[answers[q.id]],
          correctAnswer: q.opts[q.correct],
          tags: ["daily-challenge", q.type, stage],
        });
      }
    });
    if (correctCount === 5) { addToast("🎉 全部答对！完美！", "success"); }
    else if (correctCount >= 3) addToast(`答对 ${correctCount}/5，不错！`, "info");
    else addToast(`答对 ${correctCount}/5，继续加油！`, "error");
    checkAchievements();
  };

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-extrabold mb-6">🎯 每日挑战</h1>
        <div className="glass rounded-2xl p-8 hover-glow animate-fade-in group">
          <Trophy size={48} className="mx-auto mb-4 text-[var(--primary)]" />
          <div className="text-5xl font-extrabold mb-2" style={{ color: correctCount >= 4 ? "var(--accent-green)" : correctCount >= 2 ? "var(--primary)" : "var(--accent-red)" }}>
            {correctCount}/5
          </div>
          <p className="text-sm text-[var(--muted)] mb-6">
            {stageInfo.icon} {stageInfo.label} · 用时 {timeTaken} 秒
          </p>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[{ l: "经验值", v: `+${correctCount * 20}` }, { l: "准确率", v: `${correctCount * 20}%` }, { l: "错题记录", v: `${5 - correctCount}题` }].map(s => (
              <div key={s.l} className="bg-[var(--surface-hover)] rounded-xl p-3"><div className="text-lg font-extrabold">{s.v}</div><div className="text-[10px] text-[var(--muted)]">{s.l}</div></div>
            ))}
          </div>
          <p className="text-[10px] text-[var(--muted)] mb-4">明天会有新题目 · 错题已自动加入错题本</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => router.push("/learn/mistakes")}
              className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">查看错题</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Zap size={24} className="text-[var(--primary)]" /> 每日挑战
          </h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            {today} · {stageInfo.icon} {stageInfo.label} · 5题混合
          </p>
        </div>
        <span className="text-xs text-[var(--muted)]">{Object.keys(answers).length}/5 已答</span>
      </div>
      <div className="space-y-4">
        {questions.map((q, qi) => (
          <div key={q.id} className="glass rounded-xl p-5 hover-glow card-lift group">
            <div className="flex items-center gap-2 mb-3">
              <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                q.type === "vocab" ? "bg-[var(--accent-blue)]/10 text-[var(--accent-blue)]" :
                q.type === "grammar" ? "bg-[var(--accent-purple)]/10 text-[var(--accent-purple)]" :
                "bg-[var(--primary)]/10 text-[var(--primary-light)]"
              }`}>
                {q.type === "vocab" ? "词汇" : q.type === "grammar" ? "语法" : "听力"}
              </span>
              <span className="text-xs text-[var(--muted)]">#{qi + 1}</span>
            </div>
            <p className="text-sm font-medium mb-3">{q.q}</p>
            <div className="grid grid-cols-2 gap-2">
              {q.opts.map((opt, oi) => (
                <button key={oi} onClick={() => setAnswers({ ...answers, [q.id]: oi })}
                  className={`p-3 rounded-xl border text-sm text-left transition-all ${
                    answers[q.id] === oi ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:bg-[var(--surface-hover)]"
                  }`}>
                  {String.fromCharCode(65 + oi)}. {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button onClick={submit}
        className="mt-6 w-full py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
        style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>提交挑战</button>
    </div>
  );
}
