"use client";
import { useState, useCallback, useEffect } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Languages, ArrowLeftRight, Copy, Bookmark, Plus, Trash2, Sparkles, ArrowDownUp, Settings, Globe, Wand2, Volume2 } from "lucide-react";
import SmartPopup from "@/components/SmartPopup";

const LANGUAGES = [
  { code: "auto", name: "自动检测", flag: "🔍" },
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "zh", name: "中文", flag: "🇨🇳" },
  { code: "ja", name: "日本語", flag: "🇯🇵" },
  { code: "ko", name: "한국어", flag: "🇰🇷" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "pt", name: "Português", flag: "🇵🇹" },
  { code: "ru", name: "Русский", flag: "🇷🇺" },
  { code: "ar", name: "العربية", flag: "🇸🇦" },
  { code: "it", name: "Italiano", flag: "🇮🇹" },
  { code: "th", name: "ไทย", flag: "🇹🇭" },
  { code: "nl", name: "Nederlands", flag: "🇳🇱" },
  { code: "tr", name: "Türkçe", flag: "🇹🇷" },
  { code: "vi", name: "Tiếng Việt", flag: "🇻🇳" },
  { code: "hi", name: "हिन्दी", flag: "🇮🇳" },
  { code: "pl", name: "Polski", flag: "🇵🇱" },
  { code: "sv", name: "Svenska", flag: "🇸🇪" },
  { code: "id", name: "Bahasa Indonesia", flag: "🇮🇩" },
];

// TTS language code mapping for speech synthesis
const TTS_LANG: Record<string, string> = {
  en: "en-US", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR", fr: "fr-FR",
  de: "de-DE", es: "es-ES", pt: "pt-PT", ru: "ru-RU", ar: "ar-SA",
  it: "it-IT", th: "th-TH", nl: "nl-NL", tr: "tr-TR", vi: "vi-VN",
  hi: "hi-IN", pl: "pl-PL", sv: "sv-SE", id: "id-ID",
};

function speakText(text: string, lang: string) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = TTS_LANG[lang] || lang;
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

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

export default function TranslationPage() {
  const { isLoggedIn, addToast, libreTranslateUrl, libreTranslateApiKey, setLibreTranslateUrl, setLibreTranslateApiKey } = useStore();
  const router = useRouter();

  const [source, setSource] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("en");
  const [result, setResult] = useState("");
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  // Connection status
  const [ltStatus, setLtStatus] = useState<"checking" | "online" | "offline">("checking");
  useEffect(() => {
    fetch("/api/translate?action=health")
      .then(r => r.json())
      .then(d => setLtStatus(d.local ? "online" : d.mirror ? "online" : "offline"))
      .catch(() => setLtStatus("offline"));
  }, []);

  // Term bank
  const [terms, setTerms] = useState<Array<{ source: string; target: string }>>([
    { source: "LangLearn Pro", target: "LangLearn Pro" },
    { source: "AI", target: "AI" },
  ]);
  const [newTerm, setNewTerm] = useState({ source: "", target: "" });

  // Translation memory
  const [memory, setMemory] = useState<Array<{ src: string; tgt: string; time: string; srcLang: string; tgtLang: string }>>([]);

  // Server config panel
  const [showConfig, setShowConfig] = useState(false);
  const [configUrl, setConfigUrl] = useState(libreTranslateUrl);
  const [configKey, setConfigKey] = useState(libreTranslateApiKey);

  const { popup, handleMouseUp, closePopup } = useTextPopup();

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  useEffect(() => { document.addEventListener("mouseup", handleMouseUp); return () => document.removeEventListener("mouseup", handleMouseUp); }, [handleMouseUp]);
  if (!isLoggedIn) return null;

  const swapLanguages = () => {
    if (sourceLang === "auto") return; // can't swap auto
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSource(result || "");
    setResult("");
  };

  const sourceLangData = LANGUAGES.find(l => l.code === sourceLang)!;
  const targetLangData = LANGUAGES.find(l => l.code === targetLang)!;
  const detectedLangData = detectedLang ? LANGUAGES.find(l => l.code === detectedLang) : null;

  const handleTranslate = async () => {
    if (!source.trim()) { addToast("请输入要翻译的文本", "error"); return; }
    setTranslating(true);

    // Pre-process: replace terms with placeholders
    let processedSource = source;
    for (const term of terms) {
      processedSource = processedSource.replace(
        new RegExp(term.source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"),
        `[TERM:${term.source}=${term.target}]`
      );
    }

    try {
      const resp = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: processedSource,
          sourceLang,
          targetLang,
          serverUrl: libreTranslateUrl,
          apiKey: libreTranslateApiKey,
          config: useStore.getState().getActiveLLM(),
        }),
      });

      if (resp.ok) {
        const data = await resp.json();
        let translation = data.translation;

        // Post-process: restore terms
        for (const term of terms) {
          translation = translation.replace(
            new RegExp(`\\[TERM:${term.source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=${term.target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\]`, "g"),
            term.target
          );
        }

        setResult(translation);
        if (data.detectedLang) setDetectedLang(data.detectedLang);

        // Save to translation memory
        setMemory(prev => [{
          src: source.slice(0, 50), tgt: translation.slice(0, 80),
          time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }),
          srcLang: data.detectedLang || sourceLang, tgtLang: targetLang,
        }, ...prev].slice(0, 30));

        addToast(`翻译完成 (${detectedLangData?.name || sourceLangData.name} → ${targetLangData.name})`, "success");
      } else {
        const err = await resp.json();
        addToast(err.error || "翻译失败", "error");
      }
    } catch {
      addToast("翻译服务不可用，请检查服务地址和网络", "error");
    }
    setTranslating(false);
  };

  const saveConfig = () => {
    setLibreTranslateUrl(configUrl);
    setLibreTranslateApiKey(configKey);
    setShowConfig(false);
    addToast("LibreTranslate 配置已保存", "success");
  };

  const addTerm = () => {
    if (!newTerm.source.trim() || !newTerm.target.trim()) return;
    setTerms([...terms, { source: newTerm.source, target: newTerm.target }]);
    setNewTerm({ source: "", target: "" });
    addToast("术语已添加", "success");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-extrabold mb-1">翻译</h1>
          <p className="text-sm text-[var(--muted)] flex items-center gap-2 flex-wrap">
            基于 LibreTranslate · 开源免费 · 术语库 · 翻译记忆
            <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full ${
              ltStatus === "online" ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)]" :
              ltStatus === "offline" ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]" :
              "bg-[var(--surface-hover)] text-[var(--muted)]"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${
                ltStatus === "online" ? "bg-[var(--accent-green)]" : ltStatus === "offline" ? "bg-[var(--accent-red)]" : "bg-[var(--muted)] animate-pulse"
              }`} />
              {ltStatus === "online" ? "引擎已连接" : ltStatus === "offline" ? "引擎离线" : "检测中"}
            </span>
          </p>
        </div>
        <button onClick={() => { setConfigUrl(libreTranslateUrl); setConfigKey(libreTranslateApiKey); setShowConfig(!showConfig); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
            showConfig ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30" : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
          }`}>
          <Settings size={13} /> 服务配置
        </button>
      </div>

      {/* ── Config panel ── */}
      {showConfig && (
        <div className="mb-6 p-5 rounded-2xl bg-[var(--surface)] border border-[var(--primary)]/30 animate-fade-in space-y-4">
          <div className="flex items-center gap-2">
            <Globe size={16} className="text-[var(--primary)]" />
            <h3 className="font-bold text-sm">LibreTranslate 服务配置</h3>
          </div>
          <p className="text-xs text-[var(--muted)]">
            LibreTranslate 是开源免费的机器翻译引擎。你可以使用公共实例或自建服务。
            默认使用 <code className="px-1 py-0.5 rounded-lg bg-[var(--surface-hover)] text-[10px] transition-all">translate.argosopentech.com</code>（公共免费，无需 API Key）
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider block mb-1">服务地址</label>
              <input type="text" value={configUrl} onChange={e => setConfigUrl(e.target.value)}
                placeholder="https://translate.argosopentech.com"
                className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs outline-none focus:border-[var(--primary)]" />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider block mb-1">API Key（可选）</label>
              <input type="password" value={configKey} onChange={e => setConfigKey(e.target.value)}
                placeholder="自建服务可留空"
                className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs outline-none focus:border-[var(--primary)]" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={saveConfig}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>保存配置</button>
            <button onClick={() => setShowConfig(false)} className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs transition-all duration-200">取消</button>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* ── Left: Source & Result ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Source Input */}
          <div className="glass rounded-2xl p-6 hover-glow">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1">
                <label className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">源语言</label>
                <select value={sourceLang} onChange={(e) => { setSourceLang(e.target.value); setResult(""); setDetectedLang(null); }}
                  className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200">
                  {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.flag} {l.name}</option>)}
                </select>
              </div>

              <button onClick={swapLanguages} disabled={sourceLang === "auto"}
                className="mt-5 p-2.5 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] hover:border-[var(--primary)]/40 transition-all text-[var(--muted)] hover:text-[var(--primary)] disabled:opacity-30"
                title={sourceLang === "auto" ? "自动检测模式下无法交换" : "交换语言"}>
                <ArrowDownUp size={18} />
              </button>

              <div className="flex-1">
                <label className="block text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1">目标语言</label>
                <select value={targetLang} onChange={(e) => { setTargetLang(e.target.value); setResult(""); }}
                  className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200">
                  {LANGUAGES.filter(l => l.code !== "auto").map(l => <option key={l.code} value={l.code}>{l.flag} {l.name}</option>)}
                </select>
              </div>
            </div>

            <h3 className="font-bold flex items-center gap-2 mb-3">
              <span>{sourceLangData.flag}</span> {sourceLangData.name}
              {sourceLang === "auto" && detectedLangData && (
                <span className="text-[10px] font-normal text-[var(--muted)] ml-2">
                  → 检测为 <span className="font-semibold text-[var(--primary)]">{detectedLangData.flag} {detectedLangData.name}</span>
                </span>
              )}
            </h3>

            <textarea value={source} onChange={(e) => setSource(e.target.value)}
              placeholder={`输入${sourceLangData.name === "自动检测" ? "" : sourceLangData.name}文本……`}
              className="selectable w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 text-sm leading-7 resize-y outline-none focus:border-[var(--primary)] transition-all duration-200"
              rows={5} dir={sourceLang === "ar" ? "rtl" : "ltr"} />

            <button onClick={handleTranslate} disabled={translating || !source.trim()}
              className="mt-5 w-full py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 shine-hover hover:scale-105 active:scale-95 disabled:opacity-50 transition-all duration-200"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
              {translating ? (
                <><span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> 翻译中……</>
              ) : (
                <><Languages size={15} /> 翻译 ({sourceLangData.name} → {targetLangData.name})</>
              )}
            </button>

            {/* Powered by */}
            <p className="text-[10px] text-[var(--muted)] mt-3 text-center flex items-center justify-center gap-1">
              <Wand2 size={10} /> 由 <span className="font-semibold">LibreTranslate</span> 驱动 · 开源免费 · 无需 LLM API
            </p>
          </div>

          {/* Result */}
          {result && (
            <div className="glass rounded-2xl p-6 hover-glow animate-fade-in">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold flex items-center gap-2">
                  <span>{targetLangData.flag}</span> 翻译结果
                  {detectedLangData && sourceLang === "auto" && (
                    <span className="text-[10px] font-normal text-[var(--muted)] ml-1">
                      ({detectedLangData.name} → {targetLangData.name})
                    </span>
                  )}
                </h3>
                <div className="flex items-center gap-1">
                  <button onClick={() => { speakText(result, targetLang); addToast("正在朗读翻译结果", "info"); }}
                    className="p-1.5 rounded-xl hover:bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--primary)] transition-all duration-200"
                    title="朗读翻译">
                    <Volume2 size={15} />
                  </button>
                  <button onClick={() => { navigator.clipboard.writeText(result); addToast("已复制翻译结果", "success"); }}
                    className="p-1.5 rounded-xl hover:bg-[var(--surface-hover)] text-[var(--muted)] hover:text-[var(--primary)] transition-all duration-200">
                    <Copy size={15} />
                  </button>
                </div>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap" dir={targetLang === "ar" ? "rtl" : "ltr"}>{result}</p>

              {/* Character count */}
              <p className="text-[10px] text-[var(--muted)] mt-3 text-right">
                {source.length} → {result.length} 字符
              </p>
            </div>
          )}
        </div>

        {/* ── Right: Terms + Memory ── */}
        <div className="space-y-6">
          {/* Term Bank */}
          <div className="glass rounded-2xl p-6 hover-glow">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Bookmark size={16} className="text-[var(--primary)]" /> 术语库
            </h3>
            <p className="text-xs text-[var(--muted)] mb-4">
              添加专有名词固定翻译，翻译时自动替换
            </p>

            <div className="flex gap-2 mb-4">
              <input type="text" value={newTerm.source} onChange={(e) => setNewTerm({ ...newTerm, source: e.target.value })}
                onKeyDown={e => { if (e.key === "Enter" && newTerm.source && newTerm.target) addTerm(); }}
                placeholder="原文" className="flex-1 bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs outline-none focus:border-[var(--primary)] transition-all duration-200" />
              <ArrowLeftRight size={14} className="text-[var(--muted)] mt-2 flex-shrink-0" />
              <input type="text" value={newTerm.target} onChange={(e) => setNewTerm({ ...newTerm, target: e.target.value })}
                onKeyDown={e => { if (e.key === "Enter" && newTerm.source && newTerm.target) addTerm(); }}
                placeholder="译文" className="flex-1 bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs outline-none focus:border-[var(--primary)] transition-all duration-200" />
              <button onClick={addTerm} className="p-2 rounded-xl bg-[var(--primary)]/15 text-[var(--primary)] hover:bg-[var(--primary)]/25 transition-all duration-200">
                <Plus size={14} /></button>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {terms.map((t, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-hover)] text-sm group transition-all duration-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium truncate">{t.source}</span>
                    <ArrowLeftRight size={12} className="text-[var(--muted)] flex-shrink-0" />
                    <span className="text-[var(--muted)] truncate">{t.target}</span>
                  </div>
                  <button onClick={() => { setTerms(terms.filter((_, j) => j !== i)); addToast("术语已删除", "info"); }}
                    className="opacity-0 group-hover:opacity-100 text-[var(--muted)] hover:text-[var(--accent-red)] transition-all flex-shrink-0 ml-1">
                    <Trash2 size={12} /></button>
                </div>
              ))}
              {terms.length === 0 && <p className="text-[10px] text-[var(--muted)] text-center py-2">暂无术语</p>}
            </div>
          </div>

          {/* Translation Memory */}
          <div className="glass rounded-2xl p-6 hover-glow">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Sparkles size={16} className="text-[var(--primary)]" /> 翻译记忆
            </h3>
            <p className="text-xs text-[var(--muted)] mb-4">最近翻译记录，可点击复制</p>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {memory.length === 0 && <p className="text-xs text-[var(--muted)] text-center py-4">翻译后自动记录</p>}
              {memory.map((mem, i) => (
                <div key={i} className="bg-[var(--surface-hover)] rounded-xl p-3 hover:bg-[var(--surface)] transition-all duration-200 cursor-pointer group"
                  onClick={() => { navigator.clipboard.writeText(mem.tgt); addToast("已复制", "success"); }}>
                  <div className="flex items-center gap-2 text-xs mb-1">
                    <span className="text-[10px] px-1 rounded-lg bg-[var(--surface)] transition-all">
                      {LANGUAGES.find(l => l.code === mem.srcLang)?.flag} → {LANGUAGES.find(l => l.code === mem.tgtLang)?.flag}
                    </span>
                    <span className="text-[10px] text-[var(--muted)] ml-auto">{mem.time}</span>
                  </div>
                  <p className="text-xs text-[var(--muted)] truncate">{mem.src}</p>
                  <p className="text-xs font-medium truncate mt-0.5">{mem.tgt}</p>
                  <Copy size={11} className="opacity-0 group-hover:opacity-100 text-[var(--muted)] absolute right-3 top-3" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {popup && <SmartPopup {...popup} onClose={closePopup} sourceLang={sourceLang === "auto" ? (detectedLang || "en") : sourceLang} targetLang={targetLang} />}
    </div>
  );
}
