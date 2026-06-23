"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface User {
  email: string;
  name: string;
  level: string;
  targetLanguage: string;
  subscription: "free" | "pro" | "team";
  learningStage?: LearningStage;  // segmented learning path
}

// Learning stage system — age/grade/exam-based segmentation
export type LearningStage =
  | "primary"    // 小学英语 (3-6年级, ~600词)
  | "junior"     // 初中英语 (7-9年级, ~1500词)
  | "senior"     // 高中英语 (10-12年级, ~3500词)
  | "cet4"       // 大学英语四级 (~4500词)
  | "cet6"       // 大学英语六级 (~6000词)
  | "tem4"       // 英语专业四级 (~8000词)
  | "tem8"       // 英语专业八级 (~13000词)
  | "ielts"      // 雅思 (A类/G类)
  | "toefl"      // 托福
  | "adult"      // 成人通用英语
  | "business";  // 商务英语

export interface StageMeta {
  id: LearningStage;
  label: string;
  category: string;        // "中小学" | "大学考试" | "留学" | "成人"
  description: string;
  vocabSize: number;        // estimated target vocabulary
  cefrLevel: string;       // approximate CEFR mapping
  wordLists: string[];     // suggested vocab import presets
  grammarPriority: string[]; // grammar points to focus on first
  readingLevel: string;     // default reading difficulty
  icon: string;
}

export const STAGE_CONFIG: Record<LearningStage, StageMeta> = {
  primary: { id: "primary", label: "小学英语", category: "中小学", description: "3-6年级，打好语音和基础词汇", vocabSize: 600, cefrLevel: "A1", wordLists: ["小学核心词汇", "小学拓展词汇"], grammarPriority: ["be-verb", "there-be", "nouns", "articles"], readingLevel: "A1", icon: "🎒" },
  junior: { id: "junior", label: "初中英语", category: "中小学", description: "7-9年级，建立语法框架和阅读能力", vocabSize: 1500, cefrLevel: "A2", wordLists: ["初中核心词汇", "中考高频词", "初中短语搭配"], grammarPriority: ["tenses", "comparative", "passive", "modals", "prepositions"], readingLevel: "A2", icon: "📘" },
  senior: { id: "senior", label: "高中英语", category: "中小学", description: "10-12年级，高考导向，系统语法+阅读写作", vocabSize: 3500, cefrLevel: "B1", wordLists: ["高中核心词汇", "高考高频词", "高考短语搭配"], grammarPriority: ["relative", "reported", "conditionals", "subjunctive", "gerund"], readingLevel: "B1", icon: "📙" },
  cet4: { id: "cet4", label: "大学四级", category: "大学考试", description: "CET-4，学术基础词汇+听力阅读", vocabSize: 4500, cefrLevel: "B1", wordLists: ["四级核心词汇", "四级高频词", "四级听力场景词"], grammarPriority: ["passive", "subjunctive", "inversion", "cleft", "gerund"], readingLevel: "B1", icon: "🎓" },
  cet6: { id: "cet6", label: "大学六级", category: "大学考试", description: "CET-6，学术词汇+高级阅读+翻译写作", vocabSize: 6000, cefrLevel: "B2", wordLists: ["六级核心词汇", "六级高频词", "六级翻译词汇"], grammarPriority: ["inversion", "cleft", "subjunctive", "conjunctions", "relative"], readingLevel: "B2", icon: "🎓" },
  tem4: { id: "tem4", label: "专四 TEM-4", category: "大学考试", description: "英语专业四级，语言知识+听力+写作", vocabSize: 8000, cefrLevel: "B2", wordLists: ["专四核心词汇", "专四语法词汇", "专四听力词汇"], grammarPriority: ["subjunctive", "inversion", "cleft", "conditionals", "passive", "gerund"], readingLevel: "B2", icon: "📜" },
  tem8: { id: "tem8", label: "专八 TEM-8", category: "大学考试", description: "英语专业八级，高级语言运用+文学+翻译", vocabSize: 13000, cefrLevel: "C1", wordLists: ["专八核心词汇", "专八文学词汇", "专八翻译词汇"], grammarPriority: ["inversion", "cleft", "subjunctive", "conditional-mixed", "passive-complex"], readingLevel: "C1", icon: "📜" },
  ielts: { id: "ielts", label: "雅思 IELTS", category: "留学", description: "学术/培训类，听说读写综合", vocabSize: 8000, cefrLevel: "B2-C1", wordLists: ["雅思核心词汇", "雅思学术词汇", "雅思听力场景词", "雅思写作词汇"], grammarPriority: ["passive", "subjunctive", "conditionals", "relative", "inversion", "cleft"], readingLevel: "B2", icon: "🌍" },
  toefl: { id: "toefl", label: "托福 TOEFL", category: "留学", description: "学术英语，听力阅读为主+口语写作", vocabSize: 8000, cefrLevel: "B2-C1", wordLists: ["托福核心词汇", "托福学术词汇", "托福听力场景词"], grammarPriority: ["passive", "conditionals", "relative", "subjunctive", "inversion"], readingLevel: "B2", icon: "🌍" },
  adult: { id: "adult", label: "成人通用", category: "成人", description: "日常交流、旅行、工作场景英语", vocabSize: 4000, cefrLevel: "A2-B2", wordLists: ["日常交流词汇", "旅行英语词汇", "职场英语词汇"], grammarPriority: ["tenses", "comparative", "passive", "modals", "conditionals"], readingLevel: "A2", icon: "💼" },
  business: { id: "business", label: "商务英语", category: "成人", description: "会议、邮件、谈判、演示等职场场景", vocabSize: 5000, cefrLevel: "B1-B2", wordLists: ["商务核心词汇", "商务邮件词汇", "会议谈判词汇", "财务英语词汇"], grammarPriority: ["passive", "conditionals", "modals", "reported", "inversion"], readingLevel: "B1", icon: "💼" },
};

// ═══ Stage-based content filtering helpers ═══

// CEFR level ordering for comparison
const CEFR_ORDER: Record<string, number> = { "A1": 0, "A2": 1, "B1": 2, "B2": 3, "C1": 4, "C2": 5 };

// Get the maximum appropriate CEFR level for a stage
export function getStageMaxLevel(stage: LearningStage): string {
  const meta = STAGE_CONFIG[stage];
  if (!meta) return "B1";
  const levels = meta.cefrLevel.split("-");
  return levels[levels.length - 1]; // take the highest level
}

// Get the minimum appropriate CEFR level for a stage
export function getStageMinLevel(stage: LearningStage): string {
  const meta = STAGE_CONFIG[stage];
  if (!meta) return "A1";
  const levels = meta.cefrLevel.split("-");
  return levels[0];
}

// Check if a grammar point level is appropriate for a stage
export function isGrammarPointAppropriate(grammarLevel: string, stage: LearningStage): boolean {
  const minStageLevel = getStageMinLevel(stage);
  const maxStageLevel = getStageMaxLevel(stage);
  const grammarOrder = CEFR_ORDER[grammarLevel] ?? 2;
  const minOrder = CEFR_ORDER[minStageLevel] ?? 0;
  const maxOrder = CEFR_ORDER[maxStageLevel] ?? 2;
  // Grammar point should be at or slightly above the stage's level
  // Don't show C1 grammar to A1 students, but allow B1 students to see B2 grammar
  return grammarOrder >= minOrder && grammarOrder <= maxOrder + 1;
}

// Get priority-ordered grammar point IDs for a stage
export function getStageGrammarPriority(stage: LearningStage): string[] {
  return STAGE_CONFIG[stage]?.grammarPriority || [];
}

// Get appropriate reading level for a stage
export function getStageReadingLevel(stage: LearningStage): string {
  return STAGE_CONFIG[stage]?.readingLevel || "B1";
}

// Map exam type names to learning stages
export const EXAM_STAGE_MAP: Record<string, LearningStage[]> = {
  "通用英语": ["adult", "primary", "junior"],
  "雅思 IELTS": ["ielts"],
  "托福 TOEFL": ["toefl"],
  "四级 CET-4": ["cet4"],
  "六级 CET-6": ["cet6"],
  "考研英语": ["cet6", "tem4"],
};

export interface ApiConfig {
  id: string;
  name: string;
  type: "LLM" | "Translation" | "TTS" | "ASR";
  baseUrl: string;
  model: string;
  status: "connected" | "disconnected" | "error";
  callsThisMonth: number;
}

export interface Plugin {
  id: string;
  name: string;
  type: "content" | "tool" | "ai";
  description: string;
  author: string;
  installed: boolean;
  icon: string;
  rating: number;
}

export interface VocabWord {
  id: number;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  difficulty: number;
  lastReviewed: string | null;
  ease: number;
  interval: number;
  frequency?: number;
  imageUrl?: string;
  synonyms?: string[];
  antonyms?: string[];
  rootAnalysis?: string;
  tags?: string[];          // custom user tags e.g. ["IELTS", "biology"]
  isPhrase?: boolean;       // true for multi-word phrases
}

export interface CustomLLMConfig {
  provider: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  enabled: boolean;
}

export interface WritingFeedback {
  scores: { grammar: number; vocabulary: number; coherence: number; taskCompletion: number; naturalness: number };
  overall: number;
  corrections: Array<{ original: string; suggestion: string; reason: string }>;
  feedback: string[];
  improvedParagraph: string;
}

export interface WritingDraft {
  text: string;
  createdAt: string;        // ISO timestamp
  feedback?: WritingFeedback; // present after AI grading
  revisionNumber: number;    // 1, 2, 3...
}

export interface WritingSession {
  id: string;
  topicId: string;
  topicTitle: string;
  topicType: string;
  prompt: string;
  createdAt: string;
  updatedAt: string;
  drafts: WritingDraft[];   // ordered by revision number
}

interface AppState {
  // Auth
  user: User | null;
  isLoggedIn: boolean;
  login: (username: string, password: string, stage?: LearningStage) => Promise<boolean>;
  register: (username: string, password: string, stage?: LearningStage) => Promise<boolean>;
  logout: () => void;
  upgradeSubscription: (tier: "free" | "pro" | "team") => void;
  setLearningStage: (stage: LearningStage) => void;

  // Theme (dark only by design, but toggle for demo)
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  // API Configs
  apiConfigs: ApiConfig[];
  addApiConfig: (config: Omit<ApiConfig, "id" | "status" | "callsThisMonth">) => void;
  removeApiConfig: (id: string) => void;
  toggleApiStatus: (id: string) => void;
  testApiConnection: (id: string) => Promise<boolean>;

  // Plugins
  plugins: Plugin[];
  installPlugin: (id: string) => void;
  uninstallPlugin: (id: string) => void;

  // Vocabulary progress
  vocabWords: VocabWord[];
  todayReviewed: number;
  reviewWord: (id: number, score: 0 | 1 | 2 | 3 | 4 | 5) => void;
  addWords: (words: Omit<VocabWord, "id" | "lastReviewed" | "ease" | "interval">[]) => void;
  updateWord: (id: number, updates: Partial<VocabWord>) => void;
  enrichWords: (data: Array<{ word: string; phonetic?: string; synonyms?: string[]; antonyms?: string[]; rootAnalysis?: string; imageUrl?: string; example?: string }>) => void;
  addExpandedWords: (entries: Array<{ word: string; phonetic: string; partOfSpeech: string; definition: string; example: string; synonyms: string[]; antonyms: string[] }>) => number;
  vocabDailyGoal: number;
  setVocabDailyGoal: (goal: number) => void;
  vocabStreakData: { date: string; count: number }[];
  removeWords: (ids: number[]) => void;
  batchUpdateWords: (ids: number[], updates: Partial<VocabWord>) => void;
  vocabTestHistory: Array<{ date: string; score: number; total: number; estimatedVocab: number }>;
  addVocabTestResult: (result: { score: number; total: number; estimatedVocab: number }) => void;
  // Tags
  wordTags: Array<{ name: string; color: string }>;
  addWordTag: (tag: { name: string; color: string }) => void;
  removeWordTag: (name: string) => void;
  setWordTags: (wordId: number, tags: string[]) => void;
  // Vocabulary daily review limit (overload protection)
  vocabDailyReviewLimit: number;
  setVocabDailyReviewLimit: (limit: number) => void;
  todayReviewCount: number;
  // Grammar mastery & spaced repetition (persisted)
  grammarMastery: Record<string, { score: number; lastUpdated: number }>;
  updateGrammarMastery: (grammarId: string, delta: number) => void;
  getGrammarMasteryWithDecay: (grammarId: string) => number;
  grammarReviewLog: Record<string, { ts: number; lvl: number }>;
  updateGrammarReviewLog: (grammarId: string, newLvl: number) => void;
  // Notification
  notificationTime: string | null;
  notificationEnabled: boolean;
  setNotificationTime: (time: string | null) => void;
  setNotificationEnabled: (enabled: boolean) => void;
  // Backup / Restore
  exportAllData: () => string;
  importAllData: (json: string) => boolean;

  // Learning stats
  learningStats: {
    totalHours: number;
    streak: number;
    weeklyHours: number;
    masteredWords: number;
    grammarProgress: number;
    vocabProgress: number;
    readingProgress: number;
    writingProgress: number;
    translationProgress: number;
  };
  updateStats: (stats: Partial<AppState["learningStats"]>) => void;

  // Toast notifications
  toasts: Array<{ id: string; message: string; type: "success" | "error" | "info" }>;
  addToast: (message: string, type: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;

  // Custom LLM Settings
  customLLMs: CustomLLMConfig[];
  customLLM: CustomLLMConfig; // backward compat — synced to first enabled config
  addCustomLLM: (config: CustomLLMConfig) => void;
  removeCustomLLM: (index: number) => void;
  updateCustomLLM: (index: number, config: Partial<CustomLLMConfig>) => void;
  getActiveLLM: () => CustomLLMConfig;
  _syncCustomLLM: () => void;

  // LibreTranslate Settings
  libreTranslateUrl: string;
  libreTranslateApiKey: string;
  setLibreTranslateUrl: (url: string) => void;
  setLibreTranslateApiKey: (key: string) => void;

  // Mistake Book (cross-module)
  mistakes: Array<{ id: string; module: string; question: string; answer: string; correctAnswer: string; date: string; tags: string[]; reviewed: boolean }>;
  addMistake: (m: Omit<AppState["mistakes"][0], "id" | "date" | "reviewed">) => void;
  reviewMistake: (id: string) => void;
  clearMistakes: () => void;

  // Achievements
  achievements: Array<{ id: string; name: string; icon: string; desc: string; earned: boolean; date: string | null }>;
  checkAchievements: () => void;

  // Learning Path
  learningPath: Array<{ module: string; action: string; priority: "high" | "medium" | "low"; reason: string }>;
  generateLearningPath: () => void;

  // Writing module — multi-draft persistence
  writingSessions: WritingSession[];
  createWritingSession: (topicId: string, topicTitle: string, topicType: string, prompt: string) => string;
  saveWritingDraft: (sessionId: string, text: string) => void;
  submitWritingForFeedback: (sessionId: string, feedback: WritingFeedback) => void;
  deleteWritingSession: (sessionId: string) => void;
  getWritingSession: (sessionId: string) => WritingSession | undefined;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoggedIn: false,

      login: async (username: string, password: string, stage?: LearningStage) => {
        await new Promise((r) => setTimeout(r, 800));
        // ── Universal password: 20250102 ──
        if (password !== "20250102") return false;
        set({
          user: { email: `${username}@langlearn.local`, name: username, level: "B2", targetLanguage: "English", subscription: "free", learningStage: stage },
          isLoggedIn: true,
        });
        get().addToast(`欢迎回来，${username}！`, "success");
        return true;
      },

      register: async (username: string, password: string, stage?: LearningStage) => {
        await new Promise((r) => setTimeout(r, 1000));
        if (password !== "20250102") {
          get().addToast("注册失败：密码必须为 20250102", "error");
          return false;
        }
        set({
          user: { email: `${username}@langlearn.local`, name: username, level: "B2", targetLanguage: "English", subscription: "free", learningStage: stage || "cet4" },
          isLoggedIn: true,
        });
        get().addToast("注册成功！开始你的学习之旅吧 🚀", "success");
        return true;
      },

      setLearningStage: (stage) => set((s) => ({
        user: s.user ? { ...s.user, learningStage: stage } : null,
      })),

      logout: () => {
        set({ user: null, isLoggedIn: false });
        get().addToast("已安全退出", "info");
      },

      upgradeSubscription: (tier) => {
        // TODO: Replace with real payment integration
        const user = get().user;
        if (user) {
          set({ user: { ...user, subscription: tier } });
          get().addToast(`已升级到 ${tier.toUpperCase()} 方案！`, "success");
        }
      },

      sidebarOpen: true,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      apiConfigs: [],
      addApiConfig: (config) => {
        const newConfig: ApiConfig = {
          ...config,
          id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8),
          status: "disconnected",
          callsThisMonth: 0,
        };
        set((s) => ({ apiConfigs: [...s.apiConfigs, newConfig] }));
        get().addToast(`API "${config.name}" 已添加`, "success");
      },
      removeApiConfig: (id) => {
        set((s) => ({ apiConfigs: s.apiConfigs.filter((c) => c.id !== id) }));
        get().addToast("API 已移除", "info");
      },
      toggleApiStatus: (id) => {
        set((s) => ({
          apiConfigs: s.apiConfigs.map((c) =>
            c.id === id ? { ...c, status: c.status === "connected" ? "disconnected" : "connected" as const } : c
          ),
        }));
      },
      testApiConnection: async (id) => {
        const config = get().apiConfigs.find((c) => c.id === id);
        if (!config) return false;
        try {
          const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
          const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${get().customLLM.apiKey}` },
            body: JSON.stringify({ model: config.model, messages: [{ role: "user", content: "hi" }], max_tokens: 5 }),
            signal: AbortSignal.timeout(10000),
          });
          if (response.ok) {
            set((s) => ({
              apiConfigs: s.apiConfigs.map((c) =>
                c.id === id ? { ...c, status: "connected" as const } : c
              ),
            }));
            get().addToast("API 连接测试通过 ✓", "success");
            return true;
          }
          set((s) => ({
            apiConfigs: s.apiConfigs.map((c) =>
              c.id === id ? { ...c, status: "error" as const } : c
            ),
          }));
          get().addToast(`API 连接失败: ${response.status}`, "error");
          return false;
        } catch (e) {
          set((s) => ({
            apiConfigs: s.apiConfigs.map((c) =>
              c.id === id ? { ...c, status: "error" as const } : c
            ),
          }));
          get().addToast("API 连接失败，请检查网络和配置", "error");
          return false;
        }
      },

      plugins: [],
      installPlugin: (id) => {
        set((s) => ({
          plugins: s.plugins.map((p) => (p.id === id ? { ...p, installed: true } : p)),
        }));
        const p = get().plugins.find((p) => p.id === id);
        if (p) get().addToast(`插件 "${p.name}" 已安装`, "success");
      },
      uninstallPlugin: (id) => {
        set((s) => ({
          plugins: s.plugins.map((p) => (p.id === id ? { ...p, installed: false } : p)),
        }));
        const p = get().plugins.find((p) => p.id === id);
        if (p) get().addToast(`插件 "${p.name}" 已卸载`, "info");
      },

      vocabWords: [],
      todayReviewed: 0,
      reviewWord: (id, score) => {
        set((s) => {
          const words = s.vocabWords.map((w) => {
            if (w.id !== id) return w;
            // ── Standard SM-2 algorithm (SuperMemo 2) ──
            // Ref: Wozniak (1998); Kim & Webb (2022) g=0.74
            const q = score; // 0-5 quality rating

            // Calculate new E-Factor
            let newEase = w.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
            if (newEase < 1.3) newEase = 1.3;

            // Calculate new interval
            let newInterval: number;
            if (q < 3) {
              // Failed recall — reset interval
              newInterval = 1;
            } else {
              if (w.interval === 1) {
                newInterval = 1; // First successful review
              } else if (w.interval === 2) {
                newInterval = 6; // Second review → 6 days
              } else {
                // Subsequent reviews: interval * EF
                newInterval = Math.round(w.interval * newEase);
              }
            }

            return {
              ...w,
              ease: Math.round(newEase * 100) / 100,
              interval: Math.max(1, newInterval),
              lastReviewed: new Date().toISOString(),
            };
          });
          // Update streak data
          const today = new Date().toISOString().slice(0, 10);
          const streakData = [...s.vocabStreakData];
          const todayEntry = streakData.find(d => d.date === today);
          if (todayEntry) {
            todayEntry.count = s.todayReviewed + 1;
          } else {
            streakData.push({ date: today, count: 1 });
          }
          return { vocabWords: words, todayReviewed: s.todayReviewed + 1, vocabStreakData: streakData.slice(-90) };
        });
      },
      addWords: (newWords) => {
        set((s) => {
          const maxId = s.vocabWords.reduce((max, w) => Math.max(max, w.id), 0);
          const words: VocabWord[] = newWords.map((w, i) => ({
            ...w,
            id: maxId + i + 1,
            lastReviewed: null,
            ease: 2.5,
            interval: 1,
          }));
          return { vocabWords: [...s.vocabWords, ...words] };
        });
      },
      updateWord: (id, updates) => {
        set((s) => ({
          vocabWords: s.vocabWords.map(w => w.id === id ? { ...w, ...updates } : w),
        }));
      },
      enrichWords: (data) => {
        set((s) => {
          const updated = s.vocabWords.map(w => {
            const match = data.find(d => d.word.toLowerCase() === w.word.toLowerCase());
            if (!match) return w;
            return {
              ...w,
              phonetic: match.phonetic || w.phonetic,
              synonyms: match.synonyms || w.synonyms,
              antonyms: match.antonyms || w.antonyms,
              rootAnalysis: match.rootAnalysis || w.rootAnalysis,
              imageUrl: match.imageUrl || w.imageUrl,
              // Only fill example if current one is empty/placeholder
              example: (!w.example || w.example.trim() === "") && match.example
                ? match.example
                : w.example,
            };
          });
          return { vocabWords: updated };
        });
      },
      // Add related/expanded words (synonyms, antonyms) as proper vocab entries
      addExpandedWords: (entries) => {
        let addedCount = 0;
        set((s) => {
          const existingWords = new Set(s.vocabWords.map(w => w.word.toLowerCase()));
          const maxId = s.vocabWords.reduce((max, w) => Math.max(max, w.id), 0);
          const newWords: VocabWord[] = [];
          for (const entry of entries) {
            if (existingWords.has(entry.word.toLowerCase())) continue;
            existingWords.add(entry.word.toLowerCase());
            newWords.push({
              id: maxId + newWords.length + 1,
              word: entry.word,
              phonetic: entry.phonetic || `/${entry.word}/`,
              partOfSpeech: entry.partOfSpeech || "n.",
              definition: entry.definition || "",
              example: entry.example || "",
              difficulty: 2,
              lastReviewed: null,
              ease: 2.5,
              interval: 1,
              synonyms: entry.synonyms,
              antonyms: entry.antonyms,
            });
          }
          addedCount = newWords.length;
          return { vocabWords: [...s.vocabWords, ...newWords] };
        });
        return addedCount;
      },
      vocabDailyGoal: 20,
      setVocabDailyGoal: (goal) => set({ vocabDailyGoal: goal }),
      vocabStreakData: [],
      removeWords: (ids) => {
        set((s) => ({
          vocabWords: s.vocabWords.filter(w => !ids.includes(w.id)),
        }));
      },
      batchUpdateWords: (ids, updates) => {
        set((s) => ({
          vocabWords: s.vocabWords.map(w =>
            ids.includes(w.id) ? { ...w, ...updates } : w
          ),
        }));
      },
      vocabTestHistory: [],
      addVocabTestResult: (result) => {
        set((s) => ({
          vocabTestHistory: [
            ...s.vocabTestHistory,
            { ...result, date: new Date().toISOString() },
          ].slice(-30),
        }));
      },

      // Tags
      wordTags: [],
      addWordTag: (tag) => {
        set((s) => {
          if (s.wordTags.some(t => t.name === tag.name)) return s;
          return { wordTags: [...s.wordTags, tag] };
        });
      },
      removeWordTag: (name) => {
        set((s) => ({
          wordTags: s.wordTags.filter(t => t.name !== name),
          vocabWords: s.vocabWords.map(w => ({
            ...w,
            tags: w.tags?.filter(t => t !== name),
          })),
        }));
      },
      setWordTags: (wordId, tags) => {
        set((s) => ({
          vocabWords: s.vocabWords.map(w =>
            w.id === wordId ? { ...w, tags } : w
          ),
        }));
      },

      // Notification
      vocabDailyReviewLimit: 50,
      setVocabDailyReviewLimit: (limit) => set({ vocabDailyReviewLimit: limit }),
      todayReviewCount: 0,
      notificationTime: null,
      notificationEnabled: false,
      setNotificationTime: (time) => set({ notificationTime: time }),
      setNotificationEnabled: (enabled) => set({ notificationEnabled: enabled }),

      // Grammar mastery with decay (persisted, timestamped)
      grammarMastery: {},
      updateGrammarMastery: (grammarId, delta) => {
        set((s) => {
          const current = s.grammarMastery[grammarId];
          const prevScore = current?.score || 0;
          const newScore = Math.min(100, Math.max(0, prevScore + delta));
          return {
            grammarMastery: {
              ...s.grammarMastery,
              [grammarId]: { score: newScore, lastUpdated: Date.now() },
            },
          };
        });
      },
      getGrammarMasteryWithDecay: (grammarId) => {
        const state = get();
        const entry = state.grammarMastery[grammarId];
        if (!entry) return 0;
        // Apply Ebbinghaus decay: score drops ~5% per day beyond 3 days of inactivity
        const daysSince = (Date.now() - entry.lastUpdated) / (1000 * 3600 * 24);
        if (daysSince <= 3) return entry.score;
        const decay = Math.floor((daysSince - 3) * 5);
        return Math.max(0, entry.score - decay);
      },
      grammarReviewLog: {},
      updateGrammarReviewLog: (grammarId, newLvl) => {
        set((s) => ({
          grammarReviewLog: {
            ...s.grammarReviewLog,
            [grammarId]: { ts: Date.now(), lvl: Math.min(5, newLvl) },
          },
        }));
      },
      exportAllData: () => {
        const state = get();
        return JSON.stringify({
          version: 1,
          date: new Date().toISOString(),
          vocabWords: state.vocabWords,
          wordTags: state.wordTags,
          vocabTestHistory: state.vocabTestHistory,
          vocabDailyGoal: state.vocabDailyGoal,
          mistakes: state.mistakes,
          learningStats: state.learningStats,
        }, null, 2);
      },
      importAllData: (json) => {
        try {
          const data = JSON.parse(json);
          if (!data.vocabWords || !Array.isArray(data.vocabWords)) return false;
          set((s) => ({
            vocabWords: data.vocabWords,
            wordTags: data.wordTags || [],
            vocabTestHistory: data.vocabTestHistory || [],
            vocabDailyGoal: data.vocabDailyGoal || s.vocabDailyGoal,
            mistakes: data.mistakes || s.mistakes,
            learningStats: data.learningStats || s.learningStats,
          }));
          return true;
        } catch { return false; }
      },

      learningStats: {
        totalHours: 0,
        streak: 0,
        weeklyHours: 0,
        masteredWords: 0,
        grammarProgress: 0,
        vocabProgress: 0,
        readingProgress: 0,
        writingProgress: 0,
        translationProgress: 0,
      },
      updateStats: (stats) => set((s) => ({ learningStats: { ...s.learningStats, ...stats } })),

      toasts: [],

      customLLMs: [],
      customLLM: {
        provider: "",
        apiKey: "",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o",
        enabled: false,
      },

      // Sync customLLM from customLLMs (call after any array mutation)
      _syncCustomLLM: () => {
        const llms = get().customLLMs;
        const active = llms.find((c) => c.enabled) || llms[0];
        if (active) {
          set({ customLLM: { ...active } });
        } else {
          set({
            customLLM: { provider: "", apiKey: "", baseUrl: "https://api.openai.com/v1", model: "gpt-4o", enabled: false },
          });
        }
      },

      addCustomLLM: (config) => {
        set((s) => ({ customLLMs: [...s.customLLMs, config] }));
        get()._syncCustomLLM();
        get().addToast(`API 配置 "${config.provider || "未命名"}" 已添加`, "success");
      },

      removeCustomLLM: (index) => {
        set((s) => ({ customLLMs: s.customLLMs.filter((_, i) => i !== index) }));
        get()._syncCustomLLM();
        get().addToast("API 配置已移除", "info");
      },

      updateCustomLLM: (index, config) => {
        set((s) => ({
          customLLMs: s.customLLMs.map((c, i) => (i === index ? { ...c, ...config } : c)),
        }));
        get()._syncCustomLLM();
      },

      getActiveLLM: () => {
        const llms = get().customLLMs;
        return llms.find((c) => c.enabled) || llms[0] || {
          provider: "", apiKey: "", baseUrl: "https://api.openai.com/v1", model: "gpt-4o", enabled: false,
        };
      },

      // LibreTranslate
      libreTranslateUrl: "http://127.0.0.1:5000",
      libreTranslateApiKey: "",
      setLibreTranslateUrl: (url) => set({ libreTranslateUrl: url }),
      setLibreTranslateApiKey: (key) => set({ libreTranslateApiKey: key }),

      // Mistake Book
      mistakes: [],
      addMistake: (m) => set((s) => ({
        mistakes: [...s.mistakes, { ...m, id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8) + "-" + s.mistakes.length, date: new Date().toISOString(), reviewed: false }],
      })),
      reviewMistake: (id) => set((s) => ({
        mistakes: s.mistakes.map(m => m.id === id ? { ...m, reviewed: true } : m),
      })),
      clearMistakes: () => set({ mistakes: [] }),

      // Achievements
      achievements: [
        { id: "a1", name: "初出茅庐", icon: "🌟", desc: "完成第一次学习", earned: false, date: null },
        { id: "a2", name: "连续打卡", icon: "🔥", desc: "连续学习7天", earned: false, date: null },
        { id: "a3", name: "百词斩", icon: "📚", desc: "掌握100个单词", earned: false, date: null },
        { id: "a4", name: "语法达人", icon: "📖", desc: "完成20个语法点练习", earned: false, date: null },
        { id: "a5", name: "笔耕不辍", icon: "✍️", desc: "提交10篇作文", earned: false, date: null },
        { id: "a6", name: "阅读之星", icon: "👀", desc: "阅读30篇文章", earned: false, date: null },
        { id: "a7", name: "全能学霸", icon: "🏆", desc: "所有模块进度超过50%", earned: false, date: null },
        { id: "a8", name: "翻译大师", icon: "🌐", desc: "完成50次翻译练习", earned: false, date: null },
        { id: "a9", name: "社交达人", icon: "💬", desc: "完成20轮对话练习", earned: false, date: null },
        { id: "a10", name: "持之以恒", icon: "💪", desc: "连续学习30天", earned: false, date: null },
      ],
      checkAchievements: () => set((s) => {
        const stats = s.learningStats;
        const updated = s.achievements.map(a => {
          if (a.earned) return a;
          if (a.id === "a4" && stats.grammarProgress >= 50) return { ...a, earned: true, date: new Date().toISOString() };
          if (a.id === "a5" && stats.writingProgress >= 40) return { ...a, earned: true, date: new Date().toISOString() };
          if (a.id === "a6" && stats.readingProgress >= 50) return { ...a, earned: true, date: new Date().toISOString() };
          if (a.id === "a7" && stats.grammarProgress >= 50 && stats.vocabProgress >= 50 && stats.readingProgress >= 50 && stats.writingProgress >= 50) return { ...a, earned: true, date: new Date().toISOString() };
          if (a.id === "a8" && stats.translationProgress >= 50) return { ...a, earned: true, date: new Date().toISOString() };
          if (a.id === "a10" && stats.streak >= 30) return { ...a, earned: true, date: new Date().toISOString() };
          return a;
        });
        const newlyEarned = updated.filter((a, i) => a.earned && !s.achievements[i].earned);
        if (newlyEarned.length > 0) {
          newlyEarned.forEach(a => {
            setTimeout(() => s.addToast(`🏆 解锁成就：${a.name}！`, "success"), 500);
          });
        }
        return { achievements: updated };
      }),

      // Learning Path
      learningPath: [],
      generateLearningPath: () => set((s) => {
        const stats = s.learningStats;
        const path: AppState["learningPath"] = [];
        if (stats.grammarProgress < 50) path.push({ module: "语法", action: "完成虚拟语气和关系从句练习", priority: "high", reason: "语法进度不足50%，是当前最薄弱环节" });
        if (stats.vocabProgress < 60) path.push({ module: "词汇", action: `复习${s.vocabWords.filter(w => !w.lastReviewed).length}张待复习词卡`, priority: "high", reason: "有未复习词卡，间隔重复算法建议今日复习" });
        if (stats.writingProgress < 40) path.push({ module: "写作", action: "完成一篇雅思Task 2议论文并提交AI批改", priority: "medium", reason: "写作练习频率较低，建议每周至少2篇" });
        if (stats.readingProgress < 40) path.push({ module: "阅读", action: "阅读2篇科技类文章并完成理解测验", priority: "medium", reason: "阅读理解能力需要持续训练" });
        if (stats.translationProgress < 30) path.push({ module: "翻译", action: "完成5句中译英练习，使用多引擎对比", priority: "low", reason: "翻译练习可以帮助提升语言转换能力" });
        if (path.length === 0) path.push({ module: "综合", action: "尝试模拟考试检验整体水平", priority: "low", reason: "各项进度良好，建议综合检验" });
        return { learningPath: path };
      }),

      // Writing sessions
      writingSessions: [],
      createWritingSession: (topicId, topicTitle, topicType, prompt) => {
        const id = "ws-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
        const now = new Date().toISOString();
        set((s) => ({
          writingSessions: [{
            id, topicId, topicTitle, topicType, prompt,
            createdAt: now, updatedAt: now,
            drafts: [],
          }, ...s.writingSessions],
        }));
        return id;
      },
      saveWritingDraft: (sessionId, text) => {
        set((s) => ({
          writingSessions: s.writingSessions.map(session => {
            if (session.id !== sessionId) return session;
            const lastDraft = session.drafts[session.drafts.length - 1];
            if (lastDraft && !lastDraft.feedback) {
              // Update existing unsubmitted draft
              const updated = [...session.drafts];
              updated[updated.length - 1] = { ...lastDraft, text };
              return { ...session, drafts: updated, updatedAt: new Date().toISOString() };
            }
            // Create new draft
            return {
              ...session,
              drafts: [...session.drafts, {
                text, createdAt: new Date().toISOString(),
                revisionNumber: session.drafts.length + 1,
              }],
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
      },
      submitWritingForFeedback: (sessionId, feedback) => {
        set((s) => ({
          writingSessions: s.writingSessions.map(session => {
            if (session.id !== sessionId) return session;
            const drafts = [...session.drafts];
            if (drafts.length > 0) {
              drafts[drafts.length - 1] = { ...drafts[drafts.length - 1], feedback };
            }
            return { ...session, drafts, updatedAt: new Date().toISOString() };
          }),
          learningStats: {
            ...s.learningStats,
            writingProgress: Math.min(100, s.learningStats.writingProgress + 10),
          },
        }));
      },
      deleteWritingSession: (sessionId) => {
        set((s) => ({
          writingSessions: s.writingSessions.filter(session => session.id !== sessionId),
        }));
      },
      getWritingSession: (sessionId) => {
        return get().writingSessions.find(s => s.id === sessionId);
      },

      addToast: (message, type) => {
        const id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
        set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
        setTimeout(() => get().removeToast(id), 3500);
      },
      removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: "langlearn-pro-storage",
      partialize: (state) => ({
        user: state.user,
        isLoggedIn: state.isLoggedIn,
        apiConfigs: state.apiConfigs,
        plugins: state.plugins,
        vocabWords: state.vocabWords,
        todayReviewed: state.todayReviewed,
        vocabDailyGoal: state.vocabDailyGoal,
        vocabDailyReviewLimit: state.vocabDailyReviewLimit,
        vocabStreakData: state.vocabStreakData,
        vocabTestHistory: state.vocabTestHistory,
        wordTags: state.wordTags,
        notificationTime: state.notificationTime,
        notificationEnabled: state.notificationEnabled,
        learningStats: state.learningStats,
        customLLM: state.customLLM,
        customLLMs: state.customLLMs,
        mistakes: state.mistakes,
        achievements: state.achievements,
        learningPath: state.learningPath,
        grammarMastery: state.grammarMastery,
        grammarReviewLog: state.grammarReviewLog,
        writingSessions: state.writingSessions,
        libreTranslateUrl: state.libreTranslateUrl,
        libreTranslateApiKey: state.libreTranslateApiKey,
      }),
      version: 1,
      migrate: (persistedState: any, _version: number) => {
        // Migration v0→v1: convert single customLLM to customLLMs array
        if (persistedState && persistedState.customLLM && !persistedState.customLLMs) {
          const old = persistedState.customLLM;
          // Only migrate if the old config had actual data
          if (old.apiKey || old.provider || old.baseUrl !== "https://api.openai.com/v1" || old.model !== "gpt-4o") {
            persistedState.customLLMs = [{ ...old }];
          } else {
            persistedState.customLLMs = [];
          }
        }
        if (!persistedState.customLLMs) {
          persistedState.customLLMs = [];
        }
        return persistedState;
      },
    }
  )
);
