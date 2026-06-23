"use client";
import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { useStore, STAGE_CONFIG, type LearningStage } from "@/lib/store";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, ChevronRight, RotateCw, Check, X, Volume2,
  BarChart3, Upload, Network, Target,
  BookOpen, Settings, Download, Sparkles, Loader2, Globe,
  Search, ArrowUpDown, Timer, AlertTriangle, Lightbulb,
  Trash2, CheckSquare, Square, Calendar, RefreshCw, Zap,
  Mic, BookText, Share2, Bell, BellOff, Save, UploadCloud, Tag,
  ArrowRight, GraduationCap,
} from "lucide-react";
import VocabStats from "@/components/VocabStats";
import VocabImport from "@/components/VocabImport";
import WordNetwork from "@/components/WordNetwork";
import VocabTest from "@/components/VocabTest";
import WordEnrich from "@/components/WordEnrich";
import VocabExport from "@/components/VocabExport";
import PronunciationCompare from "@/components/PronunciationCompare";
import VocabularyCalendar from "@/components/VocabularyCalendar";
import WordGraph from "@/components/WordGraph";
import StageWordLibrary from "@/components/StageWordLibrary";
import { fetchWordDataBatch, fetchWordData } from "@/lib/dictionary-api";

type Mode = "flashcard" | "spelling" | "match" | "gapfill" | "audiofirst" | "weak" | "paragraph" | "pronounce" | "collocation";
type FilterLevel = "all" | "new" | "due" | "mastered" | "weak";
type SortKey = "default" | "alpha-asc" | "alpha-desc" | "frequency" | "recent" | "mastery";

export default function VocabularyPage() {
  const {
    isLoggedIn, vocabWords, todayReviewed, reviewWord, addToast,
    vocabDailyGoal, setVocabDailyGoal, vocabStreakData, enrichWords, addExpandedWords,
    vocabDailyReviewLimit, setVocabDailyReviewLimit,
    addMistake, removeWords, batchUpdateWords, updateWord,
    notificationTime, notificationEnabled, setNotificationTime, setNotificationEnabled,
    exportAllData, importAllData, wordTags, addWordTag, removeWordTag, setWordTags,
    user,
  } = useStore();
  const stage = (user?.learningStage || "cet4") as LearningStage;
  const router = useRouter();

  // ── Core state ──
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState<Mode>("flashcard");
  const [userInput, setUserInput] = useState("");
  const [filterLevel, setFilterLevel] = useState<FilterLevel>("all");

  // ── Panel visibility ──
  const [showStats, setShowStats] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showNetwork, setShowNetwork] = useState(false);
  const [showTest, setShowTest] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showEnrich, setShowEnrich] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showPronounce, setShowPronounce] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showWordGraph, setShowWordGraph] = useState(false);
  const [showLibrary, setShowLibrary] = useState(vocabWords.length === 0); // auto-show when empty

  // ── Search & Sort ──
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("default");

  // ── Enrichment state ──
  const [enrichingAll, setEnrichingAll] = useState(false);
  const [enrichProgress, setEnrichProgress] = useState({ done: 0, total: 0 });

  // ── Spelling: progressive hints ──
  const [hintLevel, setHintLevel] = useState(0);

  // ── Match: timer ──
  const [matchStartTime, setMatchStartTime] = useState<number | null>(null);
  const [matchElapsed, setMatchElapsed] = useState(0);

  // ── Audio first: speed control ──
  const [audioSpeed, setAudioSpeed] = useState(1.0);

  // ── Weak mode: consecutive correct ──
  const [weakConsecutive, setWeakConsecutive] = useState(0);
  const WEAK_REQUIRED = 3;

  // ── Word of the Day ──
  const [wordOfDay, setWordOfDay] = useState<{ word: string; phonetic: string; definition: string; example: string } | null>(null);

  // ── Batch operations ──
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // ── Single-word enrich ──
  const [enrichingSingle, setEnrichingSingle] = useState(false);

  // ── API-powered external search ──
  const [apiSearchResults, setApiSearchResults] = useState<import("@/lib/dictionary-api").EnrichedWordData | null>(null);
  const [apiSearching, setApiSearching] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // ── Auth guard ──
  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);

  // ── Notification setup ──
  const handleToggleNotification = async () => {
    if (!notificationEnabled) {
      if (!("Notification" in window)) { addToast("浏览器不支持通知", "error"); return; }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { addToast("通知权限被拒绝", "error"); return; }
      setNotificationEnabled(true);
      if (!notificationTime) setNotificationTime("09:00");
      addToast("✅ 复习提醒已开启", "success");
    } else {
      setNotificationEnabled(false);
      addToast("复习提醒已关闭", "info");
    }
  };

  // ── Backup / Restore ──
  const handleBackup = () => {
    const json = exportAllData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `langlearn-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast("✅ 备份已下载", "success");
  };
  const handleRestore = () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const ok = importAllData(text);
      if (ok) addToast("✅ 数据已恢复，请刷新页面查看", "success");
      else addToast("备份文件格式错误", "error");
    };
    input.click();
  };

  // ── Gesture support ──
  const touchStartX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 60) {
      if (diff > 0) goPrev();
      else goNext();
    }
  };

  // ── Word of the Day ──
  useEffect(() => {
    if (vocabWords.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    // Pick a word deterministically based on date
    const seed = today.split("-").reduce((s, n) => s + parseInt(n), 0);
    const idx = seed % vocabWords.length;
    const w = vocabWords[idx];
    if (!w) return;
    // Fetch fresh data from API for richer display
    let cancelled = false;
    fetchWordData(w.word).then(data => {
      if (cancelled || !data) return;
      setWordOfDay({
        word: data.word,
        phonetic: data.phonetic,
        definition: data.definitions[0] || data.allMeanings[0]?.def || w.definition,
        example: data.examples[0] || w.example,
      });
    });
    return () => { cancelled = true; };
  }, [vocabWords]);

  // ── Quick enrich single word ──
  const handleEnrichSingle = async () => {
    if (!word) return;
    setEnrichingSingle(true);
    try {
      const data = await fetchWordData(word.word);
      if (data) {
        updateWord(word.id, {
          phonetic: data.phonetic || word.phonetic,
          synonyms: data.synonyms,
          antonyms: data.antonyms,
          example: (!word.example || word.example.trim() === "") && data.examples[0]
            ? data.examples[0] : word.example,
          rootAnalysis: data.allMeanings.map(m => `[${m.pos}] ${m.def}`).join("; "),
        });
        // Also add related words if any
        const currentWords = useStore.getState().vocabWords;
        const existingWords = new Set(currentWords.map(w => w.word.toLowerCase()));
        const related = new Set([...data.synonyms, ...data.antonyms].filter(s => !existingWords.has(s.toLowerCase())));
        if (related.size > 0) {
          const relatedResults = await fetchWordDataBatch(Array.from(related));
          if (relatedResults.size > 0) {
            const entries = Array.from(relatedResults.entries()).map(([w, enriched]) => ({
              word: w, phonetic: enriched.phonetic, partOfSpeech: enriched.partOfSpeech,
              definition: enriched.definitions[0] || enriched.allMeanings[0]?.def || "",
              example: enriched.examples[0] || "", synonyms: enriched.synonyms, antonyms: enriched.antonyms,
            }));
            const added = addExpandedWords(entries);
            if (added > 0) addToast(`📚 +${added} 个拓展词已同步入库`, "success");
          }
        }
        addToast(`✅ "${word.word}" 数据已扩充`, "success");
      }
    } catch { addToast("词典 API 请求失败", "error"); }
    setEnrichingSingle(false);
  };

  // ── Batch handlers ──
  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const selectAll = () => setSelectedIds(new Set(processedWords.map(w => w.id)));
  const deselectAll = () => setSelectedIds(new Set());
  const batchDelete = () => {
    if (selectedIds.size === 0) return;
    removeWords(Array.from(selectedIds));
    addToast(`已删除 ${selectedIds.size} 个词汇`, "info");
    setSelectedIds(new Set());
    setBatchMode(false);
  };
  const batchMarkMastered = () => {
    batchUpdateWords(Array.from(selectedIds), { ease: 3.0, interval: 21 });
    addToast(`已标记 ${selectedIds.size} 个词汇为已掌握`, "success");
    setSelectedIds(new Set());
    setBatchMode(false);
  };
  const batchReset = () => {
    batchUpdateWords(Array.from(selectedIds), { ease: 2.5, interval: 1, lastReviewed: null });
    addToast(`已重置 ${selectedIds.size} 个词汇的进度`, "info");
    setSelectedIds(new Set());
    setBatchMode(false);
  };

  // ── Filtered & sorted words ──
  const processedWords = useMemo(() => {
    const now = Date.now();
    const isDue = (w: typeof vocabWords[0]) => {
      if (!w.lastReviewed) return true;
      return now >= new Date(w.lastReviewed).getTime() + w.interval * 86400000;
    };

    // Filter
    let filtered = vocabWords;
    switch (filterLevel) {
      case "new": filtered = vocabWords.filter(w => !w.lastReviewed); break;
      case "due": filtered = vocabWords.filter(w => isDue(w)); break;
      case "mastered": filtered = vocabWords.filter(w => w.ease >= 3.0 && w.interval >= 21); break;
      case "weak": filtered = vocabWords.filter(w => w.ease < 2.0); break;
    }

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(w =>
        w.word.toLowerCase().includes(q) ||
        w.definition.toLowerCase().includes(q) ||
        (w.synonyms && w.synonyms.some(s => s.toLowerCase().includes(q)))
      );
    }

    // Sort
    switch (sortKey) {
      case "alpha-asc": filtered = [...filtered].sort((a, b) => a.word.localeCompare(b.word)); break;
      case "alpha-desc": filtered = [...filtered].sort((a, b) => b.word.localeCompare(a.word)); break;
      case "frequency": filtered = [...filtered].sort((a, b) => (a.frequency || 99999) - (b.frequency || 99999)); break;
      case "recent": filtered = [...filtered].sort((a, b) => (b.lastReviewed || "").localeCompare(a.lastReviewed || "")); break;
      case "mastery": filtered = [...filtered].sort((a, b) => b.ease - a.ease); break;
    }

    return filtered;
  }, [vocabWords, filterLevel, searchQuery, sortKey]);

  // Reset index when list changes
  useEffect(() => {
    if (index >= processedWords.length) setIndex(0);
  }, [processedWords.length, index]);

  // ── Debounced API search for external words ──
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || q.length < 2) { setApiSearchResults(null); return; }
    // Only search API if no exact match in library
    const hasExactMatch = vocabWords.some(w => w.word.toLowerCase() === q.toLowerCase());
    if (hasExactMatch) { setApiSearchResults(null); return; }

    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(async () => {
      setApiSearching(true);
      const data = await fetchWordData(q);
      setApiSearchResults(data);
      setApiSearching(false);
    }, 400);
    return () => clearTimeout(searchTimerRef.current);
  }, [searchQuery, vocabWords]);

  const word = processedWords[index] || processedWords[0];

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't fire when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case "ArrowLeft": e.preventDefault(); goPrev(); break;
        case "ArrowRight": e.preventDefault(); goNext(); break;
        case " ": case "Space": e.preventDefault();
          if (mode === "flashcard" || mode === "weak") setFlipped(f => !f);
          else if (word) pronounce(word.word);
          break;
        case "1": if (flipped) handleRate(0); break;
        case "2": if (flipped) handleRate(2); break;
        case "3": if (flipped) handleRate(4); break;
        case "4": if (flipped) handleRate(5); break;
        case "/": e.preventDefault(); document.getElementById("vocab-search")?.focus(); break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  // ── Pronunciation ──
  const pronounce = useCallback((text: string) => {
    if (!window.speechSynthesis) { addToast("浏览器不支持语音合成", "error"); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = audioSpeed; u.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find(x => x.lang.startsWith("en") && x.name.includes("Google")) || voices.find(x => x.lang.startsWith("en-US"));
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  }, [addToast, audioSpeed]);

  // ── Streak ──
  const streakDays = useMemo(() => {
    let count = 0;
    const sorted = [...vocabStreakData].sort((a, b) => b.date.localeCompare(a.date));
    let checkDate = new Date();
    for (const d of sorted) {
      const dDate = new Date(d.date);
      const diff = Math.floor((checkDate.getTime() - dDate.getTime()) / 86400000);
      if (diff <= 1 && d.count > 0) { count++; checkDate = dDate; }
      else break;
    }
    return count;
  }, [vocabStreakData]);

  const todayDate = new Date().toISOString().slice(0, 10);
  const todayStreak = vocabStreakData.find(d => d.date === todayDate)?.count || 0;

  if (!isLoggedIn) return null;

  // ── Navigation ──
  const goNext = () => { setFlipped(false); setUserInput(""); setHintLevel(0); setWeakConsecutive(0); setIndex(i => (i + 1) % processedWords.length); };
  const goPrev = () => { setFlipped(false); setUserInput(""); setHintLevel(0); setWeakConsecutive(0); setIndex(i => (i - 1 + processedWords.length) % processedWords.length); };

  const switchMode = (newMode: Mode) => {
    setMode(newMode);
    setFlipped(false); setUserInput(""); setIndex(0); setHintLevel(0); setWeakConsecutive(0);
    if (newMode === "weak") setFilterLevel("weak");
    else if (filterLevel === "weak") setFilterLevel("all");
    if (newMode === "match") { setMatchStartTime(Date.now()); setMatchElapsed(0); }
  };

  // ── Rating ──
  const handleRate = (score: 0 | 1 | 2 | 3 | 4 | 5) => {
    reviewWord(word.id, score);
    // Mistake book integration — low scores go to mistake book
    if (score <= 1) {
      addMistake({
        module: "词汇",
        question: `单词: ${word.word}`,
        answer: `评分 ${score}/5`,
        correctAnswer: `掌握: ${word.definition}`,
        tags: ["vocabulary", word.word],
      });
    }
    // Weak mode: track consecutive correct
    if (mode === "weak") {
      if (score >= 4) {
        const next = weakConsecutive + 1;
        setWeakConsecutive(next);
        if (next >= WEAK_REQUIRED) {
          addToast(`🎯 "${word.word}" 连续 ${WEAK_REQUIRED} 次正确，已移出薄弱区！`, "success");
          setWeakConsecutive(0);
        }
      } else {
        setWeakConsecutive(0);
      }
    }
    const next = (index + 1) % processedWords.length;
    setIndex(next);
    setFlipped(false);
    setUserInput("");
    setHintLevel(0);
  };

  // ── Bulk enrich ──
  const handleEnrichAll = async () => {
    const wordsNeedingEnrich = vocabWords
      .filter(w => !w.synonyms?.length && !w.antonyms?.length)
      .map(w => w.word);
    if (wordsNeedingEnrich.length === 0) { addToast("所有词已包含完整数据", "info"); return; }
    setEnrichingAll(true);
    setEnrichProgress({ done: 0, total: wordsNeedingEnrich.length });
    try {
      const results = await fetchWordDataBatch(wordsNeedingEnrich, (done, total) => setEnrichProgress({ done, total }));
      if (results.size === 0) { addToast("词典 API 暂无数据", "info"); setEnrichingAll(false); return; }
      const data = Array.from(results.entries()).map(([w, enriched]) => ({
        word: w, phonetic: enriched.phonetic, synonyms: enriched.synonyms, antonyms: enriched.antonyms,
        rootAnalysis: enriched.allMeanings.map(m => `[${m.pos}] ${m.def}`).join("; "),
        example: enriched.examples[0] || undefined,
      }));
      enrichWords(data);
      const currentWords = useStore.getState().vocabWords;
      const existingWords = new Set(currentWords.map(w => w.word.toLowerCase()));
      const relatedWords = new Set<string>();
      for (const [, enriched] of results) {
        for (const s of enriched.synonyms) { if (!existingWords.has(s.toLowerCase())) relatedWords.add(s); }
        for (const a of enriched.antonyms) { if (!existingWords.has(a.toLowerCase())) relatedWords.add(a); }
      }
      if (relatedWords.size > 0) {
        const relatedResults = await fetchWordDataBatch(Array.from(relatedWords));
        if (relatedResults.size > 0) {
          const entries = Array.from(relatedResults.entries()).map(([w, enriched]) => ({
            word: w, phonetic: enriched.phonetic, partOfSpeech: enriched.partOfSpeech,
            definition: enriched.definitions[0] || enriched.allMeanings[0]?.def || "",
            example: enriched.examples[0] || "", synonyms: enriched.synonyms, antonyms: enriched.antonyms,
          }));
          const added = addExpandedWords(entries);
          if (added > 0) addToast(`📚 同步导入 ${added} 个拓展词到词库`, "success");
        }
      }
      addToast(`✅ 已扩充 ${results.size} 个词的数据`, "success");
    } catch (err) { console.error(err); addToast("词典 API 请求失败", "error"); }
    setEnrichingAll(false);
  };

  // ── Unified render — header ALWAYS visible ──
  const handleAddApiWord = () => {
    if (!apiSearchResults) return;
    const d = apiSearchResults;
    addExpandedWords([{
      word: d.word,
      phonetic: d.phonetic,
      partOfSpeech: d.partOfSpeech,
      definition: d.definitions[0] || d.allMeanings[0]?.def || "",
      example: d.examples[0] || "",
      synonyms: d.synonyms,
      antonyms: d.antonyms,
    }]);
    addToast(`✅ "${d.word}" 已加入词库`, "success");
    setApiSearchResults(null);
    setSearchQuery("");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* ═══════ Header (always rendered) ═══════ */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold mb-1">词汇学习
            <span className="ml-2 text-xs font-normal text-[var(--muted)] bg-[var(--surface-hover)] px-2 py-0.5 rounded-xl">
              {STAGE_CONFIG[stage].icon} {STAGE_CONFIG[stage].label}
            </span>
          </h1>
          <p className="text-sm text-[var(--muted)]">
            SM-2 间隔重复 · 今日 {todayReviewed}/{vocabDailyGoal} · 🔥 {streakDays}天
            {" · "}<span className="text-[var(--primary)]">{processedWords.length}</span>/{vocabWords.length} 词
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {([
            { id: "all" as const, label: "全部" },
            { id: "due" as const, label: "待复习" },
            { id: "new" as const, label: "新词" },
            { id: "weak" as const, label: "薄弱" },
            { id: "mastered" as const, label: "已掌握" },
          ]).map(f => (
            <button key={f.id} onClick={() => { setFilterLevel(f.id); setIndex(0); }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 ${filterLevel === f.id ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
              {f.label}
            </button>
          ))}
          <span className="text-[var(--border)] mx-1">|</span>
          <button onClick={() => setShowStats(!showStats)} title="统计"
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${showStats ? "bg-[var(--primary)]/10 border-[var(--primary)]/30" : "border-[var(--border)] text-[var(--muted)]"}`}><BarChart3 size={15} /></button>
          <button onClick={() => setShowImport(!showImport)} title="导入"
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${showImport ? "bg-[var(--primary)]/10 border-[var(--primary)]/30" : "border-[var(--border)] text-[var(--muted)]"}`}><Upload size={15} /></button>
          <button onClick={() => setShowNetwork(true)} title="词汇关系"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200"><Network size={15} /></button>
          <button onClick={() => setShowTest(true)} title="词汇量测试"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200"><Target size={15} /></button>
          <button onClick={() => setShowEnrich(true)} title="AI拓展"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200"><Sparkles size={15} /></button>
          <button onClick={handleEnrichAll} disabled={enrichingAll} title="词典API扩充"
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${enrichingAll ? "bg-[var(--accent-blue)]/10 border-[var(--accent-blue)]/30 text-[var(--accent-blue)]" : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
            {enrichingAll ? <Loader2 size={15} className="animate-spin" /> : <Globe size={15} />}</button>
          <button onClick={() => setShowSettings(!showSettings)} title="目标设置"
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${showSettings ? "bg-[var(--primary)]/10 border-[var(--primary)]/30" : "border-[var(--border)] text-[var(--muted)]"}`}><Settings size={15} /></button>
          <button onClick={() => setShowExport(true)} title="导出"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200"><Download size={15} /></button>
          <span className="text-[var(--border)] mx-0.5">|</span>
          <button onClick={() => { setBatchMode(!batchMode); if (batchMode) setSelectedIds(new Set()); }} title="批量操作"
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${batchMode ? "bg-[var(--primary)]/10 border-[var(--primary)]/30 text-[var(--primary)]" : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
            <CheckSquare size={15} /></button>
          <button onClick={() => setShowCalendar(!showCalendar)} title="复习日历"
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${showCalendar ? "bg-[var(--primary)]/10 border-[var(--primary)]/30" : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
            <Calendar size={15} /></button>
          <button onClick={() => setShowLibrary(!showLibrary)} title="分级词库"
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${showLibrary ? "bg-[var(--accent-purple)]/10 border-[var(--accent-purple)]/30 text-[var(--accent-purple)]" : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
            <GraduationCap size={15} /></button>
          <button onClick={() => setShowWordGraph(true)} title="关系图谱"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
            <Share2 size={15} /></button>
          <button onClick={() => setShowPronounce(true)} title="发音对比"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
            <Mic size={15} /></button>
          <span className="text-[var(--border)] mx-0.5">|</span>
          <button onClick={handleToggleNotification} title={notificationEnabled ? "关闭提醒" : "开启提醒"}
            className={`p-2 rounded-xl border text-xs transition-all duration-200 ${notificationEnabled ? "bg-[var(--accent-green)]/10 border-[var(--accent-green)]/30 text-[var(--accent-green)]" : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>
            {notificationEnabled ? <Bell size={15} /> : <BellOff size={15} />}</button>
          <button onClick={handleBackup} title="备份数据"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
            <Save size={15} /></button>
          <button onClick={handleRestore} title="恢复备份"
            className="p-2 rounded-xl border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-all duration-200">
            <UploadCloud size={15} /></button>
        </div>
      </div>

      {/* ═══════ Search & Sort ═══════ */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            id="vocab-search"
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="搜索单词（支持词库外词汇，自动查询词典 API）... (/ 聚焦)"
            className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl pl-9 pr-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200"
          />
          {searchQuery && (
            <button onClick={() => { setSearchQuery(""); setIndex(0); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]">
              <X size={14} />
            </button>
          )}
        </div>
        <div className="relative">
          <select
            value={sortKey}
            onChange={e => { setSortKey(e.target.value as SortKey); setIndex(0); }}
            className="appearance-none bg-[var(--surface)] border border-[var(--border)] rounded-xl pl-3 pr-8 py-3 text-xs outline-none focus:border-[var(--primary)] cursor-pointer transition-all duration-200"
          >
            <option value="default">默认排序</option>
            <option value="alpha-asc">A → Z</option>
            <option value="alpha-desc">Z → A</option>
            <option value="frequency">词频 (高→低)</option>
            <option value="recent">最近复习</option>
            <option value="mastery">掌握度</option>
          </select>
          <ArrowUpDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none" />
        </div>
      </div>

      {/* ═══════ Overload warning ═══════ */}
      {(() => {
        const now = Date.now();
        const dueCount = vocabWords.filter(w => {
          if (!w.lastReviewed) return true;
          return now >= new Date(w.lastReviewed).getTime() + w.interval * 86400000;
        }).length;
        const approachingLimit = todayReviewed >= vocabDailyReviewLimit * 0.8 && todayReviewed < vocabDailyReviewLimit;
        const atLimit = todayReviewed >= vocabDailyReviewLimit;
        if (!atLimit && !approachingLimit) return null;
        return (
          <div className={`mb-4 p-4 rounded-xl border animate-fade-in flex items-start gap-3 ${
            atLimit
              ? "bg-[var(--accent-red)]/5 border-[var(--accent-red)]/20"
              : "bg-[var(--accent-amber)]/5 border-[var(--accent-amber)]/20"
          }`}>
            <AlertTriangle size={18} className={atLimit ? "text-[var(--accent-red)] flex-shrink-0 mt-0.5" : "text-[var(--accent-amber)] flex-shrink-0 mt-0.5"} />
            <div>
              <p className="text-sm font-semibold" style={{ color: atLimit ? "var(--accent-red)" : "var(--accent-amber)" }}>
                {atLimit ? "今日复习已达上限" : "今日复习即将达到上限"}
              </p>
              <p className="text-xs text-[var(--muted)] mt-1">
                今日已复习 <b>{todayReviewed}</b>/{vocabDailyReviewLimit} 词 · 待复习 <b>{dueCount}</b> 词 ·
                超出上限的词将顺延至明天（避免过度学习导致遗忘加速）
              </p>
              {atLimit && (
                <button onClick={() => setVocabDailyReviewLimit(vocabDailyReviewLimit + 20)}
                  className="mt-2 px-3 py-1 rounded-xl text-[10px] font-medium text-white hover:opacity-90"
                  style={{ background: "var(--accent-red)" }}>
                  今日再多学 20 词
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* ═══════ Stage Word Library ═══════ */}
      {showLibrary && (
        <div className="mb-6">
          <StageWordLibrary onClose={() => setShowLibrary(false)} />
        </div>
      )}

      {/* ═══════ Sub-panels ═══════ */}
      {showSettings && (
        <div className="glass rounded-xl p-4 hover-glow card-lift group mb-4 animate-fade-in space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="text-sm font-medium">每日目标:</span>
            {[10, 20, 30, 50, 100].map(n => (
              <button key={n} onClick={() => setVocabDailyGoal(n)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 ${vocabDailyGoal === n ? "bg-[var(--primary)] text-white" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>{n} 词</button>
            ))}
            <span className="text-xs text-[var(--muted)]">今日: {todayStreak} 词</span>
          </div>
          <div className="flex items-center gap-4 flex-wrap border-t border-[var(--border)] pt-3">
            <span className="text-sm font-medium">每日复习上限:</span>
            {[30, 50, 80, 100, 200].map(n => (
              <button key={n} onClick={() => setVocabDailyReviewLimit(n)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 ${vocabDailyReviewLimit === n ? "bg-[var(--accent-blue)] text-white" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"}`}>{n} 词</button>
            ))}
            <span className="text-[10px] text-[var(--muted)]">
              <AlertTriangle size={10} className="inline mr-1" />
              超出后顺延，防止过度学习
            </span>
          </div>
        </div>
      )}
      {enrichingAll && (
        <div className="mb-4 p-4 rounded-xl bg-[var(--accent-blue)]/5 border border-[var(--accent-blue)]/20 animate-fade-in">
          <div className="flex items-center gap-2 mb-2">
            <Loader2 size={16} className="animate-spin text-[var(--accent-blue)]" />
            <span className="text-sm font-medium">词典 API 扩充中 ({enrichProgress.done}/{enrichProgress.total})</span>
          </div>
          <div className="h-2 bg-[var(--border)] rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-200" style={{ width: `${enrichProgress.total > 0 ? (enrichProgress.done / enrichProgress.total) * 100 : 0}%`, background: "linear-gradient(90deg, #3b82f6, #8b5cf6)" }} />
          </div>
        </div>
      )}
      {showStats && <div className="mb-4"><VocabStats words={vocabWords} todayReviewed={todayReviewed} dailyGoal={vocabDailyGoal} /></div>}
      {showImport && <div className="mb-4"><VocabImport /></div>}
      {showNetwork && <div className="mb-4"><WordNetwork word={word} onClose={() => setShowNetwork(false)} /></div>}
      {showTest && <div className="mb-4"><VocabTest onClose={() => setShowTest(false)} /></div>}
      {showEnrich && <div className="mb-4"><WordEnrich word={word} onClose={() => setShowEnrich(false)} /></div>}
      {showExport && (
        <div className="mb-4">
          <VocabExport />
          <div className="mt-4 flex justify-end"><button onClick={() => setShowExport(false)} className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm transition-all duration-200">关闭</button></div>
        </div>
      )}
      {showPronounce && <div className="mb-4"><PronunciationCompare word={word} onClose={() => setShowPronounce(false)} /></div>}
      {showCalendar && <div className="mb-4"><VocabularyCalendar words={vocabWords} /></div>}
      {showWordGraph && <div className="mb-4"><WordGraph word={word} onClose={() => setShowWordGraph(false)} /></div>}

      {/* ═══════ Empty / No results / API results ─────── */}
      {vocabWords.length === 0 ? (
        <div className="group glass rounded-2xl p-12 text-center hover-glow">
          <BookOpen size={48} className="mx-auto mb-4 text-[var(--muted)]" />
          <p className="text-sm text-[var(--muted)] mb-1">词库为空，请先导入词汇</p>
          <p className="text-xs text-[var(--muted)] mb-4">
            推荐导入「{STAGE_CONFIG[stage].icon} {STAGE_CONFIG[stage].label}」词库（共 {STAGE_CONFIG[stage].vocabSize} 词目标）
          </p>
          <button onClick={() => setShowImport(true)}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>📥 导入词汇</button>
        </div>
      ) : !word && !apiSearchResults && !apiSearching ? (
        <div className="group glass rounded-2xl p-12 text-center hover-glow">
          <BookOpen size={48} className="mx-auto mb-4 text-[var(--muted)]" />
          <p className="text-sm text-[var(--muted)] mb-2">词库中未找到 "{searchQuery}"</p>
          <p className="text-xs text-[var(--muted)] mb-4">正在自动查询词典 API...</p>
          <button onClick={() => { setFilterLevel("all"); setSearchQuery(""); }}
            className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">显示全部词汇</button>
        </div>
      ) : !word && apiSearching ? (
        <div className="group glass rounded-2xl p-12 text-center hover-glow">
          <Loader2 size={32} className="mx-auto mb-4 text-[var(--primary)] animate-spin" />
          <p className="text-sm text-[var(--muted)]">正在搜索词典 API...</p>
        </div>
      ) : !word && apiSearchResults ? (
        /* ── API Result Card (rich: synonyms/antonyms/examples/audio) ── */
        (() => {
          const d = apiSearchResults;
          // Group definitions by POS
          const grouped = new Map<string, string[]>();
          d.allMeanings.forEach(m => {
            if (!grouped.has(m.pos)) grouped.set(m.pos, []);
            grouped.get(m.pos)!.push(m.def);
          });
          return (
        <div className="bg-[var(--surface)] border border-[var(--primary)]/30 rounded-2xl overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border)] bg-[var(--surface-hover)]/30">
            <div className="flex items-center gap-3">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] font-medium">词典 API</span>
              <h2 className="text-2xl font-extrabold">{d.word}</h2>
              {d.phonetic && <span className="text-sm text-[var(--muted)] font-mono">{d.phonetic}</span>}
              {d.partOfSpeech && (
                <span className="text-[10px] px-2 py-0.5 rounded-xl bg-[var(--primary)]/10 text-[var(--primary-light)]">{d.partOfSpeech}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {d.audioUrl && (
                <button onClick={() => { const a = new Audio(d.audioUrl!); a.play().catch(() => {}); }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs hover:bg-[var(--surface-hover)] transition-all duration-200"
                  title="播放标准发音">
                  <Volume2 size={13} className="text-[var(--accent-blue)]" /> 发音
                </button>
              )}
              <button onClick={() => { pronounce(d.word); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs hover:bg-[var(--surface-hover)] transition-all duration-200"
                title="TTS 朗读">
                <Volume2 size={13} /> TTS
              </button>
              <button onClick={handleAddApiWord}
                className="px-5 py-2 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                + 加入词库
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* ── Definitions by POS ── */}
            {Array.from(grouped.entries()).map(([pos, defs]) => (
              <div key={pos}>
                <p className="text-[11px] font-semibold text-[var(--primary)] uppercase tracking-wider mb-2">{pos}</p>
                <ul className="space-y-1.5">
                  {defs.map((def, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[var(--foreground)] leading-relaxed">
                      <span className="text-[var(--muted)] mt-0.5 flex-shrink-0 font-mono text-[10px]">{i + 1}.</span>
                      <span>{def}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* ── Examples ── */}
            {d.examples.length > 0 && (
              <div className="border-t border-[var(--border)] pt-4">
                <p className="text-[11px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Sparkles size={11} /> 例句示范
                </p>
                <div className="space-y-2">
                  {d.examples.map((ex, i) => (
                    <div key={i} className="bg-[var(--surface-hover)] rounded-xl px-4 py-3 text-sm leading-relaxed border border-[var(--border)]/50 flex items-start gap-2 group">
                      <span className="flex-1">{ex}</span>
                      <button onClick={(e) => { e.stopPropagation(); pronounce(ex); }}
                        className="p-1.5 rounded-xl hover:bg-[var(--primary)]/10 text-[var(--muted)] hover:text-[var(--primary)] transition-all duration-200 flex-shrink-0 opacity-0 group-hover:opacity-100"
                        title="朗读例句">
                        <Volume2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Synonyms ── */}
            {d.synonyms.length > 0 && (
              <div className="border-t border-[var(--border)] pt-4">
                <p className="text-[11px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Network size={11} className="text-[var(--accent-green)]" /> 近义词 ({d.synonyms.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {d.synonyms.map(s => (
                    <span key={s} className="px-3 py-1.5 rounded-xl bg-[var(--accent-green)]/10 text-[var(--accent-green)] text-sm font-medium cursor-default hover:scale-105 transition-transform">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* ── Antonyms ── */}
            {d.antonyms.length > 0 && (
              <div className="border-t border-[var(--border)] pt-4">
                <p className="text-[11px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Network size={11} className="text-[var(--accent-red)]" /> 反义词 ({d.antonyms.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {d.antonyms.map(a => (
                    <span key={a} className="px-3 py-1.5 rounded-xl bg-[var(--accent-red)]/10 text-[var(--accent-red)] text-sm font-medium cursor-default hover:scale-105 transition-transform">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* ── Word family / derived forms ── */}
            {d.allMeanings.length > 1 && Array.from(grouped.keys()).length > 1 && (
              <div className="border-t border-[var(--border)] pt-4">
                <p className="text-[11px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1">
                  <BookOpen size={11} /> 词性派生
                </p>
                <div className="flex flex-wrap gap-2">
                  {Array.from(grouped.keys()).map(pos => (
                    <span key={pos} className="px-3 py-1.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs font-medium">
                      {pos}
                      <span className="text-[var(--muted)] ml-1">({grouped.get(pos)!.length}义)</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* ── Source ── */}
            <div className="border-t border-[var(--border)] pt-3 flex items-center gap-2 text-[10px] text-[var(--muted)]">
              <Globe size={10} />
              <span>数据来源: Dictionary API (Wiktionary, 免费) · 质量: {d.allMeanings.length}条释义, {d.examples.length}条例句, {d.synonyms.length}个近义词, {d.antonyms.length}个反义词</span>
            </div>
          </div>
        </div>
          );
        })()
      ) : (
      <>
      {/* ═══════ Mode tabs ═══════ */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {([
          { id: "flashcard" as const, label: "闪卡", icon: "🃏", desc: "翻转记忆" },
          { id: "spelling" as const, label: "拼写", icon: "✏️", desc: "听音拼写" },
          { id: "match" as const, label: "配对", icon: "🔗", desc: "词义匹配" },
          { id: "gapfill" as const, label: "填空", icon: "📝", desc: "语境回忆" },
          { id: "audiofirst" as const, label: "听辨", icon: "🎧", desc: "听力优先" },
          { id: "weak" as const, label: "强化", icon: "🎯", desc: "薄弱突破" },
          { id: "paragraph" as const, label: "段落", icon: "📖", desc: "语境学习" },
          { id: "pronounce" as const, label: "发音", icon: "🎤", desc: "录音对比" },
          { id: "collocation" as const, label: "搭配", icon: "🔤", desc: "词组搭配" },
        ]).map(m => (
          <button key={m.id} onClick={() => switchMode(m.id)}
            className={`flex-shrink-0 px-4 py-3 rounded-xl border text-left transition-all duration-200 ${
              mode === m.id ? "border-[var(--primary)]/40 bg-[var(--primary)]/10" : "border-[var(--border)] hover:border-[var(--primary)]/30 hover:bg-[var(--surface-hover)]"
            }`}>
            <div className="text-sm font-semibold">{m.icon} {m.label}</div>
            <div className="text-[10px] text-[var(--muted)]">{m.desc}</div>
          </button>
        ))}
      </div>

      {/* ═══════ Progress bar ═══════ */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-[var(--muted)] mb-2">
          <span className="flex items-center gap-2">
            {batchMode && (
              <button onClick={() => toggleSelect(word.id)}
                className={`p-0.5 rounded-xl ${selectedIds.has(word.id) ? "text-[var(--primary)]" : "text-[var(--muted)]"}`}>
                {selectedIds.has(word.id) ? <CheckSquare size={14} /> : <Square size={14} />}
              </button>
            )}
            词卡 {index + 1} / {processedWords.length}{searchQuery ? " (搜索结果)" : filterLevel !== "all" ? ` (${filterLevel})` : ""}
            {batchMode && selectedIds.size > 0 && <span className="text-[var(--primary)]">(已选 {selectedIds.size})</span>}
          </span>
          <span>{word.frequency ? `词频 #${word.frequency.toLocaleString()}` : ""}{word.ease ? ` · 易度 ${word.ease.toFixed(1)}` : ""}{word.interval ? ` · 间隔 ${word.interval}天` : ""}</span>
        </div>
        <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-500" style={{
            width: `${((index + 1) / processedWords.length) * 100}%`,
            background: "linear-gradient(90deg, #BE9F89, #d4b8a5)",
          }} />
        </div>
      </div>

      {/* ═══════ Word of the Day ═══════ */}
      {wordOfDay && (
        <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-[var(--primary)]/5 to-[var(--accent-purple)]/5 border border-[var(--primary)]/20 animate-fade-in group card-lift hover-glow">
          <div className="flex items-center gap-2 mb-1">
            <Calendar size={14} className="text-[var(--primary)]" />
            <span className="text-xs font-semibold text-[var(--primary)]">📅 每日一词</span>
            <span className="text-[10px] text-[var(--muted)]">{new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" })}</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-lg font-extrabold">{wordOfDay.word}</span>
            <span className="text-xs text-[var(--muted)]">{wordOfDay.phonetic}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]/30" />
            <span className="text-sm text-[var(--foreground)]">{wordOfDay.definition}</span>
          </div>
          {wordOfDay.example && (
            <p className="text-xs text-[var(--muted)] mt-1 italic">&ldquo;{wordOfDay.example}&rdquo;</p>
          )}
        </div>
      )}

      {/* ═══════ Batch operations toolbar ═══════ */}
      {batchMode && (
        <div className="mb-3 p-3 rounded-xl bg-[var(--surface)] border border-[var(--primary)]/30 animate-fade-in flex items-center gap-3 flex-wrap">
          <span className="text-xs font-semibold text-[var(--primary)]">已选 {selectedIds.size} 项</span>
          <button onClick={selectAll} className="text-[10px] px-2 py-1 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200">全选</button>
          <button onClick={deselectAll} className="text-[10px] px-2 py-1 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200">取消</button>
          <span className="text-[var(--border)]">|</span>
          <button onClick={batchMarkMastered} disabled={selectedIds.size === 0}
            className="text-[10px] px-2 py-1 rounded-xl bg-[var(--accent-green)]/10 text-[var(--accent-green)] border border-[var(--accent-green)]/30 hover:bg-[var(--accent-green)]/20 disabled:opacity-40 flex items-center gap-1">
            <CheckSquare size={11} /> 标记掌握</button>
          <button onClick={batchReset} disabled={selectedIds.size === 0}
            className="text-[10px] px-2 py-1 rounded-xl bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] border border-[var(--accent-blue)]/30 hover:bg-[var(--accent-blue)]/20 disabled:opacity-40 flex items-center gap-1">
            <RefreshCw size={11} /> 重置进度</button>
          <button onClick={batchDelete} disabled={selectedIds.size === 0}
            className="text-[10px] px-2 py-1 rounded-xl bg-[var(--accent-red)]/10 text-[var(--accent-red)] border border-[var(--accent-red)]/30 hover:bg-[var(--accent-red)]/20 disabled:opacity-40 flex items-center gap-1 ml-auto">
            <Trash2 size={11} /> 删除</button>
        </div>
      )}

      {/* ═══════ Keyboard shortcuts hint ═══════ */}
      <div className="mb-3 flex items-center gap-3 text-[10px] text-[var(--muted)] flex-wrap">
        <span>⌨ <kbd className="px-1 py-0.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)]">←→</kbd> 翻词</span>
        <span><kbd className="px-1 py-0.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)]">Space</kbd> 翻转/发音</span>
        <span><kbd className="px-1 py-0.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)]">1-4</kbd> 评分</span>
        <span><kbd className="px-1 py-0.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)]">/</kbd> 搜索</span>
        {mode === "audiofirst" && (
          <span className="ml-auto">语速:
            {[0.5, 0.75, 1.0, 1.25].map(s => (
              <button key={s} onClick={() => setAudioSpeed(s)}
                className={`ml-1 px-1.5 py-0.5 rounded-xl text-[9px] font-medium ${audioSpeed === s ? "bg-[var(--primary)] text-white" : "bg-[var(--surface-hover)] hover:bg-[var(--primary)]/20"}`}>{s}x</button>
            ))}
          </span>
        )}
      </div>

      {/* ═══════════════════════════════════════════
           FLASHCARD MODE
           ═══════════════════════════════════════════ */}
      {mode === "flashcard" && (
        <div className="flex flex-col items-center">
          {/* Card — CSS-only 3D flip (no inline transform conflicts) */}
          <div className="perspective w-full max-w-lg cursor-pointer mb-6" onClick={() => setFlipped(!flipped)}>
            <div
              className="preserve-3d relative w-full rounded-2xl border transition-transform duration-500 ease-in-out"
              style={{
                minHeight: "340px",
                borderColor: flipped ? "var(--primary)" : "var(--border)",
                background: flipped ? "linear-gradient(135deg, rgba(83,153,160,0.08), var(--surface))" : "var(--surface)",
                transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}
            >
              {/* Front */}
              <div className="backface-hidden absolute inset-0 p-10 flex flex-col items-center justify-center text-center">
                <div className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-widest mb-3">
                  {word.partOfSpeech} · 难度 {word.difficulty}/5{word.frequency ? ` · 词频 #${word.frequency}` : ""}
                </div>
                {word.imageUrl && <img src={word.imageUrl} alt="" className="w-24 h-24 object-cover rounded-xl mb-3 border border-[var(--border)]" />}
                <h2 className="text-4xl font-extrabold mb-3">{word.word}</h2>
                <p className="text-sm text-[var(--muted)]">{word.phonetic}</p>
                <button onClick={(e) => { e.stopPropagation(); pronounce(word.word); }}
                  className="mt-4 p-2 rounded-xl hover:bg-[var(--surface-hover)] text-[var(--primary)] transition-all duration-200" title="发音">
                  <Volume2 size={18} />
                </button>
                <p className="text-xs text-[var(--muted)] mt-4">点击翻转 · Space 快捷键</p>
              </div>
              {/* Back */}
              <div className="backface-hidden absolute inset-0 p-8 flex flex-col items-center justify-center text-center"
                style={{ transform: "rotateY(180deg)" }}>
                <div className="text-xs font-semibold text-[var(--muted)] mb-2">{word.word} <span className="text-[var(--primary)]">{word.phonetic}</span></div>
                <h3 className="text-xl font-bold mb-2">{word.definition}</h3>
                <div className="w-12 h-0.5 bg-[var(--primary)]/30 rounded-xl my-3" />
                <p className="text-sm text-[var(--muted)] italic max-w-sm leading-relaxed">
                  &ldquo;{word.example}&rdquo;
                  {word.example && (
                    <button onClick={(e) => { e.stopPropagation(); pronounce(word.example); }}
                      className="inline-flex items-center ml-1.5 p-1 rounded-xl hover:bg-[var(--primary)]/10 text-[var(--muted)] hover:text-[var(--primary)] transition-all duration-200 align-middle"
                      title="朗读例句">
                      <Volume2 size={12} />
                    </button>
                  )}
                </p>
                {word.synonyms && word.synonyms.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3 justify-center">
                    {word.synonyms.slice(0, 4).map((s, i) => (
                      <span key={i} className="text-[10px] px-1.5 py-0.5 rounded-xl bg-[var(--accent-green)]/10 text-[var(--accent-green)]">{s}</span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 mt-3">
                  <button onClick={(e) => { e.stopPropagation(); setShowNetwork(true); }}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border)] text-xs hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-1"><Network size={11} /> 关系</button>
                  <button onClick={(e) => { e.stopPropagation(); pronounce(word.word); }}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border)] text-xs hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-1"><Volume2 size={11} /> 发音</button>
                  <button onClick={(e) => { e.stopPropagation(); handleEnrichSingle(); }}
                    disabled={enrichingSingle}
                    className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1 transition-all duration-200 ${
                      enrichingSingle
                        ? "bg-[var(--accent-blue)]/10 border-[var(--accent-blue)]/30 text-[var(--accent-blue)]"
                        : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                    }`}>
                    {enrichingSingle ? <Loader2 size={11} className="animate-spin" /> : <Zap size={11} />}
                    {enrichingSingle ? "获取中" : "扩充"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Rating buttons */}
          {flipped && (
            <div className="flex flex-col items-center gap-3 animate-fade-in">
              <p className="text-xs text-[var(--muted)]">你记住了吗？(键盘 1-4)</p>
              <div className="flex gap-2">
                {[
                  { score: 0 as const, label: "忘了", key: "1", emoji: "😰", color: "var(--accent-red)" },
                  { score: 2 as const, label: "有印象", key: "2", emoji: "🤔", color: "var(--accent-blue)" },
                  { score: 4 as const, label: "记得", key: "3", emoji: "😊", color: "var(--primary)" },
                  { score: 5 as const, label: "熟练", key: "4", emoji: "🎯", color: "var(--accent-green)" },
                ].map(r => (
                  <button key={r.score} onClick={() => handleRate(r.score)}
                    className="flex flex-col items-center gap-1 px-5 py-3 rounded-xl border border-[var(--border)] hover:opacity-90 transition-all duration-200 text-sm"
                    style={{ borderColor: r.color + "40", background: r.color + "10" }}>
                    <span className="text-lg">{r.emoji}</span>
                    <span className="text-[10px] text-[var(--muted)]">
                      <kbd className="px-1 py-0.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-[9px] mr-1">{r.key}</kbd>
                      {r.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Nav */}
          <div className="flex items-center gap-4 mt-4">
            <button onClick={goPrev} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200"><ChevronLeft size={20} /></button>
            <button onClick={() => { setFlipped(false); setIndex(Math.floor(Math.random() * processedWords.length)); }}
              className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200"><RotateCw size={18} /></button>
            <button onClick={goNext} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200"><ChevronRight size={20} /></button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
           SPELLING MODE — progressive hints
           ═══════════════════════════════════════════ */}
      {mode === "spelling" && (() => {
        const hintText = (() => {
          if (hintLevel === 0) return "";
          const w = word.word;
          if (hintLevel === 1) return `首字母: ${w[0]}${w.length > 1 ? "..." : ""} (${w.length} 个字母)`;
          if (hintLevel === 2) return `${w[0]}${"_ ".repeat(w.length - 2).trim()}${w.length > 1 ? " " + w[w.length - 1] : ""}`;
          return word.word; // hintLevel 3 = show answer
        })();
        return (
          <div className="max-w-lg mx-auto text-center">
            <div className="group glass rounded-2xl p-8 mb-6 hover-glow">
              <button onClick={() => pronounce(word.word)} className="mx-auto mb-4 p-3 rounded-xl bg-[var(--primary)]/10 hover:bg-[var(--primary)]/20 transition-all duration-200">
                <Volume2 size={28} className="text-[var(--primary)]" />
              </button>
              <p className="text-sm text-[var(--muted)] mb-2">听发音，拼写单词</p>
              {word.example && (
                <p className="text-xs italic text-[var(--muted)] mb-4">&ldquo;{word.example.replace(new RegExp(word.word, "gi"), "_____")}&rdquo;</p>
              )}
              {hintText && (
                <p className="text-xs font-mono text-[var(--primary)] mb-3 bg-[var(--primary)]/5 rounded-xl px-3 py-1.5 inline-block">
                  <Lightbulb size={11} className="inline mr-1" />{hintText}
                </p>
              )}
              <input type="text" value={userInput} onChange={e => setUserInput(e.target.value)}
                placeholder="输入单词拼写..." autoFocus
                className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-center text-lg outline-none focus:border-[var(--primary)] transition-all duration-200"
                onKeyDown={e => {
                  if (e.key === "Enter" && userInput.trim()) {
                    const isCorrect = userInput.trim().toLowerCase() === word.word.toLowerCase();
                    if (isCorrect) { addToast("✓ 拼写正确！", "success"); handleRate(5); }
                    else { addToast(`答案: ${word.word}`, "error"); handleRate(1); }
                  }
                }} />
              {userInput && (
                <p className={`mt-3 text-sm font-medium ${userInput.trim().toLowerCase() === word.word.toLowerCase() ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}`}>
                  {userInput.trim().toLowerCase() === word.word.toLowerCase() ? "✓ 正确！" : `✗ 正确答案: ${word.word}`}
                </p>
              )}
            </div>
            <div className="flex justify-center gap-3 flex-wrap">
              <button onClick={() => setHintLevel(h => Math.min(h + 1, 3))}
                className="px-4 py-2 border border-[var(--border)] rounded-xl text-sm hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-1">
                <Lightbulb size={13} /> 提示 ({hintLevel}/3)
              </button>
              <button onClick={() => { addToast(`答案: ${word.word}`, "info"); }}
                className="px-4 py-2 border border-[var(--border)] rounded-xl text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">显示答案</button>
              <button onClick={goNext} className="px-4 py-2 rounded-xl text-sm text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>跳过</button>
            </div>
          </div>
        );
      })()}

      {/* ═══════════════════════════════════════════
           MATCH MODE — timer + scoring
           ═══════════════════════════════════════════ */}
      {mode === "match" && (
        <MatchGame
          words={processedWords.slice(0, 8)}
          addToast={addToast}
          onComplete={(time, mistakes) => {
            if (time < 30) addToast(`⚡ ${time}s 完成！仅有 ${mistakes} 次错误`, "success");
            else if (time < 60) addToast(`👍 ${time}s 完成，${mistakes} 次错误`, "info");
            else addToast(`完成！耗时 ${time}s`, "info");
          }}
        />
      )}

      {/* ═══════════════════════════════════════════
           GAP FILL MODE — distractor options from API
           ═══════════════════════════════════════════ */}
      {mode === "gapfill" && (() => {
        // Generate distractors: prefer synonyms from the word itself (API-enriched)
        const distractors = useMemo(() => {
          const defs = processedWords
            .filter(w => w.id !== word.id && w.definition)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3)
            .map(w => w.word);
          return [word.word, ...defs].sort(() => Math.random() - 0.5);
        }, [word, processedWords]);

        return (
          <div className="max-w-lg mx-auto text-center">
            <div className="group glass rounded-2xl p-8 mb-6 hover-glow">
              <p className="text-xs text-[var(--muted)] mb-4">根据上下文选择正确的单词填入空白处</p>
              <p className="text-base leading-relaxed mb-6 font-medium">
                {word.example.replace(new RegExp(word.word, "gi"), "________")}
              </p>
              <p className="text-xs text-[var(--muted)] mb-4">
                提示：<span className="text-[var(--primary)]">{word.partOfSpeech} · {word.definition}</span>
              </p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {distractors.map((opt, i) => (
                  <button key={i} onClick={() => {
                    if (opt === word.word) { addToast("✓ 正确！", "success"); handleRate(4); }
                    else { addToast(`正确答案: ${word.word}`, "error"); handleRate(1); }
                  }}
                    className="p-3 rounded-xl border border-[var(--border)] text-sm hover:border-[var(--primary)]/30 transition-all duration-200">
                    {opt}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={goNext} className="px-6 py-2.5 rounded-xl text-sm text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>下一词</button>
          </div>
        );
      })()}

      {/* ═══════════════════════════════════════════
           AUDIO FIRST MODE — variable speed
           ═══════════════════════════════════════════ */}
      {mode === "audiofirst" && (
        <AudioFirstGame
          word={word}
          allWords={processedWords}
          onCorrect={() => handleRate(4)}
          onWrong={() => handleRate(1)}
          addToast={addToast}
          pronounce={pronounce}
          goNext={goNext}
          audioSpeed={audioSpeed}
        />
      )}

      {/* ═══════════════════════════════════════════
           WEAK MODE — consecutive-correct tracking
           ═══════════════════════════════════════════ */}
      {mode === "weak" && (
        <div className="flex flex-col items-center">
          <div className="mb-4 p-4 rounded-xl bg-[var(--accent-red)]/5 border border-[var(--accent-red)]/20 text-center max-w-lg">
            <p className="text-sm font-semibold text-[var(--accent-red)]">🎯 薄弱词强化模式</p>
            <p className="text-xs text-[var(--muted)] mt-1">
              易度 &lt; 2.0 的单词 · 共 {processedWords.length} 个 · 连续 {WEAK_REQUIRED} 次正确则移出薄弱区
              {weakConsecutive > 0 && <span className="text-[var(--accent-green)]"> · 当前连胜: {weakConsecutive}/{WEAK_REQUIRED}</span>}
            </p>
          </div>

          {/* Card (same flip structure as flashcard) */}
          <div className="perspective w-full max-w-lg cursor-pointer mb-6" onClick={() => setFlipped(!flipped)}>
            <div
              className="preserve-3d relative w-full rounded-2xl border transition-transform duration-500 ease-in-out"
              style={{
                minHeight: "300px",
                borderColor: flipped ? "var(--accent-red)" : "var(--border)",
                background: flipped ? "linear-gradient(135deg, rgba(220,38,38,0.08), var(--surface))" : "var(--surface)",
                transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
              }}>
              <div className="backface-hidden absolute inset-0 p-10 flex flex-col items-center justify-center text-center">
                <div className="text-xs text-[var(--muted)] mb-2">易度: {word.ease.toFixed(1)} · 间隔: {word.interval}天 · 连胜: {weakConsecutive}/{WEAK_REQUIRED}</div>
                <h2 className="text-3xl font-extrabold mb-2">{word.word}</h2>
                <p className="text-sm text-[var(--muted)]">{word.phonetic}</p>
                <button onClick={(e) => { e.stopPropagation(); pronounce(word.word); }}
                  className="mt-3 p-2 rounded-xl hover:bg-[var(--surface-hover)] text-[var(--primary)] transition-all duration-200"><Volume2 size={16} /></button>
              </div>
              <div className="backface-hidden absolute inset-0 p-8 flex flex-col items-center justify-center text-center"
                style={{ transform: "rotateY(180deg)" }}>
                <h3 className="text-xl font-bold mb-2">{word.definition}</h3>
                <p className="text-sm text-[var(--muted)] italic max-w-sm leading-relaxed">
                  {word.example}
                  {word.example && (
                    <button onClick={(e) => { e.stopPropagation(); pronounce(word.example); }}
                      className="inline-flex items-center ml-1.5 p-1 rounded-xl hover:bg-[var(--primary)]/10 text-[var(--muted)] hover:text-[var(--primary)] transition-all duration-200 align-middle"
                      title="朗读例句">
                      <Volume2 size={12} />
                    </button>
                  )}
                </p>
              </div>
            </div>
          </div>

          {flipped && (
            <div className="flex gap-2 animate-fade-in">
              {[
                { score: 0 as const, label: "还是忘了", emoji: "😰" },
                { score: 2 as const, label: "模糊", emoji: "🤔" },
                { score: 5 as const, label: "记住了！", emoji: "🎯" },
              ].map(r => (
                <button key={r.score} onClick={() => handleRate(r.score)}
                  className="flex flex-col items-center gap-1 px-5 py-3 rounded-xl border border-[var(--border)] hover:border-[var(--primary)]/40 transition-all duration-200">
                  <span className="text-lg">{r.emoji}</span>
                  <span className="text-xs">{r.label}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-4 mt-4">
            <button onClick={goPrev} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200"><ChevronLeft size={20} /></button>
            <button onClick={goNext} className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200"><ChevronRight size={20} /></button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
           PARAGRAPH LEARNING — context-based
           ═══════════════════════════════════════════ */}
      {mode === "paragraph" && (
        <div className="max-w-2xl mx-auto" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          <div className="group glass rounded-2xl p-8 mb-6 hover-glow">
            <p className="text-xs text-[var(--muted)] mb-4 flex items-center gap-2">
              <BookText size={14} className="text-[var(--primary)]" />
              语境段落学习 — 在真实上下文中理解「{word.word}」
            </p>
            <div className="group bg-[var(--surface-hover)] rounded-xl p-6 mb-4 text-sm leading-relaxed">
              <ParagraphBuilder word={word} allWords={processedWords.slice(0, 12)} />
            </div>
            <p className="text-xs text-[var(--muted)] mb-2">文中高亮词含义：</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {processedWords.slice(0, 6).map((w, i) => (
                <span key={i} className={`px-2 py-1 rounded-xl text-[11px] font-medium ${w.id === word.id ? "bg-[var(--primary)]/20 text-[var(--primary)] ring-1 ring-[var(--primary)]/30" : "bg-[var(--surface)] text-[var(--muted)]"}`}>
                  {w.word} — {w.definition.slice(0, 15)}{w.definition.length > 15 ? "..." : ""}
                </span>
              ))}
            </div>
          </div>
          <div className="flex justify-center gap-3">
            <button onClick={goPrev} className="px-4 py-2 border border-[var(--border)] rounded-xl text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">上一词</button>
            <button onClick={goNext} className="px-4 py-2 rounded-xl text-sm text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>下一词</button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
           PRONUNCIATION MODE (inline)
           ═══════════════════════════════════════════ */}
      {mode === "pronounce" && (
        <div className="mb-4">
          <PronunciationCompare word={word} onClose={() => {}} />
        </div>
      )}

      {/* ═══════════════════════════════════════════
           COLLOCATION MODE
           ═══════════════════════════════════════════ */}
      {mode === "collocation" && (
        <CollocationGame
          addToast={addToast}
          pronounce={pronounce}
          goNext={goNext}
        />
      )}
      </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════
// PARAGRAPH BUILDER — generates context paragraph
// ═══════════════════════════════════════════════
function ParagraphBuilder({ word, allWords }: { word: import("@/lib/store").VocabWord; allWords: import("@/lib/store").VocabWord[] }) {
  const paragraph = useMemo(() => {
    const targetWord = word.word;
    const otherWords = allWords.filter(w => w.id !== word.id && w.example).slice(0, 5);
    const sentences: string[] = [];

    // Sentence 1: introduce the target word
    if (word.example) {
      sentences.push(word.example);
    } else {
      sentences.push(`The concept of "${targetWord}" is widely discussed in many contexts.`);
    }

    // Sentence 2-4: weave in other words from the list
    for (const w of otherWords.slice(0, 3)) {
      if (w.example) {
        const modified = w.example.replace(new RegExp(w.word, "gi"), `<b class="text-[var(--primary)]">${w.word}</b>`);
        sentences.push(modified);
      }
    }

    // Closing sentence
    sentences.push(`Understanding <b class="text-[var(--primary)]">${targetWord}</b> in context helps build stronger vocabulary connections.`);

    return sentences.join(" ");
  }, [word, allWords]);

  return <p dangerouslySetInnerHTML={{ __html: paragraph }} className="leading-relaxed" />;
}

// ═══════════════════════════════════════════════
// MATCH GAME — enhanced with timer + scoring
// ═══════════════════════════════════════════════
function MatchGame({
  words, addToast, onComplete,
}: {
  words: import("@/lib/store").VocabWord[];
  addToast: (m: string, t: "success" | "error" | "info") => void;
  onComplete: (time: number, mistakes: number) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const shuffledRef = useRef<{ left: Array<{ id: string; text: string; group: string }>; right: Array<{ id: string; text: string; group: string }> } | null>(null);

  // Timer
  useEffect(() => {
    if (done) return;
    const iv = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [startTime, done]);

  const items = useMemo(() => {
    if (shuffledRef.current) return shuffledRef.current;
    const w = words.slice(0, 8);
    const left = w.map(w => ({ id: `w-${w.id}`, text: w.word, group: String(w.id) }));
    const right = w.map(w => ({ id: `d-${w.id}`, text: w.definition, group: String(w.id) }));
    const shuffle = <T,>(arr: T[]): T[] => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const result = { left: shuffle(left), right: shuffle(right) };
    shuffledRef.current = result;
    return result;
  }, [words]);

  // On full match
  useEffect(() => {
    if (matched.size === items.left.length && items.left.length > 0) {
      setDone(true);
      onComplete(elapsed, mistakes);
      setTimeout(() => { shuffledRef.current = null; setMatched(new Set()); setSelected(null); setMistakes(0); }, 2500);
    }
  }, [matched.size, items.left.length]);

  const handleClick = (id: string, group: string) => {
    if (matched.has(group)) return;
    if (!selected) { setSelected(id); return; }
    const sGrp = selected.slice(2);
    const cGrp = id.slice(2);
    if (selected[0] === id[0]) { setSelected(id); return; }
    if (sGrp === cGrp) {
      setMatched(prev => new Set([...prev, sGrp]));
      addToast("配对正确！🎉", "success");
    } else {
      setMistakes(m => m + 1);
      addToast("再试一次", "error");
    }
    setSelected(null);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-[var(--muted)]">点击左词 → 右义配对 · {matched.size}/{items.left.length}</p>
        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span className="flex items-center gap-1"><Timer size={12} /> {elapsed}s</span>
          {mistakes > 0 && <span className="flex items-center gap-1 text-[var(--accent-red)]"><AlertTriangle size={12} /> {mistakes} 错</span>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-2">{items.left.map(item => (
          <button key={item.id} onClick={() => handleClick(item.id, item.group)}
            className={`w-full p-3 rounded-xl text-sm font-medium transition-all duration-200 ${matched.has(item.group) ? "bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/30 text-[var(--accent-green)]" : selected === item.id ? "bg-[var(--primary)]/10 border border-[var(--primary)]/40" : "bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--primary)]/30"}`}>
            {item.text}</button>
        ))}</div>
        <div className="space-y-2">{items.right.map(item => (
          <button key={item.id} onClick={() => handleClick(item.id, item.group)}
            className={`w-full p-3 rounded-xl text-sm transition-all duration-200 ${matched.has(item.group) ? "bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/30 text-[var(--accent-green)]" : selected === item.id ? "bg-[var(--primary)]/10 border border-[var(--primary)]/40" : "bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--primary)]/30"}`}>
            {item.text}</button>
        ))}</div>
      </div>
      {done && (
        <div className="text-center mt-6 animate-fade-in">
          <p className="text-lg font-bold text-[var(--accent-green)]">🎉 全部配对！</p>
          <p className="text-xs text-[var(--muted)] mt-1">{elapsed}s · {mistakes} 次错误</p>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════
// AUDIO FIRST GAME — variable speed
// ═══════════════════════════════════════════════
function AudioFirstGame({
  word, allWords, onCorrect, onWrong, addToast, pronounce, goNext, audioSpeed,
}: {
  word: import("@/lib/store").VocabWord;
  allWords: import("@/lib/store").VocabWord[];
  onCorrect: () => void;
  onWrong: () => void;
  addToast: (m: string, t: "success" | "error" | "info") => void;
  pronounce: (text: string) => void;
  goNext: () => void;
  audioSpeed: number;
}) {
  const [playCount, setPlayCount] = useState(0);
  const options = useMemo(() => {
    const correct = word.definition;
    const others = allWords.filter(w => w.id !== word.id)
      .sort(() => Math.random() - 0.5).slice(0, 3).map(w => w.definition);
    return [correct, ...others].sort(() => Math.random() - 0.5);
  }, [word, allWords]);

  return (
    <div className="max-w-lg mx-auto text-center">
      <div className="group glass rounded-2xl p-8 mb-6 hover-glow">
        <p className="text-xs text-[var(--muted)] mb-4">只听发音，选择正确释义（训练听力词汇）</p>
        <button onClick={() => { pronounce(word.word); setPlayCount(c => c + 1); }}
          className="mx-auto mb-4 p-4 rounded-2xl bg-[var(--accent-purple)]/10 hover:bg-[var(--accent-purple)]/20 transition-all duration-200">
          <Volume2 size={36} className="text-[var(--accent-purple)]" />
        </button>
        <p className="text-xs text-[var(--muted)] mb-2">
          已播放 {playCount} 次 · 语速 {audioSpeed}x
        </p>
        <div className="grid grid-cols-2 gap-2">
          {options.map((def, i) => (
            <button key={i} onClick={() => {
              if (def === word.definition) { addToast("✓ 正确！", "success"); onCorrect(); }
              else { addToast(`正确答案: ${word.definition}`, "error"); onWrong(); }
            }}
              className="p-4 rounded-xl border border-[var(--border)] text-sm hover:border-[var(--primary)]/30 transition-all duration-200 text-left">
              {def}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-center gap-3">
        <button onClick={() => { pronounce(word.word); setPlayCount(c => c + 1); }}
          className="px-4 py-2 border border-[var(--border)] rounded-xl text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">重播 ({playCount})</button>
        <button onClick={goNext} className="shine-hover hover:scale-105 active:scale-95 px-4 py-2 rounded-xl text-sm text-white transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>下一词</button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════
// COLLOCATION GAME — common English collocation training
// ═══════════════════════════════════════════════
const COLLOCATIONS = [
  { phrase: "make a decision", blank: "make", hint: "做出决定", type: "verb-noun" as const },
  { phrase: "do homework", blank: "do", hint: "做作业", type: "verb-noun" as const },
  { phrase: "take a break", blank: "take", hint: "休息一下", type: "verb-noun" as const },
  { phrase: "have a party", blank: "have", hint: "举办聚会", type: "verb-noun" as const },
  { phrase: "pay attention", blank: "pay", hint: "注意", type: "verb-noun" as const },
  { phrase: "catch a cold", blank: "catch", hint: "感冒", type: "verb-noun" as const },
  { phrase: "keep a promise", blank: "keep", hint: "遵守承诺", type: "verb-noun" as const },
  { phrase: "break a record", blank: "break", hint: "打破纪录", type: "verb-noun" as const },
  { phrase: "tell a story", blank: "tell", hint: "讲故事", type: "verb-noun" as const },
  { phrase: "give advice", blank: "give", hint: "给建议", type: "verb-noun" as const },
  { phrase: "make progress", blank: "make", hint: "取得进展", type: "verb-noun" as const },
  { phrase: "take responsibility", blank: "take", hint: "承担责任", type: "verb-noun" as const },
  { phrase: "do research", blank: "do", hint: "做研究", type: "verb-noun" as const },
  { phrase: "have an opportunity", blank: "have", hint: "有机会", type: "verb-noun" as const },
  { phrase: "commit a crime", blank: "commit", hint: "犯罪", type: "verb-noun" as const },
  { phrase: "heavy rain", blank: "heavy", hint: "大雨", type: "adj-noun" as const },
  { phrase: "strong coffee", blank: "strong", hint: "浓咖啡", type: "adj-noun" as const },
  { phrase: "fast food", blank: "fast", hint: "快餐", type: "adj-noun" as const },
  { phrase: "high quality", blank: "high", hint: "高质量", type: "adj-noun" as const },
  { phrase: "deep sleep", blank: "deep", hint: "深度睡眠", type: "adj-noun" as const },
  { phrase: "bitter experience", blank: "bitter", hint: "惨痛经历", type: "adj-noun" as const },
  { phrase: "bright future", blank: "bright", hint: "光明未来", type: "adj-noun" as const },
  { phrase: "close friend", blank: "close", hint: "亲密朋友", type: "adj-noun" as const },
  { phrase: "narrow escape", blank: "narrow", hint: "死里逃生", type: "adj-noun" as const },
  { phrase: "depend on", blank: "on", hint: "依赖于", type: "verb-prep" as const },
  { phrase: "believe in", blank: "in", hint: "相信", type: "verb-prep" as const },
  { phrase: "listen to", blank: "to", hint: "听", type: "verb-prep" as const },
  { phrase: "look for", blank: "for", hint: "寻找", type: "verb-prep" as const },
  { phrase: "wait for", blank: "for", hint: "等待", type: "verb-prep" as const },
  { phrase: "apply for", blank: "for", hint: "申请", type: "verb-prep" as const },
  { phrase: "care about", blank: "about", hint: "关心", type: "verb-prep" as const },
  { phrase: "think about", blank: "about", hint: "思考", type: "verb-prep" as const },
  { phrase: "agree with", blank: "with", hint: "同意", type: "verb-prep" as const },
  { phrase: "argue with", blank: "with", hint: "争论", type: "verb-prep" as const },
  { phrase: "apologize for", blank: "for", hint: "为...道歉", type: "verb-prep" as const },
  { phrase: "consist of", blank: "of", hint: "由...组成", type: "verb-prep" as const },
  { phrase: "insist on", blank: "on", hint: "坚持", type: "verb-prep" as const },
  { phrase: "succeed in", blank: "in", hint: "成功", type: "verb-prep" as const },
  { phrase: "prevent from", blank: "from", hint: "阻止", type: "verb-prep" as const },
  { phrase: "highly recommended", blank: "highly", hint: "强烈推荐", type: "adv-adj" as const },
  { phrase: "deeply concerned", blank: "deeply", hint: "深切关注", type: "adv-adj" as const },
  { phrase: "bitterly disappointed", blank: "bitterly", hint: "极度失望", type: "adv-adj" as const },
  { phrase: "fully aware", blank: "fully", hint: "完全清楚", type: "adv-adj" as const },
  { phrase: "widely accepted", blank: "widely", hint: "广泛接受", type: "adv-adj" as const },
];

function CollocationGame({
  addToast, pronounce, goNext,
}: {
  addToast: (m: string, t: "success" | "error" | "info") => void;
  pronounce: (text: string) => void;
  goNext: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [typeFilter, setTypeFilter] = useState<"all" | "verb-noun" | "adj-noun" | "verb-prep" | "adv-adj">("all");

  const filtered = useMemo(() => {
    if (typeFilter === "all") return COLLOCATIONS;
    return COLLOCATIONS.filter(c => c.type === typeFilter);
  }, [typeFilter]);

  const item = filtered[idx % filtered.length];
  const phraseParts = item.phrase.split(new RegExp(`(${item.blank})`, "gi"));

  const handleSubmit = () => {
    setSubmitted(true);
    setTotal(t => t + 1);
    const userAnswer = input.trim().toLowerCase();
    const correctAnswer = item.blank.toLowerCase();
    if (userAnswer === correctAnswer) {
      setScore(s => s + 1);
      addToast("✓ 搭配正确！", "success");
    } else {
      addToast(`正确答案: ${item.blank}`, "error");
    }
  };

  const next = () => {
    setIdx(i => i + 1);
    setInput("");
    setSubmitted(false);
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="group glass rounded-2xl p-8 mb-6 hover-glow">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-[var(--muted)] flex items-center gap-2">
            <BookText size={14} className="text-[var(--primary)]" />
            词组搭配训练 — 填入正确的搭配词
          </p>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <span className="text-[var(--accent-green)]">✓ {score}</span>
            <span>/</span>
            <span>{total}</span>
          </div>
        </div>

        <div className="flex gap-1.5 mb-5 flex-wrap">
          {([
            { key: "all" as const, label: "全部" },
            { key: "verb-noun" as const, label: "动词+名词" },
            { key: "adj-noun" as const, label: "形容词+名词" },
            { key: "verb-prep" as const, label: "动词+介词" },
            { key: "adv-adj" as const, label: "副词+形容词" },
          ]).map(f => (
            <button key={f.key} onClick={() => { setTypeFilter(f.key); setIdx(0); setSubmitted(false); setInput(""); }}
              className={`px-2 py-1 rounded-xl text-[10px] font-medium transition-all duration-200 ${
                typeFilter === f.key ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              }`}>{f.label}</button>
          ))}
        </div>

        <div className="text-center mb-6">
          <p className="text-xs text-[var(--muted)] mb-2">提示: {item.hint}</p>
          <p className="text-2xl font-extrabold mb-3">
            {phraseParts.map((part, i) =>
              part.toLowerCase() === item.blank.toLowerCase() ? (
                <span key={i} className="inline-block min-w-[80px] border-b-2 border-dashed border-[var(--primary)] mx-1 pb-1">
                  {submitted ? (
                    <span className={input.trim().toLowerCase() === item.blank.toLowerCase() ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}>
                      {input || "_____"}
                    </span>
                  ) : (
                    <span className="text-[var(--muted)]">{input || "_____"}</span>
                  )}
                </span>
              ) : (
                <span key={i}>{part}</span>
              )
            )}
          </p>
          {!submitted ? (
            <div className="flex gap-2 justify-center">
              <input type="text" value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && input.trim()) handleSubmit(); }}
                placeholder="填入搭配词..."
                className="bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm text-center outline-none focus:border-[var(--primary)] w-48 transition-all duration-200"
                autoFocus />
              <button onClick={() => { pronounce(item.phrase); }}
                className="p-2.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200">
                <Volume2 size={16} className="text-[var(--primary)]" />
              </button>
            </div>
          ) : (
            <div className={`p-4 rounded-xl text-sm font-medium ${
              input.trim().toLowerCase() === item.blank.toLowerCase()
                ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)]"
                : "bg-[var(--accent-red)]/10 text-[var(--accent-red)]"
            }`}>
              {input.trim().toLowerCase() === item.blank.toLowerCase()
                ? <>✓ 正确！完整搭配: <b>{item.phrase}</b></>
                : <>✗ 正确答案: <b>{item.blank}</b> → <b>{item.phrase}</b></>
              }
            </div>
          )}
        </div>

        <p className="text-[10px] text-[var(--muted)] text-center">
          {item.type === "verb-noun" ? "动词+名词搭配" :
           item.type === "adj-noun" ? "形容词+名词搭配" :
           item.type === "verb-prep" ? "动词+介词搭配" : "副词+形容词搭配"}
        </p>
      </div>

      <div className="flex justify-center gap-3">
        {!submitted ? (
          <button onClick={handleSubmit} disabled={!input.trim()}
            className="shine-hover hover:scale-105 active:scale-95 px-6 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-all duration-200"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>检查答案</button>
        ) : (
          <button onClick={next}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white hover:scale-105 active:scale-95 flex items-center gap-2 transition-all duration-200"
            style={{ background: "var(--accent-green)" }}>
            <ArrowRight size={14} /> 下一题
          </button>
        )}
        <button onClick={goNext} className="px-4 py-2 border border-[var(--border)] rounded-xl text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">跳过</button>
      </div>
    </div>
  );
}
