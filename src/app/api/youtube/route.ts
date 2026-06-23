import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    if (!url || (!url.includes("youtube.com/watch") && !url.includes("youtu.be"))) {
      return NextResponse.json({ error: "需要有效的 YouTube 链接" }, { status: 400 });
    }

    // Fetch the video page for title and description
    let title = "YouTube Video";
    let description = "";
    try {
      const resp = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; LangLearnBot/1.0)" },
        signal: AbortSignal.timeout(10000),
      });
      if (resp.ok) {
        const html = await resp.text();
        const titleMatch = html.match(/<title>([^<]+)<\/title>/);
        if (titleMatch) title = titleMatch[1].replace(" - YouTube", "").trim();
        const descMatch = html.match(/"shortDescription":"([^"]+)"/);
        if (descMatch) description = descMatch[1].replace(/\\n/g, " ");
      }
    } catch {
      // Page fetch failed — return what we have
    }

    // Note: YouTube captions require OAuth authentication via YouTube Data API v3
    // To get captions, configure a YouTube Data API key and use the captions.list endpoint

    return NextResponse.json({
      title,
      description: description || "",
      transcript: null,
      url,
      note: "YouTube 字幕需要 YouTube Data API v3 密钥。请在设置中配置 YouTube API 密钥以获取字幕。",
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
