/**
 * Free Dictionary API client — dictionaryapi.dev
 * No API key required. Data sourced from Wiktionary (CC BY-SA 3.0).
 *
 * Endpoint: GET https://api.dictionaryapi.dev/api/v2/entries/en/<word>
 *
 * Returns: definitions, phonetics (text + audio URL), parts of speech,
 *          example sentences, synonyms, antonyms for each meaning.
 */

export interface DictPhonetic {
  text?: string;
  audio?: string;
}

export interface DictDefinition {
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

export interface DictMeaning {
  partOfSpeech: string;
  definitions: DictDefinition[];
  synonyms?: string[];
  antonyms?: string[];
}

export interface DictEntry {
  word: string;
  phonetic?: string;
  phonetics?: DictPhonetic[];
  meanings: DictMeaning[];
  sourceUrls?: string[];
}

export interface EnrichedWordData {
  word: string;
  phonetic: string;
  audioUrl: string | null;
  partOfSpeech: string;
  definitions: string[];
  examples: string[];
  synonyms: string[];
  antonyms: string[];
  allMeanings: Array<{ pos: string; def: string }>;
}

// In-memory cache to avoid repeated API calls
const cache = new Map<string, EnrichedWordData | null>();

/**
 * Fetch word data from the free dictionary API.
 * Returns null if the word is not found or the API is unavailable.
 */
export async function fetchWordData(word: string): Promise<EnrichedWordData | null> {
  const key = word.toLowerCase().trim();
  if (cache.has(key)) return cache.get(key)!;

  try {
    // Use local API proxy to avoid CORS issues
    const resp = await fetch(
      `/api/dictionary?word=${encodeURIComponent(key)}`,
      { signal: AbortSignal.timeout(10000) }
    );

    if (!resp.ok) {
      cache.set(key, null);
      return null;
    }

    const data: DictEntry[] = await resp.json();
    if (!data || data.length === 0) {
      cache.set(key, null);
      return null;
    }

    const entry = data[0];

    // Extract best phonetic
    let phonetic = entry.phonetic || "";
    let audioUrl: string | null = null;
    if (entry.phonetics && entry.phonetics.length > 0) {
      for (const p of entry.phonetics) {
        if (p.text && !phonetic) phonetic = p.text;
        if (p.audio && !audioUrl) audioUrl = p.audio;
        if (phonetic && audioUrl) break;
      }
    }

    // Flatten all definitions, examples, synonyms, antonyms
    const definitions: string[] = [];
    const examples: string[] = [];
    const synonyms: string[] = [];
    const antonyms: string[] = [];
    const allMeanings: Array<{ pos: string; def: string }> = [];

    // Pick the most common part of speech (first meaning)
    const primaryPos = entry.meanings[0]?.partOfSpeech || "";

    for (const meaning of entry.meanings) {
      if (meaning.synonyms) {
        for (const s of meaning.synonyms) {
          if (!synonyms.includes(s)) synonyms.push(s);
        }
      }
      if (meaning.antonyms) {
        for (const a of meaning.antonyms) {
          if (!antonyms.includes(a)) antonyms.push(a);
        }
      }
      for (const def of meaning.definitions) {
        if (def.definition) {
          definitions.push(def.definition);
          allMeanings.push({ pos: meaning.partOfSpeech, def: def.definition });
        }
        if (def.example && !examples.includes(def.example)) {
          examples.push(def.example);
        }
        if (def.synonyms) {
          for (const s of def.synonyms) {
            if (!synonyms.includes(s)) synonyms.push(s);
          }
        }
        if (def.antonyms) {
          for (const a of def.antonyms) {
            if (!antonyms.includes(a)) antonyms.push(a);
          }
        }
      }
    }

    const result: EnrichedWordData = {
      word: entry.word || word,
      phonetic: phonetic || `/${word}/`,
      audioUrl,
      partOfSpeech: primaryPos,
      definitions: definitions.slice(0, 5),
      examples: examples.slice(0, 3),
      synonyms: synonyms.slice(0, 10),
      antonyms: antonyms.slice(0, 10),
      allMeanings,
    };

    cache.set(key, result);
    return result;
  } catch {
    cache.set(key, null);
    return null;
  }
}

/**
 * Batch fetch word data. Returns only successful results.
 */
export async function fetchWordDataBatch(
  words: string[],
  onProgress?: (done: number, total: number) => void
): Promise<Map<string, EnrichedWordData>> {
  const results = new Map<string, EnrichedWordData>();
  const toFetch = [...new Set(words.map(w => w.toLowerCase().trim()))];

  let done = 0;
  // Fetch in parallel batches of 6 to be kind to the API
  const batchSize = 6;
  for (let i = 0; i < toFetch.length; i += batchSize) {
    const batch = toFetch.slice(i, i + batchSize);
    const batchResults = await Promise.allSettled(
      batch.map(word => fetchWordData(word))
    );
    batchResults.forEach((result, idx) => {
      if (result.status === "fulfilled" && result.value) {
        results.set(batch[idx], result.value);
      }
      done++;
      onProgress?.(done, toFetch.length);
    });
  }

  return results;
}

/**
 * Clear the in-memory cache (useful when switching datasets).
 */
export function clearDictionaryCache() {
  cache.clear();
}
