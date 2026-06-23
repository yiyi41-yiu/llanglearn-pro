import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { messages, scenarioPrompt, config } = await request.json();

    if (!config?.enabled || !config?.apiKey || !config?.baseUrl) {
      return NextResponse.json(
        { error: "LLM API 未配置，请在「设置 → 自定义 LLM」中配置 API Key" },
        { status: 400 }
      );
    }

    const systemMsg = {
      role: "system" as const,
      content: scenarioPrompt || "You are a friendly English conversation partner. Keep responses natural and concise. Help the user practice English.",
    };

    const allMessages = [systemMsg, ...(messages || [])];

    const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model || "gpt-4o", messages: allMessages, temperature: 0.8, max_tokens: 500 }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      const msg = response.status === 429
        ? "API 请求过于频繁（429 限流），请稍后重试"
        : response.status === 401 || response.status === 403
        ? "API Key 无效或权限不足，请在设置中更新配置"
        : `API 请求失败 (${response.status})`;
      return NextResponse.json(
        { error: msg },
        { status: response.status }
      );
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    if (!text) {
      return NextResponse.json({ error: "API 返回空内容" }, { status: 500 });
    }

    return NextResponse.json({ reply: text });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
