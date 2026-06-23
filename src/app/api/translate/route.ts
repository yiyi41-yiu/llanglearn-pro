import { NextRequest, NextResponse } from "next/server";

const LOCAL_URL = "http://127.0.0.1:5000";
const FALLBACK_MIRRORS = ["https://translate.argosopentech.com", "https://libretranslate.de"];

// LibreTranslate language code mapping
const LANG_MAP: Record<string, string> = { zh: "zh-Hans", pt: "pt" };

// ── LLM-based translation fallback ──
async function translateWithLLM(text: string, src: string, tgt: string, config: any): Promise<string | null> {
  if (!config?.enabled || !config?.apiKey || !config?.baseUrl) return null;
  const langNames: Record<string, string> = {
    en: "English", zh: "Chinese", ja: "Japanese", ko: "Korean", fr: "French",
    de: "German", es: "Spanish", pt: "Portuguese", ru: "Russian", ar: "Arabic",
    it: "Italian", th: "Thai", nl: "Dutch", tr: "Turkish", vi: "Vietnamese",
    hi: "Hindi", pl: "Polish", sv: "Swedish", id: "Indonesian",
  };
  const srcName = langNames[src] || src;
  const tgtName = langNames[tgt] || tgt;
  const systemPrompt = `You are a translation engine. Translate from ${srcName} to ${tgtName}. Output ONLY the translation, no explanations, no notes.`;
  try {
    const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: text }], temperature: 0.3, max_tokens: 2000 }),
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch { return null; }
}

async function tryOne(url: string, text: string, src: string, tgt: string, key: string, timeout: number) {
  try {
    const body: Record<string, string> = { q: text, source: src, target: tgt, format: "text" };
    if (key) body.api_key = key;
    const r = await fetch(`${url}/translate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
    if (!r.ok) return null;
    const d = await r.json();
    return d.translatedText?.trim() || null;
  } catch { return null; }
}

async function checkHealth(url: string): Promise<boolean> {
  try {
    const r = await fetch(`${url}/languages`, { signal: AbortSignal.timeout(4000) });
    return r.ok;
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "health") {
    const localOk = await checkHealth(LOCAL_URL);
    let mirrorOk = false;
    for (const m of FALLBACK_MIRRORS) {
      if (await checkHealth(m)) { mirrorOk = true; break; }
    }
    return NextResponse.json({
      local: localOk,
      mirror: mirrorOk,
      localUrl: LOCAL_URL,
      mirrors: FALLBACK_MIRRORS,
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function POST(request: NextRequest) {
  try {
    const { text, sourceLang, targetLang, serverUrl, apiKey, config } = await request.json();
    if (!text?.trim()) return NextResponse.json({ error: "文本太短" }, { status: 400 });

    const src = sourceLang === "auto" ? "auto" : (LANG_MAP[sourceLang] || sourceLang || "auto");
    const tgt = LANG_MAP[targetLang] || targetLang || "zh-Hans";
    const key = apiKey || "";

    // 1. User-specified server
    if (serverUrl) {
      const r = await tryOne(serverUrl.replace(/\/$/, ""), text, src, tgt, key, 12000);
      if (r) return NextResponse.json({ translation: r, engine: "LibreTranslate" });
    }

    // 2. Local LibreTranslate
    const localResult = await tryOne(LOCAL_URL, text, src, tgt, key, 8000);
    if (localResult) return NextResponse.json({ translation: localResult, engine: "LibreTranslate (本地)" });

    // 3. Public mirrors
    for (const mirror of FALLBACK_MIRRORS) {
      const r = await tryOne(mirror, text, src, tgt, key, 8000);
      if (r) return NextResponse.json({ translation: r, engine: "LibreTranslate (镜像)" });
    }

    // 4. LLM fallback (when LibreTranslate is unavailable)
    if (config?.enabled && config?.apiKey) {
      const llmResult = await translateWithLLM(text, src, tgt, config);
      if (llmResult) return NextResponse.json({ translation: llmResult, engine: "LLM 回退" });
    }

    return NextResponse.json({
      error: "翻译服务不可用。请启动本地 LibreTranslate，或配置 LLM API 作为回退。命令行: libretranslate --port 5000",
    }, { status: 503 });

  } catch (error) {
    return NextResponse.json({ error: `翻译失败: ${String(error).slice(0, 150)}` }, { status: 500 });
  }
}
