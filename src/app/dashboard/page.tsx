"use client";
import { useStore } from "@/lib/store";
import Link from "next/link";
import {
  Clock, Flame, BarChart3, BookOpen, TrendingUp,
  Target, Bookmark, Calendar, Trophy, Zap, ArrowRight, Download,
  Sparkles, ChevronRight, Play
} from "lucide-react";
import { useEffect, useState } from "react";

// Enhanced SVG ring chart component with animation
function RingChart({ pct, color, size = 90, strokeWidth = 10, label }: { pct: number; color: string; size?: number; strokeWidth?: number; label: string }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const [animatedOffset, setAnimatedOffset] = useState(circ);

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedOffset(offset), 100);
    return () => clearTimeout(timer);
  }, [offset]);

  return (
    <div className="flex flex-col items-center gap-2 group cursor-pointer">
      <div className="relative flex items-center justify-center transition-transform duration-300 group-hover:scale-110" style={{ width: size, height: size }}>
        {/* Glow effect */}
        <div className="absolute inset-0 rounded-full blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-300" style={{ background: color }} />
        <svg width={size} height={size} className="-rotate-90">
          {/* Background circle */}
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={strokeWidth} />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circ}
            strokeDashoffset={animatedOffset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)" }}
          />
        </svg>
        {/* Percentage text */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold" style={{ color }}>{Math.round(pct)}%</span>
        </div>
      </div>
      <span className="text-xs font-medium text-[var(--muted)] group-hover:text-[var(--foreground)] transition-colors">{label}</span>
    </div>
  );
}

// Stat card component
function StatCard({ icon, label, value, color, trend }: { icon: React.ReactNode; label: string; value: string; color: string; trend?: string }) {
  return (
    <div className="glass rounded-2xl p-5 hover-glow card-lift group cursor-pointer">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110" style={{ background: `${color}15`, color }}>
          {icon}
        </div>
        {trend && (
          <span className="text-xs font-medium px-2 py-1 rounded-full bg-[var(--accent-green)]/15 text-[var(--accent-green)]">
            +{trend}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      <div className="text-xs text-[var(--muted)]">{label}</div>
    </div>
  );
}

// Enhanced heatmap cell
function HeatmapCell({ level, delay }: { level: number; delay: number }) {
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setOpacity(1), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const colors = ["#1a1a24", "#2d2a35", "#5a3a25", "#8b4a30", "#BE9F89"];

  return (
    <div
      className="w-3 h-3 rounded-sm transition-all duration-300 hover:scale-125 hover:rounded-md cursor-pointer"
      style={{
        backgroundColor: colors[level],
        opacity,
        transform: opacity ? "scale(1)" : "scale(0)",
        transition: `all 0.3s ease ${delay}ms, transform 0.2s ease`
      }}
      title={`活跃度等级: ${level}`}
    />
  );
}

export default function DashboardPage() {
  const { user, isLoggedIn, learningStats, vocabWords, todayReviewed, addToast, generateLearningPath, learningPath, achievements, checkAchievements } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isLoggedIn || !user) return null;

  const stats = learningStats;
  const pendingReview = vocabWords.filter(w => !w.lastReviewed || w.interval <= 1).length;

  // Generate heatmap data
  const weeks = 14;
  const daysPerWeek = 7;
  const heatmapData = Array.from({ length: weeks * daysPerWeek }, () => Math.floor(Math.random() * 5));

  // Achievement badges
  const badges = [
    { icon: "🔥", name: "连续打卡", earned: stats.streak >= 7, desc: "连续学习7天", color: "#BE9F89" },
    { icon: "📚", name: "百词斩", earned: stats.masteredWords >= 100, desc: "掌握100个单词", color: "#98C3C7" },
    { icon: "✍️", name: "笔耕不辍", earned: stats.writingProgress >= 20, desc: "完成10篇写作", color: "#5399A0" },
    { icon: "📖", name: "阅读达人", earned: stats.readingProgress >= 30, desc: "阅读50篇文章", color: "#cf6db0" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pt-20">
      {/* Header */}
      <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-extrabold">
              {getGreeting()}，<span className="text-gradient">{user.name}</span> 👋
            </h1>
          </div>
          <p className="text-sm text-[var(--muted)]">
            你正在以 <span className="text-[var(--primary)] font-semibold px-2 py-0.5 rounded-lg bg-[var(--primary)]/10">B2</span> 等级学习 <span className="font-semibold">English</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => { addToast("学习报告已导出为PDF", "success"); }}
            className="flex items-center gap-2 px-4 py-2.5 border border-[var(--border)] rounded-xl text-sm font-medium hover:bg-[var(--surface-hover)] transition-all duration-200 hover:border-[var(--border-strong)]"
          >
            <Download size={16} /> 导出报告
          </button>
          <Link
            href="/learn/vocabulary"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:shadow-lg hover:shadow-[var(--primary)]/25 hover:scale-105 active:scale-95 shine-hover group"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
          >
            <Play size={16} className="transition-transform duration-200 group-hover:scale-110" />
            开始学习
            <ChevronRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 transition-all duration-500 delay-100 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <StatCard
          icon={<Clock size={20} />}
          label="累计学习"
          value={`${stats.totalHours}h`}
          color="var(--accent-blue)"
          trend="12%"
        />
        <StatCard
          icon={<Flame size={20} />}
          label="连续打卡"
          value={`${stats.streak} 天`}
          color="var(--primary)"
        />
        <StatCard
          icon={<BarChart3 size={20} />}
          label="本周学习"
          value={`${stats.weeklyHours}h`}
          color="var(--accent-green)"
          trend="8%"
        />
        <StatCard
          icon={<BookOpen size={20} />}
          label="掌握词卡"
          value={String(stats.masteredWords)}
          color="var(--accent-purple)"
          trend="5%"
        />
      </div>

      <div className={`grid lg:grid-cols-3 gap-6 transition-all duration-500 delay-200 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        {/* Module Progress Rings */}
        <div className="glass rounded-2xl p-6 lg:col-span-2 hover-glow">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-lg">模块学习进度</h3>
              <p className="text-xs text-[var(--muted)]">各模块当前等级完成度</p>
            </div>
            <Link href="/learn/vocabulary" className="text-xs text-[var(--primary)] hover:text-[var(--primary-light)] flex items-center gap-1 transition-colors">
              查看详细 <ArrowRight size={12} />
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-8">
            {[
              { label: "语法", pct: stats.grammarProgress, color: "var(--accent-blue)" },
              { label: "词汇", pct: stats.vocabProgress, color: "var(--primary)" },
              { label: "阅读", pct: stats.readingProgress, color: "var(--accent-green)" },
              { label: "写作", pct: stats.writingProgress, color: "var(--accent-purple)" },
              { label: "翻译", pct: stats.translationProgress, color: "var(--accent-red)" },
            ].map((m) => (
              <RingChart key={m.label} pct={m.pct} color={m.color} label={m.label} />
            ))}
          </div>
        </div>

        {/* Today's Tasks */}
        <div className="glass rounded-2xl p-6 hover-glow">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-[var(--primary)]" />
              <h3 className="font-bold">今日待办</h3>
            </div>
            <span className="text-xs text-[var(--muted)] bg-[var(--surface)] px-2 py-1 rounded-lg">{todayReviewed} 已完成</span>
          </div>
          <div className="space-y-3">
            {[
              { icon: "📝", title: "复习词汇", desc: `${pendingReview} 张词卡待复习`, href: "/learn/vocabulary" },
              { icon: "✍️", title: "写作练习", desc: "完成今日写作任务", href: "/learn/writing" },
              { icon: "📖", title: "语法练习", desc: "掌握虚拟语气用法", href: "/learn/grammar" },
            ].map((task, i) => (
              <Link
                key={task.title}
                href={task.href}
                className="flex items-center gap-4 p-4 rounded-xl bg-[var(--surface)]/50 hover:bg-[var(--primary)]/5 transition-all duration-200 group border border-transparent hover:border-[var(--primary)]/20"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <span className="text-2xl">{task.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{task.title}</p>
                  <p className="text-xs text-[var(--muted)]">{task.desc}</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-[var(--surface)] flex items-center justify-center group-hover:bg-[var(--primary)] transition-all duration-200">
                  <ArrowRight size={14} className="text-[var(--muted)] group-hover:text-white transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row: Heatmap + Achievements */}
      <div className={`grid lg:grid-cols-3 gap-6 mt-6 transition-all duration-500 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        {/* Learning Heatmap */}
        <div className="glass rounded-2xl p-6 lg:col-span-2 hover-glow">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="flex items-center gap-2">
                <Flame size={18} className="text-[var(--primary)]" />
                <h3 className="font-bold">学习热力图</h3>
              </div>
              <p className="text-xs text-[var(--muted)]">过去14周每日学习强度</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-[var(--muted)]">少</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <div
                  key={lvl}
                  className="w-3 h-3 rounded-sm"
                  style={{ background: ["#1a1a24", "#2d2a35", "#5a3a25", "#8b4a30", "#BE9F89"][lvl] }}
                />
              ))}
              <span className="text-[10px] text-[var(--muted)]">多</span>
            </div>
          </div>
          <div className="flex gap-1 overflow-x-auto pb-2">
            {Array.from({ length: weeks }, (_, wi) => (
              <div key={wi} className="flex flex-col gap-1">
                {Array.from({ length: daysPerWeek }, (_, di) => (
                  <HeatmapCell
                    key={di}
                    level={heatmapData[wi * daysPerWeek + di]}
                    delay={wi * 50 + di * 10}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="flex gap-1 text-[10px] text-[var(--muted)] mt-3 overflow-x-auto">
            {Array.from({ length: weeks }, (_, i) => (
              <div key={i} className="w-[25px] text-center">
                {i % 4 === 0 ? `${3 + Math.floor(i / 4)}月` : ""}
              </div>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="glass rounded-2xl p-6 hover-glow">
          <div className="flex items-center gap-2 mb-5">
            <Trophy size={18} className="text-[var(--accent-yellow)]" style={{ color: "#fbbf24" }} />
            <h3 className="font-bold">成就徽章</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {badges.map((badge, i) => (
              <div
                key={badge.name}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl text-center transition-all duration-300 cursor-pointer ${
                  badge.earned
                    ? "bg-gradient-to-br from-[var(--surface)] to-[var(--surface-hover)] border border-[var(--border)] hover:border-[var(--primary)]/30 hover:scale-105"
                    : "opacity-40 bg-[var(--surface)]/30 grayscale"
                }`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <span className="text-3xl transition-transform duration-300 hover:scale-110">{badge.icon}</span>
                <span className="text-xs font-semibold">{badge.name}</span>
                <span className="text-[10px] text-[var(--muted)]">{badge.desc}</span>
                {badge.earned && (
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: badge.color }} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Learning Path */}
      <div className={`mt-8 glass rounded-2xl p-6 hover-glow transition-all duration-500 delay-400 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--accent-purple)]/20 flex items-center justify-center">
              <Sparkles size={20} className="text-[var(--primary)]" />
            </div>
            <div>
              <h3 className="font-bold text-lg">AI 学习路径推荐</h3>
              <p className="text-xs text-[var(--muted)]">基于你的学习数据和薄弱点分析</p>
            </div>
          </div>
          <button
            onClick={() => {
              generateLearningPath();
              addToast("已生成最新学习路径", "success");
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-2 group"
          >
            <Sparkles size={14} className="group-hover:rotate-12 transition-transform" />
            刷新推荐
          </button>
        </div>
        <LearningPathPanel />
      </div>

      {/* Upgrade CTA for free users */}
      {user.subscription === "free" && (
        <div className={`mt-8 rounded-2xl p-6 transition-all duration-500 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          style={{
            background: "linear-gradient(135deg, rgba(83,153,160,0.1) 0%, rgba(83,153,160,0.05) 50%, var(--surface) 100%)",
            border: "1px solid rgba(83,153,160,0.2)"
          }}
        >
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent-purple)] flex items-center justify-center shadow-xl shadow-[var(--primary)]/20 animate-bounce-subtle">
              <Zap size={28} className="text-white" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="font-bold text-lg">升级到 LangLearn Pro</p>
              <p className="text-sm text-[var(--muted)]">解锁全部学习模块、无限API调用、AI写作批改、学习数据导出等功能</p>
            </div>
            <button
              onClick={() => {
                useStore.getState().upgradeSubscription("pro");
              }}
              className="px-6 py-3 rounded-xl text-sm font-semibold text-white shadow-lg shadow-[var(--primary)]/30 hover:shadow-[var(--primary)]/50 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover group"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
            >
              升级 Pro · ¥39/月
              <ArrowRight size={16} className="inline ml-1 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 6) return "夜深了";
  if (h < 12) return "早上好";
  if (h < 18) return "下午好";
  return "晚上好";
}

function LearningPathPanel() {
  const { learningPath, generateLearningPath } = useStore();

  if (learningPath.length === 0) {
    return (
      <button
        onClick={generateLearningPath}
        className="w-full py-6 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors border border-dashed border-[var(--border)] rounded-xl hover:border-[var(--primary)]/30"
      >
        <Sparkles size={16} className="inline mr-2" />
        点击生成 AI 推荐学习路径
      </button>
    );
  }

  return (
    <div className="space-y-3">
      {learningPath.map((item, i) => (
        <div
          key={i}
          className="flex items-center gap-4 p-4 rounded-xl bg-[var(--surface)]/50 hover:bg-[var(--surface-hover)] transition-all duration-200 group border border-transparent hover:border-[var(--border)]"
        >
          <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
            item.priority === "high" ? "bg-[var(--accent-red)] animate-pulse" :
            item.priority === "medium" ? "bg-[var(--primary)]" :
            "bg-[var(--muted)]"
          }`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)]">{item.module}</span>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                item.priority === "high" ? "bg-[var(--accent-red)]/15 text-[var(--accent-red)]" :
                item.priority === "medium" ? "bg-[var(--primary)]/15 text-[var(--primary-light)]" :
                "bg-[var(--muted)]/15 text-[var(--muted)]"
              }`}>
                {item.priority === "high" ? "🔥 优先" : item.priority === "medium" ? "⭐ 推荐" : "💡 可选"}
              </span>
            </div>
            <p className="text-sm font-medium mt-1">{item.action}</p>
            <p className="text-xs text-[var(--muted)]">{item.reason}</p>
          </div>
          <button className="w-8 h-8 rounded-full bg-[var(--surface)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-[var(--primary)]">
            <ArrowRight size={14} className="text-[var(--muted)] group-hover:text-white" />
          </button>
        </div>
      ))}
    </div>
  );
}
