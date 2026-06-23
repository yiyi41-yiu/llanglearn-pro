"use client";
// TED talks data — fetched live from TED.com or via API

export interface TEDTalk {
  id: string;
  slug: string;
  title: string;
  speaker: string;
  description: string;
  duration: string;
  views: string;
  transcript: string;
  topics: string[];
  thumbnailUrl: string;
}

// Question generator — creates multiple-choice questions from any transcript
export interface TEDQuestion {
  q: string;
  opts: string[];
  correct: number;
  sourceSentence: string;
}

export function generateQuestions(transcript: string, count: number = 5): TEDQuestion[] {
  // Split into sentences
  const sentences = transcript
    .split(/(?<=[.!?])\s+/)
    .filter(s => {
      const words = s.split(/\s+/).length;
      return words >= 10 && words <= 40; // Reasonable sentence length
    });

  if (sentences.length < count) {
    // Not enough sentences, return what we have
    return sentences.slice(0, Math.max(3, sentences.length)).map((s, i) => ({
      q: `What does the speaker say in this excerpt?`,
      opts: [
        s.slice(0, 50) + "...",
        sentences[(i + 1) % sentences.length]?.slice(0, 50) + "..." || "Different idea...",
        sentences[(i + 2) % sentences.length]?.slice(0, 50) + "..." || "Another idea...",
        "The speaker does not mention this.",
      ],
      correct: 0,
      sourceSentence: s,
    }));
  }

  // Shuffle and pick sentences
  const shuffled = [...sentences].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, count);

  return selected.map((sentence) => {
    return generateSingleQuestion(sentence, sentences);
  });
}

function generateSingleQuestion(sentence: string, allSentences: string[]): TEDQuestion {
  const lowerSentence = sentence.toLowerCase();

  // Try various question patterns
  const patterns = [
    // Pattern 1: Number/date question
    () => {
      const numMatch = sentence.match(/(\d+)\s*(million|billion|thousand|percent|years|days|weeks|months|hours|minutes)/i);
      if (!numMatch) return null;
      const num = parseInt(numMatch[1]);
      const distractors = [num + 1, num + 2, num * 2, Math.max(1, num - 1)]
        .filter(n => n !== num && n > 0)
        .slice(0, 3);
      return {
        q: `According to the speaker, what is the number mentioned?`,
        opts: [
          String(num),
          ...distractors.map(String),
        ].slice(0, 4),
        correct: 0,
        sourceSentence: sentence,
      };
    },

    // Pattern 2: "What did X say/do?" question
    () => {
      const nameMatch = sentence.match(/([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s(?:said|believes|found|discovered|explains|argues|studied|created|developed|wrote|built)/);
      if (!nameMatch) return null;
      const name = nameMatch[1];
      return {
        q: `What did ${name} ${nameMatch[0].split(/\s+/).slice(-1)[0]}?`,
        opts: [
          sentence.slice(sentence.indexOf(name) + name.length + 1, sentence.indexOf(name) + name.length + 60).trim() + "...",
          "A completely different theory.",
          "A book about their experiences.",
          "Statistical analysis of data.",
        ],
        correct: 0,
        sourceSentence: sentence,
      };
    },

    // Pattern 3: Key concept definition
    () => {
      const conceptMatch = sentence.match(/(?:call(?:ed)?\s+(?:it|this)\s+|(?:the\s+)?term\s+|(?:known|referred)\s+to\s+as\s+)?['""]?([a-zA-Z\s]{4,30})['""]?\s*(?:is|are|was|were|means?|refers?\s+to)/i);
      if (!conceptMatch) return null;
      const concept = conceptMatch[1].trim();
      return {
        q: `How does the speaker describe "${concept}"?`,
        opts: [
          sentence.split(/(?:is|are|was|were|means|refers to)/i).slice(1).join(" ").trim().slice(0, 60) + "...",
          `Something completely unrelated to ${concept}.`,
          `A minor detail mentioned elsewhere.`,
          `The speaker does not define this term.`,
        ],
        correct: 0,
        sourceSentence: sentence,
      };
    },

    // Pattern 4: Why question
    () => {
      if (!lowerSentence.includes("because") && !lowerSentence.includes("why")) return null;
      const whyPart = sentence.match(/(?:because|the reason|this is why|that's why)\s+(.{20,80})/i);
      if (!whyPart) return null;
      const reason = whyPart[1];
      return {
        q: `What reason does the speaker give?`,
        opts: [
          reason.slice(0, 60).trim() + "...",
          allSentences[Math.floor(Math.random() * allSentences.length)]?.slice(0, 60).trim() + "..." || "A different explanation.",
          "Financial considerations.",
          "Social pressure and expectations.",
        ],
        correct: 0,
        sourceSentence: sentence,
      };
    },

    // Pattern 5: Main idea / summary question
    () => {
      const cleanText = sentence.replace(/^(so|and|but|well|now|you know|I mean|actually|basically|essentially)\s*,?\s*/i, "");
      return {
        q: "What point does the speaker make in this part of the talk?",
        opts: [
          cleanText.slice(0, 70).trim() + "...",
          allSentences[Math.floor(Math.random() * allSentences.length)]?.slice(0, 70).trim() + "..." || "A contrasting viewpoint.",
          "The opposite of what was stated.",
          "An unrelated personal story.",
        ],
        correct: 0,
        sourceSentence: sentence,
      };
    },
  ];

  // Try each pattern in order, fall back to pattern 5 (main idea)
  for (const pattern of patterns) {
    const result = pattern();
    if (result) return result;
  }

  // Ultimate fallback
  return {
    q: "What does the speaker express in this section?",
    opts: [
      sentence.slice(0, 70).trim() + "...",
      allSentences[Math.floor(Math.random() * allSentences.length)]?.slice(0, 70).trim() + "...",
      "Something not mentioned in the talk.",
      "A completely different topic.",
    ],
    correct: 0,
    sourceSentence: sentence,
  };
}

// Function to scrape TED transcript via server API
export async function fetchTEDTranscript(url: string): Promise<{ title: string; speaker: string; transcript: string } | null> {
  try {
    const response = await fetch(`/api/ted?url=${encodeURIComponent(url)}`);
    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch {
    return null;
  }
}
