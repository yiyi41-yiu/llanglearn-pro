"use client";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useStore, type VocabWord } from "@/lib/store";
import { useRouter } from "next/navigation";
import {
  Gamepad2, Search, Zap, Grid3X3, PenTool, Brain, Timer, Trophy, Star, X, RefreshCw,
  ArrowRight, Keyboard, Eye, EyeOff, Check, Sparkles, ChevronRight
} from "lucide-react";

// ════════════════════════════════════════════
// Game Hub — selects which game to play
// ════════════════════════════════════════════
const GAMES = [
  { id: "wordle", title: "Wordle 猜词", icon: "🟩", desc: "6次机会猜出5字母单词", color: "var(--accent-green)" },
  { id: "typing", title: "打字竞速", icon: "⌨️", desc: "限时拼写，测试速度与准确", color: "var(--accent-blue)" },
  { id: "wordsearch", title: "单词搜索", icon: "🔍", desc: "在字母矩阵中找出隐藏单词", color: "var(--primary)" },
  { id: "memory", title: "记忆翻牌", icon: "🧠", desc: "翻牌配对所有单词-释义对", color: "var(--accent-purple)" },
  { id: "hangman", title: "猜词游戏", icon: "💀", desc: "经典猜字母，拯救小人", color: "var(--accent-red)" },
  { id: "quiz", title: "快速问答", icon: "⚡", desc: "60秒限时回答越多越好", color: "var(--primary)" },
];

// ════════════════════════════════════════════
// Fallback data — used when vocab bank is empty
// ════════════════════════════════════════════
const FALLBACK_WORDS = [
  "LEARN", "SPEAK", "READ", "WRITE", "GRAMMAR", "VOCAB", "FLUENT",
  "EPHEMERAL", "UBIQUITOUS", "RESILIENT", "ELOQUENT", "PRAGMATIC",
  "AMBIGUOUS", "DILIGENT", "CANDID", "METICULOUS", "PROLIFIC",
  "TENACIOUS", "VERBOSE", "CONCISE", "LUCID", "COGENT",
];

const FALLBACK_PAIRS = [
  { word: "Ephemeral", def: "短暂的" },
  { word: "Ubiquitous", def: "无处不在的" },
  { word: "Resilient", def: "有韧性的" },
  { word: "Eloquent", def: "雄辩的" },
  { word: "Pragmatic", def: "务实的" },
  { word: "Ambiguous", def: "模糊的" },
];

const WORDLE_WORDS = [
  "ABOUT", "ABOVE", "ABUSE", "ACTOR", "ACUTE", "ADMIT", "ADOPT", "ADULT", "AFTER", "AGAIN",
  "AGENT", "AGREE", "AHEAD", "ALARM", "ALBUM", "ALERT", "ALIEN", "ALIGN", "ALIKE", "ALIVE",
  "ALLEY", "ALLOW", "ALONE", "ALONG", "ALTER", "AMONG", "AMPLE", "ANGEL", "ANGER", "ANGLE",
  "ANGRY", "ANIME", "ANKLE", "APART", "APPLE", "APPLY", "ARENA", "ARGUE", "ARISE", "ARMOR",
  "ARRAY", "ARROW", "ASSET", "AVOID", "AWARD", "AWARE", "BADGE", "BADLY", "BAKER", "BASES",
  "BASIC", "BASIN", "BASIS", "BEACH", "BEGAN", "BEGIN", "BEING", "BELOW", "BENCH", "BIRTH",
  "BLACK", "BLADE", "BLAME", "BLAND", "BLANK", "BLAST", "BLAZE", "BLEED", "BLEND", "BLESS",
  "BLIND", "BLOCK", "BLOOD", "BLOOM", "BOARD", "BOOST", "BOUND", "BRAIN", "BRAND", "BRAVE",
  "BREAD", "BREAK", "BREED", "BRIEF", "BRING", "BROAD", "BROWN", "BRUSH", "BUILD", "BUILT",
  "BUNCH", "BURST", "BUYER", "CABIN", "CABLE", "CARRY", "CATCH", "CAUSE", "CEASE", "CHAIN",
  "CHAIR", "CHARM", "CHART", "CHASE", "CHEAP", "CHECK", "CHEEK", "CHEST", "CHIEF", "CHILD",
  "CIVIL", "CLAIM", "CLASS", "CLEAN", "CLEAR", "CLIMB", "CLING", "CLOCK", "CLONE", "CLOSE",
  "CLOTH", "CLOUD", "COACH", "COAST", "COUNT", "COURT", "COVER", "CRACK", "CRAFT", "CRANE",
  "CRASH", "CRAZY", "CREAM", "CRIME", "CROSS", "CROWD", "CROWN", "CRUDE", "CURVE", "CYCLE",
  "DAILY", "DANCE", "DEALT", "DEATH", "DEBUT", "DELAY", "DEPTH", "DEVIL", "DIRTY", "DOUBT",
  "DOZEN", "DRAFT", "DRAIN", "DRAMA", "DRAWN", "DREAM", "DRESS", "DRIFT", "DRINK", "DRIVE",
  "EAGER", "EARLY", "EARTH", "EIGHT", "ELECT", "ELITE", "EMPTY", "ENEMY", "ENJOY", "ENTER",
  "ENTRY", "EQUAL", "ERROR", "EVENT", "EVERY", "EXACT", "EXIST", "EXTRA", "FAINT", "FAITH",
  "FALSE", "FANCY", "FATAL", "FAULT", "FEAST", "FENCE", "FEWER", "FIBER", "FIELD", "FIFTH",
  "FIFTY", "FIGHT", "FINAL", "FIRST", "FIXED", "FLAME", "FLASH", "FLEET", "FLESH", "FLOAT",
  "FLOOD", "FLOOR", "FLOUR", "FLUID", "FLUSH", "FOCAL", "FOCUS", "FORCE", "FORTH", "FORUM",
  "FOUND", "FRAME", "FRANK", "FRAUD", "FRESH", "FRONT", "FROST", "FROZE", "FRUIT", "FULLY",
  "FUNNY", "GHOST", "GIANT", "GIVEN", "GLASS", "GLOBE", "GLOOM", "GLORY", "GLOVE", "GRACE",
  "GRADE", "GRAIN", "GRAND", "GRANT", "GRAPH", "GRASP", "GRASS", "GRAVE", "GREAT", "GREEN",
  "GREET", "GRIEF", "GRIND", "GROSS", "GROUP", "GROWN", "GUARD", "GUESS", "GUEST", "GUIDE",
  "GUILT", "HABIT", "HAPPY", "HARSH", "HEART", "HEAVY", "HENCE", "HONOR", "HORSE", "HOTEL",
  "HOUSE", "HUMAN", "HUMOR", "IDEAL", "IMAGE", "IMPLY", "INDEX", "INNER", "INPUT", "IRONY",
  "ISSUE", "IVORY", "JEWEL", "JOINT", "JOKER", "JUDGE", "JUICE", "KEBAB", "KNIFE", "KNOCK",
  "KNOWN", "LABEL", "LABOR", "LARGE", "LASER", "LATER", "LAUGH", "LAYER", "LEARN", "LEASE",
  "LEAST", "LEAVE", "LEGAL", "LEMON", "LEVEL", "LEVER", "LIGHT", "LIMIT", "LINEN", "LIVER",
  "LOCAL", "LOGIC", "LOOSE", "LOWER", "LOYAL", "LUCKY", "LUNAR", "LUNCH", "MAGIC", "MAJOR",
  "MAKER", "MARCH", "MATCH", "MAYOR", "MEDIA", "MERCY", "MERGE", "MERIT", "METAL", "MIGHT",
  "MINOR", "MINUS", "MIXED", "MODEL", "MONEY", "MONTH", "MORAL", "MOTOR", "MOUNT", "MOUSE",
  "MOUTH", "MOVED", "MOVIE", "MUSIC", "NAVAL", "NERVE", "NEVER", "NEWLY", "NIGHT", "NOBLE",
  "NOISE", "NORTH", "NOTED", "NOVEL", "NURSE", "OCCUR", "OCEAN", "OFFER", "OFTEN", "OLIVE",
  "OPERA", "ORDER", "OTHER", "OUGHT", "OUTER", "OWNER", "OXIDE", "PAINT", "PANEL", "PAPER",
  "PARTY", "PASTE", "PATCH", "PAUSE", "PEACE", "PEARL", "PENAL", "PENNY", "PHASE", "PHONE",
  "PHOTO", "PIANO", "PIECE", "PILOT", "PINCH", "PITCH", "PIXEL", "PLACE", "PLAIN", "PLANE",
  "PLANT", "PLATE", "PLAZA", "PLEAD", "PLUCK", "PLUMB", "PLUME", "PLUMP", "PLUNK", "PLUSH",
  "POINT", "POLAR", "POUND", "POWER", "PRESS", "PRICE", "PRIDE", "PRIME", "PRINT", "PRIOR",
  "PRIZE", "PROBE", "PROOF", "PROUD", "PROVE", "PSALM", "PULSE", "PUPIL", "PURSE", "QUEEN",
  "QUERY", "QUEST", "QUEUE", "QUICK", "QUIET", "QUITE", "QUOTA", "QUOTE", "RADAR", "RADIO",
  "RAISE", "RALLY", "RANCH", "RANGE", "RAPID", "RATIO", "REACH", "REACT", "READY", "REALM",
  "REBEL", "REFER", "REIGN", "RELAX", "REPLY", "RIDER", "RIDGE", "RIFLE", "RIGHT", "RIGID",
  "RISKY", "RIVAL", "RIVER", "ROBIN", "ROCKY", "ROMAN", "ROUGH", "ROUND", "ROUTE", "ROYAL",
  "RUMOR", "RURAL", "SAINT", "SALAD", "SCALE", "SCARE", "SCENE", "SCOPE", "SCORE", "SENSE",
  "SERVE", "SETUP", "SEVEN", "SHADE", "SHAFT", "SHAKE", "SHALL", "SHAME", "SHAPE", "SHARE",
  "SHARK", "SHARP", "SHEEP", "SHEER", "SHEET", "SHELF", "SHELL", "SHIFT", "SHINE", "SHIRT",
  "SHOCK", "SHOOT", "SHORE", "SHORT", "SHOUT", "SIGHT", "SINCE", "SIXTH", "SIXTY", "SKILL",
  "SKULL", "SLAVE", "SLEEP", "SLICE", "SLIDE", "SLOPE", "SMALL", "SMART", "SMELL", "SMILE",
  "SMITH", "SMOKE", "SNAKE", "SOLAR", "SOLID", "SOLVE", "SORRY", "SOUND", "SOUTH", "SPACE",
  "SPARE", "SPEAK", "SPEED", "SPEND", "SPENT", "SPITE", "SPLIT", "SPOKE", "SPORT", "SQUAD",
  "STACK", "STAFF", "STAGE", "STAIN", "STAKE", "STALE", "STALL", "STAMP", "STAND", "STARK",
  "START", "STATE", "STAYS", "STEAK", "STEAL", "STEAM", "STEEL", "STEEP", "STEER", "STERN",
  "STICK", "STIFF", "STILL", "STOCK", "STONE", "STOOD", "STORE", "STORM", "STORY", "STOVE",
  "STRAP", "STRAW", "STRAY", "STRIP", "STUCK", "STUDY", "STUFF", "STYLE", "SUGAR", "SUITE",
  "SUNNY", "SUPER", "SURGE", "SWAMP", "SWEAR", "SWEEP", "SWEET", "SWEPT", "SWIFT", "SWING",
  "SWORD", "SWORE", "SWORN", "TABLE", "TASTE", "TEACH", "TEETH", "THANK", "THEFT", "THEIR",
  "THEME", "THERE", "THICK", "THIEF", "THING", "THINK", "THIRD", "THOSE", "THREE", "THREW",
  "THROW", "THUMB", "TIGER", "TIGHT", "TIMER", "TITLE", "TODAY", "TOKEN", "TOPIC", "TOTAL",
  "TOUCH", "TOUGH", "TOWEL", "TOWER", "TOXIC", "TRACE", "TRACK", "TRADE", "TRAIL", "TRAIN",
  "TRAIT", "TRASH", "TREAD", "TREND", "TRIAL", "TRIBE", "TRICK", "TRIED", "TROOP", "TRUCK",
  "TRULY", "TRUMP", "TRUNK", "TRUST", "TRUTH", "TUMOR", "TWICE", "TWINS", "ULTRA", "UNCLE",
  "UNDER", "UNION", "UNITE", "UNITY", "UNTIL", "UPPER", "UPSET", "URBAN", "USAGE", "USUAL",
  "VALID", "VALUE", "VAULT", "VENUE", "VERSE", "VIDEO", "VIGOR", "VIRAL", "VIRUS", "VISIT",
  "VITAL", "VIVID", "VOCAL", "VODKA", "VOICE", "VOTER", "WAGON", "WASTE", "WATCH", "WATER",
  "WEARY", "WEAVE", "WHEAT", "WHEEL", "WHERE", "WHICH", "WHILE", "WHITE", "WHOLE", "WHOSE",
  "WIDEN", "WIDTH", "WOMAN", "WOMEN", "WORLD", "WORRY", "WORSE", "WORST", "WORTH", "WOULD",
  "WOUND", "WRATH", "WRITE", "WRONG", "WROTE", "YACHT", "YIELD", "YOUNG", "YOUTH",
];

const FALLBACK_QUIZ_QUESTIONS = [
  { q: "What does 'ephemeral' mean?", opts: ["永恒的", "短暂的", "强大的", "复杂的"], correct: 1 },
  { q: "If I ___ you, I would go.", opts: ["am", "was", "were", "be"], correct: 2 },
  { q: "Choose the correct spelling:", opts: ["absolutly", "absolutely", "absolutley", "absoluttely"], correct: 1 },
  { q: "Synonym of 'happy'?", opts: ["Sad", "Joyful", "Angry", "Tired"], correct: 1 },
  { q: "Past tense of 'go'?", opts: ["Goed", "Went", "Gone", "Going"], correct: 1 },
  { q: "Which is a preposition?", opts: ["Run", "Under", "Happy", "Quickly"], correct: 1 },
  { q: "Antonym of 'generous'?", opts: ["Kind", "Stingy", "Rich", "Brave"], correct: 1 },
  { q: "I enjoy ___ books.", opts: ["read", "to read", "reading", "reads"], correct: 2 },
];

// ════════════════════════════════════════════
// Difficulty tiers — filter vocab by word difficulty
// ════════════════════════════════════════════
type GameDifficulty = 1 | 2 | 3 | 4;

interface DifficultyLevel {
  level: GameDifficulty;
  name: string;        // creative Chinese name
  subtitle: string;     // one-line description
  icon: string;         // emoji
  color: string;        // accent color
  vocabMinDiff: number; // inclusive min vocab difficulty filter (1-5)
  vocabMaxDiff: number; // inclusive max vocab difficulty filter
  // Game-specific params
  wordleLetters: number;    // 4-6
  wordleAttempts: number;   // 5-8
  typingSeconds: number;    // 30-90
  wordsearchSize: number;   // 8-12 grid
  wordsearchWords: number;  // 5-10
  memoryPairs: number;      // 4-10
  hangmanMaxWrong: number;  // 4-8
  quizSeconds: number;      // 30-90
}

const DIFFICULTY_LEVELS: DifficultyLevel[] = [
  {
    level: 1, name: "初窥门径", subtitle: "基础词汇 · 轻松入门", icon: "🌱", color: "var(--accent-green)",
    vocabMinDiff: 1, vocabMaxDiff: 2,
    wordleLetters: 4, wordleAttempts: 8, typingSeconds: 90, wordsearchSize: 8, wordsearchWords: 5,
    memoryPairs: 4, hangmanMaxWrong: 8, quizSeconds: 90,
  },
  {
    level: 2, name: "渐入佳境", subtitle: "常用词汇 · 稳步提升", icon: "📚", color: "var(--accent-blue)",
    vocabMinDiff: 2, vocabMaxDiff: 3,
    wordleLetters: 5, wordleAttempts: 6, typingSeconds: 60, wordsearchSize: 10, wordsearchWords: 7,
    memoryPairs: 6, hangmanMaxWrong: 6, quizSeconds: 60,
  },
  {
    level: 3, name: "游刃有余", subtitle: "进阶词汇 · 挑战自我", icon: "⚡", color: "var(--primary)",
    vocabMinDiff: 3, vocabMaxDiff: 4,
    wordleLetters: 5, wordleAttempts: 6, typingSeconds: 45, wordsearchSize: 12, wordsearchWords: 8,
    memoryPairs: 8, hangmanMaxWrong: 5, quizSeconds: 45,
  },
  {
    level: 4, name: "登峰造极", subtitle: "高阶词汇 · 极限挑战", icon: "🔥", color: "var(--accent-red)",
    vocabMinDiff: 4, vocabMaxDiff: 5,
    wordleLetters: 6, wordleAttempts: 5, typingSeconds: 30, wordsearchSize: 12, wordsearchWords: 10,
    memoryPairs: 10, hangmanMaxWrong: 4, quizSeconds: 30,
  },
];

// ════════════════════════════════════════════
// Helpers — extract words from user's vocab bank
// ════════════════════════════════════════════
function useGameWords(minLen?: number, maxLen?: number, count?: number, minDiff?: number, maxDiff?: number): string[] {
  const { vocabWords } = useStore();
  return useMemo(() => {
    let words = vocabWords
      .filter(w => minDiff === undefined || (w.difficulty >= minDiff && w.difficulty <= (maxDiff ?? 5)))
      .map(w => w.word.toUpperCase());
    if (minLen !== undefined) words = words.filter(w => w.length >= minLen);
    if (maxLen !== undefined) words = words.filter(w => w.length <= maxLen);
    if (words.length < 3) return FALLBACK_WORDS.slice(0, count || 10);
    return [...words].sort(() => Math.random() - 0.5).slice(0, count || words.length);
  }, [vocabWords, minLen, maxLen, count, minDiff, maxDiff]);
}

function useGamePairs(count: number, minDiff?: number, maxDiff?: number): { word: string; def: string }[] {
  const { vocabWords } = useStore();
  return useMemo(() => {
    const pairs = vocabWords
      .filter(w => w.definition && w.word && (minDiff === undefined || (w.difficulty >= minDiff && w.difficulty <= (maxDiff ?? 5))))
      .map(w => ({ word: w.word, def: w.definition }));
    if (pairs.length < count) return FALLBACK_PAIRS.slice(0, count);
    return [...pairs].sort(() => Math.random() - 0.5).slice(0, count);
  }, [vocabWords, count, minDiff, maxDiff]);
}

// ════════════════════════════════════════════
// Games Page shell
// ════════════════════════════════════════════
export default function GamesPage() {
  const { isLoggedIn } = useStore();
  const router = useRouter();
  const [game, setGame] = useState<string | null>(null);
  const [highScores, setHighScores] = useState<Record<string, number>>({});
  const [difficulty, setDifficulty] = useState<GameDifficulty>(2); // default 渐入佳境
  const [showDifficulty, setShowDifficulty] = useState(false);

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  useEffect(() => {
    const saved = localStorage.getItem("langlearn-scores");
    if (saved) setHighScores(JSON.parse(saved));
  }, []);

  const saveScore = (gameId: string, score: number) => {
    const updated = { ...highScores, [gameId]: Math.max(score, highScores[gameId] || 0) };
    setHighScores(updated);
    localStorage.setItem("langlearn-scores", JSON.stringify(updated));
  };

  if (!isLoggedIn) return null;

  if (!game) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-10">
          <h1 className="text-2xl font-extrabold mb-2 flex items-center justify-center gap-2">
            <Gamepad2 size={28} className="text-[var(--primary)]" /> 学习游戏中心
          </h1>
          <p className="text-sm text-[var(--muted)]">边玩边学 · 记忆效率提升 3x · 排行榜竞技</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAMES.map(g => (
            <button key={g.id} onClick={() => setGame(g.id)}
              className="glass rounded-2xl p-6 hover-glow text-center hover:border-[var(--primary)]/40 hover:-translate-y-1 transition-all group">
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform">{g.icon}</div>
              <h3 className="font-bold text-lg mb-1">{g.title}</h3>
              <p className="text-xs text-[var(--muted)] mb-3">{g.desc}</p>
              {highScores[g.id] && (
                <div className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-[var(--surface-hover)]">
                  <Trophy size={10} className="text-[var(--primary)]" /> 最高分: {highScores[g.id]}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const gameData = GAMES.find(g => g.id === game)!;
  const diffLevel = DIFFICULTY_LEVELS.find(d => d.level === difficulty)!;

  // Helper: game-specific param text for difficulty cards
  const getDifficultyParams = (d: DifficultyLevel) => {
    switch (game) {
      case "wordle": return `${d.wordleLetters}字母 · ${d.wordleAttempts}次机会`;
      case "typing": return `${d.typingSeconds}秒限时`;
      case "wordsearch": return `${d.wordsearchSize}×${d.wordsearchSize}网格 · ${d.wordsearchWords}个单词`;
      case "memory": return `${d.memoryPairs}对`;
      case "hangman": return `${d.hangmanMaxWrong}次错误机会`;
      case "quiz": return `${d.quizSeconds}秒限时`;
      default: return "";
    }
  };

  // Show difficulty picker when game is selected but difficulty not yet confirmed
  if (!showDifficulty) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setGame(null)}
              className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 text-[var(--muted)]">
              ← 返回
            </button>
            <h1 className="text-xl font-extrabold">选择难度 — {gameData.icon} {gameData.title}</h1>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {DIFFICULTY_LEVELS.map(d => (
            <button key={d.level} onClick={() => setDifficulty(d.level)}
              className={`glass rounded-2xl p-5 text-center hover:-translate-y-1 transition-all group ${
                difficulty === d.level
                  ? "ring-2 border-transparent"
                  : "hover:border-[var(--primary)]/40"
              }`}
              style={difficulty === d.level ? { borderColor: d.color, boxShadow: `0 0 20px ${d.color}20` } : {}}>
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">{d.icon}</div>
              <h3 className="font-bold text-base mb-1" style={{ color: d.color }}>{d.name}</h3>
              <p className="text-xs text-[var(--muted)] mb-2">{d.subtitle}</p>
              <p className="text-[11px] px-2 py-1 rounded-lg bg-[var(--surface-hover)] inline-block">{getDifficultyParams(d)}</p>
            </button>
          ))}
        </div>
        <div className="text-center">
          <button onClick={() => setShowDifficulty(true)}
            className="px-10 py-3.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
            开始游戏
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => setShowDifficulty(false)}
            className="p-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 text-[var(--muted)]">
            ← 返回
          </button>
          <h1 className="text-xl font-extrabold">{gameData.icon} {gameData.title}</h1>
          <span className="text-xs px-2 py-1 rounded-lg font-medium" style={{ background: `${diffLevel.color}15`, color: diffLevel.color }}>
            {diffLevel.icon} {diffLevel.name}
          </span>
        </div>
        {highScores[game] && (
          <div className="flex items-center gap-1 text-sm"><Trophy size={14} className="text-[var(--primary)]" /> 最高分 {highScores[game]}</div>
        )}
      </div>
      {game === "wordle" && <WordleGame difficulty={diffLevel} onScore={s => saveScore("wordle", s)} />}
      {game === "typing" && <TypingRace difficulty={diffLevel} onScore={s => saveScore("typing", s)} />}
      {game === "wordsearch" && <WordSearch difficulty={diffLevel} onScore={s => saveScore("wordsearch", s)} />}
      {game === "memory" && <MemoryGame difficulty={diffLevel} onScore={s => saveScore("memory", s)} />}
      {game === "hangman" && <HangmanGame difficulty={diffLevel} onScore={s => saveScore("hangman", s)} />}
      {game === "quiz" && <SpeedQuiz difficulty={diffLevel} onScore={s => saveScore("quiz", s)} />}
    </div>
  );
}

// ════════════════════════════════════════════
// WORD SEARCH — click start + end of word to select
// ════════════════════════════════════════════
function WordSearch({ difficulty, onScore }: { difficulty: DifficultyLevel; onScore: (s: number) => void }) {
  const vocabPool = useGameWords(3, difficulty.wordsearchSize + 4, undefined, difficulty.vocabMinDiff, difficulty.vocabMaxDiff);
  const gridSize = difficulty.wordsearchSize;
  const wordCount = difficulty.wordsearchWords;
  const [started, setStarted] = useState(false);
  const [words, setWords] = useState<string[]>([]);
  const [grid, setGrid] = useState<string[][]>([]);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [startCell, setStartCell] = useState<{ r: number; c: number } | null>(null);
  const [endCell, setEndCell] = useState<{ r: number; c: number } | null>(null);
  const [message, setMessage] = useState("");
  const foundRef = useRef<Set<string>>(new Set());
  const gridRef = useRef<string[][]>([]);

  // Sync refs
  useEffect(() => { foundRef.current = found; }, [found]);
  useEffect(() => { gridRef.current = grid; }, [grid]);

  const generate = useCallback(() => {
    // Pick up to wordCount random words from the pool
    const shuffled = [...vocabPool].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, wordCount);
    setWords(selected);

    const g = Array.from({ length: gridSize }, () => Array(gridSize).fill(""));
    for (const word of selected) {
      let placed = false;
      for (let attempts = 0; attempts < 100 && !placed; attempts++) {
        const dr = [-1, -1, -1, 0, 0, 1, 1, 1][Math.floor(Math.random() * 8)];
        const dc = [-1, 0, 1, -1, 1, -1, 0, 1][Math.floor(Math.random() * 8)];
        const sr = Math.floor(Math.random() * gridSize);
        const sc = Math.floor(Math.random() * gridSize);
        const er2 = sr + dr * (word.length - 1);
        const ec2 = sc + dc * (word.length - 1);
        if (er2 < 0 || er2 >= gridSize || ec2 < 0 || ec2 >= gridSize) continue;
        let ok = true;
        for (let i = 0; i < word.length && ok; i++) {
          const cr = sr + dr * i, cc = sc + dc * i;
          if (g[cr][cc] && g[cr][cc] !== word[i]) ok = false;
        }
        if (ok) {
          for (let i = 0; i < word.length; i++) {
            g[sr + dr * i][sc + dc * i] = word[i];
          }
          placed = true;
        }
      }
    }
    // Fill remaining cells
    for (let r = 0; r < gridSize; r++)
      for (let c = 0; c < gridSize; c++)
        if (!g[r][c]) g[r][c] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(Math.random() * 26)];
    setGrid(g);
    gridRef.current = g;
    setFound(new Set()); foundRef.current = new Set();
    setStartCell(null); setEndCell(null);
  }, [vocabPool]);

  const start = () => {
    setStarted(true);
    generate();
  };

  // When both start and end are selected, check the word
  useEffect(() => {
    if (!startCell || !endCell) return;
    if (startCell.r === endCell.r && startCell.c === endCell.c) return;
    const g = gridRef.current;
    const currentFound = foundRef.current;

    const dr = Math.sign(endCell.r - startCell.r);
    const dc = Math.sign(endCell.c - startCell.c);
    const dist = Math.max(Math.abs(endCell.r - startCell.r), Math.abs(endCell.c - startCell.c));

    // Must be straight line (horizontal/vertical/diagonal)
    const isDiagonal = Math.abs(endCell.r - startCell.r) === Math.abs(endCell.c - startCell.c);
    const isHorizontal = startCell.r === endCell.r;
    const isVertical = startCell.c === endCell.c;
    if (!isDiagonal && !isHorizontal && !isVertical) {
      setMessage("请沿直线选择（水平/垂直/对角线）");
      setTimeout(() => setMessage(""), 1500);
      setStartCell(null); setEndCell(null);
      return;
    }

    let word = "";
    const realStepR = isHorizontal ? 0 : dr || 0;
    const realStepC = isVertical ? 0 : dc || 0;

    for (let i = 0; i <= dist; i++) {
      const cr = startCell.r + realStepR * i;
      const cc = startCell.c + realStepC * i;
      if (cr >= 0 && cr < gridSize && cc >= 0 && cc < gridSize) {
        word += g[cr][cc];
      }
    }

    const reversed = word.split("").reverse().join("");
    if (words.includes(word) && !currentFound.has(word)) {
      const nf = new Set([...currentFound, word]);
      setFound(nf); foundRef.current = nf;
      setMessage(`✓ 找到: ${word}！`);
      if (nf.size === words.length) { onScore(1000); setMessage("🎉 全部找到！"); }
    } else if (words.includes(reversed) && !currentFound.has(reversed)) {
      const nf = new Set([...currentFound, reversed]);
      setFound(nf); foundRef.current = nf;
      setMessage(`✓ 找到: ${reversed}！`);
      if (nf.size === words.length) { onScore(1000); setMessage("🎉 全部找到！"); }
    } else if (currentFound.has(word)) {
      setMessage(`"${word}" 已经找到了`);
    } else {
      setMessage(`"${word}" 不在单词列表中`);
    }
    setTimeout(() => setMessage(""), 2000);
    setStartCell(null); setEndCell(null);
  }, [startCell, endCell, onScore, gridSize, words]);

  const highlightCells = useCallback((): Set<string> => {
    const cells = new Set<string>();
    if (!startCell || !endCell) return cells;
    const isDiagonal = Math.abs(endCell.r - startCell.r) === Math.abs(endCell.c - startCell.c);
    const isHorizontal = startCell.r === endCell.r;
    const isVertical = startCell.c === endCell.c;
    if (!isDiagonal && !isHorizontal && !isVertical) return cells;
    const dist = Math.max(Math.abs(endCell.r - startCell.r), Math.abs(endCell.c - startCell.c));
    const stepR = isHorizontal ? 0 : (endCell.r > startCell.r ? 1 : -1);
    const stepC = isVertical ? 0 : (endCell.c > startCell.c ? 1 : -1);
    for (let i = 0; i <= dist; i++) {
      const cr = startCell.r + stepR * i;
      const cc = startCell.c + stepC * i;
      cells.add(`${cr},${cc}`);
    }
    return cells;
  }, [startCell, endCell]);

  const highlighted = highlightCells();

  // Check if a cell is part of any found word (by scanning all 8 directions)
  const isFoundCell = useCallback((r: number, c: number): boolean => {
    const g = gridRef.current;
    for (const w of foundRef.current) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          let ok = true;
          for (let i = 0; i < w.length && ok; i++) {
            const cr = r + dr * i, cc = c + dc * i;
            if (cr < 0 || cr >= gridSize || cc < 0 || cc >= gridSize || g[cr]?.[cc] !== w[i]) ok = false;
          }
          if (ok) return true;
          // Also check reverse
          ok = true;
          for (let i = 0; i < w.length && ok; i++) {
            const cr = r - dr * i, cc = c - dc * i;
            if (cr < 0 || cr >= gridSize || cc < 0 || cc >= gridSize || g[cr]?.[cc] !== w[i]) ok = false;
          }
          if (ok) return true;
        }
      }
    }
    return false;
  }, [gridSize]);

  // Start screen
  if (!started) {
    return (
      <div className="text-center py-10 glass rounded-2xl hover-glow group">
        <Search size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <h2 className="font-bold text-lg mb-4">单词搜索</h2>
        <p className="text-sm mb-4" style={{ color: difficulty.color }}>难度：{difficulty.icon} {difficulty.name} · {difficulty.subtitle}</p>
        <div className="text-sm text-[var(--muted)] mb-6 space-y-1.5 max-w-xs mx-auto text-left">
          <p>• 游戏规则：在 {difficulty.wordsearchSize}×{difficulty.wordsearchSize} 字母矩阵中找出 {difficulty.wordsearchWords} 个隐藏的英文单词</p>
          <p>• 点击单词的起始字母，再点击结束字母来选中</p>
          <p>• 可以水平、垂直或对角线方向查找</p>
          <p>• 找到所有单词即可获胜，获得 1000 分</p>
          <p>• 所有单词来自你的学习词库</p>
        </div>
        <button onClick={start}
          className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
          开始游戏
        </button>
      </div>
    );
  }

  if (!grid.length) return <div className="text-center py-8">加载中...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 justify-center">
        {words.map(w => (
          <span key={w} className={`px-3 py-1 rounded-xl text-sm font-medium transition-all ${found.has(w) ? "bg-[var(--accent-green)]/15 text-[var(--accent-green)] line-through" : "bg-[var(--surface-hover)]"}`}>{w}</span>
        ))}
      </div>
      {message && <p className="text-center text-sm text-[var(--primary-light)] animate-fade-in">{message}</p>}
      <p className="text-center text-xs text-[var(--muted)]">点击单词的<strong>起始字母</strong>，再点击<strong>结束字母</strong>来选择单词</p>
      <div className="flex justify-center">
        <div className="glass rounded-2xl p-4 hover-glow group">
          <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}>
            {grid.map((row, r) => row.map((cell, c) => {
              const key = `${r},${c}`;
              const isStart = startCell?.r === r && startCell?.c === c;
              const isHl = highlighted.has(key);
              const isFd = isFoundCell(r, c);
              const cls = isStart
                ? "bg-[var(--primary)] text-white ring-2 ring-[var(--primary)]/40 scale-110 z-10"
                : isFd
                ? "bg-[var(--accent-green)]/20 text-[var(--accent-green)]"
                : isHl
                ? "bg-[var(--primary)]/20 text-[var(--primary-light)] ring-1 ring-[var(--primary)]/30"
                : "hover:bg-[var(--surface-hover)]";
              return (
                <button key={key} onClick={() => {
                  if (!startCell || (startCell.r === r && startCell.c === c)) {
                    setStartCell(startCell && startCell.r === r && startCell.c === c ? null : { r, c });
                    setEndCell(null);
                  } else {
                    setEndCell({ r, c });
                  }
                }}
                className={`w-9 h-9 rounded text-sm font-bold transition-all ${cls}`}>{cell}</button>
              );
            }))}
          </div>
        </div>
      </div>
      <div className="flex gap-3 justify-center">
        <button onClick={generate} className="px-6 py-2.5 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-2">
          <RefreshCw size={14} /> 新游戏
        </button>
        <button onClick={() => { setStartCell(null); setEndCell(null); }}
          className="px-6 py-2.5 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200">
          取消选择
        </button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════
// TYPING RACE — type words as fast as possible
// ════════════════════════════════════════════
function TypingRace({ difficulty, onScore }: { difficulty: DifficultyLevel; onScore: (s: number) => void }) {
  const words = useGameWords(3, 15, 15, difficulty.vocabMinDiff, difficulty.vocabMaxDiff);
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(difficulty.typingSeconds);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [combo, setCombo] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (started && !finished) { inputRef.current?.focus(); } }, [started, finished]);

  useEffect(() => {
    if (!started || finished) return;
    if (timeLeft <= 0) { setFinished(true); onScore(score); return; }
    const t = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(t);
  }, [started, timeLeft, finished, score, onScore]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.trim();
    setInput(val);
    if (val.toLowerCase() === words[idx]?.toLowerCase()) {
      const bonus = combo >= 3 ? 20 : 10;
      setScore(s => s + bonus);
      setCombo(c => c + 1);
      setIdx(i => (i + 1) % words.length);
      setInput("");
    }
  };

  const start = () => { setStarted(true); setTimeLeft(difficulty.typingSeconds); setScore(0); setIdx(0); setFinished(false); setCombo(0); };

  if (!started) {
    return (
      <div className="text-center py-10 glass rounded-2xl hover-glow group">
        <Keyboard size={48} className="mx-auto mb-4 text-[var(--accent-blue)]" />
        <h2 className="font-bold text-lg mb-4">打字竞速</h2>
        <p className="text-sm mb-4" style={{ color: difficulty.color }}>难度：{difficulty.icon} {difficulty.name} · {difficulty.subtitle}</p>
        <div className="text-sm text-[var(--muted)] mb-6 space-y-1.5 max-w-xs mx-auto text-left">
          <p>• 游戏规则：在 {difficulty.typingSeconds} 秒内尽可能多地正确拼写单词</p>
          <p>• 每个单词正确拼写得 10 分</p>
          <p>• 连续正确 3 次以上触发连击，每次得 20 分</p>
          <p>• 计时结束统计总得分</p>
          <p>• 所有单词来自你的学习词库</p>
        </div>
        <button onClick={start} className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>开始游戏</button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="text-center py-12 glass rounded-2xl hover-glow animate-fade-in group">
        <Trophy size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <div className="text-5xl font-extrabold mb-2 text-[var(--primary)]">{score}</div>
        <p className="text-sm text-[var(--muted)] mb-6">正确 {idx} 词 · WPM {idx}</p>
        <button onClick={start} className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>再来一局</button>
      </div>
    );
  }

  return (
    <div className="glass rounded-2xl p-8 hover-glow text-center group">
      <div className="flex justify-between text-sm mb-6">
        <span className="text-[var(--muted)]">得分: <span className="font-extrabold text-[var(--primary)]">{score}</span></span>
        <span className={`font-mono ${timeLeft <= 10 ? "text-[var(--accent-red)] animate-pulse" : "text-[var(--muted)]"}`}>
          ⏱ {timeLeft}s
        </span>
        <span className="text-[var(--muted)]">{combo >= 3 && <span className="text-[var(--accent-green)]">🔥 x{combo}</span>}</span>
      </div>
      <div className="text-4xl font-extrabold mb-6 tracking-wide text-[var(--accent-blue)]">{words[idx]}</div>
      <input ref={inputRef} type="text" value={input} onChange={handleInput}
        placeholder="输入单词..."
        className="w-full max-w-xs bg-[var(--background)] border-2 border-[var(--border)] rounded-xl px-5 py-3 text-lg text-center outline-none focus:border-[var(--primary)] transition-all duration-200" />
    </div>
  );
}

// ════════════════════════════════════════════
// WORDLE — guess the 5-letter word (QWERTY keyboard, letter coloring)
// ════════════════════════════════════════════
const KEYBOARD_ROWS = [
  "QWERTYUIOP".split(""),
  "ASDFGHJKL".split(""),
  ["Enter", ..."ZXCVBNM".split(""), "Back"],
];

function WordleGame({ difficulty, onScore }: { difficulty: DifficultyLevel; onScore: (s: number) => void }) {
  const L = difficulty.wordleLetters;
  const MAX = difficulty.wordleAttempts;
  // Filter WORDLE_WORDS to matching length
  const lengthFilteredWords = useMemo(() => WORDLE_WORDS.filter(w => w.length === L), [L]);
  const vocabAnswerWords = useGameWords(L, L, undefined, difficulty.vocabMinDiff, difficulty.vocabMaxDiff);
  // If fewer than 10 vocab words, fall back to length-filtered WORDLE_WORDS
  const answerPool = useMemo(() => {
    return vocabAnswerWords.length >= 10 ? vocabAnswerWords : lengthFilteredWords.length >= 5 ? lengthFilteredWords : WORDLE_WORDS;
  }, [vocabAnswerWords, lengthFilteredWords]);

  // Merge vocab words with WORDLE_WORDS for guess validation
  const validGuesses = useMemo(() => {
    const set = new Set(WORDLE_WORDS);
    vocabAnswerWords.forEach(w => set.add(w));
    return set;
  }, [vocabAnswerWords]);

  const [started, setStarted] = useState(false);
  const [answer, setAnswer] = useState("");
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState("");
  const [finished, setFinished] = useState(false);
  const [won, setWon] = useState(false);

  const newGame = useCallback(() => {
    const word = answerPool[Math.floor(Math.random() * answerPool.length)];
    setAnswer(word);
    setGuesses([]); setCurrent(""); setFinished(false); setWon(false);
  }, [answerPool]);

  const start = () => { setStarted(true); newGame(); };

  // Compute per-letter keyboard colors from submitted guesses
  const keyColors = useMemo(() => {
    const map: Record<string, string> = {};
    for (const guess of guesses) {
      for (let i = 0; i < L; i++) {
        const l = guess[i];
        if (l === answer[i]) {
          map[l] = "green";
        } else if (answer.includes(l) && map[l] !== "green") {
          map[l] = "yellow";
        } else if (!answer.includes(l) && !map[l]) {
          map[l] = "gray";
        }
      }
    }
    return map;
  }, [guesses, answer, L]);

  const submit = () => {
    if (current.length !== L || finished) return;
    const g = current.toUpperCase();
    if (!validGuesses.has(g)) return;
    const newGuesses = [...guesses, g];
    setGuesses(newGuesses);
    if (g === answer) {
      setWon(true); setFinished(true);
      onScore(Math.max(100, 600 - guesses.length * 100));
    } else if (newGuesses.length >= MAX) {
      setFinished(true);
    }
    setCurrent("");
  };

  // Physical keyboard handler
  useEffect(() => {
    if (finished || !started) return;
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      const key = e.key;
      if (key === "Enter") { submit(); return; }
      if (key === "Backspace") { setCurrent(c => c.slice(0, -1)); return; }
      if (/^[a-zA-Z]$/.test(key) && current.length < L) {
        setCurrent(c => c + key.toUpperCase());
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [current, finished, guesses, answer, started]);

  // Build tile rows
  const rows: string[][] = [];
  for (let i = 0; i < MAX; i++) {
    if (i < guesses.length) {
      rows.push(guesses[i].split(""));
    } else if (i === guesses.length) {
      rows.push(current.padEnd(L, " ").split(""));
    } else {
      rows.push(Array(L).fill(" "));
    }
  }

  // Start screen
  if (!started) {
    return (
      <div className="text-center py-10 glass rounded-2xl hover-glow group">
        <div className="text-5xl mb-4">🟩</div>
        <h2 className="font-bold text-lg mb-4">Wordle 猜词</h2>
        <p className="text-sm mb-4" style={{ color: difficulty.color }}>难度：{difficulty.icon} {difficulty.name} · {difficulty.subtitle}</p>
        <div className="text-sm text-[var(--muted)] mb-6 space-y-1.5 max-w-xs mx-auto text-left">
          <p>• 游戏规则：猜出 {L} 个字母的英文单词</p>
          <p>• 你有 {MAX} 次尝试机会</p>
          <p>• <span className="text-[var(--accent-green)] font-semibold">绿色</span> = 字母和位置都正确</p>
          <p>• <span className="text-[var(--primary)] font-semibold">黄色</span> = 字母正确但位置不对</p>
          <p>• <span className="text-[var(--muted)] font-semibold">灰色</span> = 字母不在单词中</p>
          <p>• 所有单词来自你的学习词库</p>
        </div>
        <button onClick={start}
          className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
          开始游戏
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-4 select-none">
      {/* Tile grid */}
      <div className="space-y-1.5">
        {rows.map((row, ri) => {
          const isSubmitted = ri < guesses.length;
          return (
            <div key={ri} className="flex gap-1.5">
              {row.map((letter, ci) => {
                let tileCls = "border-2 border-[var(--border)]";
                if (isSubmitted) {
                  if (letter === answer[ci]) {
                    tileCls = "bg-[var(--accent-green)] text-white border-[var(--accent-green)]";
                  } else if (answer.includes(letter)) {
                    tileCls = "bg-[var(--primary)] text-white border-[var(--primary)]";
                  } else {
                    tileCls = "bg-[var(--muted)]/30 text-[var(--muted)] border-[var(--muted)]/40";
                  }
                } else if (letter !== " ") {
                  tileCls = "border-2 border-[var(--foreground)]/50";
                }
                return (
                  <div key={ci} className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-extrabold transition-all duration-300 ${tileCls}`}>
                    {letter === " " ? "" : letter}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* On-screen keyboard */}
      {!finished && (
        <div className="space-y-1.5 w-full max-w-md">
          {KEYBOARD_ROWS.map((row, ri) => (
            <div key={ri} className="flex justify-center gap-1">
              {row.map((key) => {
                const isSpecial = key === "Enter" || key === "Back";
                const kc = keyColors[key] || "";
                let kcls = "bg-[var(--surface-hover)] hover:bg-[var(--primary)]/20 text-xs";
                if (kc === "green") kcls = "bg-[var(--accent-green)] text-white";
                else if (kc === "yellow") kcls = "bg-[var(--primary)] text-white";
                else if (kc === "gray") kcls = "bg-[var(--muted)]/30 text-[var(--muted)]";

                return (
                  <button
                    key={key}
                    onClick={() => {
                      if (key === "Enter") submit();
                      else if (key === "Back") setCurrent(c => c.slice(0, -1));
                      else if (current.length < L) setCurrent(c => c + key);
                    }}
                    className={`${isSpecial ? "w-12" : "w-8"} h-10 rounded font-bold transition-all ${kcls}`}
                  >
                    {key === "Back" ? "⌫" : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Submit button (shown when 5 letters typed, as fallback) */}
      {!finished && current.length === L && (
        <button onClick={submit}
          className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
          提交 (Enter)
        </button>
      )}

      {finished && (
        <div className="text-center animate-fade-in">
          <p className={`text-lg font-bold mb-2 ${won ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}`}>
            {won ? `🎉 你猜对了！(${guesses.length}/${MAX})` : `答案是: ${answer}`}
          </p>
          <button onClick={newGame}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
            新游戏
          </button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════
// MEMORY — flip cards to match word ↔ definition
// ════════════════════════════════════════════
function MemoryGame({ difficulty, onScore }: { difficulty: DifficultyLevel; onScore: (s: number) => void }) {
  const N = difficulty.memoryPairs;
  const vocabPairs = useGamePairs(N, difficulty.vocabMinDiff, difficulty.vocabMaxDiff);
  // If fewer than N pairs from vocab, fall back to FALLBACK_PAIRS
  const PAIRS = useMemo(() => {
    return vocabPairs.length >= N ? vocabPairs : FALLBACK_PAIRS;
  }, [vocabPairs, N]);

  type Card = { id: number; text: string; type: "word" | "def"; pairIdx: number; flipped: boolean; matched: boolean };

  const [started, setStarted] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [finished, setFinished] = useState(false);

  const newGame = useCallback(() => {
    const c: Card[] = [];
    PAIRS.forEach((p, i) => {
      c.push({ id: i * 2, text: p.word, type: "word", pairIdx: i, flipped: false, matched: false });
      c.push({ id: i * 2 + 1, text: p.def, type: "def", pairIdx: i, flipped: false, matched: false });
    });
    c.sort(() => Math.random() - 0.5);
    setCards(c); setFlipped([]); setMoves(0); setFinished(false);
  }, [PAIRS]);

  const start = () => { setStarted(true); newGame(); };

  const handleFlip = (card: Card) => {
    if (card.flipped || card.matched || flipped.length >= 2 || finished) return;
    const newFlipped = [...flipped, card.id];
    setFlipped(newFlipped);
    if (newFlipped.length === 2) {
      setMoves(m => m + 1);
      const [id1, id2] = newFlipped;
      const c1 = cards.find(c => c.id === id1)!;
      const c2 = cards.find(c => c.id === id2)!;
      if (c1.pairIdx === c2.pairIdx && c1.type !== c2.type) {
        setTimeout(() => {
          setCards(prev => prev.map(c => c.id === id1 || c.id === id2 ? { ...c, matched: true } : c));
          setFlipped([]);
          // Check win
          setCards(prev => {
            if (prev.every(c => c.matched || (c.id === id1 || c.id === id2))) {
              setFinished(true); onScore(Math.max(100, 600 - moves * 50));
            }
            return prev;
          });
        }, 500);
      } else {
        setTimeout(() => setFlipped([]), 800);
      }
    }
  };

  // Start screen
  if (!started) {
    return (
      <div className="text-center py-10 glass rounded-2xl hover-glow group">
        <Brain size={48} className="mx-auto mb-4 text-[var(--accent-purple)]" />
        <h2 className="font-bold text-lg mb-4">记忆翻牌</h2>
        <p className="text-sm mb-4" style={{ color: difficulty.color }}>难度：{difficulty.icon} {difficulty.name} · {difficulty.subtitle}</p>
        <div className="text-sm text-[var(--muted)] mb-6 space-y-1.5 max-w-xs mx-auto text-left">
          <p>• 游戏规则：翻牌配对所有 {N} 对单词与释义</p>
          <p>• 每次只能翻开两张牌</p>
          <p>• 单词与释义配对成功则保留，失败则翻回</p>
          <p>• 步数越少得分越高</p>
          <p>• 所有单词来自你的学习词库</p>
        </div>
        <button onClick={start}
          className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
          开始游戏
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-6">
      <div className="text-sm text-[var(--muted)]">步数: {moves}</div>
      <div className="grid grid-cols-4 gap-3 max-w-lg">
        {cards.map(card => {
          const isFlipped = flipped.includes(card.id) || card.matched;
          return (
            <button key={card.id} onClick={() => handleFlip(card)}
              disabled={card.matched}
              className={`w-28 h-20 rounded-xl border-2 text-sm font-medium transition-all duration-300 ${
                card.matched ? "border-[var(--accent-green)]/30 bg-[var(--accent-green)]/5 opacity-60" :
                isFlipped ? "border-[var(--primary)]/40 bg-[var(--primary)]/10 scale-105" :
                "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/30 cursor-pointer"
              }`}>
              <span className={card.type === "word" ? "text-[var(--accent-blue)]" : "text-[var(--accent-purple)]"}>
                {isFlipped || card.matched ? card.text : "?"}
              </span>
            </button>
          );
        })}
      </div>
      {finished && (
        <div className="text-center animate-fade-in">
          <p className="text-lg font-bold text-[var(--accent-green)] mb-2">🎉 全部配对！用了 {moves} 步</p>
          <button onClick={newGame} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>新游戏</button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════
// HANGMAN — classic word guess with English hints
// ════════════════════════════════════════════
function useHangmanWords(minDiff: number, maxDiff: number): { word: string; hint: string }[] {
  const { vocabWords } = useStore();
  return useMemo(() => {
    const candidates = vocabWords.filter(w =>
      w.word.length >= 5 && w.word.length <= 12 &&
      w.difficulty >= minDiff && w.difficulty <= maxDiff &&
      w.definition && w.definition.length > 3
    );
    if (candidates.length < 5) {
      // Fallback: use words with generated hints
      const fb = FALLBACK_WORDS.filter(w => w.length >= 5 && w.length <= 12);
      return fb.slice(0, 10).map(w => ({ word: w, hint: `${w.length} 字母单词` }));
    }
    return [...candidates]
      .sort(() => Math.random() - 0.5)
      .slice(0, 10)
      .map(w => ({ word: w.word.toUpperCase(), hint: w.definition }));
  }, [vocabWords, minDiff, maxDiff]);
}

function HangmanGame({ difficulty, onScore }: { difficulty: DifficultyLevel; onScore: (s: number) => void }) {
  const WORDS = useHangmanWords(difficulty.vocabMinDiff, difficulty.vocabMaxDiff);
  const [started, setStarted] = useState(false);
  const [word, setWord] = useState("");
  const [hint, setHint] = useState("");
  const [letterCount, setLetterCount] = useState(0);
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState(0);
  const [finished, setFinished] = useState(false);
  const [won, setWon] = useState(false);
  const maxWrong = difficulty.hangmanMaxWrong;

  const newGame = useCallback(() => {
    const pick = WORDS[Math.floor(Math.random() * WORDS.length)];
    setWord(pick.word);
    setHint(pick.hint);
    setLetterCount(pick.word.length);
    setGuessed(new Set()); setWrong(0); setFinished(false); setWon(false);
  }, [WORDS]);

  const start = () => { setStarted(true); newGame(); };

  const guess = (letter: string) => {
    if (finished || guessed.has(letter)) return;
    const newGuessed = new Set([...guessed, letter]);
    setGuessed(newGuessed);
    if (!word.includes(letter)) setWrong(w => w + 1);
    // Check win/lose
    const allGuessed = word.split("").every(l => newGuessed.has(l));
    if (allGuessed) { setWon(true); setFinished(true); onScore(Math.max(100, 600 - wrong * 100)); }
    else if (wrong + 1 >= maxWrong) { setFinished(true); }
  };

  // Start screen
  if (!started) {
    return (
      <div className="text-center py-10 glass rounded-2xl hover-glow group">
        <div className="text-5xl mb-4">💀</div>
        <h2 className="font-bold text-lg mb-4">猜词游戏</h2>
        <p className="text-sm mb-4" style={{ color: difficulty.color }}>难度：{difficulty.icon} {difficulty.name} · {difficulty.subtitle}</p>
        <div className="text-sm text-[var(--muted)] mb-6 space-y-1.5 max-w-xs mx-auto text-left">
          <p>• 游戏规则：猜出隐藏的英文单词</p>
          <p>• 每次猜一个字母，猜对显示位置</p>
          <p>• 猜错 {maxWrong} 次游戏结束</p>
          <p>• 猜错越少得分越高</p>
          <p>• 所有单词来自你的学习词库</p>
        </div>
        <button onClick={start}
          className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
          开始游戏
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-6">
      {/* ASCII hangman */}
      <div className="font-mono text-sm text-[var(--muted)] leading-tight text-center">
        <pre>{(() => {
          const pct = maxWrong > 1 ? wrong / maxWrong : 0;
          const hd = wrong >= 1;
          const bd = pct >= 0.35;
          const la = pct >= 0.5;
          const ra = pct >= 0.65;
          const ll = pct >= 0.8;
          const rl = pct >= 0.95;
          const s = (x: boolean) => x ? (hd ? "O" : " ") : " ";
          return `  +---+
  |   |
  ${hd ? "O" : " "}   |
 ${la ? "/" : " "}${bd ? "|" : " "}${ra ? "\\" : " "}  |
 ${ll ? "/" : " "} ${rl ? "\\" : " "}  |
      |
 =========`;
        })()}</pre>
      </div>

      {/* English hint */}
      <div className="text-center max-w-xs mb-2">
        <p className="text-[10px] text-[var(--muted)] uppercase tracking-wider mb-1">💡 hint</p>
        <p className="text-sm text-[var(--accent-blue)] italic leading-relaxed">"{hint}"</p>
        <p className="text-[10px] text-[var(--muted)] mt-1">{letterCount} 字母</p>
      </div>

      {/* Word display */}
      <div className="flex gap-2">
        {word.split("").map((l, i) => (
          <div key={i} className={`w-8 h-10 border-b-2 flex items-end justify-center text-xl font-extrabold pb-1 ${finished && !won && !guessed.has(l) ? "border-[var(--accent-red)] text-[var(--accent-red)]" : "border-[var(--foreground)]"}`}>
            {guessed.has(l) || (finished && !won) ? l : ""}
          </div>
        ))}
      </div>

      {/* Keyboard */}
      {!finished && (
        <div className="flex flex-wrap gap-1.5 justify-center max-w-sm">
          {Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ").map(l => {
            const g = guessed.has(l);
            const correct = word.includes(l) && g;
            const incorrect = !word.includes(l) && g;
            return (
              <button key={l} onClick={() => guess(l)} disabled={g}
                className={`w-8 h-9 rounded text-xs font-bold transition-all ${
                  correct ? "bg-[var(--accent-green)] text-white" :
                  incorrect ? "bg-[var(--accent-red)]/30 text-[var(--muted)]" :
                  "bg-[var(--surface-hover)] hover:bg-[var(--primary)]/20"
                }`}>{l}</button>
            );
          })}
        </div>
      )}

      {finished && (
        <div className="text-center animate-fade-in">
          <p className={`text-lg font-bold mb-2 ${won ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}`}>
            {won ? "🎉 你赢了！" : `💀 答案是: ${word}`}
          </p>
          <button onClick={newGame} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>新游戏</button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════
// SPEED QUIZ — 60s rapid-fire definition→word questions
// ════════════════════════════════════════════
function SpeedQuiz({ difficulty, onScore }: { difficulty: DifficultyLevel; onScore: (s: number) => void }) {
  const { vocabWords } = useStore();
  const [questions, setQuestions] = useState<{ q: string; opts: string[]; correct: number }[]>([]);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(difficulty.quizSeconds);
  const [correctCount, setCorrectCount] = useState(0);

  // Generate questions from vocab words on each game start
  const generateQuestions = useCallback((): { q: string; opts: string[]; correct: number }[] => {
    const withDefs = vocabWords.filter(w =>
      w.definition && w.word && w.word.length > 0 &&
      w.difficulty >= difficulty.vocabMinDiff && w.difficulty <= difficulty.vocabMaxDiff
    );
    if (withDefs.length < 4) return FALLBACK_QUIZ_QUESTIONS;

    const questions: { q: string; opts: string[]; correct: number }[] = [];
    const used = new Set<number>();
    const maxQ = Math.min(20, withDefs.length);

    for (let i = 0; i < maxQ; i++) {
      const idx = Math.floor(Math.random() * withDefs.length);
      const correct = withDefs[idx];
      if (used.has(correct.id)) { i--; continue; }
      used.add(correct.id);

      // Pick 3 random distractors (different from correct)
      const others = withDefs.filter(w => w.id !== correct.id);
      const shuffledDistractors = [...others].sort(() => Math.random() - 0.5);
      const distractors = shuffledDistractors.slice(0, 3);

      // Create options array and shuffle
      const opts = [correct.word, ...distractors.map(d => d.word)];
      const shuffledOpts = [...opts].sort(() => Math.random() - 0.5);
      const correctIdx = shuffledOpts.indexOf(correct.word);

      questions.push({
        q: `What word means '${correct.definition}'?`,
        opts: shuffledOpts,
        correct: correctIdx,
      });
    }

    return questions;
  }, [vocabWords, difficulty.vocabMinDiff, difficulty.vocabMaxDiff]);

  useEffect(() => {
    if (!started || finished) return;
    if (timeLeft <= 0) { setFinished(true); onScore(score); return; }
    const t = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(t);
  }, [started, timeLeft, finished, score, onScore]);

  const answer = (optIdx: number) => {
    if (questions.length === 0) return;
    const q = questions[idx % questions.length];
    if (optIdx === q.correct) { setScore(s => s + 10); setCorrectCount(c => c + 1); }
    setIdx(i => i + 1);
  };

  const start = () => {
    setQuestions(generateQuestions());
    setStarted(true); setTimeLeft(difficulty.quizSeconds); setScore(0); setIdx(0); setFinished(false); setCorrectCount(0);
  };

  // Start screen
  if (!started) {
    return (
      <div className="text-center py-10 glass rounded-2xl hover-glow group">
        <Zap size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <h2 className="font-bold text-lg mb-4">快速问答</h2>
        <p className="text-sm mb-4" style={{ color: difficulty.color }}>难度：{difficulty.icon} {difficulty.name} · {difficulty.subtitle}</p>
        <div className="text-sm text-[var(--muted)] mb-6 space-y-1.5 max-w-xs mx-auto text-left">
          <p>• 游戏规则：{difficulty.quizSeconds} 秒内尽可能多地正确回答问题</p>
          <p>• 每题根据释义选出正确的单词</p>
          <p>• 每题 4 个选项，答对得 10 分，答错不扣分</p>
          <p>• 时间结束后统计总得分</p>
          <p>• 所有题目来自你的学习词库</p>
        </div>
        <button onClick={start} className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>开始游戏</button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="text-center py-12 glass rounded-2xl hover-glow animate-fade-in group">
        <Trophy size={48} className="mx-auto mb-4 text-[var(--primary)]" />
        <div className="text-5xl font-extrabold mb-2 text-[var(--primary)]">{score}</div>
        <p className="text-sm text-[var(--muted)] mb-6">正确 {correctCount} 题</p>
        <button onClick={start} className="px-8 py-3 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 hover:opacity-90 transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>再来一局</button>
      </div>
    );
  }

  if (questions.length === 0) return <div className="text-center py-8">加载中...</div>;

  const q = questions[idx % questions.length];

  return (
    <div className="glass rounded-2xl p-8 hover-glow group">
      <div className="flex justify-between text-sm mb-6">
        <span className="text-[var(--muted)]">得分: <span className="font-extrabold text-[var(--primary)]">{score}</span></span>
        <span className={`font-mono ${timeLeft <= 10 ? "text-[var(--accent-red)] animate-pulse" : "text-[var(--muted)]"}`}>⏱ {timeLeft}s</span>
        <span className="text-[var(--muted)]">#{idx + 1}</span>
      </div>
      <p className="text-lg font-bold mb-6 text-center">{q.q}</p>
      <div className="grid grid-cols-2 gap-3">
        {q.opts.map((opt, oi) => (
          <button key={oi} onClick={() => answer(oi)}
            className="p-4 rounded-xl border border-[var(--border)] text-sm font-medium hover:border-[var(--primary)]/40 hover:bg-[var(--primary)]/5 transition-all">
            {String.fromCharCode(65 + oi)}. {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
