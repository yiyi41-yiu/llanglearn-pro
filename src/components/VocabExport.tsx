"use client";
import { useState, useMemo } from "react";
import { useStore } from "@/lib/store";
import { Download, FileText, Copy, Check, Database, Filter } from "lucide-react";

type ExportFilter = "all" | "due" | "new" | "weak" | "mastered";

export default function VocabExport() {
  const { vocabWords, addToast } = useStore();
  const [copied, setCopied] = useState(false);
  const [exportFilter, setExportFilter] = useState<ExportFilter>("all");

  const filteredWords = useMemo(() => {
    const now = Date.now();
    switch (exportFilter) {
      case "new": return vocabWords.filter(w => !w.lastReviewed);
      case "due": return vocabWords.filter(w => {
        if (!w.lastReviewed) return true;
        return now >= new Date(w.lastReviewed).getTime() + w.interval * 86400000;
      });
      case "weak": return vocabWords.filter(w => w.ease < 2.0);
      case "mastered": return vocabWords.filter(w => w.ease >= 3.0 && w.interval >= 21);
      default: return vocabWords;
    }
  }, [vocabWords, exportFilter]);

  const generateCSV = () => {
    const header = "word,phonetic,partOfSpeech,definition,example,difficulty,ease,interval,lastReviewed,frequency,synonyms,antonyms";
    const rows = filteredWords.map(w =>
      `"${w.word}","${w.phonetic}","${w.partOfSpeech}","${w.definition}","${w.example}",${w.difficulty},${w.ease},${w.interval},${w.lastReviewed || ""},${w.frequency || ""},"${(w.synonyms || []).join("; ")}","${(w.antonyms || []).join("; ")}"`
    );
    return [header, ...rows].join("\n");
  };

  const generateAnkiCSV = () => {
    const rows = filteredWords.map(w =>
      `"${w.word} ${w.phonetic}","${w.definition}<br><br><i>${w.example}</i>${w.synonyms?.length ? `<br><br>近义词: ${w.synonyms.join(', ')}` : ''}","langlearn"`
    );
    return rows.join("\n");
  };

  const generatePrintable = () => {
    return filteredWords.map((w, i) =>
      `${i + 1}. **${w.word}** ${w.phonetic}\n   ${w.partOfSpeech}  ${w.definition}\n   📝 ${w.example}${w.synonyms?.length ? `\n   近义词: ${w.synonyms.join(', ')}` : ''}`
    ).join("\n\n");
  };

  const generateJSON = () => {
    return JSON.stringify(filteredWords.map(w => ({
      word: w.word, phonetic: w.phonetic, partOfSpeech: w.partOfSpeech,
      definition: w.definition, example: w.example, difficulty: w.difficulty,
      ease: w.ease, interval: w.interval, frequency: w.frequency,
      synonyms: w.synonyms, antonyms: w.antonyms, tags: w.tags,
    })), null, 2);
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob(["﻿" + content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    addToast(`已导出: ${filename}`, "success");
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    addToast("已复制到剪贴板", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  if (vocabWords.length === 0) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-8 text-center">
        <Download size={32} className="mx-auto mb-3 text-[var(--muted)]" />
        <p className="text-sm text-[var(--muted)]">词库为空，请先导入词汇</p>
      </div>
    );
  }

  const filterCounts: Record<ExportFilter, number> = {
    all: vocabWords.length,
    new: vocabWords.filter(w => !w.lastReviewed).length,
    due: vocabWords.filter(w => {
      if (!w.lastReviewed) return true;
      return Date.now() >= new Date(w.lastReviewed).getTime() + w.interval * 86400000;
    }).length,
    weak: vocabWords.filter(w => w.ease < 2.0).length,
    mastered: vocabWords.filter(w => w.ease >= 3.0 && w.interval >= 21).length,
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Download size={18} className="text-[var(--primary)]" />
          <h3 className="font-bold">📤 导出词汇 ({filteredWords.length}/{vocabWords.length} 词)</h3>
        </div>
      </div>
      <div className="p-5 space-y-3">
        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter size={12} className="text-[var(--muted)]" />
          <span className="text-xs text-[var(--muted)]">筛选:</span>
          {([
            { id: "all" as const, label: "全部" },
            { id: "due" as const, label: "待复习" },
            { id: "new" as const, label: "新词" },
            { id: "weak" as const, label: "薄弱" },
            { id: "mastered" as const, label: "已掌握" },
          ]).map(f => (
            <button key={f.id} onClick={() => setExportFilter(f.id)}
              className={`px-2.5 py-1 rounded text-[10px] font-medium transition-all ${
                exportFilter === f.id ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" : "text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              }`}>
              {f.label} ({filterCounts[f.id]})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => downloadFile(generateCSV(), "langlearn-vocabulary.csv", "text/csv")}
            className="p-4 rounded-xl border border-[var(--border)] text-left hover:border-[var(--primary)]/30 transition-all">
            <Database size={20} className="mb-2 text-[var(--primary)]" />
            <p className="text-sm font-semibold">CSV 表格</p>
            <p className="text-[10px] text-[var(--muted)]">Excel / Google Sheets</p>
          </button>
          <button onClick={() => downloadFile(generateAnkiCSV(), "langlearn-anki.txt", "text/plain")}
            className="p-4 rounded-xl border border-[var(--border)] text-left hover:border-[var(--primary)]/30 transition-all">
            <FileText size={20} className="mb-2 text-[var(--accent-blue)]" />
            <p className="text-sm font-semibold">Anki 格式</p>
            <p className="text-[10px] text-[var(--muted)]">直接导入 Anki</p>
          </button>
          <button onClick={() => downloadFile(generateJSON(), "langlearn-vocabulary.json", "application/json")}
            className="p-4 rounded-xl border border-[var(--border)] text-left hover:border-[var(--primary)]/30 transition-all">
            <FileText size={20} className="mb-2 text-[var(--accent-purple)]" />
            <p className="text-sm font-semibold">JSON 备份</p>
            <p className="text-[10px] text-[var(--muted)]">完整数据恢复</p>
          </button>
          <button onClick={() => downloadFile(generatePrintable(), "langlearn-vocabulary.md", "text/markdown")}
            className="p-4 rounded-xl border border-[var(--border)] text-left hover:border-[var(--primary)]/30 transition-all">
            <FileText size={20} className="mb-2 text-[var(--accent-green)]" />
            <p className="text-sm font-semibold">Markdown</p>
            <p className="text-[10px] text-[var(--muted)]">可打印/笔记</p>
          </button>
        </div>
        <button onClick={() => copyToClipboard(generateCSV())}
          className="w-full py-2.5 rounded-lg border border-[var(--border)] text-sm font-medium hover:bg-[var(--surface-hover)] transition-colors flex items-center justify-center gap-2">
          {copied ? <Check size={14} className="text-[var(--accent-green)]" /> : <Copy size={14} />}
          {copied ? "已复制" : `复制 CSV (${filteredWords.length}词) 到剪贴板`}
        </button>
      </div>
    </div>
  );
}
