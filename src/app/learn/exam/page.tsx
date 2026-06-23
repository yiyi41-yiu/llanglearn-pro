"use client";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Clock, Flag, ChevronLeft, ChevronRight, Check, X, Sparkles, BarChart3 } from "lucide-react";

const EXAM_SECTIONS = [
  {
    name: "Section 1: Reading Comprehension",
    duration: 20, // minutes
    questions: [
      { id: 1, q: "What is the author's main purpose in this passage?", opts: ["To inform", "To persuade", "To entertain", "To criticize"], correct: 0 },
      { id: 2, q: "The word 'unprecedented' in paragraph 2 most likely means:", opts: ["Expected", "Unusual", "Unmatched in scale", "Disappointing"], correct: 2 },
      { id: 3, q: "According to the passage, which of the following is true?", opts: ["AI will replace all jobs", "AI creates new opportunities", "AI has no limitations", "AI is fully understood"], correct: 1 },
    ],
  },
  {
    name: "Section 2: Grammar & Vocabulary",
    duration: 15,
    questions: [
      { id: 4, q: "If I ___ about the meeting, I would have attended.", opts: ["knew", "had known", "have known", "know"], correct: 1 },
      { id: 5, q: "The experiment, ___ results were published last week, was groundbreaking.", opts: ["which", "whose", "that", "who"], correct: 1 },
      { id: 6, q: "Choose the synonym for 'ephemeral':", opts: ["Eternal", "Brief", "Powerful", "Complex"], correct: 1 },
    ],
  },
  {
    name: "Section 3: Writing",
    duration: 30,
    questions: [
      { id: 7, q: "Which sentence is grammatically correct?", opts: ["Neither of the options are suitable.", "Neither of the options is suitable.", "Neither options is suitable.", "Neither the option are suitable."], correct: 1 },
      { id: 8, q: "What is the best transition word? 'The economy is slowing; ___, consumer spending remains strong.'", opts: ["Therefore", "However", "Moreover", "Consequently"], correct: 1 },
      { id: 9, q: "Which sentence demonstrates the best academic style?", opts: ["This paper gonna show that...", "This paper aims to demonstrate that...", "I think this paper shows...", "You will see in this paper..."], correct: 1 },
    ],
  },
];

type ExamState = "idle" | "active" | "paused" | "finished";

export default function ExamPage() {
  const { isLoggedIn, addToast, updateStats, addMistake } = useStore();
  const router = useRouter();
  const [examState, setExamState] = useState<ExamState>("idle");
  const [currentSection, setCurrentSection] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [timeLeft, setTimeLeft] = useState(0);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  if (!isLoggedIn) return null;

  const totalQuestions = EXAM_SECTIONS.reduce((sum, s) => sum + s.questions.length, 0);
  const allQuestions = EXAM_SECTIONS.flatMap((s, si) => s.questions.map(q => ({ ...q, section: si })));
  const section = EXAM_SECTIONS[currentSection];
  const question = section.questions[currentQuestion];
  const answeredCount = Object.keys(answers).length;
  const globalIdx = allQuestions.findIndex(q => q.id === question.id);

  const startExam = () => {
    setExamState("active");
    setCurrentSection(0);
    setCurrentQuestion(0);
    setAnswers({});
    setFlagged(new Set());
    setShowResults(false);
    setTimeLeft(section.duration * 60);
    addToast("考试开始！认真作答 💪", "info");
  };

  // Timer
  useEffect(() => {
    if (examState !== "active") return;
    if (timeLeft <= 0) {
      // Move to next section
      if (currentSection < EXAM_SECTIONS.length - 1) {
        const nextSec = currentSection + 1;
        setCurrentSection(nextSec);
        setCurrentQuestion(0);
        setTimeLeft(EXAM_SECTIONS[nextSec].duration * 60);
        addToast(`进入 ${EXAM_SECTIONS[nextSec].name}`, "info");
      } else {
        setExamState("finished");
        setShowResults(true);
        addToast("考试时间到！", "info");
      }
      return;
    }
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(timer);
  }, [examState, timeLeft, currentSection]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const handleAnswer = (optIdx: number) => {
    setAnswers({ ...answers, [question.id]: optIdx });
  };

  const toggleFlag = () => {
    const newFlagged = new Set(flagged);
    if (newFlagged.has(question.id)) newFlagged.delete(question.id);
    else newFlagged.add(question.id);
    setFlagged(newFlagged);
  };

  const goToQuestion = (idx: number) => {
    let remaining = idx;
    for (let si = 0; si < EXAM_SECTIONS.length; si++) {
      if (remaining < EXAM_SECTIONS[si].questions.length) {
        // Only reset timer if switching to a different section
        if (si !== currentSection) {
          setTimeLeft(EXAM_SECTIONS[si].duration * 60);
        }
        setCurrentSection(si);
        setCurrentQuestion(remaining);
        return;
      }
      remaining -= EXAM_SECTIONS[si].questions.length;
    }
  };

  const finishExam = () => {
    setExamState("finished");
    setShowResults(true);
    // Push wrong answers to mistake book
    allQuestions.forEach(q => {
      if (answers[q.id] !== undefined && answers[q.id] !== q.correct) {
        addMistake({
          module: "模拟考试",
          question: q.q,
          answer: q.opts[answers[q.id]],
          correctAnswer: q.opts[q.correct],
          tags: ["exam"],
        });
      }
    });
    addToast("考试已提交 · 错题已加入错题本", "success");
    updateStats({ writingProgress: Math.min(100, 22 + 5) });
  };

  const calculateScore = () => {
    const correct = allQuestions.filter(q => answers[q.id] === q.correct).length;
    return { correct, total: totalQuestions, pct: Math.round((correct / totalQuestions) * 100) };
  };

  // Idle state
  if (examState === "idle") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-extrabold mb-2">模拟考试</h1>
        <p className="text-sm text-[var(--muted)] mb-8">雅思 / 托福 / 四六级 / 考研英语真题题库 · 计时模拟 · 自动批改</p>

        <div className="glass rounded-2xl p-8 mb-8 hover-glow group">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-purple)]/10 flex items-center justify-center mx-auto mb-6">
            <BarChart3 size={28} className="text-[var(--accent-purple)]" />
          </div>
          {/* Exam type selector */}
          <div className="flex gap-2 justify-center mb-6">
            {["通用英语", "雅思 IELTS", "托福 TOEFL", "四级 CET-4", "六级 CET-6", "考研英语"].map((t, i) => (
              <button key={i} onClick={() => addToast(`已选择 ${t} 试卷`, "info")}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all duration-200 ${
                  i === 0 ? "border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary-light)]" : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                }`}>{t}</button>
            ))}
          </div>
          <h2 className="font-bold text-lg mb-4">英语综合能力测试</h2>
          <div className="grid grid-cols-3 gap-4 mb-8 max-w-md mx-auto text-left">
            {EXAM_SECTIONS.map((sec, i) => (
              <div key={i} className="bg-[var(--surface-hover)] rounded-xl p-3 text-center">
                <div className="text-sm font-semibold">{sec.name.split(":")[0]}</div>
                <div className="text-xs text-[var(--muted)]">{sec.questions.length} 题 · {sec.duration} 分钟</div>
              </div>
            ))}
          </div>
          <div className="space-y-4 max-w-md mx-auto text-left mb-8">
            {[
              { icon: "⏱️", text: "总时长约 65 分钟，分三个 Section" },
              { icon: "🚩", text: "不确定的题目可以标记，稍后回头检查" },
              { icon: "📊", text: "提交后自动批改，生成详细的考试成绩报告" },
              { icon: "🔄", text: "考试记录永久保存，可随时回顾错题" },
            ].map((r, i) => (
              <div key={i} className="flex items-start gap-3 text-sm text-[var(--muted)]">
                <span>{r.icon}</span>
                <span>{r.text}</span>
              </div>
            ))}
          </div>
          <button
            onClick={startExam}
            className="px-8 py-3 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
          >
            开始考试
          </button>
        </div>
      </div>
    );
  }

  // Results
  if (examState === "finished" && showResults) {
    const score = calculateScore();
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-extrabold mb-2 text-center">考试结果</h1>
        <div className="glass rounded-2xl p-8 mb-8 animate-fade-in hover-glow group">
          <div className="text-center mb-8">
            <div className="text-6xl font-extrabold mb-2" style={{ color: score.pct >= 70 ? "var(--accent-green)" : score.pct >= 50 ? "var(--primary)" : "var(--accent-red)" }}>
              {score.pct}%
            </div>
            <p className="text-sm text-[var(--muted)]">
              答对 {score.correct}/{score.total} 题
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-8">
            {EXAM_SECTIONS.map((sec, si) => {
              const secQuestions = sec.questions;
              const secCorrect = secQuestions.filter(q => answers[q.id] === q.correct).length;
              return (
                <div key={si} className="bg-[var(--surface-hover)] rounded-xl p-4 text-center">
                  <div className="text-lg font-extrabold">{secCorrect}/{secQuestions.length}</div>
                  <div className="text-xs text-[var(--muted)]">{sec.name.split(":")[0]}</div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => { setExamState("idle"); setShowResults(false); }}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
            >
              重新考试
            </button>
            <button
              onClick={() => { router.push("/dashboard"); }}
              className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200"
            >
              返回仪表盘
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active exam
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="glass rounded-2xl p-4 mb-6 flex items-center justify-between hover-glow group">
        <div>
          <h1 className="font-bold">{section.name}</h1>
          <p className="text-xs text-[var(--muted)]">
            题目 {currentQuestion + 1}/{section.questions.length} · 已答 {answeredCount}/{totalQuestions}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-mono ${
            timeLeft < 300 ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]" : "bg-[var(--surface-hover)]"
          }`}>
            <Clock size={15} /> {formatTime(timeLeft)}
          </div>
          <button
            onClick={finishExam}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
          >
            交卷
          </button>
        </div>
      </div>

      {/* Question Navigator */}
      <div className="flex gap-1.5 mb-6 overflow-x-auto pb-2">
        {allQuestions.map((q, i) => {
          const isAnswered = answers[q.id] !== undefined;
          const isCurrent = q.id === question.id;
          const isFlaggedQ = flagged.has(q.id);
          return (
            <button
              key={q.id}
              onClick={() => goToQuestion(i)}
              className={`w-8 h-8 rounded-xl text-xs font-medium flex-shrink-0 transition-all duration-200 ${
                isCurrent
                  ? "bg-[var(--primary)] text-white ring-2 ring-[var(--primary)]/30"
                  : isAnswered
                  ? "bg-[var(--accent-green)]/20 text-[var(--accent-green)] border border-[var(--accent-green)]/30"
                  : "bg-[var(--surface-hover)] text-[var(--muted)] border border-[var(--border)]"
              }`}
            >
              {isFlaggedQ ? "🚩" : i + 1}
            </button>
          );
        })}
      </div>

      {/* Question */}
      <div className="glass rounded-2xl p-8 mb-6 hover-glow group">
        <div className="flex items-center justify-between mb-6">
          <span className="text-xs font-semibold text-[var(--primary)]">Question {currentQuestion + 1}</span>
          <button
            onClick={toggleFlag}
            className={`p-2 rounded-xl transition-all duration-200 ${flagged.has(question.id) ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]" : "hover:bg-[var(--surface-hover)] text-[var(--muted)]"}`}
          >
            <Flag size={16} fill={flagged.has(question.id) ? "currentColor" : "none"} />
          </button>
        </div>
        <p className="text-base font-medium mb-6 leading-relaxed">{question.q}</p>
        <div className="space-y-3">
          {question.opts.map((opt, oi) => {
            const isSelected = answers[question.id] === oi;
            return (
              <button
                key={oi}
                onClick={() => handleAnswer(oi)}
                className={`w-full p-4 rounded-xl border text-left text-sm transition-all duration-200 ${
                  isSelected
                    ? "border-[var(--primary)]/40 bg-[var(--primary)]/10 text-[var(--primary-light)]"
                    : "border-[var(--border)] hover:border-[var(--primary)]/30 hover:bg-[var(--surface-hover)]"
                }`}
              >
                <span className="font-semibold mr-2">{String.fromCharCode(65 + oi)}.</span>
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        <button
          onClick={() => {
            if (currentQuestion > 0) {
              setCurrentQuestion(currentQuestion - 1);
            } else if (currentSection > 0) {
              const prevSec = currentSection - 1;
              setCurrentSection(prevSec);
              setCurrentQuestion(EXAM_SECTIONS[prevSec].questions.length - 1);
            }
          }}
          disabled={currentSection === 0 && currentQuestion === 0}
          className="px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] disabled:opacity-30 transition-all duration-200 flex items-center gap-1"
        >
          <ChevronLeft size={15} /> 上一题
        </button>
        <button
          onClick={() => {
            if (currentQuestion < section.questions.length - 1) {
              setCurrentQuestion(currentQuestion + 1);
            } else if (currentSection < EXAM_SECTIONS.length - 1) {
              const nextSec = currentSection + 1;
              setCurrentSection(nextSec);
              setCurrentQuestion(0);
              setTimeLeft(EXAM_SECTIONS[nextSec].duration * 60);
              addToast(`进入 ${EXAM_SECTIONS[nextSec].name}`, "info");
            } else {
              finishExam();
            }
          }}
          className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover flex items-center justify-center gap-1"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
        >
          {currentSection === EXAM_SECTIONS.length - 1 && currentQuestion === section.questions.length - 1 ? "交卷" : "下一题"} <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
