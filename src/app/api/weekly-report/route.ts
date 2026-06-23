import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { stats, config } = await request.json();

    if (!config?.enabled || !config?.apiKey) {
      return NextResponse.json(
        { error: "LLM API 未配置，请在「设置 → 自定义 LLM」中配置 API Key" },
        { status: 400 }
      );
    }

    const messages = [
      { role: "system" as const, content: "You are a language learning assistant. Generate a weekly study report in Chinese. Structure: 1.本周概览 2.薄弱环节分析 3.与上周对比 4.下周建议。Keep it concise and motivational." },
      { role: "user" as const, content: `Based on these stats, generate a weekly report: Total hours: ${stats?.totalHours || 0}h, Streak: ${stats?.streak || 0} days, Weekly hours: ${stats?.weeklyHours || 0}h, Words mastered: ${stats?.masteredWords || 0}, Grammar: ${stats?.grammarProgress || 0}%, Vocab: ${stats?.vocabProgress || 0}%, Reading: ${stats?.readingProgress || 0}%, Writing: ${stats?.writingProgress || 0}%, Translation: ${stats?.translationProgress || 0}%` },
    ];

    const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model || "gpt-4o", messages, temperature: 0.5, max_tokens: 800 }),
      signal: AbortSignal.timeout(20000),
    });

    if (!resp.ok) {
      const body = await resp.text().catch(() => "");
      return NextResponse.json(
        { error: `API 请求失败 (${resp.status}): ${body}` },
        { status: resp.status }
      );
    }

    const data = await resp.json();
    const report = data.choices?.[0]?.message?.content || "";

    if (!report) {
      return NextResponse.json({ error: "API 返回空内容" }, { status: 500 });
    }

    return NextResponse.json({ report, generatedAt: new Date().toISOString() });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
