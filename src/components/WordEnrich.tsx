"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Sparkles, Loader2, Copy, BookOpen, Lightbulb, Link2 } from "lucide-react";
import type { VocabWord } from "@/lib/store";

export default function WordEnrich({ word, onClose }: { word: VocabWord; onClose: () => void }) {
  const { customLLM, addToast } = useStore();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    sentences: string[];
    collocations: string[];
    memoryTip: string;
    wordFamily: string;
  } | null>(null);

  const enrich = async () => {
    if (!customLLM.enabled || !customLLM.apiKey) {
      addToast("请先在设置中配置 LLM API", "error");
      return;
    }
    setLoading(true);
    try {
      const url = customLLM.baseUrl.replace(/\/$/, "") + "/chat/completions";
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${customLLM.apiKey}` },
        body: JSON.stringify({
          model: customLLM.model,
          messages: [{
            role: "system",
            content: `You are a vocabulary enrichment assistant. For the word "${word.word}" (meaning: ${word.definition}, POS: ${word.partOfSpeech}), generate:
1. Three example sentences at different difficulty levels (easy/medium/hard)
2. Three common collocations (word partnerships)
3. A memory tip (mnemonic, etymology, or association) in Chinese
4. Word family (derived forms)

Respond in this exact JSON format:
{
  "sentences": ["sentence1", "sentence2", "sentence3"],
  "collocations": ["collocation1", "collocation2", "collocation3"],
  "memoryTip": "记忆技巧...",
  "wordFamily": "派生词: word1 (词性, 含义), word2 (词性, 含义)"
}`,
          }, { role: "user", content: `Enrich: ${word.word}` }],
          temperature: 0.7, max_tokens: 600,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.choices?.[0]?.message?.content || "";
        const json = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] || text);
        setResult(json);
      } else {
        addToast("AI 请求失败", "error");
      }
    } catch {
      addToast("AI 服务不可用", "error");
    }
    setLoading(false);
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-[var(--primary)]" />
          <h3 className="font-bold">🤖 AI 词汇拓展: <span className="text-[var(--primary)]">{word.word}</span></h3>
        </div>
        <button onClick={onClose} className="text-xs px-3 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)]">关闭</button>
      </div>

      <div className="p-5 max-h-[450px] overflow-y-auto space-y-4">
        {!result && !loading && (
          <div className="text-center py-8">
            <Sparkles size={40} className="mx-auto mb-4 text-[var(--muted)]" />
            <p className="text-sm text-[var(--muted)] mb-2">AI 将生成丰富的词汇学习资料</p>
            <p className="text-xs text-[var(--muted)] mb-4">例句 · 搭配 · 记忆技巧 · 词族</p>
            <button onClick={enrich}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
              开始生成
            </button>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={32} className="animate-spin text-[var(--primary)]" />
          </div>
        )}

        {result && (
          <>
            {/* Sentences */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <BookOpen size={14} className="text-[var(--accent-blue)]" />
                <span className="text-xs font-semibold text-[var(--muted)]">例句</span>
              </div>
              <div className="space-y-2">
                {result.sentences.map((s, i) => (
                  <div key={i} className="bg-[var(--surface-hover)] rounded-lg p-3 text-sm flex items-start gap-2">
                    <span className="text-[10px] text-[var(--muted)] mt-0.5">{["简单","中等","较难"][i]}</span>
                    <span>{s}</span>
                    <button onClick={() => { navigator.clipboard.writeText(s); addToast("已复制", "success"); }}
                      className="ml-auto p-1 rounded hover:bg-[var(--surface)] text-[var(--muted)] flex-shrink-0"><Copy size={11} /></button>
                  </div>
                ))}
              </div>
            </div>

            {/* Collocations */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Link2 size={14} className="text-[var(--accent-purple)]" />
                <span className="text-xs font-semibold text-[var(--muted)]">常见搭配</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.collocations.map((c, i) => (
                  <span key={i} className="px-3 py-1.5 rounded-lg bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] text-sm">{c}</span>
                ))}
              </div>
            </div>

            {/* Memory tip */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb size={14} className="text-[var(--primary)]" />
                <span className="text-xs font-semibold text-[var(--muted)]">记忆技巧</span>
              </div>
              <div className="bg-[var(--primary)]/5 border border-[var(--primary)]/20 rounded-lg p-4 text-sm leading-relaxed">
                {result.memoryTip}
              </div>
            </div>

            {/* Word family */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <BookOpen size={14} className="text-[var(--accent-green)]" />
                <span className="text-xs font-semibold text-[var(--muted)]">词族</span>
              </div>
              <div className="bg-[var(--surface-hover)] rounded-lg p-3 text-sm text-[var(--muted)]">
                {result.wordFamily}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
