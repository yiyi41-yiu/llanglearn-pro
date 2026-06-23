import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { essay, prompt, config, isRevision, previousScores, previousOverall } = await request.json();

    if (!essay || essay.trim().length < 20) {
      return NextResponse.json({ error: "文章太短" }, { status: 400 });
    }

    if (!config?.enabled || !config?.apiKey || !config?.baseUrl) {
      return NextResponse.json(
        { error: "LLM API 未配置，请在「设置 → 自定义 LLM」中配置 API Key" },
        { status: 400 }
      );
    }

    const revisionContext = isRevision && previousScores
      ? `\n这是修订稿。上一稿的评分：${JSON.stringify(previousScores)}，综合 ${previousOverall}/9。请在反馈中提及哪些方面有进步，哪些仍需改进。`
      : "";

    const messages = [
      {
        role: "system" as const,
        content: `You are an expert English writing coach. Evaluate the essay comprehensively and provide constructive feedback that helps the learner improve.

Grade on 5 dimensions (0-9 scale):
- grammar: grammatical accuracy and range
- vocabulary: lexical richness, collocation, word choice
- coherence: logical flow, paragraph structure, transitions
- taskCompletion: how well the essay addresses the prompt
- naturalness: how native-like and idiomatic the language is

For corrections, focus on the most impactful errors. For feedback, give 3 specific, actionable suggestions written in a supportive tone. The improvedParagraph should be a polished version of the essay (not a completely different essay).

Always respond in this exact JSON format:
{
  "scores": { "grammar": number, "vocabulary": number, "coherence": number, "taskCompletion": number, "naturalness": number },
  "overall": number,
  "corrections": [{ "original": string, "suggestion": string, "reason": string }],
  "feedback": [string, string, string],
  "improvedParagraph": string
}${revisionContext}`,
      },
      {
        role: "user" as const,
        content: `Topic: ${prompt || "General writing"}\n\nEssay to evaluate:\n${essay}`,
      },
    ];

    const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.apiKey}` },
      body: JSON.stringify({ model: config.model || "gpt-4o", messages, temperature: 0.3, max_tokens: 2000 }),
      signal: AbortSignal.timeout(45000),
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

    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text];
    const result = JSON.parse(jsonMatch[1] || text);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
