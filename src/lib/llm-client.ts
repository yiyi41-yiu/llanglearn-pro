"use client";
// Real LLM API client — reads config from Zustand store
// Requires API configuration to function

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  enabled: boolean;
}

export async function callLLM(messages: LLMMessage[], config: LLMConfig): Promise<string> {
  if (!config.enabled || !config.apiKey || !config.baseUrl) {
    throw new Error("LLM API 未配置，请在「设置 → 自定义 LLM」中配置 API Key");
  }

  const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: 0.7,
      max_tokens: 1024,
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`API 请求失败 (${response.status}): ${body}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("API 返回空内容");
  }
  return content;
}

// Streaming version for conversation
export async function* streamLLM(messages: LLMMessage[], config: LLMConfig): AsyncGenerator<string> {
  if (!config.enabled || !config.apiKey || !config.baseUrl) {
    throw new Error("LLM API 未配置，请在「设置 → 自定义 LLM」中配置 API Key");
  }

  const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: 0.7,
      max_tokens: 1024,
      stream: true,
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`API 请求失败 (${response.status}): ${body}`);
  }
  if (!response.body) throw new Error("API 未返回流式响应");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6).trim();
        if (data === "[DONE]") return;
        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // Skip malformed chunks
        }
      }
    }
  }
}

// Structured output helper
export async function callLLMStructured<T>(
  messages: LLMMessage[],
  config: LLMConfig,
  schema: string
): Promise<T> {
  const systemMsg: LLMMessage = {
    role: "system",
    content: `You are a JSON-only API. Always respond with valid JSON matching this structure: ${schema}. No other text.`,
  };
  const response = await callLLM([systemMsg, ...messages], config);
  // Extract JSON from possible markdown code blocks
  const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, response];
  const parsed = JSON.parse(jsonMatch[1] || response);
  return parsed;
}
