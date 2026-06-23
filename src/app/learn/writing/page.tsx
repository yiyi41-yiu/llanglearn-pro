"use client";
import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { useStore, type WritingFeedback } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Sparkles, Clock, FileText, ArrowRight, Check, AlertTriangle, Star, History, PenLine, Loader2, Trash2, TrendingUp, TrendingDown, Eye, EyeOff, BookOpen, Timer, ListTree, LayoutList, Lightbulb, PlusCircle, Target, ChevronDown, ChevronUp } from "lucide-react";
import SmartPopup from "@/components/SmartPopup";
import { fetchWordDataBatch } from "@/lib/dictionary-api";

// ═══════════════════════════════════════════════
// Word/Text lookup popup
// ═══════════════════════════════════════════════
function useTextPopup() {
  const [popup, setPopup] = useState<{ x: number; y: number; text: string } | null>(null);
  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    const selText = selection?.toString().trim();
    if (selText && selText.length > 0) {
      const range = selection?.getRangeAt(0);
      const rect = range?.getBoundingClientRect();
      if (rect) { setPopup({ x: rect.left + rect.width / 2, y: rect.bottom + 8, text: selText }); return; }
    }
    if (selection?.rangeCount) {
      const range = selection.getRangeAt(0);
      if (range.collapsed) {
        const node = range.startContainer;
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent || "";
          const offset = range.startOffset;
          let start = offset, end = offset;
          while (start > 0 && /\w/.test(text[start - 1])) start--;
          while (end < text.length && /\w/.test(text[end])) end++;
          const word = text.slice(start, end).trim();
          if (word.length >= 2 && word.length <= 30) {
            const rect = range.getBoundingClientRect();
            if (rect) setPopup({ x: rect.left + rect.width / 2, y: rect.bottom + 8, text: word });
          }
        }
      }
    }
  }, []);
  const closePopup = useCallback(() => setPopup(null), []);
  return { popup, handleMouseUp, closePopup };
}

// ═══════════════════════════════════════════════
// OUTLINE TEMPLATES (P3)
// ═══════════════════════════════════════════════
const OUTLINE_TEMPLATES: Record<string, { title: string; sections: string[]; tips: string[] }> = {
  "议论文": {
    title: "议论文结构模板",
    sections: ["引言段 — 背景引入 + 明确立场", "论点一 — 主题句 + 例证 + 小结", "论点二 — 主题句 + 例证 + 小结", "让步段（可选）— 承认对方观点 + 反驳", "结论段 — 重申立场 + 总结"],
    tips: ["每段首句点明核心，后续展开", "每个论点至少配一个具体例子", "不要在结论中引入新论点"],
  },
  "应用文": {
    title: "商务/正式邮件模板",
    sections: ["称呼 — Dear [Name],", "开头 — 自我介绍 + 写信目的", "主体1 — 核心信息/产品介绍", "主体2 — 价值主张/合作邀约", "行动号召 — 明确的下一步", "结尾 — 礼貌结束语 + 联系方式"],
    tips: ["保持专业但友好的语气", "每段不超过3句话", "行动号召要具体"],
  },
  "学术写作": {
    title: "学术写作结构模板",
    sections: ["引言 — 研究背景 + 研究问题", "方法概述 — 数据来源/设计", "核心发现 — 关键结果", "讨论 — 解读 + 对比前人研究", "结论 — 贡献 + 局限性"],
    tips: ["保持客观语气", "引用具体数据", "使用学术词汇和被动语态"],
  },
  "叙述文": {
    title: "叙述文结构模板",
    sections: ["开头 — 场景设定（时间/地点/人物）", "发展 — 事件经过（时间顺序）", "高潮 — 最紧张/有趣的部分", "结尾 — 结局 + 感悟/反思"],
    tips: ["使用感官描写（视觉/听觉/触觉）", "紧张部分用短句，舒缓部分用长句", "结尾要有情感收束"],
  },
  "报告": {
    title: "报告结构模板",
    sections: ["标题 + 摘要 — 目的和主要发现", "引言 — 背景 + 范围", "方法 — 调查/分析方式", "发现 — 分点列出", "结论与建议 — 可执行建议"],
    tips: ["使用小标题和编号", "数据放发现部分，观点放结论部分", "建议要具体可执行"],
  },
};

// ═══════════════════════════════════════════════
// EXPANDED TOPICS — 15 topics across 5 genres (P4)
// ═══════════════════════════════════════════════
const TOPICS = [
  { id: "arg1", title: "雅思 Task 2 — 政府投资", type: "议论文", wordMin: 250,
    prompt: "Some people believe that governments should invest more in public transportation rather than building new roads. To what extent do you agree or disagree?",
    rubric: "立场明确、论证充分、结构清晰" },
  { id: "arg2", title: "雅思 Task 2 — 竞争与合作", type: "议论文", wordMin: 250,
    prompt: "Some people think children should be taught to compete, while others believe cooperation is more important. Discuss both views and give your opinion.",
    rubric: "双方观点平衡、论据充分" },
  { id: "arg3", title: "科技与社会 — 社交媒体", type: "议论文", wordMin: 250,
    prompt: "Social media is making people less socially active in real life. Do you agree or disagree?",
    rubric: "论证有深度、例证贴近生活" },
  { id: "arg4", title: "环境议题 — 塑料污染", type: "议论文", wordMin: 200,
    prompt: "What is the most effective way to reduce plastic waste in daily life? Propose a solution and explain why it would work.",
    rubric: "方案具体可行、论证充分" },
  { id: "biz1", title: "商务邮件 — 产品推介", type: "应用文", wordMin: 150,
    prompt: "Write a professional email to a potential client introducing your company's new software product. Include features and a call to action.",
    rubric: "语气专业、结构规范、行动号召明确" },
  { id: "biz2", title: "求职信 — 应届毕业生", type: "应用文", wordMin: 200,
    prompt: "Write a cover letter for a marketing assistant position at a tech company. You are a fresh graduate with internship experience.",
    rubric: "自信不傲慢、技能匹配岗位" },
  { id: "biz3", title: "会议纪要", type: "应用文", wordMin: 180,
    prompt: "Write meeting minutes for a product team sync. Topics: Q3 roadmap (2 features behind), customer feedback (mostly positive on new UI), hiring (2 final-round candidates). Assign action items.",
    rubric: "信息准确、条理清晰、行动项明确" },
  { id: "acad1", title: "学术摘要", type: "学术写作", wordMin: 200,
    prompt: "Write a 200-word summary of a research article about social media's effects on adolescent mental health. Focus on key findings and methodology.",
    rubric: "客观准确、要点完整、语言简洁" },
  { id: "acad2", title: "研究计划书", type: "学术写作", wordMin: 250,
    prompt: "Write a short research proposal on a topic of your choice. Include: research question, brief literature review, proposed methodology, and expected contribution.",
    rubric: "问题明确、文献引用恰当、方法可行" },
  { id: "acad3", title: "批判性评论", type: "学术写作", wordMin: 200,
    prompt: "Write a critical review of the claim that 'AI will eventually replace most human jobs.' Evaluate strengths and weaknesses with evidence.",
    rubric: "批判思维、证据支持、独立观点" },
  { id: "nar1", title: "个人经历 — 一次挑战", type: "叙述文", wordMin: 200,
    prompt: "Describe a challenging experience you've faced and what you learned from it. Use specific details.",
    rubric: "叙事生动、细节丰富、有反思" },
  { id: "nar2", title: "影响你的人", type: "叙述文", wordMin: 180,
    prompt: "Write about a person who has had a significant influence on your life. Describe specific moments and how they shaped you.",
    rubric: "人物鲜明、事例具体" },
  { id: "rep1", title: "调查分析 — 远程办公", type: "报告", wordMin: 250,
    prompt: "Write a report analyzing the pros and cons of remote work. Include: adoption trends, benefits, challenges, and recommendations for companies.",
    rubric: "数据引用合理、分析有深度、建议可执行" },
  { id: "rep2", title: "书/影评报告", type: "报告", wordMin: 200,
    prompt: "Write a review of a book or movie you enjoyed. Analyze its themes, characters, and why you would (or wouldn't) recommend it.",
    rubric: "分析有深度、观点独立" },
  { id: "rep3", title: "城市旅游攻略", type: "报告", wordMin: 200,
    prompt: "Write a travel guide for a city you know well. Include: best time to visit, top 3 attractions, food recommendations, and practical tips.",
    rubric: "信息实用、结构清晰、生动有吸引力" },
];

// ═══════════════════════════════════════════════
// ERROR CATEGORIZATION (P2)
// ═══════════════════════════════════════════════
function categorizeError(c: { original: string; suggestion: string; reason: string }): string {
  const r = c.reason.toLowerCase();
  if (r.includes("时态") || r.includes("tense")) return "语法-时态";
  if (r.includes("冠词") || r.includes("article")) return "语法-冠词";
  if (r.includes("介词") || r.includes("preposition")) return "语法-介词";
  if (r.includes("主谓") || r.includes("agreement") || r.includes("单复数")) return "语法-主谓一致";
  if (r.includes("搭配") || r.includes("collocation")) return "词汇-搭配";
  if (r.includes("选词") || r.includes("word choice") || r.includes("vocabulary")) return "词汇-选词";
  if (r.includes("拼写") || r.includes("spell")) return "词汇-拼写";
  if (r.includes("连贯") || r.includes("coherence") || r.includes("衔接")) return "结构-连贯";
  if (r.includes("句子") || r.includes("sentence") || r.includes("结构")) return "语法-句式";
  return "其他";
}

// ═══════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════
export default function WritingPage() {
  const { isLoggedIn, addToast, checkAchievements, writingSessions, createWritingSession, saveWritingDraft, submitWritingForFeedback, deleteWritingSession, addMistake, vocabWords } = useStore();
  const router = useRouter();

  const [topic, setTopic] = useState(TOPICS[0]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const activeSession = writingSessions.find(s => s.id === activeSessionId) || null;

  const [text, setText] = useState("");
  const [outline, setOutline] = useState("");
  const [showPlanning, setShowPlanning] = useState(false);

  // Timer (P5)
  const [timerMinutes, setTimerMinutes] = useState(30);
  const [timeRemaining, setTimeRemaining] = useState(30 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  const [filterType, setFilterType] = useState<string>("all");
  const [showHistory, setShowHistory] = useState(false);
  const [revising, setRevising] = useState(false);

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastSavedText = useRef("");
  const { popup, handleMouseUp, closePopup } = useTextPopup();
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  useEffect(() => { document.addEventListener("mouseup", handleMouseUp); return () => document.removeEventListener("mouseup", handleMouseUp); }, [handleMouseUp]);
  if (!isLoggedIn) return null;

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const previousFeedback = activeSession && activeSession.drafts.length >= 2
    ? activeSession.drafts[activeSession.drafts.length - 2]?.feedback : null;
  const scoreDelta = feedback && previousFeedback
    ? Math.round((feedback.overall - previousFeedback.overall) * 10) / 10 : null;

  const errorSummary = useMemo(() => {
    if (!feedback?.corrections) return null;
    const cats: Record<string, number> = {};
    feedback.corrections.forEach(c => { const cat = categorizeError(c); cats[cat] = (cats[cat] || 0) + 1; });
    return Object.entries(cats).sort((a, b) => b[1] - a[1]);
  }, [feedback]);

  const outlineTemplate = OUTLINE_TEMPLATES[topic.type] || OUTLINE_TEMPLATES["议论文"];

  // Auto-save
  useEffect(() => {
    if (!activeSessionId || !text.trim()) return;
    if (text === lastSavedText.current) return;
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => { saveWritingDraft(activeSessionId, text); lastSavedText.current = text; }, 2000);
    return () => clearTimeout(autoSaveTimer.current);
  }, [text, activeSessionId, saveWritingDraft]);

  // Timer logic (P5)
  useEffect(() => {
    if (!timerRunning) return;
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); setTimerRunning(false); addToast("⏰ 时间到！请提交你的作文", "info"); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timerRunning, addToast]);

  const startTimer = () => { setTimeRemaining(timerMinutes * 60); setTimerRunning(true); addToast(`计时开始 — ${timerMinutes} 分钟`, "info"); };
  const stopTimer = () => { setTimerRunning(false); clearInterval(timerRef.current); };
  const resetTimer = () => { setTimerRunning(false); setTimeRemaining(timerMinutes * 60); };
  const formatTime = (s: number) => { const m = Math.floor(s / 60); const sec = s % 60; return `${m}:${sec.toString().padStart(2, "0")}`; };

  const startNewSession = () => {
    if (text.trim() && !feedback && activeSessionId) saveWritingDraft(activeSessionId, text);
    const id = createWritingSession(topic.id, topic.title, topic.type, topic.prompt);
    setActiveSessionId(id); setText(""); setOutline(""); setFeedback(null); setShowComparison(false); setRevising(false); setShowPlanning(false);
    lastSavedText.current = ""; resetTimer();
    addToast("新建写作会话", "info");
  };

  const loadSession = (sessionId: string) => {
    const session = writingSessions.find(s => s.id === sessionId);
    if (!session) return;
    setActiveSessionId(sessionId);
    const d = session.drafts[session.drafts.length - 1];
    setText(d?.text || ""); setFeedback(d?.feedback || null);
    setRevising(false); setShowComparison(false); setShowPlanning(false);
    lastSavedText.current = d?.text || ""; resetTimer();
    const t = TOPICS.find(t => t.id === session.topicId); if (t) setTopic(t);
  };

  const submitForGrading = async (isRevision: boolean) => {
    if (text.trim().length < 20) { addToast("请至少写20个词", "error"); return; }
    setGrading(true);
    if (activeSessionId) { saveWritingDraft(activeSessionId, text); lastSavedText.current = text; }
    try {
      const body: any = { essay: text, prompt: topic.prompt, config: useStore.getState().getActiveLLM() };
      if (isRevision && previousFeedback) { body.isRevision = true; body.previousScores = previousFeedback.scores; body.previousOverall = previousFeedback.overall; }
      const resp = await fetch("/api/writing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (resp.ok) {
        const fb = await resp.json(); setFeedback(fb); setRevising(false);
        if (activeSessionId) submitWritingForFeedback(activeSessionId, fb);

        // P2: Auto-push corrections to mistake book
        if (fb.corrections?.length) {
          fb.corrections.forEach((c: any) => addMistake({ module: "写作", question: `原文: ${c.original}`, answer: `建议: ${c.suggestion}`, correctAnswer: c.reason, tags: ["writing", categorizeError(c)] }));
          addToast(`📝 ${fb.corrections.length} 处错误已记录到错题本`, "info");
        }

        const delta = isRevision && previousFeedback ? Math.round((fb.overall - previousFeedback.overall) * 10) / 10 : null;
        addToast(delta !== null ? `修订评分 ${fb.overall.toFixed(1)}/9 (${delta >= 0 ? "+" : ""}${delta})` : `批改完成 — ${fb.overall.toFixed(1)}/9`, "success");
        checkAchievements();
      } else { addToast("批改服务暂不可用", "error"); }
    } catch { addToast("网络错误", "error"); }
    setGrading(false); stopTimer();
  };

  // P5: Add vocabulary corrections to SRS
  const addCorrectionsToVocab = async () => {
    if (!feedback?.corrections) return;
    const vocabErrors = feedback.corrections.filter((c: any) => {
      const r = c.reason.toLowerCase();
      return r.includes("词") || r.includes("word") || r.includes("vocabulary") || r.includes("搭配") || r.includes("collocation") || r.includes("拼写") || r.includes("spell");
    });
    if (vocabErrors.length === 0) { addToast("没有发现需要加入词库的词汇", "info"); return; }
    const words = vocabErrors.map((c: any) => c.suggestion.split(/\s+/)[0]).filter((w: string) => w.length > 1);
    const existingWords = new Set(vocabWords.map(w => w.word.toLowerCase()));
    const newWords = [...new Set(words)].filter((w: string) => !existingWords.has(w.toLowerCase()));
    if (newWords.length === 0) { addToast("这些词已在你的词库中", "info"); return; }
    try {
      const results = await fetchWordDataBatch(newWords.slice(0, 10));
      const entries = Array.from(results.entries()).map(([w, d]) => ({ word: w, phonetic: d.phonetic, partOfSpeech: d.partOfSpeech, definition: d.definitions[0] || "", example: d.examples[0] || "", synonyms: d.synonyms, antonyms: d.antonyms }));
      if (entries.length > 0) { const added = useStore.getState().addExpandedWords(entries); if (added > 0) addToast(`📚 ${added} 个词汇已加入间隔复习`, "success"); }
    } catch { addToast("词典查询失败", "error"); }
  };

  const startRevising = () => { setRevising(true); setTimeout(() => editorRef.current?.focus(), 100); };
  const handleDelete = (sid: string, e: React.MouseEvent) => {
    e.stopPropagation(); deleteWritingSession(sid);
    if (activeSessionId === sid) { setActiveSessionId(null); setText(""); setFeedback(null); }
    addToast("已删除", "info");
  };

  const filteredTopics = useMemo(() => filterType === "all" ? TOPICS : TOPICS.filter(t => t.type === filterType), [filterType]);
  const topicTypes = [...new Set(TOPICS.map(t => t.type))];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold mb-1">写作练习</h1>
          <p className="text-sm text-[var(--muted)]">
            AI 批改 · 多稿修订 · {TOPICS.length} 题 · {topicTypes.length} 种体裁{activeSession && <> · 第{activeSession.drafts.length}稿</>}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowHistory(!showHistory)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${showHistory ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
            <History size={13} /> 历史 ({writingSessions.length})</button>
          <button onClick={startNewSession}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--muted)] border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200">
            <PenLine size={13} /> 新写作</button>
        </div>
      </div>

      <div className="flex gap-6">
        {showHistory && (
          <div className="w-64 flex-shrink-0 animate-fade-in">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sticky top-20 max-h-[70vh] overflow-y-auto">
              <h3 className="text-xs font-semibold text-[var(--muted)] mb-3 uppercase tracking-wider">写作历史</h3>
              {writingSessions.length === 0 ? <p className="text-xs text-[var(--muted)]">暂无记录</p> : (
                <div className="space-y-1.5">
                  {writingSessions.map(s => {
                    const d = s.drafts[s.drafts.length - 1]; const sc = d?.feedback?.overall;
                    return (
                      <button key={s.id} onClick={() => loadSession(s.id)}
                        className={`w-full text-left p-3 rounded-xl transition-all group ${s.id === activeSessionId ? "bg-[var(--primary)]/10 border border-[var(--primary)]/30" : "hover:bg-[var(--surface-hover)] border border-transparent"}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold truncate max-w-[130px]">{s.topicTitle}</span>
                          <button onClick={(e) => handleDelete(s.id, e)} className="p-0.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-[var(--accent-red)]/10 text-[var(--muted)] hover:text-[var(--accent-red)] transition-all"><Trash2 size={11} /></button>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-[var(--muted)]">
                          <span>{s.drafts.length}稿</span>
                          {sc != null && <span className="font-bold" style={{ color: sc >= 7 ? "var(--accent-green)" : sc >= 5 ? "var(--primary)" : "var(--accent-red)" }}>{sc.toFixed(1)}</span>}
                          <span className="ml-auto">{new Date(s.updatedAt).toLocaleDateString("zh-CN", { month: "short", day: "numeric" })}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 space-y-6 min-w-0">
          {/* Topic filter + selector */}
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            {[{ key: "all", label: "全部" }, ...topicTypes.map(t => ({ key: t, label: t }))].map(f => (
              <button key={f.key} onClick={() => setFilterType(f.key)}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-medium transition-all ${filterType === f.key ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>{f.label}</button>
            ))}
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {filteredTopics.map(t => (
              <button key={t.id} onClick={() => setTopic(t)}
                className={`px-4 py-3 rounded-xl border text-left transition-all flex-shrink-0 ${topic.id === t.id ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/30 hover:bg-[var(--surface-hover)]"}`}>
                <div className="text-xs text-[var(--primary)] font-semibold">{t.type}</div>
                <div className="text-sm font-semibold mt-0.5 max-w-[180px] truncate">{t.title}</div>
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* LEFT: Prompt + Planning + Timer + Editor */}
            <div className="space-y-4">
              <div className="glass rounded-2xl p-6 hover-glow">
                <div className="flex items-center gap-2 mb-3"><FileText size={16} className="text-[var(--primary)]" /><h3 className="font-bold">写作题目</h3></div>
                <p className="text-sm leading-relaxed mb-4">{topic.prompt}</p>
                <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                  <span className="flex items-center gap-1"><Clock size={12} /> ≥{topic.wordMin}词</span>
                  <span className="flex items-center gap-1"><FileText size={12} /> {topic.type}</span>
                  <span className="flex items-center gap-1"><Star size={12} /> {topic.rubric}</span>
                  {activeSession && <span className="flex items-center gap-1 text-[var(--primary)]"><PenLine size={12} /> 第{activeSession.drafts.length}稿</span>}
                </div>
                {activeSession && activeSession.drafts.filter(d => d.feedback).length >= 2 && (
                  <div className="mt-3 pt-3 border-t border-[var(--border)]">
                    <p className="text-[10px] text-[var(--muted)] mb-2">稿次评分趋势</p>
                    <div className="flex items-center gap-2">
                      {activeSession.drafts.filter(d => d.feedback).map((d, i, arr) => {
                        const curr = d.feedback?.overall || 0; const next = arr[i + 1]?.feedback?.overall;
                        return (
                          <div key={i} className="flex items-center gap-1">
                            <span className="text-[10px] text-[var(--muted)]">D{i + 1}</span>
                            <span className="text-xs font-bold" style={{ color: curr >= 7 ? "var(--accent-green)" : curr >= 5 ? "var(--primary)" : "var(--accent-red)" }}>{curr.toFixed(1)}</span>
                            {next != null && ((next - curr) > 0 ? <TrendingUp size={11} className="text-[var(--accent-green)]" /> : (next - curr) < 0 ? <TrendingDown size={11} className="text-[var(--accent-red)]" /> : <span className="text-[10px] text-[var(--muted)]">→</span>)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* P3: Planning panel */}
              {!feedback && (
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden">
                  <button onClick={() => setShowPlanning(!showPlanning)}
                    className="w-full flex items-center justify-between px-5 py-3 hover:bg-[var(--surface-hover)] transition-all duration-200">
                    <div className="flex items-center gap-2"><ListTree size={16} className="text-[var(--accent-purple)]" /><span className="text-sm font-semibold">写前构思</span><span className="text-[10px] text-[var(--muted)]">{outlineTemplate.title}</span></div>
                    {showPlanning ? <ChevronUp size={16} className="text-[var(--muted)]" /> : <ChevronDown size={16} className="text-[var(--muted)]" />}
                  </button>
                  {showPlanning && (
                    <div className="px-5 pb-5 space-y-4 animate-fade-in">
                      <div>
                        <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1"><LayoutList size={11} /> 推荐结构</p>
                        <div className="space-y-1">
                          {outlineTemplate.sections.map((s, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs"><span className="text-[var(--primary)] font-mono text-[10px] flex-shrink-0 mt-0.5">{i + 1}.</span><span className="text-[var(--muted)]">{s}</span></div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1"><Lightbulb size={11} /> 写作技巧</p>
                        <div className="space-y-1">{outlineTemplate.tips.map((tip, i) => <p key={i} className="text-xs text-[var(--muted)]"><span className="text-[var(--accent-green)] mr-1">•</span>{tip}</p>)}</div>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">你的大纲</p>
                        <textarea value={outline} onChange={e => setOutline(e.target.value)}
                          placeholder={`列出你的写作大纲……\n\n例：\n1. 引言 — 表明立场\n2. 论点一 — 具体例证\n3. 结论 — 总结观点`}
                          className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 text-xs resize-y outline-none focus:border-[var(--primary)] transition-all duration-200" rows={5} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* P5: Timer */}
              {!feedback && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                  <div className="flex items-center gap-2">
                    <Timer size={14} className={timerRunning ? "text-[var(--accent-red)] animate-pulse" : "text-[var(--muted)]"} />
                    {timerRunning || timeRemaining < timerMinutes * 60 ? (
                      <span className={`text-sm font-mono font-bold ${timeRemaining < 300 ? "text-[var(--accent-red)]" : "text-[var(--primary)]"}`}>{formatTime(timeRemaining)}</span>
                    ) : (
                      <select value={timerMinutes} onChange={e => setTimerMinutes(Number(e.target.value))} className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs outline-none transition-all duration-200">
                        {[10, 20, 30, 40, 60].map(m => <option key={m} value={m}>{m} 分钟</option>)}
                      </select>
                    )}
                  </div>
                  {!timerRunning ? (
                    <button onClick={startTimer} className="text-[10px] px-2.5 py-1.5 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)]/20 font-medium transition-all duration-200">开始计时</button>
                  ) : (
                    <button onClick={stopTimer} className="text-[10px] px-2.5 py-1.5 rounded-lg bg-[var(--accent-red)]/10 text-[var(--accent-red)] hover:bg-[var(--accent-red)]/20 font-medium transition-all duration-200">暂停</button>
                  )}
                  {timeRemaining < timerMinutes * 60 && <button onClick={resetTimer} className="text-[10px] text-[var(--muted)] hover:text-[var(--foreground)] transition-all duration-200">重置</button>}
                  <span className="text-[10px] text-[var(--muted)] ml-auto">{wordCount} 词</span>
                </div>
              )}

              {/* Editor */}
              <div className="glass rounded-2xl p-6 hover-glow">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold">{revising ? "修订模式" : feedback ? "原文" : "写作编辑器"}</h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={wordCount >= topic.wordMin ? "text-[var(--accent-green)]" : "text-[var(--muted)]"}>{wordCount}词</span>
                    <span className="text-[var(--muted)]">/ ≥{topic.wordMin}</span>
                    {activeSessionId && <span className="text-[10px] text-[var(--accent-green)]">● 自动保存</span>}
                  </div>
                </div>

                {revising && feedback?.corrections && (
                  <div className="mb-4 p-4 rounded-xl bg-[var(--surface-hover)] border border-[var(--primary)]/20 max-h-[200px] overflow-y-auto">
                    <p className="text-xs font-semibold text-[var(--muted)] mb-3 flex items-center gap-2"><Eye size={12} /> 参考修改建议逐条修订（共{feedback.corrections.length}处）</p>
                    <div className="space-y-2">
                      {feedback.corrections.map((c, i) => (
                        <div key={i} className="p-2.5 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)]/50">
                          <div className="flex items-center gap-2 flex-wrap"><span className="text-[var(--accent-red)] line-through">{c.original}</span><ArrowRight size={12} className="text-[var(--muted)]" /><span className="text-[var(--accent-green)] font-semibold">{c.suggestion}</span></div>
                          <p className="text-[10px] text-[var(--muted)] mt-1">{c.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <textarea ref={editorRef} value={text} onChange={e => setText(e.target.value)}
                  placeholder={revising ? "根据上方修改建议，逐条修订你的作文……" : outline ? "根据你的大纲开始写作……" : "在此写作……\n\n💡 展开上方「写前构思」列出大纲效果更佳"}
                  className="selectable w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-5 text-sm leading-7 resize-y outline-none focus:border-[var(--primary)] transition-all duration-200"
                  rows={14} style={{ minHeight: "280px" }} />

                <div className="flex gap-3 mt-4 flex-wrap">
                  {!grading && !feedback && (
                    <>
                      <button onClick={() => submitForGrading(false)} disabled={!text.trim()}
                        className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 shine-hover hover:scale-105 active:scale-95 disabled:opacity-40 transition-all duration-200"
                        style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}><Sparkles size={15} /> 提交 AI 批改</button>
                      {!activeSessionId && <button onClick={startNewSession} className="px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm transition-all duration-200">保存</button>}
                    </>
                  )}
                  {grading && <div className="flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2" style={{ background: "var(--surface-hover)", color: "var(--muted)" }}><Loader2 size={16} className="animate-spin" /> AI 正在批改……</div>}
                  {feedback && !grading && (
                    <>
                      <button onClick={startRevising} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 hover:scale-105 active:scale-95 transition-all duration-200"
                        style={{ background: "linear-gradient(135deg, #8b5cf6, #7c3aed)" }}><PenLine size={15} /> 根据反馈修订</button>
                      {revising && <button onClick={() => submitForGrading(true)} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 shine-hover hover:scale-105 active:scale-95 transition-all duration-200" style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}><Sparkles size={15} /> 提交修订稿</button>}
                      <button onClick={() => { setFeedback(null); setRevising(false); setShowComparison(false); }} className="px-4 py-2.5 rounded-xl border border-[var(--border)] text-sm transition-all duration-200"><EyeOff size={14} className="inline mr-1" />收起</button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT: Feedback */}
            <div className="space-y-6">
              {!feedback && !grading && (
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-12 text-center flex flex-col items-center justify-center" style={{ minHeight: "400px" }}>
                  <BookOpen size={40} className="text-[var(--muted)] mb-4" />
                  <h3 className="font-bold mb-2">准备开始写作</h3>
                  <div className="text-sm text-[var(--muted)] max-w-xs space-y-2">
                    <p>点击「提交 AI 批改」获取评分和修改建议</p>
                    <p className="text-xs">建议流程：构思 → 初稿 → 批改 → 修订 → 定稿</p>
                  </div>
                </div>
              )}

              {feedback && (
                <>
                  {/* Scores */}
                  <div className="glass rounded-2xl p-6 hover-glow animate-fade-in">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold">📊 评分</h3>
                      {scoreDelta !== null && (
                        <span className={`text-xs font-semibold flex items-center gap-1 px-2 py-1 rounded-lg ${scoreDelta > 0 ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)]" : scoreDelta < 0 ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]" : "bg-[var(--surface-hover)] text-[var(--muted)]"} transition-all`}>
                          {scoreDelta > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}{scoreDelta > 0 ? "+" : ""}{scoreDelta} vs 上稿</span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      {[{ label: "语法准确性", score: feedback.scores.grammar, color: "var(--accent-blue)" }, { label: "词汇丰富度", score: feedback.scores.vocabulary, color: "var(--accent-purple)" }, { label: "连贯衔接", score: feedback.scores.coherence, color: "var(--accent-green)" }, { label: "任务完成度", score: feedback.scores.taskCompletion, color: "var(--primary)" }, { label: "语言地道性", score: feedback.scores.naturalness, color: "var(--accent-red)" }].map(dim => (
                        <div key={dim.label} className="bg-[var(--surface-hover)] rounded-xl p-3">
                          <div className="flex justify-between items-center mb-2"><span className="text-xs text-[var(--muted)]">{dim.label}</span><span className="text-lg font-extrabold" style={{ color: dim.color }}>{dim.score}</span></div>
                          <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${(dim.score / 9) * 100}%`, background: dim.color }} /></div>
                        </div>
                      ))}
                    </div>
                    <div className="bg-[var(--primary)]/5 rounded-xl p-4 flex items-center justify-between">
                      <span className="text-sm font-semibold">综合评分</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[var(--muted)]">{wordCount}词 · 第{activeSession?.drafts.length || 1}稿</span>
                        <span className="text-2xl font-extrabold text-[var(--primary)]">{feedback.overall.toFixed(1)}<span className="text-xs text-[var(--muted)]">/9</span></span>
                      </div>
                    </div>
                    <p className="text-[10px] text-[var(--muted)] mt-3 text-center">
                      {feedback.overall >= 7 ? "不错！尝试挑战更复杂的句式和词汇" : feedback.overall >= 5 ? "良好基础！重点提升连贯性和地道表达" : "建议从语法准确性和任务完成度入手"}
                    </p>
                  </div>

                  {/* P2: Error distribution */}
                  {errorSummary && errorSummary.length > 0 && (
                    <div className="glass rounded-2xl p-6 hover-glow animate-fade-in">
                      <h3 className="font-bold mb-4 flex items-center gap-2"><Target size={16} className="text-[var(--accent-red)]" /> 错误分布</h3>
                      <div className="space-y-2">
                        {errorSummary.map(([cat, count]) => (
                          <div key={cat} className="flex items-center gap-2">
                            <span className="text-xs text-[var(--muted)] w-20 truncate">{cat}</span>
                            <div className="flex-1 h-5 bg-[var(--border)] rounded-full overflow-hidden relative">
                              <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(5, (count / errorSummary[0][1]) * 100)}%`, background: cat.startsWith("语法") ? "var(--accent-blue)" : cat.startsWith("词汇") ? "var(--accent-purple)" : cat.startsWith("结构") ? "var(--accent-green)" : "var(--muted)" }} />
                              <span className="absolute inset-0 flex items-center px-2 text-[9px] font-bold text-white">{count}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-[10px] text-[var(--muted)] mt-3">关注高频错误类型，下次写作时优先注意</p>
                    </div>
                  )}

                  {/* Suggestions */}
                  <div className="glass rounded-2xl p-6 hover-glow animate-fade-in">
                    <h3 className="font-bold mb-4">💡 改进建议</h3>
                    <ul className="space-y-2">
                      {feedback.feedback.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="w-5 h-5 rounded-full bg-[var(--primary)]/10 flex items-center justify-center flex-shrink-0 mt-0.5"><span className="text-[10px] font-bold text-[var(--primary)]">{i + 1}</span></span>
                          <span className="flex-1 leading-relaxed">{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Corrections + SRS button */}
                  <div className="glass rounded-2xl p-6 hover-glow animate-fade-in">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold">🔍 逐处修改 ({feedback.corrections.length}处)</h3>
                      <button onClick={addCorrectionsToVocab}
                        className="text-[10px] px-2.5 py-1.5 rounded-xl bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] hover:bg-[var(--accent-purple)]/20 transition-all duration-200 flex items-center gap-1 font-medium">
                        <PlusCircle size={11} /> 词汇加入复习</button>
                    </div>
                    <div className="space-y-3 max-h-[300px] overflow-y-auto">
                      {feedback.corrections.map((c, i) => (
                        <div key={i} className="bg-[var(--surface-hover)] rounded-xl p-3">
                          <div className="flex items-center gap-2 text-sm mb-1 flex-wrap">
                            <span className="text-[var(--accent-red)] line-through bg-[var(--accent-red)]/5 px-1.5 py-0.5 rounded-lg transition-all">{c.original}</span>
                            <ArrowRight size={14} className="text-[var(--muted)] flex-shrink-0" />
                            <span className="text-[var(--accent-green)] font-semibold bg-[var(--accent-green)]/5 px-1.5 py-0.5 rounded-lg transition-all">{c.suggestion}</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded-lg bg-[var(--surface)] text-[var(--muted)] transition-all">{categorizeError(c)}</span>
                          </div>
                          <p className="text-xs text-[var(--muted)]">{c.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Model essay */}
                  <button onClick={() => setShowComparison(!showComparison)}
                    className="w-full py-3 rounded-xl text-sm font-semibold border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center justify-center gap-2">
                    {showComparison ? <EyeOff size={14} /> : <Eye size={14} />}{showComparison ? "隐藏" : "查看"}范文对比</button>
                  {showComparison && (
                    <div className="glass rounded-2xl p-6 hover-glow animate-fade-in">
                      <h3 className="font-bold mb-4">范文对比</h3>
                      <p className="text-xs text-[var(--muted)] mb-4">对比原文与 AI 范文，关注结构、表达和词汇差异</p>
                      <div className="space-y-4">
                        <div><p className="text-xs font-semibold text-[var(--muted)] mb-2">你的原文</p><div className="bg-[var(--background)] rounded-xl p-3 text-xs leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">{text}</div></div>
                        <div><p className="text-xs font-semibold text-[var(--accent-green)] mb-2">AI 参考范文</p><div className="bg-[var(--accent-green)]/5 border border-[var(--accent-green)]/20 rounded-xl p-3 text-xs leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">{feedback.improvedParagraph}</div></div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      {popup && <SmartPopup {...popup} onClose={closePopup} />}
    </div>
  );
}
