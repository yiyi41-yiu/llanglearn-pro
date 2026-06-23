"use client";
import { useState, useMemo } from "react";
import {
  ChevronDown, ChevronUp, ArrowRight, CheckCircle2, Lock, Star,
  BookOpen, Clock, Trophy, Target, Zap, Sparkles, TrendingUp
} from "lucide-react";

interface Step {
  id: string;
  level: string;
  title: string;
  skills: string[];
  grammarId?: string;
  deps: string[];
  summary?: string;
  example?: string;
  estMinutes?: number;
}

const LADDER: Step[] = [
  // ── A1 基础 ──
  { id: "l1", level: "A1", title: "Be 动词", skills: ["I am / You are / He is", "否定和疑问", "There is / There are"], grammarId: "be-verb", deps: [], estMinutes: 15,
    summary: "Be 动词是英语最基础的动词，表示「是」「在」。现在时三种形式：am (I), is (he/she/it), are (you/we/they)。否定直接加 not，疑问把 be 提前。",
    example: "I <b>am</b> a student. / She <b>is</b> happy. / They <b>are</b> friends." },
  { id: "l2", level: "A1", title: "There be 句型", skills: ["某地有某物", "单复数一致", "就近原则"], grammarId: "there-be", deps: ["l1"], estMinutes: 10,
    summary: "There is + 单数/不可数，There are + 复数。表示「某处存在某物」。注意：最近的名词决定 be 的单复数（就近原则）。",
    example: "There <b>is</b> a book on the desk. / There <b>are</b> three people." },
  { id: "l3", level: "A1", title: "名词（可数/不可数）", skills: ["可数 vs 不可数", "单复数变化规则", "集合名词"], grammarId: "nouns", deps: ["l1"], estMinutes: 15,
    summary: "可数名词有单复数变化（book→books, child→children）。不可数名词无复数：information, advice, furniture。集体名词（team, family）可单可复。",
    example: "I need some <b>information</b>. (不可数) / The team <b>is</b> winning." },

  // ── A2 基础 ──
  { id: "l4", level: "A2", title: "一般现在时", skills: ["第三人称单数 +s", "频度副词", "状态动词不用进行时"], grammarId: "tenses", deps: ["l1"], estMinutes: 15,
    summary: "习惯、事实、常态用一般现在时。第三人称单数 (he/she/it) 动词加 s/es。频率副词 (always, usually, sometimes) 放在动词前。",
    example: "She <b>works</b> at a bank. / I <b>don't like</b> coffee." },
  { id: "l5", level: "A2", title: "冠词 a/an/the", skills: ["a vs an", "特指 vs 泛指", "零冠词规则"], grammarId: "articles", deps: ["l3"], estMinutes: 15,
    summary: "a/an = 首次提到、泛指一个。the = 双方都知道、上文提过、独一无二。复数泛指和抽象名词用零冠词。",
    example: "I saw <b>a</b> dog. <b>The</b> dog was brown. / I like music. (零冠词)" },
  { id: "l6", level: "A2", title: "现在进行时", skills: ["am/is/are + doing", "此刻 vs 近期", "进行时表将来"], grammarId: "tenses", deps: ["l4"], estMinutes: 15,
    summary: "am/is/are + 动词-ing。表示此刻正在发生的动作。也可用于近期计划 (I'm meeting him tomorrow)。",
    example: "She <b>is reading</b> a book right now. / I<b>'m visiting</b> my parents this weekend." },
  { id: "l7", level: "A2", title: "一般过去时", skills: ["规则动词 +ed", "不规则动词", "did 疑问/否定"], grammarId: "tenses", deps: ["l4"], estMinutes: 20,
    summary: "过去发生的动作用一般过去时。规则动词 +ed，不规则动词需单独记忆。疑问和否定用 did + 动词原形。",
    example: "I <b>watched</b> a movie yesterday. / She <b>didn't go</b> to school." },
  { id: "l8", level: "A2", title: "比较级与最高级", skills: ["+er / +est", "more / most", "不规则变化"], grammarId: "comparative", deps: ["l3"], estMinutes: 15,
    summary: "两者比较用比较级 (adj+er / more+adj)。三者以上用最高级 (the adj+est / the most+adj)。不规则：good→better→best。",
    example: "She is <b>taller</b> than me. / She is <b>the tallest</b> in class." },

  // ── B1 中级 ──
  { id: "l9", level: "B1", title: "现在完成时", skills: ["have/has + done", "already/yet/ever", "for/since 时间段"], grammarId: "tenses", deps: ["l7"], estMinutes: 20,
    summary: "have/has + 过去分词。强调动作对现在的影响。与过去时的区别：现在完成时 = 与现在有关；一般过去时 = 只陈述过去。",
    example: "I <b>have lost</b> my keys. (现在找不到) vs I <b>lost</b> my keys yesterday." },
  { id: "l10", level: "B1", title: "过去进行时", skills: ["was/were + doing", "背景 + 打断", "when/while"], grammarId: "tenses", deps: ["l7"], estMinutes: 15,
    summary: "was/were + 动词-ing。描绘过去某刻正在进行的动作。常与 when (打断) 或 while (背景) 配合。",
    example: "I <b>was cooking</b> when she arrived. / While I <b>was walking</b>, it started to rain." },
  { id: "l11", level: "B1", title: "被动语态", skills: ["be + 过去分词", "各时态的被动", "by + 执行者"], grammarId: "passive", deps: ["l4", "l7"], estMinutes: 20,
    summary: "be + 过去分词。当不在乎谁做或不知道谁做时使用。不同时态只需改 be 的时态：is done / was done / has been done / will be done。",
    example: "The email <b>was sent</b> yesterday. / English <b>is spoken</b> worldwide." },
  { id: "l12", level: "B1", title: "情态动词", skills: ["can/could/may/must", "推测 vs 义务", "must have done"], grammarId: "modals", deps: ["l4"], estMinutes: 20,
    summary: "后接动词原形，不加 to。can 能力/许可，must 义务/推测，should 建议，may 可能性。过去式：can→could, must→had to。",
    example: "You <b>must</b> go. / She <b>can</b> swim. / You <b>should</b> rest." },
  { id: "l13", level: "B1", title: "介词搭配", skills: ["at/on/in 时间/地点", "动词+介词固定搭配", "形容词+介词"], grammarId: "prepositions", deps: ["l4"], estMinutes: 20,
    summary: "时间：at 时刻, on 天, in 月/年/季节。地点：at 点, on 面/街, in 空间。固定搭配需记忆：depend on, believe in, listen to。",
    example: "at 3pm / on Monday / in July. It depends <b>on</b> you." },
  { id: "l14", level: "B1", title: "关系从句", skills: ["who/which/that", "限定性 vs 非限定性", "whose/where/when"], grammarId: "relative", deps: ["l3", "l4"], estMinutes: 20,
    summary: "用 who/which/that 修饰名词。限定性（没逗号）= 必要信息。非限定性（有逗号）= 额外信息。",
    example: "The book <b>that</b> I read was great. / My mom, <b>who</b> is a doctor, helped." },
  { id: "l15", level: "B1", title: "间接引语", skills: ["时态后退", "时间状语调整", "if/whether 疑问句"], grammarId: "reported", deps: ["l7"], estMinutes: 20,
    summary: "转述别人的话时，时态向后退一步：现在→过去，will→would。时间词也需调整 (now→then, today→that day)。",
    example: "She said she <b>was</b> tired. / He asked if I <b>could</b> help." },
  { id: "l16", level: "B1", title: "连词（并列/从属）", skills: ["并列连词", "从属连词", "although/but 不连用"], grammarId: "conjunctions", deps: ["l4"], estMinutes: 15,
    summary: "并列连词 (and/but/or/so) 连接对等结构。从属连词 (because/although/when/if) 引导从句。注意：although 不能与 but 同时用。",
    example: "<b>Although</b> it rained, we went. / She was tired, <b>so</b> she rested." },

  // ── B2 中高级 ──
  { id: "l17", level: "B2", title: "条件句", skills: ["零/一/二/三条件", "混合条件", "unless = if not"], grammarId: "conditionals", deps: ["l7", "l12"], estMinutes: 25,
    summary: "类型1 (真实): If + 现在, will。类型2 (虚拟现在): If + 过去, would。类型3 (虚拟过去): If + had done, would have done。",
    example: "If it <b>rains</b>, I <b>will stay</b>. / If I <b>were</b> rich, I <b>would travel</b>." },
  { id: "l18", level: "B2", title: "动名词与不定式", skills: ["doing vs to do", "stop/remember/try 区别", "介词 + doing"], grammarId: "gerund", deps: ["l4"], estMinutes: 20,
    summary: "doing = 已发生/正在做的事。to do = 未发生的目标。enjoy/mind/finish + doing。want/decide/hope + to do。介词后永远用 doing。",
    example: "I enjoy <b>swimming</b>. / I want <b>to go</b>. / He stopped <b>smoking</b>." },
  { id: "l19", level: "B2", title: "虚拟语气", skills: ["与现在/过去/将来相反", "wish/if only", "suggest/recommend"], grammarId: "subjunctive", deps: ["l7", "l12", "l17"], estMinutes: 25,
    summary: "表达与事实相反的假设。与现在相反用过去时 (be 用 were)。与过去相反用 had done。wish 后用过去时表愿望。",
    example: "If I <b>were</b> you, I'd go. / I wish I <b>had</b> more time." },

  // ── C1 高级 ──
  { id: "l20", level: "C1", title: "倒装句", skills: ["否定副词句首", "Not only / No sooner", "Only + 状语"], grammarId: "inversion", deps: ["l7", "l12"], estMinutes: 25,
    summary: "否定副词置句首需倒装 (助动词提前)。Never have I seen... / Not only did she... / Under no circumstances should you...",
    example: "<b>Never</b> have I seen such beauty. / <b>Not only</b> did she pass, she aced it." },
  { id: "l21", level: "C1", title: "强调句 / 分裂句", skills: ["It is... that...", "What 从句", "All 从句"], grammarId: "cleft", deps: ["l14"], estMinutes: 20,
    summary: "It is/was + 被强调部分 + that/who + 其余。用于强调句子中某个成分。What 从句也可以实现强调效果。",
    example: "<b>It was John</b> who broke the window. / <b>What I need</b> is a break." },
];

const LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;

const LEVEL_META: Record<string, {
  color: string; bg: string; border: string; label: string; desc: string;
}> = {
  A1: { color: "#22c55e", bg: "rgba(34,197,94,0.1)", border: "rgba(34,197,94,0.3)", label: "入门", desc: "建立基础语法框架" },
  A2: { color: "#16a34a", bg: "rgba(22,163,74,0.1)", border: "rgba(22,163,74,0.3)", label: "基础", desc: "掌握常用时态与词法" },
  B1: { color: "#BE9F89", bg: "rgba(83,153,160,0.1)", border: "rgba(83,153,160,0.3)", label: "中级", desc: "驾驭复杂句式与语态" },
  B2: { color: "#8b5cf6", bg: "rgba(139,92,246,0.1)", border: "rgba(139,92,246,0.3)", label: "中高级", desc: "精通虚拟与条件表达" },
  C1: { color: "#ef4444", bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.3)", label: "高级", desc: "掌握倒装与强调等高阶技巧" },
};

export default function GrammarLadder({
  onSelect,
  mastery,
  onClose,
}: {
  onSelect: (grammarId: string) => void;
  mastery: Record<string, number>;
  onClose: () => void;
}) {
  const [expandedLevels, setExpandedLevels] = useState<Set<string>>(new Set(LEVELS));
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "locked" | "unlocked" | "mastered">("all");

  // Group steps by level
  const byLevel = useMemo(() => {
    const map = new Map<string, Step[]>();
    LADDER.forEach(s => {
      if (!map.has(s.level)) map.set(s.level, []);
      map.get(s.level)!.push(s);
    });
    return map;
  }, []);

  // Check if a step is unlocked
  const isUnlocked = (step: Step): boolean => {
    if (step.deps.length === 0) return true;
    return step.deps.every(depId => {
      const dep = LADDER.find(s => s.id === depId);
      return dep && dep.grammarId && (mastery[dep.grammarId] || 0) >= 40;
    });
  };

  // Determine step status
  const getStepStatus = (step: Step): "mastered" | "learning" | "unlocked" | "locked" => {
    if (!step.grammarId) return "locked";
    const m = mastery[step.grammarId] || 0;
    if (m >= 80) return "mastered";
    if (m >= 40) return "learning";
    if (isUnlocked(step)) return "unlocked";
    return "locked";
  };

  // Compute overall stats
  const stats = useMemo(() => {
    const total = LADDER.length;
    const mastered = LADDER.filter(s => s.grammarId && (mastery[s.grammarId] || 0) >= 80).length;
    const learning = LADDER.filter(s => {
      if (!s.grammarId) return false;
      const m = mastery[s.grammarId] || 0;
      return m > 0 && m < 80;
    }).length;
    const unlocked = LADDER.filter(s => isUnlocked(s) && (!s.grammarId || (mastery[s.grammarId] || 0) === 0)).length;
    const locked = total - mastered - learning - unlocked;
    const totalEstMinutes = LADDER.reduce((sum, s) => sum + (s.estMinutes || 15), 0);
    const completedMinutes = LADDER.reduce((sum, s) => {
      const m = s.grammarId ? (mastery[s.grammarId] || 0) : 0;
      return sum + Math.round((s.estMinutes || 15) * (m / 100));
    }, 0);
    return { total, mastered, learning, unlocked, locked, totalEstMinutes, completedMinutes };
  }, [mastery]);

  // Filtered steps per level
  const filteredSteps = (steps: Step[]): Step[] => {
    if (filter === "all") return steps;
    return steps.filter(s => {
      const status = getStepStatus(s);
      if (filter === "mastered") return status === "mastered";
      if (filter === "unlocked") return status === "unlocked" || status === "learning";
      if (filter === "locked") return status === "locked";
      return true;
    });
  };

  const toggleLevel = (level: string) => {
    setExpandedLevels(prev => {
      const next = new Set(prev);
      if (next.has(level)) next.delete(level);
      else next.add(level);
      return next;
    });
  };

  const toggleStep = (id: string) => {
    setExpandedSteps(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const statusIcon = (status: ReturnType<typeof getStepStatus>) => {
    switch (status) {
      case "mastered": return <CheckCircle2 size={16} className="text-[var(--accent-green)]" />;
      case "learning": return <TrendingUp size={16} className="text-[var(--primary)]" />;
      case "unlocked": return <Zap size={16} className="text-[var(--accent-blue)]" />;
      case "locked": return <Lock size={14} className="text-[var(--muted)]" />;
    }
  };

  const statusBadge = (status: ReturnType<typeof getStepStatus>) => {
    switch (status) {
      case "mastered": return { text: "已掌握", cls: "bg-[var(--accent-green)]/10 text-[var(--accent-green)]" };
      case "learning": return { text: "学习中", cls: "bg-[var(--primary)]/10 text-[var(--primary-light)]" };
      case "unlocked": return { text: "可学习", cls: "bg-[var(--accent-blue)]/10 text-[var(--accent-blue)]" };
      case "locked": return { text: "未解锁", cls: "bg-[var(--muted)]/10 text-[var(--muted)]" };
    }
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)] bg-gradient-to-r from-[var(--surface-hover)]/50 to-transparent">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center">
            <Star size={20} className="text-[var(--primary)]" />
          </div>
          <div>
            <h3 className="font-bold text-base">🗺 语法学习路线图</h3>
            <p className="text-[10px] text-[var(--muted)]">21 步 · 从 A1 到 C1 · 循序渐进掌握英语语法体系</p>
          </div>
        </div>
        <button onClick={onClose} className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-colors">
          关闭 ✕
        </button>
      </div>

      {/* ── Progress Overview Bar ── */}
      <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/30">
        <div className="flex items-center gap-6 flex-wrap">
          {/* Mastery ring */}
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 flex-shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="20" fill="none" stroke="var(--border)" strokeWidth="5" />
                <circle cx="24" cy="24" r="20" fill="none" stroke="var(--primary)" strokeWidth="5"
                  strokeDasharray={`${(stats.mastered / stats.total) * 126} 126`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-extrabold text-[var(--primary)]">{Math.round((stats.mastered / stats.total) * 100)}%</span>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold">总体进度</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-[var(--muted)]">
                  <span className="text-[var(--accent-green)] font-bold">{stats.mastered}</span> 已掌握
                </span>
                <span className="text-[10px] text-[var(--muted)]">·</span>
                <span className="text-[10px] text-[var(--muted)]">
                  <span className="text-[var(--primary)] font-bold">{stats.learning}</span> 学习中
                </span>
                <span className="text-[10px] text-[var(--muted)]">·</span>
                <span className="text-[10px] text-[var(--muted)]">
                  <span className="font-bold">{stats.locked}</span> 待解锁
                </span>
              </div>
            </div>
          </div>

          {/* Stat pills */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-green)]/5 border border-[var(--accent-green)]/15">
              <Trophy size={13} className="text-[var(--accent-green)]" />
              <span className="text-[10px] text-[var(--muted)]">已掌握 <b className="text-[var(--accent-green)]">{stats.mastered}</b>/{stats.total}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--primary)]/5 border border-[var(--primary)]/15">
              <Clock size={13} className="text-[var(--primary)]" />
              <span className="text-[10px] text-[var(--muted)]">预计 <b className="text-[var(--primary)]">{stats.totalEstMinutes}</b> 分钟</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-blue)]/5 border border-[var(--accent-blue)]/15">
              <Target size={13} className="text-[var(--accent-blue)]" />
              <span className="text-[10px] text-[var(--muted)]">已完成 <b className="text-[var(--accent-blue)]">{stats.completedMinutes}</b> 分钟</span>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--border)]/50">
          <span className="text-[10px] text-[var(--muted)]">筛选:</span>
          {([
            { key: "all", label: "全部" },
            { key: "unlocked", label: "可学习" },
            { key: "mastered", label: "已掌握" },
            { key: "locked", label: "未解锁" },
          ] as const).map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-2.5 py-1 rounded-md text-[10px] font-medium transition-all ${
                filter === f.key
                  ? "bg-[var(--primary)] text-white"
                  : "bg-[var(--surface-hover)] text-[var(--muted)] hover:bg-[var(--primary)]/10 hover:text-[var(--foreground)]"
              }`}
            >{f.label}</button>
          ))}
        </div>
      </div>

      {/* ── Level Sections ── */}
      <div className="max-h-[520px] overflow-y-auto">
        {LEVELS.map(level => {
          const steps = byLevel.get(level) || [];
          const filtered = filteredSteps(steps);
          const meta = LEVEL_META[level];
          const isExpanded = expandedLevels.has(level);
          const levelMastered = steps.filter(s => s.grammarId && (mastery[s.grammarId] || 0) >= 80).length;

          if (filtered.length === 0) return null;

          return (
            <div key={level}>
              {/* Level header — collapsible */}
              <button
                onClick={() => toggleLevel(level)}
                className="w-full flex items-center gap-3 px-5 py-3 border-b border-[var(--border)] hover:bg-[var(--surface-hover)]/50 transition-colors sticky top-0 bg-[var(--surface)] z-10"
                style={{ borderLeft: `3px solid ${meta.color}` }}
              >
                {/* Level badge */}
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-extrabold text-white flex-shrink-0 shadow-sm"
                  style={{ background: `linear-gradient(135deg, ${meta.color}, ${meta.color}dd)` }}
                >{level}</div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{level} · {meta.label}</span>
                    <span className="text-[10px] text-[var(--muted)]">{meta.desc}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-[10px] text-[var(--muted)]">{steps.length} 个语法点</span>
                    {levelMastered > 0 && (
                      <span className="text-[10px] text-[var(--accent-green)]">✓ {levelMastered} 已掌握</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Mini progress bar */}
                  {steps.length > 0 && (
                    <div className="hidden sm:flex items-center gap-1.5">
                      <div className="w-16 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(levelMastered / steps.length) * 100}%`, background: meta.color }} />
                      </div>
                      <span className="text-[10px] font-semibold" style={{ color: meta.color }}>{Math.round((levelMastered / steps.length) * 100)}%</span>
                    </div>
                  )}
                  {isExpanded ? <ChevronUp size={16} className="text-[var(--muted)]" /> : <ChevronDown size={16} className="text-[var(--muted)]" />}
                </div>
              </button>

              {/* Steps in this level */}
              {isExpanded && (
                <div className="divide-y divide-[var(--border)]/50">
                  {filtered.map((step, idx) => {
                    const unlocked = isUnlocked(step);
                    const status = getStepStatus(step);
                    const mScore = step.grammarId ? (mastery[step.grammarId] || 0) : 0;
                    const isStepExpanded = expandedSteps.has(step.id);
                    const badge = statusBadge(status);

                    return (
                      <div key={step.id} className="animate-fade-in" style={{ animationDelay: `${idx * 40}ms` }}>
                        {/* Step row */}
                        <div
                          className={`group relative flex items-center gap-3 px-5 py-3 transition-all ${
                            unlocked
                              ? "hover:bg-[var(--surface-hover)] cursor-pointer"
                              : "opacity-55 cursor-not-allowed"
                          }`}
                        >
                          {/* Connection line to previous step */}
                          {idx > 0 && (
                            <div className="absolute left-[32px] top-0 w-px h-3 bg-[var(--border)]" style={{ transform: "translateY(-50%)" }} />
                          )}

                          {/* Status icon */}
                          <div className="flex-shrink-0 relative z-10">
                            {statusIcon(status)}
                          </div>

                          {/* Step number */}
                          <span className="text-[10px] text-[var(--muted)] w-5 flex-shrink-0 text-right font-mono">
                            {idx + 1}
                          </span>

                          {/* Title + skills */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold truncate">{step.title}</p>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${badge.cls}`}>
                                {badge.text}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {step.skills.slice(0, 3).map((s, i) => (
                                <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--surface-hover)] text-[var(--muted)]">{s}</span>
                              ))}
                              {step.skills.length > 3 && (
                                <span className="text-[9px] text-[var(--muted)]">+{step.skills.length - 3}</span>
                              )}
                            </div>
                          </div>

                          {/* Est time */}
                          {step.estMinutes && (
                            <div className="hidden sm:flex items-center gap-1 text-[10px] text-[var(--muted)] flex-shrink-0">
                              <Clock size={10} />
                              {step.estMinutes} 分钟
                            </div>
                          )}

                          {/* Progress bar */}
                          {unlocked && mScore > 0 && (
                            <div className="hidden sm:flex flex-col items-end flex-shrink-0 w-20">
                              <div className="h-1.5 w-full bg-[var(--border)] rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${mScore}%`,
                                    background: mScore >= 80
                                      ? "var(--accent-green)"
                                      : mScore >= 40
                                        ? "var(--primary)"
                                        : "var(--accent-red)"
                                  }}
                                />
                              </div>
                              <span className="text-[9px] mt-0.5 font-semibold"
                                style={{ color: mScore >= 80 ? "var(--accent-green)" : mScore >= 40 ? "var(--primary)" : "var(--accent-red)" }}
                              >{mScore}%</span>
                            </div>
                          )}

                          {/* Actions */}
                          {unlocked && (
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {/* Expand toggle */}
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleStep(step.id); }}
                                className="p-1.5 rounded-lg hover:bg-[var(--primary)]/10 transition-colors"
                                title="查看详情"
                              >
                                {isStepExpanded
                                  ? <ChevronUp size={14} className="text-[var(--primary)]" />
                                  : <ChevronDown size={14} className="text-[var(--muted)] group-hover:text-[var(--foreground)]" />}
                              </button>
                              {/* Enter learning button */}
                              {step.grammarId && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); onSelect(step.grammarId!); }}
                                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                                    mScore >= 80
                                      ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)] hover:bg-[var(--accent-green)]/20"
                                      : mScore > 0
                                        ? "bg-[var(--primary)]/10 text-[var(--primary-light)] hover:bg-[var(--primary)]/20"
                                        : "bg-[var(--primary)] text-white hover:opacity-90"
                                  }`}
                                >
                                  {mScore >= 80 ? "复习" : mScore > 0 ? "继续" : "学习"}
                                  <ArrowRight size={11} />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Locked: show dependencies */}
                          {!unlocked && step.deps.length > 0 && (
                            <div className="hidden sm:block flex-shrink-0 text-[9px] text-[var(--muted)]">
                              需先完成: {step.deps.map(d => LADDER.find(s => s.id === d)?.title).filter(Boolean).join(", ")}
                            </div>
                          )}
                        </div>

                        {/* ── Expanded detail panel ── */}
                        {isStepExpanded && unlocked && (
                          <div className="mx-5 mb-3 ml-[60px] p-4 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] animate-fade-in">
                            {/* Summary */}
                            {step.summary && (
                              <div className="mb-3">
                                <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-1 flex items-center gap-1">
                                  <BookOpen size={10} /> 知识要点
                                </p>
                                <p className="text-xs leading-relaxed text-[var(--foreground)]" dangerouslySetInnerHTML={{ __html: step.summary }} />
                              </div>
                            )}

                            {/* Example */}
                            {step.example && (
                              <div className="mb-3 bg-[var(--surface)] rounded-lg p-3 border border-[var(--border)]">
                                <p className="text-[10px] text-[var(--muted)] mb-1 flex items-center gap-1">
                                  <Sparkles size={10} /> 例句
                                </p>
                                <p className="text-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: step.example }} />
                              </div>
                            )}

                            {/* Dependencies */}
                            {step.deps.length > 0 && (
                              <div className="mb-3">
                                <p className="text-[10px] text-[var(--muted)] mb-1">前置依赖:</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {step.deps.map(depId => {
                                    const dep = LADDER.find(s => s.id === depId);
                                    const depMastered = dep?.grammarId ? (mastery[dep.grammarId] || 0) >= 40 : false;
                                    return dep ? (
                                      <span key={depId} className={`text-[9px] px-2 py-0.5 rounded-full ${
                                        depMastered
                                          ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)]"
                                          : "bg-[var(--accent-red)]/10 text-[var(--accent-red)]"
                                      }`}>
                                        {depMastered ? "✓" : "○"} {dep.title}
                                      </span>
                                    ) : null;
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Action button */}
                            {step.grammarId && (
                              <button
                                onClick={() => onSelect(step.grammarId!)}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
                              >
                                开始学习「{step.title}」
                                <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Footer tip ── */}
      <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-hover)]/20">
        <p className="text-[10px] text-[var(--muted)] text-center">
          💡 点击「学习」按钮进入完整讲解+练习+AI答疑模式 · 按依赖顺序解锁，掌握度达到 80% 即为已掌握
        </p>
      </div>
    </div>
  );
}
