"use client";
import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useStore, STAGE_CONFIG, getStageReadingLevel, type LearningStage } from "@/lib/store";
import { useRouter } from "next/navigation";
import { BookOpen, Clock, BarChart3, Sparkles, Eye, EyeOff, Mic, Columns, Timer, RotateCcw, Brain, FileText, Play, Pause, SkipForward, Highlighter, MessageSquare, ListChecks, Upload, FileUp, Loader2, Check, X, ChevronDown, Target } from "lucide-react";
import SmartPopup from "@/components/SmartPopup";
import ReadingStats from "@/components/ReadingStats";
import ReadingAloud from "@/components/ReadingAloud";

const ARTICLES = [
  {
    id: "ai-future",
    title: "The Future of Artificial Intelligence in Education",
    category: "科技",
    level: "B2",
    wordCount: 320,
    readTime: "4 min",
    content: `Artificial intelligence is transforming the education landscape at an unprecedented pace. From personalized learning platforms that adapt to each student's pace to automated grading systems that free up teachers' time, AI is reshaping how we teach and learn.

One of the most promising applications of AI in education is adaptive learning. These systems analyze a student's performance in real time and adjust the difficulty and style of content accordingly. For instance, if a student struggles with a particular grammar concept, the system can automatically provide additional exercises and explanations tailored to that specific weakness.

However, the integration of AI in education also raises important ethical considerations. Critics argue that over-reliance on AI could diminish the role of human teachers, whose empathy and intuition cannot be replicated by algorithms. Moreover, there are concerns about data privacy, as AI systems collect vast amounts of information about students' learning habits and performance.

Despite these challenges, most experts agree that AI will play an increasingly important role in education. The key lies in finding the right balance — using AI to augment rather than replace human instruction. When implemented thoughtfully, AI can democratize access to high-quality education and provide personalized learning experiences at scale.

Ultimately, the future of education will likely be a hybrid model, combining the best of AI technology with the irreplaceable value of human mentorship. As we navigate this transition, it is crucial to ensure that the benefits of AI-powered education are accessible to all, regardless of socioeconomic background.`,
  },
  {
    id: "climate-change",
    title: "Climate Change and Global Economic Impact",
    category: "商业",
    level: "C1",
    wordCount: 380,
    readTime: "5 min",
    content: `The economic ramifications of climate change extend far beyond the environmental sphere, affecting everything from agricultural productivity to insurance markets and international trade patterns. As global temperatures continue to rise, economists are grappling with the challenge of quantifying the long-term costs of inaction.

Agricultural sectors are among the most immediately vulnerable to climate disruption. Rising temperatures and unpredictable weather patterns have already begun to reduce crop yields in many regions, particularly in developing countries where farming communities have fewer resources to adapt. The resulting food price volatility creates ripple effects throughout the global economy.

The insurance industry has been particularly proactive in assessing climate risk, as the frequency and severity of natural disasters continue to increase. Some coastal properties have already become uninsurable, and this trend is expected to accelerate. Financial regulators in many countries now require climate stress tests for major banks, recognizing that climate change poses a systemic risk to the financial system.

On a more positive note, the transition to a low-carbon economy presents significant economic opportunities. The renewable energy sector has been growing rapidly, creating millions of jobs worldwide. Green bonds and sustainable investment funds have attracted record levels of capital, suggesting that markets are beginning to price in the costs of climate change and the benefits of sustainability.`,
  },
];

// Word/Text lookup popup on click or drag-select
function useTextPopup() {
  const [popup, setPopup] = useState<{ x: number; y: number; text: string } | null>(null);

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    const selText = selection?.toString().trim();
    if (selText && selText.length > 0) {
      const range = selection?.getRangeAt(0);
      const rect = range?.getBoundingClientRect();
      if (rect) {
        setPopup({ x: rect.left + rect.width / 2, y: rect.bottom + 8, text: selText });
        return;
      }
    }
    // No selection — try to get word at click from the range's collapsed position
    if (selection?.rangeCount) {
      const range = selection.getRangeAt(0);
      if (range.collapsed) {
        const node = range.startContainer;
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent || "";
          const offset = range.startOffset;
          // Expand to word boundaries
          let start = offset;
          let end = offset;
          while (start > 0 && /\w/.test(text[start - 1])) start--;
          while (end < text.length && /\w/.test(text[end])) end++;
          const word = text.slice(start, end).trim();
          if (word.length >= 2 && word.length <= 30) {
            const rect = range.getBoundingClientRect();
            if (rect) {
              setPopup({ x: rect.left + rect.width / 2, y: rect.bottom + 8, text: word });
            }
          }
        }
      }
    }
  }, []);

  const closePopup = useCallback(() => setPopup(null), []);
  // Expose globally so annotated word clicks can trigger popup
  useEffect(() => { (window as any).__smartPopupOpen = setPopup; return () => { delete (window as any).__smartPopupOpen; }; }, []);

  return { popup, handleMouseUp, closePopup };
}

export default function ReadingPage() {
  const { isLoggedIn, addToast, vocabWords, addMistake, user } = useStore();
  const getLLM = () => useStore.getState().getActiveLLM();
  const stage = (user?.learningStage || "cet4") as LearningStage;
  const router = useRouter();
  const [article, setArticle] = useState(ARTICLES[0]);
  const [articles, setArticles] = useState(ARTICLES);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const { popup, handleMouseUp, closePopup } = useTextPopup();
  const [annotateMode, setAnnotateMode] = useState(false);
  const [readingStartTime] = useState(Date.now());
  const [readingSeconds, setReadingSeconds] = useState(0);
  // AI generation
  const [showGenerator, setShowGenerator] = useState(false);
  const [genTopic, setGenTopic] = useState("");
  const [genLevel, setGenLevel] = useState("B2");
  const [genWords, setGenWords] = useState("250");
  const [generating, setGenerating] = useState(false);
  // B1: Multi-level versions
  const [multiLevel, setMultiLevel] = useState<{ easy: string; medium: string; hard: string } | null>(null);
  const [genMultiLevel, setGenMultiLevel] = useState(false);
  // B2: Guided mode
  const [guidedMode, setGuidedMode] = useState(false);
  const [guidedIdx, setGuidedIdx] = useState(0);
  // B3: Summary mode
  const [showSummary, setShowSummary] = useState(false);
  const [userSummary, setUserSummary] = useState("");
  const [aiSummary, setAiSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  // B4: Topic subscription
  const [subscribed, setSubscribed] = useState<string[]>([]);
  // B5: Read aloud
  const [showAloud, setShowAloud] = useState(false);
  // C2: Timed test
  const [timedMode, setTimedMode] = useState(false);
  const [timedStart, setTimedStart] = useState(0);
  const [timedWpm, setTimedWpm] = useState(0);
  // Reading history
  const [readingHistory, setReadingHistory] = useState<Array<{ date: string; words: number; wpm: number; title: string; level: string; coverage: number }>>([]);
  // C1: Bilingual mode
  const [bilingualMode, setBilingualMode] = useState(false);
  const [bilingualText, setBilingualText] = useState("");
  // New: sentence focus mode
  const [focusMode, setFocusMode] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);
  // New: article TTS
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsPaused, setTtsPaused] = useState(false);
  const ttsUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  // New: reading streak
  const [readingStreak, setReadingStreak] = useState(() => {
    try { return parseInt(localStorage.getItem("read-streak") || "0"); } catch { return 0; }
  });
  const [lastReadDate, setLastReadDate] = useState(() => localStorage.getItem("read-last-date") || "");
  // New: quiz mode
  const [quizMode, setQuizMode] = useState<"mc" | "tf" | "fill">("mc");
  // Article import
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importTitle, setImportTitle] = useState("");
  const [importLevel, setImportLevel] = useState("B2");
  const [importCategory, setImportCategory] = useState("自导入");
  // AI quiz generation
  const [showAIQuizGen, setShowAIQuizGen] = useState(false);
  const [aiQuizDirections, setAiQuizDirections] = useState<string[]>(["主旨理解"]);
  const [aiQuizQuestions, setAiQuizQuestions] = useState<Array<{ q: string; opts: string[]; correct: number }> | null>(null);
  const [aiQuizGenerating, setAiQuizGenerating] = useState(false);

  const articleRef = useRef<HTMLDivElement>(null);

  const QUIZ_DIRECTIONS = [
    { id: "main-idea", label: "主旨理解", desc: "文章大意和中心思想" },
    { id: "detail", label: "细节理解", desc: "文中具体事实和信息" },
    { id: "vocab", label: "词汇理解", desc: "文中词汇的含义和用法" },
    { id: "inference", label: "推理判断", desc: "根据文章推断隐含信息" },
    { id: "attitude", label: "作者态度", desc: "作者观点、语气和立场" },
    { id: "structure", label: "篇章结构", desc: "段落逻辑和文章组织" },
  ] as const;

  // Reading timer
  useEffect(() => {
    const timer = setInterval(() => setReadingSeconds(Math.floor((Date.now() - readingStartTime) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [readingStartTime]);

  // Record reading session
  const recordReading = () => {
    const wpm = article.wordCount / Math.max(1, readingSeconds / 60);
    const entry = {
      date: new Date().toISOString().slice(0, 10),
      words: article.wordCount,
      wpm: Math.round(wpm),
      title: article.title,
      level: article.level,
      coverage: coverageStats.pct,
    };
    setReadingHistory(prev => [entry, ...prev].slice(0, 90));
  };

  // B1: Generate multi-level versions
  const generateMultiLevel = async () => {
    if (!getLLM().enabled || !getLLM().apiKey) { addToast("请配置 API", "error"); return; }
    setGenMultiLevel(true);
    try {
      const url = getLLM().baseUrl.replace(/\/$/, "") + "/chat/completions";
      const levels = [
        { name: "A2", desc: "simpler vocabulary, shorter sentences" },
        { name: "B1", desc: "moderate difficulty" },
        { name: "C1", desc: "advanced academic language" },
      ];
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${getLLM().apiKey}` },
        body: JSON.stringify({
          model: getLLM().model,
          messages: [{
            role: "system",
            content: `Rewrite the following article at three CEFR levels. Return JSON: {"easy":"A2 version...","medium":"B1 version...","hard":"C1 version..."}. Keep the same topic and key points. Each version ~150 words.`,
          }, { role: "user", content: article.content.slice(0, 500) }],
          temperature: 0.7, max_tokens: 1500,
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.choices?.[0]?.message?.content || "";
        const json = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] || text);
        setMultiLevel(json);
        addToast("已生成 3 个难度版本", "success");
      }
    } catch { addToast("生成失败", "error"); }
    setGenMultiLevel(false);
  };

  // B3: AI summary
  const generateSummary = async () => {
    if (!getLLM().enabled || !getLLM().apiKey) { addToast("请配置 API", "error"); return; }
    setSummaryLoading(true);
    try {
      const url = getLLM().baseUrl.replace(/\/$/, "") + "/chat/completions";
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${getLLM().apiKey}` },
        body: JSON.stringify({
          model: getLLM().model,
          messages: [{ role: "system", content: "Summarize this article in 3 concise sentences in Chinese. Return only the summary." }, { role: "user", content: article.content.slice(0, 800) }],
          temperature: 0.3, max_tokens: 300,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (resp.ok) {
        const data = await resp.json();
        setAiSummary(data.choices?.[0]?.message?.content || "");
      }
    } catch { addToast("生成失败", "error"); }
    setSummaryLoading(false);
  };

  // C1: Generate bilingual text
  const toggleBilingual = async () => {
    if (bilingualMode) { setBilingualMode(false); return; }
    if (!getLLM().enabled) { addToast("请配置 API", "error"); return; }
    setBilingualMode(true);
    if (bilingualText) return;
    try {
      const url = getLLM().baseUrl.replace(/\/$/, "") + "/chat/completions";
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${getLLM().apiKey}` },
        body: JSON.stringify({
          model: getLLM().model,
          messages: [{ role: "system", content: "Translate the following English text to Chinese. Keep paragraphs aligned. Return ONLY the Chinese translation." }, { role: "user", content: article.content.slice(0, 1000) }],
          temperature: 0.3, max_tokens: 1000,
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (resp.ok) {
        const data = await resp.json();
        setBilingualText(data.choices?.[0]?.message?.content || "");
      }
    } catch { addToast("翻译失败", "error"); setBilingualMode(false); }
  };

  // C2: Start timed reading
  const startTimed = () => {
    setTimedMode(true); setTimedStart(Date.now());
    addToast("⏱ 计时开始！专注阅读", "info");
  };
  const stopTimed = () => {
    const elapsed = (Date.now() - timedStart) / 60000;
    const wpm = Math.round(article.wordCount / Math.max(0.1, elapsed));
    setTimedWpm(wpm); setTimedMode(false);
    recordReading();
    addToast(`阅读速度: ${wpm} WPM`, "success");
  };

  // Article TTS — full article playback
  const toggleArticleTTS = () => {
    if (!window.speechSynthesis) { addToast("浏览器不支持语音合成", "error"); return; }
    if (ttsPlaying) {
      if (ttsPaused) { window.speechSynthesis.resume(); setTtsPaused(false); setTtsPlaying(true); }
      else { window.speechSynthesis.pause(); setTtsPaused(true); setTtsPlaying(false); }
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(article.content.slice(0, 2000));
    u.lang = "en-US"; u.rate = 0.9; u.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find(x => x.lang.startsWith("en") && x.name.includes("Google")) || voices.find(x => x.lang.startsWith("en-US"));
    if (v) u.voice = v;
    u.onend = () => { setTtsPlaying(false); setTtsPaused(false); };
    u.onerror = () => { setTtsPlaying(false); setTtsPaused(false); };
    ttsUtteranceRef.current = u;
    window.speechSynthesis.speak(u);
    setTtsPlaying(true); setTtsPaused(false);
  };

  // ── Import article ──
  const handleImportArticle = () => {
    if (!importText.trim()) { addToast("请粘贴文章内容", "error"); return; }
    const wordCount = importText.split(/\s+/).filter(w => w.length > 1).length;
    const newArticle = {
      id: `import-${Date.now()}`,
      title: importTitle.trim() || "未命名文章",
      category: importCategory,
      level: importLevel,
      wordCount,
      readTime: `${Math.ceil(wordCount / 80)} min`,
      content: importText.trim(),
    };
    setArticles(prev => [newArticle, ...prev]);
    setArticle(newArticle);
    setShowImport(false);
    setImportText(""); setImportTitle(""); setImportCategory("自导入");
    setShowQuiz(false); setQuizAnswers({}); setQuizSubmitted(false);
    setAiQuizQuestions(null);
    addToast(`✅ 已导入「${newArticle.title}」(${wordCount}词)`, "success");
  };

  const handleFileUpload = async (file: File) => {
    try {
      let text = "";
      if (file.name.endsWith(".txt")) {
        text = await file.text();
      } else if (file.name.endsWith(".docx")) {
        // Simple docx extraction via zip parsing (same as VocabImport)
        const buffer = await file.arrayBuffer();
        const view = new DataView(buffer);
        let offset = 0;
        const parts: string[] = [];
        while (offset < buffer.byteLength - 30) {
          const sig = view.getUint32(offset, true);
          if (sig !== 0x04034b50) break;
          const nameLen = view.getUint16(offset + 26, true);
          const extraLen = view.getUint16(offset + 28, true);
          const compSize = view.getUint32(offset + 18, true);
          const compMethod = view.getUint16(offset + 8, true);
          const nameBytes = new Uint8Array(buffer, offset + 30, nameLen);
          const name = new TextDecoder().decode(nameBytes);
          const dataStart = offset + 30 + nameLen + extraLen;
          const dataBytes = new Uint8Array(buffer, dataStart, compSize);
          if (name === "word/document.xml") {
            let xml: string;
            if (compMethod === 8) {
              try {
                const ds = new DecompressionStream("deflate-raw");
                const writer = ds.writable.getWriter();
                writer.write(dataBytes); writer.close();
                const result = await new Response(ds.readable).arrayBuffer();
                xml = new TextDecoder().decode(result);
              } catch { xml = new TextDecoder().decode(dataBytes); }
            } else { xml = new TextDecoder().decode(dataBytes); }
            const texts = xml.match(/<w:t[^>]*>([^<]+)<\/w:t>/g);
            if (texts) {
              for (const t of texts) {
                const m = t.match(/<w:t[^>]*>([^<]+)<\/w:t>/);
                if (m) parts.push(m[1]);
              }
            }
          }
          offset = dataStart + compSize;
        }
        text = parts.join(" ");
      } else {
        addToast("仅支持 .txt 和 .docx 文件", "error");
        return;
      }
      if (!text.trim()) { addToast("无法提取文本内容", "error"); return; }
      setImportText(text);
      if (!importTitle.trim()) setImportTitle(file.name.replace(/\.\w+$/, ""));
      addToast(`已读取: ${file.name}`, "success");
    } catch { addToast("文件读取失败", "error"); }
  };

  // ── AI quiz generation ──
  const generateAIQuiz = async () => {
    if (!getLLM().enabled || !getLLM().apiKey) { addToast("请配置 API", "error"); return; }
    if (aiQuizDirections.length === 0) { addToast("请至少选择一个出题方向", "error"); return; }
    setAiQuizGenerating(true);
    try {
      const directionLabels = aiQuizDirections
        .map(d => QUIZ_DIRECTIONS.find(qd => qd.id === d)?.label || d)
        .join("、");
      // Build prompt based on quiz mode
      const isTFMode = quizMode === "tf";
      const formatInstructions = isTFMode
        ? `Create 5 concise True/False statements (under 15 words each). Return JSON: [{"q":"statement","correct":true}]`
        : `Create 5 multiple-choice questions. Each with 4 options (A/B/C/D), one correct. Return JSON: [{"q":"question","opts":["A. opt","B. opt","C. opt","D. opt"],"correct":0}]`;

      const url = getLLM().baseUrl.replace(/\/$/, "") + "/chat/completions";
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${getLLM().apiKey}` },
        body: JSON.stringify({
          model: getLLM().model,
          messages: [{
            role: "system",
            content: `You are a reading comprehension test generator. Based on the article, test these aspects: ${directionLabels}. ${formatInstructions} Questions should be thoughtful and require real understanding.`,
          }, { role: "user", content: article.content.slice(0, 2000) }],
          temperature: 0.7, max_tokens: 1500,
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.choices?.[0]?.message?.content || "";
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const questions = JSON.parse(jsonMatch[0]);
          if (Array.isArray(questions) && questions.length > 0) {
            setAiQuizQuestions(questions);
            setShowAIQuizGen(false);
            setShowQuiz(true);
            setQuizAnswers({});
            setQuizSubmitted(false);
            addToast(`AI 已生成 ${questions.length} 道${isTFMode ? "判断" : "选择"}题 (${directionLabels})`, "success");
          } else { addToast("AI 未能生成有效题目", "error"); }
        } else { addToast("AI 返回格式异常，请重试", "error"); }
      } else { addToast("API 请求失败", "error"); }
    } catch { addToast("网络错误", "error"); }
    setAiQuizGenerating(false);
  };

  const toggleDirection = (id: string) => {
    setAiQuizDirections(prev =>
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    );
  };

  // Update streak after reading
  const finishReading = () => {
    recordReading();
    const today = new Date().toISOString().slice(0, 10);
    if (lastReadDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const newStreak = lastReadDate === yesterday ? readingStreak + 1 : 1;
      setReadingStreak(newStreak); setLastReadDate(today);
      localStorage.setItem("read-streak", String(newStreak));
      localStorage.setItem("read-last-date", today);
      if (newStreak >= 7 && newStreak % 7 === 0) addToast(`🔥 连续阅读 ${newStreak} 天！太棒了！`, "success");
    }
  };

  // Enhanced quiz types
  const generateTFQuestions = () => {
    // Extract key sentences and create concise T/F statements (≤15 words)
    const sentences = article.content
      .split(/[.!?]\s+/)
      .filter(s => s.split(" ").length >= 6 && s.split(" ").length <= 18)
      .map(s => s.trim().replace(/^[A-Z][a-z]+,\s*/, "")); // Remove leading "However," etc.

    if (sentences.length < 2) {
      return [
        { q: article.content.split(". ")[0].split(" ").slice(0, 12).join(" ") + ".", correct: true },
        { q: "This article is about technology.", correct: false },
      ];
    }

    const statements: Array<{ q: string; correct: boolean }> = [];
    // True: use short key sentences as-is
    for (let i = 0; i < Math.min(3, sentences.length); i++) {
      const words = sentences[i].split(" ");
      const short = words.slice(0, 12).join(" ") + (words.length > 12 ? "..." : ".");
      statements.push({ q: short, correct: true });
    }
    // False: modify a true statement to make it false
    if (sentences.length >= 1) {
      const words = sentences[0].split(" ");
      const short = words.slice(0, 10);
      // Negate by inserting "never" or replacing key words
      if (short.some(w => w.toLowerCase() === "is" || w.toLowerCase() === "are")) {
        const idx = short.findIndex(w => w.toLowerCase() === "is" || w.toLowerCase() === "are");
        short.splice(idx + 1, 0, "not");
      } else if (short.some(w => w.toLowerCase() === "can" || w.toLowerCase() === "will")) {
        const idx = short.findIndex(w => w.toLowerCase() === "can" || w.toLowerCase() === "will");
        short.splice(idx + 1, 0, "not");
      } else {
        short[0] = "No";
      }
      statements.push({ q: short.join(" ") + ".", correct: false });
    }

    return statements.slice(0, 4);
  };
  const generateFillQuestions = () => {
    return article.content.split(". ").filter(s => s.split(" ").length > 8).slice(0, 3).map(s => {
      const words = s.split(" ");
      const blankIdx = Math.floor(words.length / 2);
      return { q: words.map((w, i) => i === blankIdx ? "________" : w).join(" "), answer: words[blankIdx] };
    });
  };

  // Vocab coverage stats
  const coverageStats = useMemo(() => {
    const words = article.content.split(/\s+/).filter(w => w.length > 2);
    const vocabSet = new Set(vocabWords.map(w => w.word.toLowerCase()));
    const known = words.filter(w => vocabSet.has(w.toLowerCase().replace(/[.,!?;:'"]/g, ""))).length;
    const mastered = words.filter(w => {
      const v = vocabWords.find(x => x.word.toLowerCase() === w.toLowerCase().replace(/[.,!?;:'"]/g, ""));
      return v && v.ease >= 3.0 && v.interval >= 21;
    }).length;
    return { total: words.length, known, mastered, pct: words.length > 0 ? Math.round((known / words.length) * 100) : 0 };
  }, [article.content, vocabWords]);

  // Render article text with color-coded words
  const renderAnnotatedText = (text: string) => {
    if (!annotateMode) return text.split("\n\n").map((para, i) => <p key={i} className="text-sm leading-7">{para}</p>);
    const vocabSet = new Map(vocabWords.map(w => [w.word.toLowerCase(), w]));
    return text.split("\n\n").map((para, pi) => (
      <p key={pi} className="text-sm leading-7">
        {para.split(/(\s+)/).map((token, ti) => {
          const clean = token.replace(/[.,!?;:'"]/g, "").toLowerCase();
          const entry = vocabSet.get(clean);
          const isWord = /^[a-zA-Z]{2,}$/.test(clean);
          if (!isWord || !entry) return <span key={ti}>{token}</span>;
          const mastered = entry.ease >= 3.0 && entry.interval >= 21;
          const learning = entry.ease < 3.0 || entry.interval < 21;
          return (
            <span key={ti}
              className={`cursor-pointer rounded-lg px-0.5 transition-all duration-200 hover:ring-1 hover:ring-[var(--primary)]/30 ${
                mastered ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)]" :
                learning ? "bg-[var(--primary)]/10 text-[var(--primary-light)]" :
                "bg-[var(--accent-red)]/5 text-[var(--accent-red)] underline decoration-dashed underline-offset-4 decoration-[var(--accent-red)]/30"
              }`}
              onClick={(e) => {
                const rect = (e.target as HTMLElement).getBoundingClientRect();
                closePopup();
                setTimeout(() => {
                  (window as any).__smartPopupOpen?.({ x: rect.left + rect.width / 2, y: rect.bottom + 8, text: token.trim() });
                }, 50);
              }}
            >{token}</span>
          );
        })}
      </p>
    ));
  };

  const generateArticle = async () => {
    if (!genTopic.trim()) { addToast("请输入主题", "error"); return; }
    setGenerating(true);
    addToast("AI 正在生成个性化阅读材料...", "info");
    try {
      const resp = await fetch("/api/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: genTopic, level: genLevel, wordCount: parseInt(genWords), config: getLLM() }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const newArticle = {
          id: `gen-${Date.now()}`,
          title: data.title || genTopic,
          category: "AI生成",
          level: data.level || genLevel,
          wordCount: data.wordCount,
          readTime: `${Math.ceil(data.wordCount / 80)} min`,
          content: data.text,
          questions: data.questions || [],
        };
        setArticles(prev => [newArticle, ...prev]);
        setArticle(newArticle);
        setShowGenerator(false);
        setGenTopic("");
        addToast(`AI 已生成 ${data.wordCount} 词的文章`, "success");
      } else {
        addToast("生成失败，请检查 API 配置", "error");
      }
    } catch {
      addToast("网络错误", "error");
    }
    setGenerating(false);
  };

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);

  // ── Click-to-lookup: must be registered before conditional return ──
  useEffect(() => {
    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseUp]);

  if (!isLoggedIn) return null;

  const defaultQuiz = [
    { q: "What is the main idea of this article?", opts: [
      "AI will replace all human teachers",
      "AI can augment education when used thoughtfully",
      "Education should avoid all technology",
      "Only wealthy schools should use AI"
    ], correct: 1 },
    { q: "According to the article, what is a concern about AI in education?", opts: [
      "AI systems are too slow",
      "AI systems collect too much student data",
      "AI cannot grade papers",
      "AI is too expensive to implement"
    ], correct: 1 },
    { q: "What does the article suggest about the future of AI in education?", opts: [
      "It should be banned entirely",
      "It will only be used in universities",
      "A hybrid model combining AI and human instruction",
      "Only online schools will use AI"
    ], correct: 2 },
  ];
  const quiz: Array<{ q: string; opts: string[]; correct: number }> =
    aiQuizQuestions && aiQuizQuestions.length > 0
    ? aiQuizQuestions
    : "questions" in article && Array.isArray((article as any).questions) && (article as any).questions.length > 0
    ? (article as any).questions
    : defaultQuiz;

  const handleQuizSubmit = () => {
    setQuizSubmitted(true);
    const correct = quiz.filter((q, i) => quizAnswers[i] === q.correct).length;
    // Push wrong answers to mistake book
    quiz.forEach((q, i) => {
      if (quizAnswers[i] !== undefined && quizAnswers[i] !== q.correct) {
        addMistake({
          module: "阅读",
          question: q.q,
          answer: q.opts[quizAnswers[i]],
          correctAnswer: q.opts[q.correct],
          tags: ["reading", article.level, article.category],
        });
      }
    });
    if (correct === quiz.length) addToast("全部答对！阅读理解能力很棒 🎉", "success");
    else if (correct >= quiz.length / 2) addToast(`答对 ${correct}/${quiz.length}，继续加油`, "info");
    else addToast(`答对 ${correct}/${quiz.length}，建议再读一遍文章`, "error");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-extrabold mb-1">阅读练习
        <span className="ml-2 text-xs font-normal text-[var(--muted)] bg-[var(--surface-hover)] px-2 py-0.5 rounded-lg transition-all">{STAGE_CONFIG[stage].icon} {STAGE_CONFIG[stage].label}</span>
      </h1>
      <p className="text-sm text-[var(--muted)] mb-8">选中文字即可查词、加入生词本、获取AI讲解</p>

      {/* Article selector */}
      <div className="flex gap-3 mb-8 overflow-x-auto pb-2">
        <button
          onClick={() => setShowGenerator(true)}
          className="px-4 py-3 rounded-xl border border-dashed border-[var(--primary)]/40 hover:bg-[var(--primary)]/5 transition-all flex-shrink-0 text-left"
        >
          <div className="text-xs text-[var(--primary)] font-semibold">🤖 AI 生成</div>
          <div className="text-sm text-[var(--muted)] mt-0.5">自定义主题</div>
        </button>
        <button
          onClick={() => setShowImport(true)}
          className="px-4 py-3 rounded-xl border border-dashed border-[var(--accent-blue)]/40 hover:bg-[var(--accent-blue)]/5 transition-all flex-shrink-0 text-left"
        >
          <div className="text-xs text-[var(--accent-blue)] font-semibold">📄 导入文章</div>
          <div className="text-sm text-[var(--muted)] mt-0.5">粘贴/上传文本</div>
        </button>
        {articles.map((a) => (
          <button
            key={a.id}
            onClick={() => { setArticle(a); setShowQuiz(false); setQuizAnswers({}); setQuizSubmitted(false); }}
            className={`px-4 py-3 rounded-xl border text-left transition-all flex-shrink-0 ${
              article.id === a.id ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/30 hover:bg-[var(--surface-hover)]"
            }`}
          >
            <div className="text-xs text-[var(--primary)] font-semibold">{a.category} · {a.level}</div>
            <div className="text-sm font-semibold mt-0.5 max-w-[180px] truncate">{a.title}</div>
          </button>
        ))}
      </div>

      {/* AI Generator Modal */}
      {showGenerator && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass rounded-2xl p-6 hover-glow w-full max-w-md shadow-2xl animate-fade-in">
            <h3 className="font-bold text-lg mb-2">🤖 AI 生成阅读材料</h3>
            <p className="text-xs text-[var(--muted)] mb-6">输入主题，AI 将生成适合你水平的英语阅读文章</p>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--muted)] mb-1.5">文章主题</label>
                <input type="text" value={genTopic} onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="例：artificial intelligence, climate change, space exploration..."
                  className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--muted)] mb-1.5">难度等级</label>
                  <select value={genLevel} onChange={(e) => setGenLevel(e.target.value)}
                    className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200">
                    {["A2", "B1", "B2", "C1"].map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--muted)] mb-1.5">字数</label>
                  <select value={genWords} onChange={(e) => setGenWords(e.target.value)}
                    className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200">
                    {["200", "300", "400", "500"].map(w => <option key={w}>{w}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowGenerator(false)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200">取消</button>
              <button onClick={generateArticle} disabled={generating}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 disabled:opacity-50 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                {generating ? "生成中..." : "生成文章"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Article Import Modal ── */}
      {showImport && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass rounded-2xl p-6 hover-glow w-full max-w-2xl shadow-2xl animate-fade-in max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-lg mb-2 flex items-center gap-2"><Upload size={18} className="text-[var(--accent-blue)]" /> 导入文章</h3>
            <p className="text-xs text-[var(--muted)] mb-4">粘贴文本或上传 .txt/.docx 文件</p>

            {/* Title + Level */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="col-span-2">
                <label className="block text-[10px] font-semibold text-[var(--muted)] mb-1">文章标题</label>
                <input type="text" value={importTitle} onChange={e => setImportTitle(e.target.value)}
                  placeholder="输入标题（可选）"
                  className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200" />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[var(--muted)] mb-1">CEFR 等级</label>
                <select value={importLevel} onChange={e => setImportLevel(e.target.value)}
                  className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200">
                  {["A1","A2","B1","B2","C1","C2"].map(l => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>

            {/* Paste area */}
            <textarea value={importText} onChange={e => setImportText(e.target.value)}
              placeholder="在此粘贴英文文章内容...&#10;&#10;或拖拽文件到下方区域自动上传"
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 text-sm resize-y outline-none focus:border-[var(--primary)] min-h-[200px] transition-all duration-200" />

            {/* File upload drop zone */}
            <div className="mt-3 border-2 border-dashed border-[var(--border)] rounded-xl p-4 text-center hover:border-[var(--accent-blue)]/50 transition-all duration-200 cursor-pointer"
              onClick={() => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".txt,.docx"; inp.onchange = (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) handleFileUpload(f); }; inp.click(); }}>
              <FileUp size={20} className="mx-auto mb-1 text-[var(--muted)]" />
              <p className="text-xs text-[var(--muted)]">点击上传 .txt 或 .docx 文件</p>
            </div>

            {/* Preview stats */}
            {importText.trim() && (
              <div className="mt-3 flex items-center gap-3 text-xs text-[var(--muted)]">
                <span>约 {importText.split(/\s+/).filter(w => w.length > 1).length} 词</span>
                <span>·</span>
                <span>{importText.length} 字符</span>
                <span>·</span>
                <span>{importText.split("\n\n").filter(p => p.trim()).length} 段落</span>
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <button onClick={() => { setShowImport(false); setImportText(""); setImportTitle(""); }}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">取消</button>
              <button onClick={handleImportArticle} disabled={!importText.trim()}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 disabled:opacity-40 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>导入文章</button>
            </div>
          </div>
        </div>
      )}

      {/* ── AI Quiz Generation Modal ── */}
      {showAIQuizGen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass rounded-2xl p-6 hover-glow w-full max-w-md shadow-2xl animate-fade-in">
            <h3 className="font-bold text-lg mb-2 flex items-center gap-2"><Target size={18} className="text-[var(--primary)]" /> AI 生成阅读测验</h3>
            <p className="text-xs text-[var(--muted)] mb-4">选择出题方向，AI 将基于当前文章生成针对性题目</p>

            <div className="space-y-2 mb-4">
              {QUIZ_DIRECTIONS.map(d => {
                const selected = aiQuizDirections.includes(d.id);
                return (
                  <button key={d.id} onClick={() => toggleDirection(d.id)}
                    className={`w-full p-3 rounded-xl border text-left transition-all ${
                      selected ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/20"
                    }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{d.label}</span>
                      {selected ? <Check size={14} className="text-[var(--primary)]" /> : <div className="w-3.5 h-3.5 rounded-lg border border-[var(--border)] transition-all" />}
                    </div>
                    <p className="text-[10px] text-[var(--muted)] mt-0.5">{d.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowAIQuizGen(false)}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">取消</button>
              <button onClick={generateAIQuiz} disabled={aiQuizGenerating || aiQuizDirections.length === 0}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 disabled:opacity-50 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                {aiQuizGenerating ? <span className="flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin" /> 生成中</span> : `生成 (${aiQuizDirections.length}方向)`}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Article */}
        <div className="lg:col-span-2">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8">
            {/* Meta */}
            <div className="flex items-center gap-4 text-xs text-[var(--muted)] mb-6 pb-4 border-b border-[var(--border)]">
              <span className="flex items-center gap-1"><BookOpen size={14} /> {article.category}</span>
              <span className="flex items-center gap-1"><Clock size={14} /> {article.readTime}</span>
              <span className="flex items-center gap-1"><BarChart3 size={14} /> {article.wordCount} 词</span>
              <span className="px-2 py-0.5 rounded-lg bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] text-[10px] font-semibold transition-all">{article.level}</span>
            </div>

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">{article.title}</h2>
              <button
                onClick={() => setAnnotateMode(!annotateMode)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  annotateMode ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                }`}
                title={annotateMode ? "关闭标注" : "开启词汇标注"}
              >
                {annotateMode ? <><Eye size={12} /> 标注中</> : <><EyeOff size={12} /> 标注</>}
              </button>
            </div>

            <div className="selectable prose prose-sm text-[var(--foreground)] leading-relaxed space-y-4">
              {renderAnnotatedText(article.content)}
            </div>

            {/* Tip */}
            <div className="mt-8 p-4 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)]">
              <p className="text-xs text-[var(--muted)] flex items-center gap-1.5">
                <Sparkles size={13} className="text-[var(--primary)]" />
                提示：选中文章中任意文字，弹出菜单提供查词、生词本、长难句解析、AI讲解功能
              </p>
            </div>
          </div>

          {/* Reading streak */}
          {readingStreak >= 3 && (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[var(--accent-green)]/5 border border-[var(--accent-green)]/20 text-xs text-[var(--accent-green)]">
              🔥 连续阅读 {readingStreak} 天
            </div>
          )}

          {/* Quiz toggle */}
          <div className="mt-6">
            {!showQuiz ? (
              <div className="flex gap-2">
                <button onClick={() => { setShowQuiz(true); finishReading(); }}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                  style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                  完成阅读，开始测验 →
                </button>
                <button onClick={() => setShowAIQuizGen(true)}
                  className="px-4 py-3 rounded-xl border border-dashed border-[var(--primary)]/40 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--primary)]/5 transition-all flex items-center gap-1.5">
                  <Sparkles size={14} /> AI 出题
                </button>
              </div>
            ) : (
              <div className="glass rounded-2xl p-6 hover-glow animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-lg">📝 阅读理解测验</h3>
                  <div className="flex gap-1 bg-[var(--surface-hover)] rounded-xl p-0.5">
                    {[
                      { id: "mc" as const, label: "选择题" },
                      { id: "tf" as const, label: "判断题" },
                      { id: "fill" as const, label: "填空题" },
                    ].map(qt => (
                      <button key={qt.id} onClick={() => { setQuizMode(qt.id); setQuizAnswers({}); setQuizSubmitted(false); }}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-medium transition-all duration-200 ${quizMode === qt.id ? "bg-[var(--primary)] text-white" : "text-[var(--muted)] hover:text-[var(--foreground)]"}`}>{qt.label}</button>
                    ))}
                  </div>
                </div>

                {quizMode === "mc" && (
                <div className="space-y-5">
                  {quiz.map((q, qi) => (
                    <div key={qi}>
                      <p className="text-sm font-medium mb-2">{qi + 1}. {q.q}</p>
                      <div className="space-y-1.5">
                        {q.opts.map((opt, oi) => {
                          const isSelected = quizAnswers[qi] === oi;
                          const isCorrect = oi === q.correct;
                          let cls = "border-[var(--border)] hover:bg-[var(--surface-hover)]";
                          if (quizSubmitted && isSelected) cls = isCorrect ? "border-[var(--accent-green)] bg-[var(--accent-green)]/5" : "border-[var(--accent-red)] bg-[var(--accent-red)]/5";
                          else if (isSelected) cls = "border-[var(--primary)]/40 bg-[var(--primary)]/5";
                          return <button key={oi} disabled={quizSubmitted} onClick={() => setQuizAnswers({ ...quizAnswers, [qi]: oi })}
                            className={`w-full p-3 rounded-xl border text-sm text-left transition-all ${cls}`}>{String.fromCharCode(65 + oi)}. {opt}</button>;
                        })}
                      </div>
                    </div>
                  ))}
                </div>)}

                {quizMode === "tf" && (
                <div className="space-y-4">
                  {generateTFQuestions().map((tf, qi) => (
                    <div key={qi} className="bg-[var(--surface-hover)] rounded-xl p-4">
                      <p className="text-sm mb-3">{qi + 1}. {tf.q}</p>
                      <div className="flex gap-2">
                        {[true, false].map(val => {
                          const isSelected = quizAnswers[qi] === (val ? 1 : 0);
                          const isCorrect = val === tf.correct;
                          let cls = "border-[var(--border)] hover:bg-[var(--surface-hover)]";
                          if (quizSubmitted && isSelected) cls = isCorrect ? "border-[var(--accent-green)] bg-[var(--accent-green)]/5" : "border-[var(--accent-red)] bg-[var(--accent-red)]/5";
                          else if (isSelected) cls = "border-[var(--primary)]/40 bg-[var(--primary)]/5";
                          return <button key={String(val)} disabled={quizSubmitted} onClick={() => setQuizAnswers({ ...quizAnswers, [qi]: val ? 1 : 0 })}
                            className={`flex-1 p-3 rounded-xl border text-sm text-center transition-all ${cls}`}>{val ? "✓ 正确" : "✗ 错误"}</button>;
                        })}
                      </div>
                      {quizSubmitted && <p className="text-xs text-[var(--muted)] mt-2">答案: {tf.correct ? "正确 ✓" : "错误 ✗"}</p>}
                    </div>
                  ))}
                </div>)}

                {quizMode === "fill" && (
                <div className="space-y-4">
                  {generateFillQuestions().map((fq, qi) => (
                    <div key={qi} className="bg-[var(--surface-hover)] rounded-xl p-4">
                      <p className="text-sm mb-3">{qi + 1}. {fq.q}</p>
                      <input type="text" value={quizAnswers[qi] || ""} onChange={e => setQuizAnswers({ ...quizAnswers, [qi]: e.target.value as any })}
                        disabled={quizSubmitted}
                        placeholder="输入缺失的单词..."
                        className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none focus:border-[var(--primary)] disabled:opacity-60 transition-all duration-200" />
                      {quizSubmitted && (
                        <p className={`text-xs mt-2 ${String(quizAnswers[qi] || "").toLowerCase() === fq.answer.toLowerCase() ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}`}>
                          {String(quizAnswers[qi] || "").toLowerCase() === fq.answer.toLowerCase() ? "✓ 正确！" : `答案: ${fq.answer}`}
                        </p>
                      )}
                    </div>
                  ))}
                </div>)}

                {!quizSubmitted ? (
                  <button onClick={() => {
                    setQuizSubmitted(true);
                    let correct = 0;
                    if (quizMode === "mc") correct = quiz.filter((q, i) => quizAnswers[i] === q.correct).length;
                    else if (quizMode === "tf") correct = generateTFQuestions().filter((tf, i) => (quizAnswers[i] === 1) === tf.correct).length;
                    else correct = generateFillQuestions().filter((fq, i) => String(quizAnswers[i] || "").toLowerCase() === fq.answer.toLowerCase()).length;
                    const total = quizMode === "mc" ? quiz.length : quizMode === "tf" ? generateTFQuestions().length : generateFillQuestions().length;
                    if (correct === total) addToast("全部答对！🎉", "success");
                    else if (correct >= total / 2) addToast(`答对 ${correct}/${total}`, "info");
                    else addToast(`答对 ${correct}/${total}，建议再读一遍`, "error");
                  }}
                    className="mt-6 w-full py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                    style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>提交测验</button>
                ) : (
                  <button onClick={() => { setShowQuiz(false); setQuizAnswers({}); setQuizSubmitted(false); }}
                    className="mt-4 w-full py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200">关闭</button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Reading Stats Panel */}
          <ReadingStats vocabWords={vocabWords} history={readingHistory} articleLevel={article.level} />

          {/* Tools bar */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
            <h3 className="font-bold text-sm mb-3">🛠 阅读工具</h3>
            <div className="grid grid-cols-2 gap-1.5">
              <button onClick={() => setAnnotateMode(!annotateMode)}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium transition-all ${annotateMode ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
                {annotateMode ? <Eye size={12} /> : <EyeOff size={12} />}标注</button>
              <button onClick={generateMultiLevel} disabled={genMultiLevel}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[var(--border)] text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-50 transition-all duration-200">
                <FileText size={12} />分级</button>
              <button onClick={() => { setGuidedMode(!guidedMode); setGuidedIdx(0); }}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium transition-all ${guidedMode ? "bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
                <Brain size={12} />精读</button>
              <button onClick={() => setShowSummary(true)}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[var(--border)] text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
                <Sparkles size={12} />摘要</button>
              <button onClick={() => setShowAloud(true)}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[var(--border)] text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
                <Mic size={12} />朗读</button>
              <button onClick={toggleBilingual}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium transition-all ${bilingualMode ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
                <Columns size={12} />双语</button>
              <button onClick={timedMode ? stopTimed : startTimed}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium transition-all ${timedMode ? "bg-[var(--accent-red)]/15 text-[var(--accent-red)] animate-pulse" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
                <Timer size={12} />{timedMode ? `${timedWpm || "..."}wpm` : "计时"}</button>
              <button onClick={finishReading}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[var(--border)] text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
                <Clock size={12} />记录</button>
              <button onClick={() => setFocusMode(true)}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[var(--border)] text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
                <Eye size={12} />专注</button>
              <button onClick={toggleArticleTTS}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-medium transition-all ${ttsPlaying ? "bg-[var(--accent-green)]/15 text-[var(--accent-green)]" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
                {ttsPlaying ? (ttsPaused ? <Pause size={12} /> : <Play size={12} />) : <Play size={12} />}听读</button>
            </div>
          </div>

          {/* Annotation legend */}
          {annotateMode && (
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="font-bold text-sm mb-3">🎨 标注图例</h3>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-lg bg-[var(--accent-green)]/30 transition-all" /> 绿色 = 已掌握</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-lg bg-[var(--primary)]/20 transition-all" /> 橙色 = 学习中</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-lg bg-[var(--accent-red)]/10 border border-dashed border-[var(--accent-red)]/30 transition-all" /> 红色 = 生词</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* B1: Multi-level versions */}
      {multiLevel && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass rounded-2xl p-6 hover-glow w-full max-w-3xl shadow-2xl animate-fade-in max-h-[85vh] overflow-y-auto">
            <h3 className="font-bold text-lg mb-1">📚 多级别同主题阅读</h3>
            <p className="text-xs text-[var(--muted)] mb-6">同一话题，三个难度 — 从简单到复杂逐步提升</p>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { key: "easy", label: "🟢 A2 简单", text: multiLevel.easy },
                { key: "medium", label: "🟠 B1 中等", text: multiLevel.medium },
                { key: "hard", label: "🔴 C1 高级", text: multiLevel.hard },
              ].map(v => (
                <div key={v.key} className="bg-[var(--surface-hover)] rounded-xl p-4 border border-[var(--border)]">
                  <p className="text-sm font-semibold mb-3">{v.label}</p>
                  <p className="text-xs leading-relaxed text-[var(--muted)]">{v.text}</p>
                </div>
              ))}
            </div>
            <button onClick={() => setMultiLevel(null)}
              className="mt-6 w-full py-2.5 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">关闭</button>
          </div>
        </div>
      )}

      {/* B3: Summary comparison */}
      {showSummary && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass rounded-2xl p-6 hover-glow w-full max-w-lg shadow-2xl animate-fade-in">
            <h3 className="font-bold text-lg mb-2">📝 读后总结对比</h3>
            <p className="text-xs text-[var(--muted)] mb-4">先写你自己的摘要（3句话），再与 AI 对比</p>
            <textarea value={userSummary} onChange={e => setUserSummary(e.target.value)}
              placeholder="用中文写下你对这篇文章的 3 句摘要..."
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 text-sm resize-y outline-none focus:border-[var(--primary)]" rows={4} />
            <div className="flex gap-2 mt-3">
              <button onClick={generateSummary} disabled={summaryLoading}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-white shine-hover hover:scale-105 active:scale-95 disabled:opacity-50 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>{summaryLoading ? "生成中..." : "查看 AI 摘要"}</button>
              <button onClick={() => { setShowSummary(false); setUserSummary(""); setAiSummary(""); }}
                className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs transition-all duration-200">关闭</button>
            </div>
            {aiSummary && (
              <div className="mt-4 p-4 rounded-xl bg-[var(--accent-green)]/5 border border-[var(--accent-green)]/20">
                <p className="text-xs font-semibold text-[var(--accent-green)] mb-2">🤖 AI 摘要</p>
                <p className="text-sm leading-relaxed">{aiSummary}</p>
                {userSummary.trim() && (
                  <div className="mt-3 pt-3 border-t border-[var(--border)]">
                    <p className="text-xs text-[var(--muted)]">你的摘要与 AI 对比 — 看看遗漏了什么？</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* B2: Guided reading mode — paragraph by paragraph */}
      {guidedMode && (() => {
        const paragraphs = article.content.split("\n\n").filter(p => p.trim());
        const currentPara = paragraphs[guidedIdx];
        if (!currentPara) return null;
        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 w-full max-w-2xl shadow-2xl animate-fade-in">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">📖 精读模式 ({guidedIdx + 1}/{paragraphs.length})</h3>
                <button onClick={() => setGuidedMode(false)}
                  className="text-xs px-3 py-1 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200">退出</button>
              </div>
              <div className="bg-[var(--surface-hover)] rounded-xl p-6 mb-6">
                <p className="text-base leading-relaxed">{currentPara}</p>
              </div>
              <div className="flex justify-between">
                <button onClick={() => setGuidedIdx(i => Math.max(0, i - 1))} disabled={guidedIdx === 0}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm disabled:opacity-30 transition-all duration-200">← 上一段</button>
                <span className="text-xs text-[var(--muted)] self-center">理解这一段后继续</span>
                {guidedIdx < paragraphs.length - 1 ? (
                  <button onClick={() => setGuidedIdx(i => i + 1)}
                    className="px-6 py-2 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                    style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>下一段 →</button>
                ) : (
                  <button onClick={() => { setGuidedMode(false); addToast("精读完成！", "success"); }}
                    className="px-6 py-2 rounded-xl text-sm font-semibold text-white hover:scale-105 active:scale-95 transition-all duration-200"
                    style={{ background: "var(--accent-green)" }}>✓ 完成</button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* B5: Reading aloud with scoring */}
      {showAloud && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl">
            <ReadingAloud text={article.content.slice(0, 1000)} onClose={() => setShowAloud(false)} />
          </div>
        </div>
      )}

      {/* C1: Bilingual mode */}
      {bilingualMode && bilingualText && (
        <div className="mt-6 p-4 rounded-xl bg-[var(--surface)] border border-[var(--accent-blue)]/30 animate-fade-in">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Columns size={14} className="text-[var(--accent-blue)]" /> 中英对照</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><p className="text-[10px] text-[var(--muted)] mb-2">English</p><p className="text-xs leading-relaxed">{article.content.slice(0, 500)}</p></div>
            <div><p className="text-[10px] text-[var(--muted)] mb-2">中文</p><p className="text-xs leading-relaxed">{bilingualText}</p></div>
          </div>
        </div>
      )}

      {/* Sentence focus mode */}
      {focusMode && (() => {
        const sentences = article.content.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 5);
        const current = sentences[focusIdx];
        if (!current) return null;
        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl text-center animate-fade-in">
              <div className="text-[var(--accent-blue)] text-xs mb-4">{focusIdx + 1} / {sentences.length}</div>
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-10 shadow-2xl">
                <p className="text-2xl font-medium leading-relaxed tracking-wide">{current}</p>
              </div>
              <div className="flex items-center justify-center gap-4 mt-6">
                <button onClick={() => setFocusIdx(i => Math.max(0, i - 1))} disabled={focusIdx === 0}
                  className="p-3 rounded-full border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-30 transition-all duration-200"><SkipForward className="rotate-180" size={18} /></button>
                <button onClick={() => { const u = new SpeechSynthesisUtterance(current); u.lang = "en-US"; u.rate = 0.8; window.speechSynthesis.speak(u); }}
                  className="p-4 rounded-full bg-[var(--primary)] text-white hover:scale-105 active:scale-95 transition-all duration-200"><Play size={20} /></button>
                {focusIdx < sentences.length - 1 ? (
                  <button onClick={() => setFocusIdx(i => i + 1)}
                    className="p-3 rounded-full border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200"><SkipForward size={18} /></button>
                ) : (
                  <button onClick={() => { setFocusMode(false); setFocusIdx(0); }}
                    className="px-4 py-2 rounded-xl bg-[var(--accent-green)] text-white text-sm font-semibold hover:scale-105 active:scale-95 transition-all duration-200">完成</button>
                )}
              </div>
              <div className="flex gap-3 justify-center mt-3">
                <button onClick={() => setFocusMode(false)}
                  className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-all duration-200">退出专注模式</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Text selection popup */}
      {popup && <SmartPopup {...popup} onClose={closePopup} />}
    </div>
  );
}
