import { NextRequest, NextResponse } from "next/server";

// Server-side TED transcript scraper
// TED transcript pages follow the pattern: https://www.ted.com/talks/{slug}/transcript

async function scrapeTEDTranscript(url: string): Promise<{ title: string; speaker: string; transcript: string } | null> {
  try {
    // Ensure it's a TED URL
    if (!url.includes("ted.com/talks/")) {
      return null;
    }

    // Normalize to transcript URL
    let transcriptUrl = url;
    if (!transcriptUrl.includes("/transcript")) {
      transcriptUrl = url.replace(/\/$/, "") + "/transcript";
    }
    // Force English
    if (!transcriptUrl.includes("language=")) {
      transcriptUrl += (transcriptUrl.includes("?") ? "&" : "?") + "language=en";
    }

    const response = await fetch(transcriptUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) return null;

    const html = await response.text();

    // Extract title
    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    let title = titleMatch ? titleMatch[1].replace(/\s*\|\s*TED.*$/, "").trim() : "TED Talk";

    // Extract speaker name from meta or breadcrumb
    const speakerMatch = html.match(/"author"\s*:\s*"([^"]+)"/) ||
                         html.match(/<meta[^>]+name="author"[^>]+content="([^"]+)"/i) ||
                         html.match(/speakerName['"]?\s*:\s*['"]([^'"]+)['"]/);
    const speaker = speakerMatch ? speakerMatch[1] : "Unknown Speaker";

    // Extract transcript paragraphs
    // TED transcript pages have text in specific div blocks
    const transcriptParts: string[] = [];

    // Try multiple patterns for transcript extraction
    // Pattern 1: JSON-LD data
    const jsonLdMatch = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
    if (jsonLdMatch) {
      try {
        const json = JSON.parse(jsonLdMatch[1]);
        if (json.description) {
          transcriptParts.push(json.description);
        }
      } catch {}
    }

    // Pattern 2: Grid rows with transcript text (current TED layout)
    const gridRowRegex = /<div[^>]*class="[^"]*Grid--row[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g;
    const rowMatches = html.match(gridRowRegex);
    if (rowMatches) {
      for (const row of rowMatches) {
        // Extract just the text content
        const textMatch = row.match(/>([^<]{20,})</);
        if (textMatch) {
          const text = textMatch[1].trim();
          if (text && !transcriptParts.includes(text)) {
            transcriptParts.push(text);
          }
        }
      }
    }

    // Pattern 3: Generic paragraph extraction from transcript section
    if (transcriptParts.length < 5) {
      // Look for transcript section
      const transcriptSection = html.match(/transcript[\s\S]{0,5000}?(?=<div[^>]*class="[^"]*footer|$)/i);
      if (transcriptSection) {
        const paragraphMatches = transcriptSection[0].match(/>([^<]{30,200})</g);
        if (paragraphMatches) {
          for (const pm of paragraphMatches) {
            const text = pm.replace(/^>|<$/g, "").trim();
            if (text && text.length > 30 && !transcriptParts.includes(text)) {
              transcriptParts.push(text);
            }
          }
        }
      }
    }

    // Clean up transcripts
    let transcript = transcriptParts
      .map(t => t.replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;/g, "'").replace(/&rsquo;/g, "'").replace(/&lsquo;/g, "'").replace(/&rdquo;/g, '"').replace(/&ldquo;/g, '"').replace(/&mdash;/g, "—").replace(/&ndash;/g, "–"))
      .filter((t, i, arr) => arr.indexOf(t) === i)
      .join(" ");

    // If we got a very short transcript, it probably failed
    if (transcript.length < 100) return null;

    return { title, speaker, transcript };
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");

  if (!url) {
    return NextResponse.json(
      { error: "Missing 'url' parameter. Provide a TED talk URL." },
      { status: 400 }
    );
  }

  try {
    const result = await scrapeTEDTranscript(url);

    if (!result) {
      return NextResponse.json(
        { error: "Could not extract transcript from this URL. Make sure it's a valid TED.com talk URL.", url },
        { status: 404 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch TED transcript", detail: String(error) },
      { status: 500 }
    );
  }
}
