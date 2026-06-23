import { NextRequest, NextResponse } from "next/server";

// Proxy for the free Dictionary API (dictionaryapi.dev)
// Avoids CORS issues by routing through the Next.js server
const DICT_API = "https://api.dictionaryapi.dev/api/v2/entries/en";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const word = searchParams.get("word");

  if (!word || word.trim().length < 1) {
    return NextResponse.json({ error: "Missing word parameter" }, { status: 400 });
  }

  try {
    const resp = await fetch(`${DICT_API}/${encodeURIComponent(word.trim())}`, {
      signal: AbortSignal.timeout(10000),
    });

    if (!resp.ok) {
      return NextResponse.json({ error: `Word not found (${resp.status})` }, { status: resp.status });
    }

    const data = await resp.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Dictionary API unavailable" }, { status: 502 });
  }
}
