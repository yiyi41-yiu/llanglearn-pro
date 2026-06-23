"use client";
import { useState, useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { Search, Languages, Sparkles, Bookmark, X, Loader2, BookOpen, Volume2, Plus, Check } from "lucide-react";
import { fetchWordData, type EnrichedWordData } from "@/lib/dictionary-api";

interface PopupResult {
  type?: "word" | "phrase";
  definition?: string;
  phonetic?: string;
  translation?: string;
  grammarAnalysis?: string;
  wordFamily?: string;
  imageUrl?: string;
}

export default function SmartPopup({
  x, y, text, onClose,
  sourceLang = "en",
  targetLang = "zh",
}: {
  x: number; y: number; text: string; onClose: () => void;
  sourceLang?: string; targetLang?: string;
}) {
  const { addToast, vocabWords, addWords, libreTranslateUrl, libreTranslateApiKey } = useStore();
  const [loading, setLoading] = useState<"" | "define" | "translate" | "grammar" | "derive" | "image">("");
  const [result, setResult] = useState<PopupResult | null>(null);
  const [autoFetched, setAutoFetched] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  const isSingleWord = text.split(/\s+/).filter(Boolean).length === 1;
  const cleanWord = text.trim().replace(/[.,!?;:'"]/g, "");

  const vocabEntry = vocabWords.find(w => w.word.toLowerCase() === cleanWord.toLowerCase());
  const vocabStatus = vocabEntry
    ? (vocabEntry.ease >= 3.0 && vocabEntry.interval >= 21 ? "mastered" : "learning")
    : "unknown";
  const statusColor = vocabStatus === "mastered" ? "var(--accent-green)" : vocabStatus === "learning" ? "var(--primary)" : "var(--accent-red)";
  const statusLabel = vocabStatus === "mastered" ? "已掌握" : vocabStatus === "learning" ? "学习中" : "生词";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as HTMLElement)) onClose();
    };
    const timer = setTimeout(() => document.addEventListener("mousedown", handler), 100);
    return () => { clearTimeout(timer); document.removeEventListener("mousedown", handler); };
  }, [onClose]);

  // ── Auto-lookup: definition (free Dictionary API) + image (Unsplash) ──
  useEffect(() => {
    if (!isSingleWord || autoFetched) return;
    setAutoFetched(true);
    lookupDefinition();
    fetchImage();
  }, []);

  const fetchImage = async () => {
    setLoading("image");
    try {
      const resp = await fetch(
        `https://api.unsplash.com/photos/random?query=${encodeURIComponent(cleanWord)}&orientation=squarish&w=200&h=200`,
        { headers: { "Accept-Version": "v1" }, signal: AbortSignal.timeout(5000) }
      );
      if (resp.ok) {
        const data = await resp.json();
        if (data?.urls?.thumb) setResult(prev => ({ ...prev, imageUrl: data.urls.thumb }));
      }
    } catch { /* optional */ }
    setLoading("");
  };

  // ── Definition: free Dictionary API (Wiktionary) ──
  const lookupDefinition = async () => {
    setLoading("define");
    try {
      const data: EnrichedWordData | null = await fetchWordData(cleanWord);
      if (data) {
        const parts: string[] = [];
        if (data.phonetic) parts.push(data.phonetic);
        if (data.partOfSpeech) parts.push(data.partOfSpeech);
        // Show up to 3 definitions
        const defs = data.allMeanings.slice(0, 3).map((m, i) => `${i + 1}. [${m.pos}] ${m.def}`);
        parts.push(defs.join("\n"));
        if (data.examples[0]) parts.push(`📝 ${data.examples[0]}`);
        setResult(prev => ({ ...prev, type: "word", definition: parts.join("\n"), phonetic: data.phonetic }));
      } else {
        // Fallback: try LLM (user's configured API) if dictionary returns nothing
        const llm = useStore.getState().getActiveLLM();
        if (llm.enabled && llm.apiKey) {
          try {
            const reply = await callLLM(
              "You are a dictionary. Return: IPA phonetic, part of speech, Chinese definition, one example. Under 150 chars.",
              `Define: "${cleanWord}"`
            );
            setResult(prev => ({ ...prev, type: "word", definition: reply }));
          } catch { setResult(prev => ({ ...prev, type: "word", definition: "LLM 查询失败" })); }
        } else {
          setResult(prev => ({ ...prev, type: "word", definition: "未找到释义，请在设置中配置 LLM API 或翻译引擎" }));
        }
      }
    } catch {
      setResult(prev => ({ ...prev, type: "word", definition: "查询失败" }));
    }
    setLoading("");
  };

  // ── LLM helper — uses the user's configured translation API ──
  const callLLM = async (systemPrompt: string, userPrompt: string): Promise<string> => {
    const llm = useStore.getState().getActiveLLM();
    if (!llm.enabled || !llm.apiKey) throw new Error("LLM not configured");
    const url = llm.baseUrl.replace(/\/$/, "") + "/chat/completions";
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${llm.apiKey}` },
      body: JSON.stringify({ model: llm.model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }], temperature: 0.3, max_tokens: 500 }),
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) throw new Error(`API error: ${resp.status}`);
    const data = await resp.json();
    return data.choices?.[0]?.message?.content || "";
  };

  // ── Translation: LibreTranslate (free), LLM fallback ──
  const handleTranslate = async () => {
    setLoading("translate");
    try {
      const resp = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(), sourceLang, targetLang,
          serverUrl: libreTranslateUrl, apiKey: libreTranslateApiKey,
          config: useStore.getState().getActiveLLM(),
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setResult(prev => ({ ...prev, translation: data.translation }));
      } else {
        const err = await resp.json().catch(() => ({ error: "翻译服务不可用" }));
        setResult(prev => ({ ...prev, translation: err.error || "翻译失败" }));
      }
    } catch { setResult(prev => ({ ...prev, translation: "网络错误" })); }
    setLoading("");
  };

  // ── Grammar: use /api/grammar or rule-based fallback ──
  const handleGrammar = async () => {
    setLoading("grammar");
    try {
      // Try project's grammar API first
      const resp = await fetch("/api/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: `Analyze the grammar of this sentence in Chinese: "${text.trim()}". Identify: sentence type, main clause structure, tense, voice, any subordinate clauses. Keep under 200 characters.`,
          grammarPoint: "句子分析",
          userLevel: "B2",
          config: useStore.getState().getActiveLLM(),
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.reply && !data.error) {
          setResult(prev => ({ ...prev, grammarAnalysis: data.reply }));
          setLoading(""); return;
        }
      }
      // Fallback: basic heuristic analysis
      const txt = text.trim();
      const parts: string[] = [];
      if (txt.includes("?")) parts.push("句型: 疑问句");
      else if (txt.includes("!")) parts.push("句型: 感叹句");
      else parts.push("句型: 陈述句");
      if (/\b(am|is|are|was|were)\s+\w+ing\b/i.test(txt)) parts.push("时态: 进行时");
      else if (/\b(have|has|had)\s+\w+ed\b/i.test(txt)) parts.push("时态: 完成时");
      else if (/\bwill\b/i.test(txt)) parts.push("时态: 将来时");
      else if (/\b(was|were|went|did|had|made|took|came|saw|said|got)\b/i.test(txt)) parts.push("时态: 过去时");
      else parts.push("时态: 一般现在时");
      if (/\b(by\s+\w+\s|is\s+\w+ed|was\s+\w+ed|are\s+\w+ed|were\s+\w+ed)\b/i.test(txt)) parts.push("语态: 被动");
      else parts.push("语态: 主动");
      if (/\b(who|which|that|where|when|whose)\b/i.test(txt)) parts.push("从句: 含关系从句");
      if (/\b(because|although|if|when|while|since|unless)\b/i.test(txt)) parts.push("从句: 含状语从句");
      setResult(prev => ({ ...prev, grammarAnalysis: parts.join(" · ") }));
    } catch {
      setResult(prev => ({ ...prev, grammarAnalysis: "分析失败" }));
    }
    setLoading("");
  };

  // ── Word family: Dictionary API (free) ──
  const handleDerive = async () => {
    setLoading("derive");
    try {
      const data: EnrichedWordData | null = await fetchWordData(cleanWord);
      if (data) {
        const parts: string[] = [];
        // Multiple POS forms are like derived words
        const posSet = new Set(data.allMeanings.map(m => m.pos));
        if (posSet.size > 1) {
          parts.push(`词性: ${[...posSet].join(" / ")}`);
        }
        if (data.synonyms.length > 0) {
          parts.push(`近义词: ${data.synonyms.slice(0, 4).join(", ")}`);
        }
        if (data.antonyms.length > 0) {
          parts.push(`反义词: ${data.antonyms.slice(0, 3).join(", ")}`);
        }
        if (parts.length > 0) {
          setResult(prev => ({ ...prev, wordFamily: parts.join("\n") }));
        } else {
          // Heuristic suffix-based analysis
          const w = cleanWord.toLowerCase();
          const heuristic: string[] = [];
          if (w.endsWith("tion") || w.endsWith("sion")) heuristic.push(`名词后缀 -tion · 动词: ${w.slice(0, -4)}e`);
          if (w.endsWith("ly")) heuristic.push(`副词后缀 -ly · 形容词: ${w.slice(0, -2)}`);
          if (w.endsWith("ness")) heuristic.push(`名词后缀 -ness · 形容词: ${w.slice(0, -4)}`);
          if (w.endsWith("able") || w.endsWith("ible")) heuristic.push(`形容词后缀 -able · 动词: ${w.slice(0, -4)}`);
          if (w.endsWith("ment")) heuristic.push(`名词后缀 -ment · 动词: ${w.slice(0, -4)}`);
          if (w.startsWith("un")) heuristic.push(`否定前缀 un- · 反义: ${w.slice(2)}`);
          if (w.startsWith("re")) heuristic.push(`重复前缀 re- · 再${w.slice(2)}`);
          setResult(prev => ({ ...prev, wordFamily: heuristic.length > 0 ? heuristic.join("\n") : "无派生数据" }));
        }
      }
    } catch {
      setResult(prev => ({ ...prev, wordFamily: "查询失败" }));
    }
    setLoading("");
  };

  const addToVocab = () => {
    if (vocabEntry) {
      addToast(`"${cleanWord}" 已在词库中`, "info");
    } else {
      addWords([{ word: cleanWord, phonetic: result?.phonetic || "", partOfSpeech: "", definition: result?.definition || "", example: "", difficulty: 2 }]);
      addToast(`"${cleanWord}" 已加入生词本 ✓`, "success");
    }
    onClose();
  };

  const pronounce = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cleanWord);
    u.lang = "en-US"; u.rate = 0.8;
    window.speechSynthesis.speak(u);
  };

  const adjustedX = Math.min(x, window.innerWidth - 360);
  const adjustedY = Math.min(y, window.innerHeight - 480);

  return (
    <div ref={popupRef}
      className="fixed z-50 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl w-[340px] max-h-[480px] overflow-hidden animate-fade-in"
      style={{ left: adjustedX, top: Math.max(8, adjustedY) }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: statusColor }} />
          <p className="text-xs text-[var(--muted)] truncate font-mono">
            &ldquo;{text.slice(0, 40)}{text.length > 40 ? "..." : ""}&rdquo;
          </p>
          <span className="text-[10px] text-[var(--muted)] flex-shrink-0">{statusLabel}</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={pronounce} className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--primary)]" title="发音">
            <Volume2 size={13} /></button>
          <button onClick={onClose} className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--muted)]"><X size={14} /></button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3 overflow-y-auto max-h-[370px]">
        {result?.imageUrl && (
          <div className="rounded-xl overflow-hidden border border-[var(--border)]">
            <img src={result.imageUrl} alt={cleanWord} className="w-full h-32 object-cover" />
          </div>
        )}
        {loading === "image" && (
          <div className="h-20 flex items-center justify-center bg-[var(--surface-hover)] rounded-xl">
            <Loader2 size={16} className="animate-spin text-[var(--muted)]" />
          </div>
        )}

        {/* Definition */}
        {isSingleWord && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Search size={14} className="text-[var(--primary)]" />
              <span className="text-xs font-semibold text-[var(--muted)]">释义</span>
              <span className="text-[9px] text-[var(--muted)] opacity-50">词典 API</span>
            </div>
            {loading === "define" ? (
              <div className="flex items-center gap-2 text-xs text-[var(--muted)] py-2"><Loader2 size={12} className="animate-spin" /> 查询中...</div>
            ) : result?.definition ? (
              <div className="text-xs leading-relaxed bg-[var(--surface-hover)] rounded-lg p-3 whitespace-pre-line">{result.definition}</div>
            ) : (
              <p className="text-xs text-[var(--muted)]">查询中...</p>
            )}
          </div>
        )}

        {/* Translation */}
        {result?.translation && (
          <div>
            <div className="flex items-center gap-2 mb-2"><Languages size={14} className="text-[var(--accent-green)]" /><span className="text-xs font-semibold text-[var(--muted)]">翻译</span><span className="text-[9px] text-[var(--muted)] opacity-50">LibreTranslate</span></div>
            <div className="text-xs leading-relaxed bg-[var(--surface-hover)] rounded-lg p-3">{result.translation}</div>
          </div>
        )}

        {/* Word family */}
        {result?.wordFamily && (
          <div>
            <div className="flex items-center gap-2 mb-2"><BookOpen size={14} className="text-[var(--accent-purple)]" /><span className="text-xs font-semibold text-[var(--muted)]">派生拓展</span></div>
            <div className="text-xs leading-relaxed bg-[var(--surface-hover)] rounded-lg p-3 whitespace-pre-line text-[var(--accent-purple)]">{result.wordFamily}</div>
          </div>
        )}

        {/* Grammar */}
        {result?.grammarAnalysis && (
          <div>
            <div className="flex items-center gap-2 mb-2"><Sparkles size={14} className="text-[var(--primary)]" /><span className="text-xs font-semibold text-[var(--muted)]">语法分析</span></div>
            <div className="text-xs leading-relaxed bg-[var(--surface-hover)] rounded-lg p-3 whitespace-pre-line">{result.grammarAnalysis}</div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex border-t border-[var(--border)]">
        {isSingleWord && (
          <>
            <button onClick={handleDerive} disabled={loading === "derive"}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40 transition-colors border-r border-[var(--border)]">
              {loading === "derive" ? <Loader2 size={12} className="animate-spin" /> : <BookOpen size={12} />} 派生</button>
            <button onClick={addToVocab}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] transition-colors border-r border-[var(--border)]">
              {vocabEntry ? <Check size={12} className="text-[var(--accent-green)]" /> : <Bookmark size={12} />}
              {vocabEntry ? "已添加" : "生词本"}</button>
          </>
        )}
        <button onClick={handleTranslate} disabled={loading === "translate"}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40 transition-colors border-r border-[var(--border)]">
          {loading === "translate" ? <Loader2 size={12} className="animate-spin" /> : <Languages size={12} />} 翻译</button>
        {!isSingleWord && (
          <button onClick={handleGrammar} disabled={loading === "grammar"}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40 transition-colors">
            {loading === "grammar" ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} 语法</button>
        )}
      </div>
    </div>
  );
}
