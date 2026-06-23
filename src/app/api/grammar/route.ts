import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { question, grammarPoint, userLevel, history, config } = await request.json();

    if (!config?.enabled || !config?.apiKey || !config?.baseUrl) {
      return NextResponse.json(
        { error: "LLM API 未配置，请在「设置 → 自定义 LLM」中配置 API Key" },
        { status: 400 }
      );
    }

    const systemPrompt = `You are an expert English grammar teacher. The student is at ${userLevel || "B2"} CEFR level.

Rules for your response:
1. First, give a SHORT direct answer (1-2 sentences) to the question
2. Then provide 1-2 example sentences with brief explanations
3. If relevant, mention 1 common mistake students make
4. Keep everything concise — under 200 words total
5. Use Chinese for explanations, English for examples and grammar terms
6. Match your explanation depth to the student's ${userLevel || "B2"} level

Current grammar topic: ${grammarPoint || "English grammar"}`;

    const messages: Array<{ role: string; content: string }> = [
      { role: "system", content: systemPrompt },
    ];

    // Include conversation history for context (last 6 messages max)
    if (history && Array.isArray(history)) {
      const recent = history.slice(-6);
      messages.push(...recent);
    } else {
      messages.push({ role: "user", content: question || "Explain this grammar point" });
    }

    const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model || "gpt-4o", messages, temperature: 0.5, max_tokens: 800 }),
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
    const reply = data.choices?.[0]?.message?.content || "";

    if (!reply) {
      return NextResponse.json({ error: "API 返回空内容" }, { status: 500 });
    }

    return NextResponse.json({ reply });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
