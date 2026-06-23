"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import { Network, ArrowRight, Loader2, X, BookOpen, Volume2, Sparkles, ChevronRight, PlusCircle, Check } from "lucide-react";
import { fetchWordData, type EnrichedWordData } from "@/lib/dictionary-api";
import { useStore, type VocabWord } from "@/lib/store";

// Cache for related-word lookups (shared across instances via module scope)
const relatedWordCache = new Map<string, EnrichedWordData | null>();

export default function WordNetwork({ word, onClose }: { word: VocabWord; onClose: () => void }) {
  const { vocabWords, addExpandedWords, addToast } = useStore();
  const [activeTab, setActiveTab] = useState<"synonyms" | "antonyms" | "root">("synonyms");
  const [apiData, setApiData] = useState<EnrichedWordData | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  // Selected related word for detail view
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedData, setSelectedData] = useState<EnrichedWordData | null>(null);
  const [selectedLoading, setSelectedLoading] = useState(false);

  // Fetch from free dictionary API for the source word
  useEffect(() => {
    const hasSparseData = !word.synonyms?.length && !word.antonyms?.length && !word.rootAnalysis;
    if (!hasSparseData && !fetched) {
      setFetched(true);
      return;
    }
    if (fetched) return;

    let cancelled = false;
    setLoading(true);
    fetchWordData(word.word).then(data => {
      if (!cancelled) {
        setApiData(data);
        setLoading(false);
        setFetched(true);
      }
    });
    return () => { cancelled = true; };
  }, [word.word, fetched]);

  // Fetch details for a clicked related word
  const fetchRelatedWord = useCallback(async (w: string) => {
    const key = w.toLowerCase().trim();
    // Check cache first
    if (relatedWordCache.has(key)) {
      const cached = relatedWordCache.get(key) ?? null;
      setSelectedData(cached);
      setSelectedWord(w);
      return;
    }
    setSelectedWord(w);
    setSelectedData(null);
    setSelectedLoading(true);
    const data = await fetchWordData(w);
    relatedWordCache.set(key, data);
    if (data) {
      setSelectedData(data);
    }
    setSelectedLoading(false);
  }, []);

  const closeSelected = () => {
    setSelectedWord(null);
    setSelectedData(null);
  };

  // Merge: store data takes priority, API fills gaps
  const network = useMemo(() => {
    const storeSynonyms = word.synonyms || [];
    const storeAntonyms = word.antonyms || [];
    const storeRoot = word.rootAnalysis ? [word.rootAnalysis] : [];

    const apiSynonyms = apiData?.synonyms || [];
    const apiAntonyms = apiData?.antonyms || [];

    const merged = (store: string[], api: string[]) => {
      const seen = new Set(store.map(s => s.toLowerCase()));
      const result = [...store];
      for (const s of api) {
        if (!seen.has(s.toLowerCase())) {
          seen.add(s.toLowerCase());
          result.push(s);
        }
      }
      return result;
    };

    const synonyms = merged(storeSynonyms, apiSynonyms);
    const antonyms = merged(storeAntonyms, apiAntonyms);

    // Root analysis
    const rootParts: string[] = [...storeRoot];
    if (rootParts.length === 0 && apiData?.allMeanings) {
      apiData.allMeanings.forEach(m => {
        rootParts.push(`[${m.pos}] ${m.def}`);
      });
    }
    if (rootParts.length === 0) {
      const w = word.word.toLowerCase();
      if (w.startsWith("un")) rootParts.push(`un- (否定前缀) → ${w.slice(2)}`);
      else if (w.startsWith("re")) rootParts.push(`re- (再次/回) → ${w.slice(2)}`);
      if (w.endsWith("tion") || w.endsWith("sion")) rootParts.push(`-tion/-sion (名词后缀)`);
      if (w.endsWith("ly")) rootParts.push(`-ly (副词后缀) → 形容词: ${w.slice(0, -2)}`);
      if (w.endsWith("able") || w.endsWith("ible")) rootParts.push(`-able/-ible (形容词: '可...的')`);
      if (w.endsWith("ment")) rootParts.push(`-ment (名词后缀) → 动词: ${w.slice(0, -4)}`);
      if (w.endsWith("ness")) rootParts.push(`-ness (名词后缀) → 形容词: ${w.slice(0, -4)}`);
      if (w.endsWith("ful")) rootParts.push(`-ful (形容词: '充满...的')`);
      if (w.endsWith("less")) rootParts.push(`-less (形容词: '无...的')`);
    }

    return {
      synonyms: synonyms.slice(0, 8),
      antonyms: antonyms.slice(0, 6),
      rootParts: rootParts.slice(0, 10),
      apiExamples: apiData?.examples || [],
    };
  }, [word, apiData]);

  const isLoading = loading && !apiData;

  // Render a detail card for a related word
  const renderRelatedWordDetail = (w: string, data: EnrichedWordData | null, isLoading: boolean) => (
    <div className="mt-3 p-4 rounded-xl bg-[var(--surface)] border border-[var(--primary)]/30 animate-fade-in shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-base font-extrabold text-[var(--primary)]">{data?.word || w}</span>
          {data?.phonetic && (
            <span className="text-xs text-[var(--muted)]">{data.phonetic}</span>
          )}
          {data?.partOfSpeech && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--primary)]/10 text-[var(--primary-light)]">{data.partOfSpeech}</span>
          )}
        </div>
        <button onClick={closeSelected} className="p-1 rounded hover:bg-[var(--surface-hover)]">
          <X size={14} className="text-[var(--muted)]" />
        </button>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 py-4">
          <Loader2 size={16} className="animate-spin text-[var(--primary)]" />
          <span className="text-xs text-[var(--muted)]">正在获取 "{w}" 的释义...</span>
        </div>
      )}

      {data && (
        <div className="space-y-3">
          {/* Definitions */}
          {data.allMeanings.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <BookOpen size={10} /> 释义
              </p>
              <div className="space-y-1.5">
                {data.allMeanings.slice(0, 4).map((m, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <span className="text-[var(--muted)] mt-0.5 flex-shrink-0 font-mono text-[10px]">{i + 1}.</span>
                    <span className="text-[var(--foreground)] leading-relaxed">
                      <span className="text-[9px] italic text-[var(--muted)] mr-1">[{m.pos}]</span>
                      {m.def}
                    </span>
                  </div>
                ))}
                {data.allMeanings.length > 4 && (
                  <p className="text-[10px] text-[var(--muted)]">... 还有 {data.allMeanings.length - 4} 条释义</p>
                )}
              </div>
            </div>
          )}

          {/* Examples */}
          {data.examples.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Sparkles size={10} /> 例句
              </p>
              <div className="space-y-2">
                {data.examples.slice(0, 3).map((ex, i) => (
                  <div key={i} className="bg-[var(--surface-hover)] rounded-lg px-3 py-2 text-xs leading-relaxed text-[var(--foreground)] border border-[var(--border)]/50 flex items-start gap-2 group">
                    <span className="flex-1">{ex}</span>
                    <button onClick={(e) => {
                      e.stopPropagation();
                      if (!window.speechSynthesis) return;
                      window.speechSynthesis.cancel();
                      const u = new SpeechSynthesisUtterance(ex);
                      u.lang = "en-US"; u.rate = 0.85;
                      window.speechSynthesis.speak(u);
                    }}
                      className="p-1 rounded hover:bg-[var(--primary)]/10 text-[var(--muted)] hover:text-[var(--primary)] transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100"
                      title="朗读例句">
                      <Volume2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Synonyms of this related word (secondary network) */}
          {data.synonyms.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <ChevronRight size={10} /> 其近义词
              </p>
              <div className="flex flex-wrap gap-1.5">
                {data.synonyms.slice(0, 5).map((s, i) => (
                  <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-[var(--accent-green)]/5 text-[var(--accent-green)] border border-[var(--accent-green)]/15">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {data.audioUrl && (
              <button
                onClick={() => {
                  const audio = new Audio(data.audioUrl!);
                  audio.play().catch(() => {});
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs hover:bg-[var(--surface-hover)] transition-colors"
              >
                <Volume2 size={11} /> 播放发音
              </button>
            )}
            {(() => {
              const alreadyInLibrary = vocabWords.some(v => v.word.toLowerCase() === w.toLowerCase());
              return (
                <button
                  onClick={() => {
                    if (alreadyInLibrary) {
                      addToast(`"${w}" 已在词库中`, "info");
                      return;
                    }
                    const added = addExpandedWords([{
                      word: data.word || w,
                      phonetic: data.phonetic,
                      partOfSpeech: data.partOfSpeech,
                      definition: data.definitions[0] || data.allMeanings[0]?.def || "",
                      example: data.examples[0] || "",
                      synonyms: data.synonyms,
                      antonyms: data.antonyms,
                    }]);
                    if (added > 0) addToast(`✅ "${w}" 已加入词库`, "success");
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    alreadyInLibrary
                      ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)] border border-[var(--accent-green)]/30"
                      : "bg-[var(--primary)]/10 text-[var(--primary-light)] border border-[var(--primary)]/20 hover:bg-[var(--primary)]/20"
                  }`}
                >
                  {alreadyInLibrary ? <Check size={11} /> : <PlusCircle size={11} />}
                  {alreadyInLibrary ? "已在词库" : "加入词库"}
                </button>
              );
            })()}
          </div>
        </div>
      )}

      {!isLoading && !data && (
        <p className="text-xs text-[var(--muted)] py-2">未找到 "{w}" 的词典数据</p>
      )}
    </div>
  );

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Network size={16} className="text-[var(--accent-purple)]" />
          <h3 className="font-bold">🔗 词汇关系: <span className="text-[var(--primary)]">{word.word}</span></h3>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--accent-blue)]/10 text-[var(--accent-blue)]">
            {word.phonetic}
          </span>
        </div>
        <button onClick={onClose} className="text-xs px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)]">关闭</button>
      </div>

      {/* ── Source word examples (from API) ── */}
      {network.apiExamples.length > 0 && (
        <div className="px-5 py-3 border-b border-[var(--border)] bg-[var(--primary)]/[0.03]">
          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1">
            <Sparkles size={10} className="text-[var(--primary)]" /> 「{word.word}」词典例句
          </p>
          <div className="space-y-1.5">
            {network.apiExamples.slice(0, 3).map((ex, i) => (
              <p key={i} className="text-xs leading-relaxed text-[var(--foreground)] bg-[var(--surface)] rounded-lg px-3 py-2 border border-[var(--border)]/50">
                {ex}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex border-b border-[var(--border)]">
        {[
          { id: "synonyms" as const, label: "近义词", count: network.synonyms.length },
          { id: "antonyms" as const, label: "反义词", count: network.antonyms.length },
          { id: "root" as const, label: "释义 / 词根", count: network.rootParts.length },
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`flex-1 py-2.5 text-xs font-medium transition-colors ${activeTab === t.id ? "text-[var(--primary)] border-b-2 border-[var(--primary)]" : "text-[var(--muted)] hover:text-[var(--foreground)]"}`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <div className="p-5 max-h-[420px] overflow-y-auto">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={24} className="animate-spin text-[var(--primary)]" />
            <span className="text-xs text-[var(--muted)] ml-2">正在从词典获取数据...</span>
          </div>
        )}

        {/* ── Synonyms Tab ── */}
        {!isLoading && activeTab === "synonyms" && (
          <div>
            <p className="text-[10px] text-[var(--muted)] mb-3">
              数据来源: {word.synonyms?.length ? "词库预置" : apiData ? "Dictionary API (Wiktionary)" : "—"}
              {" · "}点击词汇查看详细释义和例句
            </p>
            <div className="flex flex-wrap gap-2">
              {network.synonyms.length > 0 ? network.synonyms.map((s, i) => {
                const isSelected = selectedWord?.toLowerCase() === s.toLowerCase();
                return (
                  <div key={i}>
                    <button
                      onClick={() => {
                        if (isSelected) {
                          closeSelected();
                        } else {
                          fetchRelatedWord(s);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        isSelected
                          ? "bg-[var(--accent-green)]/15 text-[var(--accent-green)] border border-[var(--accent-green)]/30 ring-1 ring-[var(--accent-green)]/20"
                          : "bg-[var(--accent-green)]/10 text-[var(--accent-green)] hover:bg-[var(--accent-green)]/20 hover:scale-105 cursor-pointer"
                      }`}
                    >
                      {s}
                    </button>
                    {/* Inline detail for selected synonym */}
                    {isSelected && renderRelatedWordDetail(s, selectedData, selectedLoading)}
                  </div>
                );
              }) : (
                <p className="text-xs text-[var(--muted)]">暂无近义词数据</p>
              )}
            </div>
          </div>
        )}

        {/* ── Antonyms Tab ── */}
        {!isLoading && activeTab === "antonyms" && (
          <div>
            <p className="text-[10px] text-[var(--muted)] mb-3">
              数据来源: {word.antonyms?.length ? "词库预置" : apiData ? "Dictionary API (Wiktionary)" : "—"}
              {" · "}点击词汇查看详细释义和例句
            </p>
            <div className="flex flex-wrap gap-2">
              {network.antonyms.length > 0 ? network.antonyms.map((a, i) => {
                const isSelected = selectedWord?.toLowerCase() === a.toLowerCase();
                return (
                  <div key={i}>
                    <button
                      onClick={() => {
                        if (isSelected) {
                          closeSelected();
                        } else {
                          fetchRelatedWord(a);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        isSelected
                          ? "bg-[var(--accent-red)]/15 text-[var(--accent-red)] border border-[var(--accent-red)]/30 ring-1 ring-[var(--accent-red)]/20"
                          : "bg-[var(--accent-red)]/10 text-[var(--accent-red)] hover:bg-[var(--accent-red)]/20 hover:scale-105 cursor-pointer"
                      }`}
                    >
                      {a}
                    </button>
                    {isSelected && renderRelatedWordDetail(a, selectedData, selectedLoading)}
                  </div>
                );
              }) : (
                <p className="text-xs text-[var(--muted)]">暂无反义词数据</p>
              )}
            </div>
          </div>
        )}

        {/* ── Root / Definitions Tab ── */}
        {!isLoading && activeTab === "root" && (
          <div>
            <p className="text-[10px] text-[var(--muted)] mb-3">
              {apiData?.allMeanings ? "来自 Dictionary API 的完整释义" : word.rootAnalysis ? "词库预置词根分析" : "启发式词根词缀分析"}
            </p>
            {apiData?.allMeanings && apiData.allMeanings.length > 0 ? (
              <div className="space-y-2">
                {(() => {
                  const grouped = new Map<string, string[]>();
                  apiData.allMeanings.forEach(m => {
                    if (!grouped.has(m.pos)) grouped.set(m.pos, []);
                    grouped.get(m.pos)!.push(m.def);
                  });
                  return Array.from(grouped.entries()).map(([pos, defs]) => (
                    <div key={pos} className="bg-[var(--surface-hover)] rounded-lg p-3">
                      <span className="text-[10px] font-semibold text-[var(--primary)] uppercase">{pos}</span>
                      <ul className="mt-1.5 space-y-1">
                        {defs.map((def, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-[var(--foreground)]">
                            <span className="text-[var(--muted)] mt-0.5 flex-shrink-0">{i + 1}.</span>
                            <span>{def}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ));
                })()}

                {/* Also show examples in the root tab */}
                {apiData.examples.length > 0 && (
                  <div className="mt-3">
                    <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 flex items-center gap-1">
                      <Sparkles size={10} /> 词典例句
                    </p>
                    <div className="space-y-2">
                      {apiData.examples.map((ex, i) => (
                        <p key={i} className="text-xs leading-relaxed text-[var(--foreground)] bg-[var(--surface)] rounded-lg px-3 py-2 border border-[var(--border)]/50">
                          {ex}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {network.rootParts.length > 0 ? network.rootParts.map((r, i) => (
                  <div key={i} className="flex items-center gap-2 p-3 rounded-lg bg-[var(--surface-hover)] text-sm">
                    <ArrowRight size={12} className="text-[var(--primary)] flex-shrink-0" />
                    <span>{r}</span>
                  </div>
                )) : (
                  <p className="text-xs text-[var(--muted)]">未检测到词根词缀或释义数据</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Footer hint ── */}
      <div className="px-5 py-2.5 border-t border-[var(--border)] bg-[var(--surface-hover)]/20">
        <p className="text-[10px] text-[var(--muted)] text-center">
          💡 点击近义词/反义词可查看其释义、例句和发音 · 数据来源: Dictionary API (Wiktionary, 免费无需密钥)
        </p>
      </div>
    </div>
  );
}
