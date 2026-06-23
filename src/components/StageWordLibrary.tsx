"use client";
import { useState, useEffect } from "react";
import { useStore, STAGE_CONFIG, type LearningStage } from "@/lib/store";
import { fetchWordDataBatch } from "@/lib/dictionary-api";
import { BookOpen, ChevronDown, ChevronRight, Plus, Loader2, Check, GraduationCap, ArrowRight } from "lucide-react";

// Preset word library data — same as VocabImport
const WORD_LIBRARIES: Record<string, { name: string; desc: string; icon: string; stage: string; words: string[] }> = {
  primary:    { name: "小学英语核心",   desc: "3-6年级课标", icon: "🎒", stage: "primary",  words: ["apple","book","cat","dog","family","friend","happy","school","teacher","water","beautiful","breakfast","classroom","color","dinner","exercise","favorite","holiday","important","morning"] },
  junior:     { name: "初中英语核心",   desc: "7-9年级中考",  icon: "📘", stage: "junior",   words: ["ability","achieve","active","advantage","advice","affect","ancient","attend","avoid","believe","celebrate","communicate","compare","complete","condition","connect","consider","continue","create","describe"] },
  senior:     { name: "高中英语核心",   desc: "高考高频词",   icon: "📙", stage: "senior",   words: ["abandon","absorb","abstract","academic","accelerate","accomplish","accumulate","accurate","acknowledge","acquire","adequate","adjust","administration","adopt","aggressive","allocate","alternative","ambiguous","analyze","anticipate"] },
  cet4:       { name: "大学四级 (CET-4)", desc: "学术基础词汇", icon: "🎓", stage: "cet4",  words: ["abandon","abstract","abundant","academic","accelerate","accomplish","accurate","achieve","acknowledge","acquire","adapt","adequate","adjust","advocate","aggressive","allocate","alternative","analyze","approach","appropriate"] },
  cet6:       { name: "大学六级 (CET-6)", desc: "学术进阶词汇", icon: "🎓", stage: "cet6",  words: ["adhere","adjacent","allege","alleviate","ambiguous","amend","analogy","anticipate","apparatus","appraise","articulate","ascertain","assert","assess","consolidate","contemplate","deteriorate","elicit","embody","endeavor"] },
  tem4:       { name: "专四 (TEM-4)",     desc: "英语专业四级", icon: "📜", stage: "tem4",  words: ["abolish","absurd","acquaint","adhere","adolescent","aesthetic","affirm","aggravate","alienate","allege","allude","ambiguous","amend","analogy","anonymous"] },
  tem8:       { name: "专八 (TEM-8)",     desc: "英语专业八级", icon: "📜", stage: "tem8",  words: ["aberration","abrogate","accolade","acquiesce","admonish","alacrity","amalgamate","ameliorate","anachronism","antithesis"] },
  ielts:      { name: "雅思核心 (IELTS)", desc: "6.5+目标",    icon: "🌍", stage: "ielts",  words: ["analyze","approach","assess","assume","benefit","circumstance","concept","consequence","considerable","contribute","debate","demonstrate","distinction","economic","eliminate","emerge","emphasis","establish","evaluate","evidence"] },
  toefl:      { name: "托福核心 (TOEFL)", desc: "学术高频词",   icon: "🌍", stage: "toefl",  words: ["accumulate","ambiguous","arbitrary","comprehensive","constitute","controversy","criteria","diminish","diverse","dominant","elaborate","enhance","explicit","fluctuate","fundamental"] },
  adult:      { name: "日常交流英语",     desc: "旅行社交生活", icon: "💼", stage: "adult",  words: ["apologize","appointment","arrange","confirm","convenient","delicious","destination","direction","emergency","introduce","luggage","menu","passport","reservation","souvenir"] },
  business:   { name: "商务英语",         desc: "会议邮件谈判", icon: "💼", stage: "business", words: ["agenda","budget","collaborate","deadline","evaluate","implement","negotiate","priority","proposal","revenue","stakeholder","strategy","benchmark","feasibility","procurement"] },
  travel:     { name: "旅行英语",         desc: "酒店机场餐厅", icon: "✈️", stage: "adult",  words: ["accommodation","boarding","currency","departure","destination","itinerary","luggage","passport","reservation","sightseeing","terminal","visa"] },
};

// Group libraries by category
const LIBRARY_CATEGORIES: Record<string, string[]> = {
  "中小学": ["primary", "junior", "senior"],
  "大学考试": ["cet4", "cet6", "tem4", "tem8"],
  "留学": ["ielts", "toefl"],
  "成人": ["adult", "business", "travel"],
};

export default function StageWordLibrary({ onClose }: { onClose?: () => void }) {
  const { vocabWords, addWords, enrichWords, addExpandedWords, addToast, user } = useStore();
  const stage = (user?.learningStage || "cet4") as LearningStage;
  const stageMeta = STAGE_CONFIG[stage];
  const [expandedCat, setExpandedCat] = useState<string>(stageMeta.category);
  const [importing, setImporting] = useState<string | null>(null);
  const [importedFlags, setImportedFlags] = useState<Set<string>>(new Set());

  const existingWords = new Set(vocabWords.map(w => w.word.toLowerCase()));

  // Count imported words per library
  const getLibStats = (libKey: string) => {
    const lib = WORD_LIBRARIES[libKey];
    if (!lib) return { total: 0, done: 0 };
    const done = lib.words.filter(w => existingWords.has(w.toLowerCase())).length;
    return { total: lib.words.length, done };
  };

  // One-click import
  const handleImport = async (libKey: string) => {
    const lib = WORD_LIBRARIES[libKey];
    if (!lib) return;
    const newWords = lib.words.filter(w => !existingWords.has(w.toLowerCase()));
    if (newWords.length === 0) {
      addToast(`「${lib.name}」已全部导入`, "info");
      return;
    }
    setImporting(libKey);
    try {
      // Step 1: Add bare words to store
      addWords(newWords.map(w => ({ word: w, phonetic: "", partOfSpeech: "n.", definition: "", example: "", difficulty: 2 })));

      // Step 2: Enrich with Dictionary API
      const results = await fetchWordDataBatch(newWords);
      if (results.size > 0) {
        const data = Array.from(results.entries()).map(([word, enriched]) => ({
          word, phonetic: enriched.phonetic, synonyms: enriched.synonyms, antonyms: enriched.antonyms,
          rootAnalysis: enriched.allMeanings.map(m => `[${m.pos}] ${m.def}`).join("; "),
          example: enriched.examples[0] || undefined,
        }));
        enrichWords(data);

        // Step 3: Sync related words
        const currentWords = useStore.getState().vocabWords;
        const existingSet = new Set(currentWords.map(w => w.word.toLowerCase()));
        const related = new Set<string>();
        for (const [, enriched] of results) {
          for (const s of enriched.synonyms) { if (!existingSet.has(s.toLowerCase())) related.add(s); }
          for (const a of enriched.antonyms) { if (!existingSet.has(a.toLowerCase())) related.add(a); }
        }
        if (related.size > 0) {
          const rResults = await fetchWordDataBatch(Array.from(related).slice(0, 15));
          if (rResults.size > 0) {
            const entries = Array.from(rResults.entries()).map(([w, enriched]) => ({
              word: w, phonetic: enriched.phonetic, partOfSpeech: enriched.partOfSpeech,
              definition: enriched.definitions[0] || "", example: enriched.examples[0] || "",
              synonyms: enriched.synonyms, antonyms: enriched.antonyms,
            }));
            addExpandedWords(entries);
          }
        }
      }
      setImportedFlags(prev => new Set([...prev, libKey]));
      addToast(`✅ 「${lib.name}」${newWords.length} 词已导入并扩充`, "success");
      // Refresh existing words set
    } catch {
      addToast(`「${lib.name}」词已添加，词典扩充失败`, "error");
    }
    setImporting(null);
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border)] bg-gradient-to-r from-[var(--accent-purple)]/5 to-transparent">
        <div className="flex items-center gap-2">
          <GraduationCap size={18} className="text-[var(--accent-purple)]" />
          <h3 className="font-bold">分级词库</h3>
          <span className="text-[10px] text-[var(--muted)]">
            当前：{stageMeta.icon} {stageMeta.label} · 目标 {stageMeta.vocabSize} 词
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[var(--muted)]">
            已学 <b className="text-[var(--primary)]">{vocabWords.length}</b> 词
          </span>
          {onClose && (
            <button onClick={onClose} className="text-xs px-2 py-1 rounded border border-[var(--border)] hover:bg-[var(--surface-hover)]">收起</button>
          )}
        </div>
      </div>

      {/* Library list by category */}
      <div className="divide-y divide-[var(--border)] max-h-[480px] overflow-y-auto">
        {Object.entries(LIBRARY_CATEGORIES).map(([category, libKeys]) => {
          const isExpanded = expandedCat === category;
          return (
            <div key={category}>
              {/* Category header */}
              <button
                onClick={() => setExpandedCat(isExpanded ? "" : category)}
                className="w-full flex items-center gap-2 px-5 py-2.5 bg-[var(--surface-hover)]/30 hover:bg-[var(--surface-hover)] transition-colors text-left"
              >
                {isExpanded ? <ChevronDown size={14} className="text-[var(--muted)]" /> : <ChevronRight size={14} className="text-[var(--muted)]" />}
                <span className="text-xs font-semibold text-[var(--muted)]">{category}</span>
                <span className="text-[10px] text-[var(--muted)] ml-auto">{libKeys.length} 个词库</span>
              </button>

              {isExpanded && (
                <div className="divide-y divide-[var(--border)]/50">
                  {libKeys.map(libKey => {
                    const lib = WORD_LIBRARIES[libKey];
                    if (!lib) return null;
                    const stats = getLibStats(libKey);
                    const isStageLib = lib.stage === stage;
                    const isImporting = importing === libKey;
                    const isDone = stats.done >= stats.total;
                    const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

                    return (
                      <div key={libKey} className={`flex items-center gap-3 px-5 py-3 transition-colors ${
                        isStageLib ? "bg-[var(--accent-purple)]/[0.04]" : "hover:bg-[var(--surface-hover)]/50"
                      }`}>
                        <span className="text-lg flex-shrink-0">{lib.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate">{lib.name}</span>
                            {isStageLib && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] font-medium flex-shrink-0">当前阶段</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-[var(--muted)]">{lib.desc}</span>
                            <span className="text-[10px] text-[var(--muted)]">·</span>
                            <span className={`text-[10px] ${isDone ? "text-[var(--accent-green)] font-medium" : "text-[var(--muted)]"}`}>
                              {stats.done}/{stats.total} 词
                            </span>
                          </div>
                          {/* Progress bar */}
                          <div className="h-1.5 bg-[var(--border)] rounded-full mt-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isDone ? "bg-[var(--accent-green)]" : isStageLib ? "bg-[var(--accent-purple)]" : "bg-[var(--primary)]"
                              }`}
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                        </div>

                        {/* Action button */}
                        {isDone ? (
                          <span className="flex items-center gap-1 text-[10px] text-[var(--accent-green)] font-medium flex-shrink-0">
                            <Check size={12} /> 已学完
                          </span>
                        ) : isImporting ? (
                          <span className="flex items-center gap-1 text-[10px] text-[var(--primary)] flex-shrink-0">
                            <Loader2 size={12} className="animate-spin" /> 导入中
                          </span>
                        ) : (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleImport(libKey); }}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-semibold text-white hover:opacity-90 transition-opacity flex-shrink-0"
                            style={{ background: isStageLib ? "linear-gradient(135deg, #8b5cf6, #7c3aed)" : "linear-gradient(135deg, #5399A0, #3d7a80)" }}
                          >
                            <Plus size={11} /> 导入
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer tip */}
      <div className="px-5 py-2.5 border-t border-[var(--border)] bg-[var(--surface-hover)]/20 text-[10px] text-[var(--muted)] text-center">
        💡 点击「导入」自动获取音标、释义、例句、近反义词 · 切换阶段在 设置→个人资料
      </div>
    </div>
  );
}
