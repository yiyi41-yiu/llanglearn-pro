import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { topic, level, wordCount, includeWords, config } = await request.json();

    if (!config?.enabled || !config?.apiKey || !config?.baseUrl) {
      return NextResponse.json(
        { error: "LLM API 未配置，请在「设置 → 自定义 LLM」中配置 API Key" },
        { status: 400 }
      );
    }

    const messages = [
      {
        role: "system" as const,
        content: `You are an educational content creator. Generate an English reading passage suitable for language learners. Requirements:
- Topic: ${topic || "general interest"}
- CEFR Level: ${level || "B2"}
- Approximate length: ${wordCount || 250} words
- Must include these vocabulary words (if any): ${includeWords || "none specified"}
- Write engaging, natural English
- Include a mix of sentence structures appropriate for the level
- Add paragraph breaks for readability`,
      },
      { role: "user" as const, content: `Generate a ${level || "B2"}-level reading passage about "${topic || "an interesting topic"}".` },
    ];

    const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model || "gpt-4o", messages, temperature: 0.8, max_tokens: 1500 }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      return NextResponse.json(
        { error: `API 请求失败 (${response.status}): ${body}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    if (!text) {
      return NextResponse.json({ error: "API 返回空内容" }, { status: 500 });
    }

    // Generate comprehension questions
    const questions = generateComprehensionQuestions(text);

    return NextResponse.json({
      text,
      title: `${topic || "Article"} — ${level || "B2"} Reading`,
      level: level || "B2",
      wordCount: text.split(/\s+/).filter(Boolean).length,
      questions,
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

function generateComprehensionQuestions(text: string) {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(s => s.split(/\s+/).length > 8);
  if (sentences.length < 2) return [];

  const qs = [];
  for (let i = 0; i < Math.min(3, sentences.length); i++) {
    const s = sentences[Math.floor(Math.random() * sentences.length)];
    const words = s.split(/\s+/);
    const keyWord = words.find(w => w.length > 5 && !["however", "because", "although", "therefore"].includes(w.toLowerCase())) || words[2];
    qs.push({
      q: `What does the text suggest about "${keyWord.replace(/[.,!?]/g, '')}"?`,
      opts: [
        s.slice(0, 60).trim() + "...",
        sentences[(i + 1) % sentences.length]?.slice(0, 60).trim() + "..." || "A different idea.",
        "The opposite interpretation.",
        "Not mentioned in the text.",
      ],
      correct: 0,
    });
  }
  return qs;
}
