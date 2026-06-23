"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { ChevronDown, Sparkles, Plug, Database, ArrowRight, Star, Zap, Shield, Globe, Play } from "lucide-react";

export default function LandingPage() {
  const { isLoggedIn } = useStore();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isLoggedIn) { router.push("/dashboard"); return; }
    const h = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, [isLoggedIn, router]);

  // Mouse parallax effect
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        setMousePos({
          x: (e.clientX - rect.left - rect.width / 2) / 50,
          y: (e.clientY - rect.top - rect.height / 2) / 50
        });
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  if (isLoggedIn) return null;

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="min-h-screen bg-[var(--background)] overflow-x-hidden">
      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(circle at ${20 + mousePos.x}% ${30 + mousePos.y}%, rgba(83,153,160,0.08) 0%, transparent 40%),
            radial-gradient(circle at ${80 + mousePos.x}% ${70 + mousePos.y}%, rgba(83,153,160,0.06) 0%, transparent 40%),
            radial-gradient(circle at ${50 + mousePos.x}% ${50 + mousePos.y}%, rgba(152,195,199,0.04) 0%, transparent 50%)
          `
        }}
      />

      {/* Landing Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "glass-strong border-b border-[var(--border)]" : ""
      }`}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg group cursor-pointer">
            <div className="relative">
              <span className="w-3 h-3 rounded-full bg-[var(--primary)] block" />
              <span className="absolute inset-0 w-3 h-3 rounded-full bg-[var(--primary)] animate-ping opacity-50" />
            </div>
            <span className="bg-gradient-to-r from-[var(--foreground)] to-[var(--muted)] bg-clip-text text-transparent group-hover:from-[var(--primary)] group-hover:to-[var(--primary-light)] transition-all duration-300">
              LangLearn Pro
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm">
            {["产品架构", "技术架构", "定价"].map((item, i) => (
              <button
                key={item}
                onClick={() => scrollTo(["features", "architecture", "pricing"][i])}
                className="text-[var(--muted)] hover:text-[var(--foreground)] transition-colors relative group"
              >
                {item}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[var(--primary)] transition-all duration-300 group-hover:w-full" />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-[var(--muted)] hover:text-[var(--foreground)] transition-colors px-4 py-2">
              登录
            </Link>
            <Link
              href="/login?tab=register"
              className="text-sm font-semibold px-5 py-2.5 rounded-xl text-white shadow-lg shadow-[var(--primary)]/20 hover:shadow-[var(--primary)]/40 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
            >
              免费注册
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center text-center px-4 pt-16">
        <div className="max-w-4xl mx-auto relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 border border-[var(--border)] rounded-full px-4 py-2 text-xs text-[var(--muted)] mb-8 backdrop-blur-sm bg-[var(--surface)]/30">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-green)] animate-pulse" />
            V1.0 · 2026年6月 · 全新升级
          </div>

          {/* Main Title */}
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 leading-tight">
            <span className="block">LangLearn</span>
            <span className="block mt-2">
              <span className="text-gradient">Pro</span>
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-[var(--muted)] mb-4 font-light">智能语言学习平台</p>
          <p className="text-base md:text-lg text-[var(--muted)] max-w-2xl mx-auto mb-10 leading-relaxed">
            面向中高级学习者、教师与开发者的下一代语言学习平台。
            <br className="hidden md:block" />
            模块化 · 可扩展 · 多API接入 — 构建从输入到输出、从练习到反馈的完整学习闭环。
          </p>

          {/* Feature tags */}
          <div className="flex flex-wrap gap-3 justify-center mb-10">
            {[
              { icon: "🔌", text: "API Hub" },
              { icon: "🧩", text: "插件化架构" },
              { icon: "📊", text: "数据归属用户" },
              { icon: "🤖", text: "AI驱动" },
              { icon: "🌐", text: "响应式Web" }
            ].map((tag) => (
              <span
                key={tag.text}
                className="px-4 py-2 rounded-full text-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)]/30 hover:bg-[var(--surface-hover)] transition-all duration-300 cursor-default"
              >
                {tag.icon} {tag.text}
              </span>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="flex gap-4 justify-center flex-wrap">
            <Link
              href="/login?tab=register"
              className="group px-8 py-4 rounded-xl font-semibold text-white shadow-xl shadow-[var(--primary)]/30 hover:shadow-[var(--primary)]/50 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover flex items-center gap-2"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
            >
              <Play size={18} className="group-hover:scale-110 transition-transform" />
              立即体验
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/login"
              className="px-8 py-4 rounded-xl font-semibold border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface)] hover:border-[var(--border-strong)] transition-all duration-200 flex items-center gap-2"
            >
              已有账号？登录
            </Link>
          </div>

          {/* Trust badges */}
          <div className="mt-12 flex items-center justify-center gap-6 text-xs text-[var(--muted)]">
            <div className="flex items-center gap-1">
              <Shield size={14} className="text-[var(--accent-green)]" />
              <span>安全加密</span>
            </div>
            <div className="flex items-center gap-1">
              <Globe size={14} className="text-[var(--accent-blue)]" />
              <span>全球节点</span>
            </div>
            <div className="flex items-center gap-1">
              <Star size={14} className="text-[var(--primary)]" />
              <span>4.9 评分</span>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce text-[var(--muted)]">
          <ChevronDown size={24} />
        </div>
      </section>

      {/* Stats */}
      <div className="max-w-4xl mx-auto px-4 -mt-24 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { n: "6", l: "核心模块", icon: "🧩" },
            { n: "5", l: "专业子模块", icon: "📚" },
            { n: "6+", l: "内置API模板", icon: "🔌" },
            { n: "28", l: "周完成开发", icon: "⚡" }
          ].map((s, i) => (
            <div
              key={s.l}
              className="glass rounded-2xl p-5 text-center hover-glow card-lift group cursor-pointer"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="text-2xl mb-2">{s.icon}</div>
              <div className="text-3xl font-extrabold text-gradient">{s.n}</div>
              <div className="text-xs text-[var(--muted)] mt-1">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Features */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] mb-4">
              核心价值
            </span>
            <h2 className="text-3xl md:text-5xl font-bold mt-3 mb-4">打造语言学习领域的操作系统</h2>
            <p className="text-[var(--muted)] max-w-xl mx-auto text-lg">与市面同类产品不同，LangLearn Pro 的差异化竞争力在于三个维度</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Plug, title: "能力可插拔", desc: "通过API Hub自由接入OpenAI、Claude、DeepL等主流API，支持自定义适配器，不再被锁定在厂商选定的AI水平上。", color: "var(--primary)" },
              { icon: Sparkles, title: "内容可扩展", desc: "通过拓展模块与开发者中心，第三方可发布内容包、工具插件与AI角色，用户按需安装，覆盖长尾需求。", color: "var(--accent-purple)" },
              { icon: Database, title: "数据归属用户", desc: "所有学习数据可一键导出CSV/PDF报告。错题本、词汇本、学习路径跨模块联动，更换设备不归零。", color: "var(--accent-green)" }
            ].map((f, i) => (
              <div
                key={i}
                className="glass rounded-2xl p-8 hover-glow card-lift group cursor-pointer"
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3"
                  style={{ background: `${f.color}15`, color: f.color }}
                >
                  <f.icon size={28} />
                </div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modules Grid */}
      <section className="py-24 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--surface)]/30 to-transparent" />
        <div className="max-w-6xl mx-auto relative">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] mb-4">
              产品架构
            </span>
            <h2 className="text-3xl md:text-5xl font-bold mt-3 mb-4">六大核心模块</h2>
            <p className="text-[var(--muted)] max-w-xl mx-auto text-lg">基础层 + 核心层 + 扩展层，三层架构松耦合、可插拔</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: "🔐", title: "登录页模块", desc: "邮箱/手机/OAuth多方式登录，JWT鉴权，bcrypt加密，异地登录检测" },
              { icon: "🧭", title: "导航模块", desc: "固定导航+侧边栏+面包屑+全局搜索(⌘K)，三档响应式适配" },
              { icon: "📚", title: "专业模块", desc: "语法·词汇·阅读·写作·翻译五大子模块，统一插件化接口ILearnModule" },
              { icon: "👤", title: "个人特色模块", desc: "仪表盘·路径推荐·错题本·成就系统·学习日历·AI周报" },
              { icon: "🧩", title: "拓展模块", desc: "插件市场·开发者中心·SDK·沙箱隔离·权限模型·70/30分成" },
              { icon: "⚡", title: "API Hub", desc: "统一API配置·多引擎路由·预设模板·自定义适配器·AES加密" }
            ].map((m, i) => (
              <div
                key={i}
                className="glass rounded-2xl p-6 hover-glow card-lift group cursor-pointer border border-transparent hover:border-[var(--primary)]/20"
              >
                <div className="text-4xl mb-4 transition-transform duration-300 group-hover:scale-110">{m.icon}</div>
                <h3 className="font-bold text-lg mb-2">{m.title}</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture */}
      <section id="architecture" className="py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] mb-4">
              技术架构
            </span>
            <h2 className="text-3xl md:text-5xl font-bold mt-3 mb-4">四层架构 · 关注点分离</h2>
          </div>

          <div className="glass rounded-3xl p-8 md:p-12 gradient-border">
            {[
              { label: "📱 前端展示层", blocks: ["Next.js 16", "React 19", "Tailwind CSS 4", "shadcn/ui", "Zustand"], cls: "from-blue-400/20 to-blue-500/10 text-blue-300", border: "border-blue-400/30" },
              { label: "⚙️ 业务逻辑层", blocks: ["用户服务", "学习引擎", "个性化引擎", "拓展管理器"], cls: "from-purple-400/20 to-purple-500/10 text-purple-300", border: "border-purple-400/30" },
              { label: "🔌 API 网关层", blocks: ["路由器", "适配器层", "调用器", "监控器"], cls: "from-orange-400/20 to-orange-500/10 text-orange-300", border: "border-orange-400/30" },
              { label: "💾 数据持久层", blocks: ["PostgreSQL", "Redis", "Cloudflare R2", "Prisma ORM"], cls: "from-green-400/20 to-green-500/10 text-green-300", border: "border-green-400/30" }
            ].map((layer, i) => (
              <div key={i}>
                {i > 0 && (
                  <div className="flex justify-center py-3">
                    <div className="w-px h-6 bg-gradient-to-b from-transparent via-[var(--border)] to-transparent" />
                  </div>
                )}
                <div className="flex items-start gap-4 flex-wrap">
                  <div className="w-28 md:w-36 text-right text-xs font-semibold text-[var(--muted)] py-2 flex-shrink-0">
                    {layer.label}
                  </div>
                  <div className="flex flex-wrap gap-2 flex-1">
                    {layer.blocks.map((b) => (
                      <span
                        key={b}
                        className={`px-4 py-2 rounded-xl text-sm font-medium border ${layer.border} bg-gradient-to-br ${layer.cls} hover:scale-105 transition-transform cursor-default`}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-4 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--surface)]/20 to-transparent" />
        <div className="max-w-5xl mx-auto relative">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--accent-green)]/10 text-[var(--accent-green)] mb-4">
              商业模式
            </span>
            <h2 className="text-3xl md:text-5xl font-bold mt-3 mb-4">Freemium 免费增值</h2>
            <p className="text-[var(--muted)] max-w-xl mx-auto text-lg">Free 档足够有用 · Pro 档对标 ChatGPT Plus · Team 档对标线下课程</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 items-start max-w-4xl mx-auto">
            {[
              { tier: "FREE", price: "免费", sub: "", desc: "适合轻度学习者", features: ["基础学习模块（词汇+阅读）", "1000次/月 API调用", "基础仪表盘", "插件市场浏览"], featured: false },
              { tier: "PRO", price: "¥39", sub: "/月", desc: "¥399/年 · 7天免费试用", features: ["全部学习模块解锁", "无限API调用", "AI写作批改+AI周报", "高级数据分析", "学习数据导出CSV/PDF", "7天免费试用"], featured: true },
              { tier: "TEAM", price: "¥999", sub: "/席位/年", desc: "适合教育机构与企业", features: ["Pro全部功能", "团队管理面板", "教师批改功能", "学习数据看板", "专属客户成功经理"], featured: false }
            ].map((p, i) => (
              <div
                key={i}
                className={`relative glass rounded-3xl p-8 text-center transition-all duration-300 hover:-translate-y-2 ${
                  p.featured
                    ? "border-[var(--primary)]/50 ring-1 ring-[var(--primary)]/20 scale-105 z-10"
                    : "border-[var(--border)] hover:border-[var(--border-strong)]"
                }`}
              >
                {p.featured && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[var(--primary)] to-[var(--primary-light)] text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg shadow-[var(--primary)]/30">
                    最受欢迎
                  </div>
                )}
                <div className="text-xs font-bold text-[var(--muted)] uppercase tracking-widest mb-3">{p.tier}</div>
                <div className="text-5xl font-extrabold mb-1">
                  {p.price}
                  <sub className="text-sm font-normal text-[var(--muted)]">{p.sub}</sub>
                </div>
                <div className="text-sm text-[var(--muted)] mb-6">{p.desc}</div>
                <ul className="text-left space-y-3 mb-8">
                  {p.features.map((f) => (
                    <li key={f} className="text-sm text-[var(--foreground)] flex items-start gap-3">
                      <span className="text-[var(--accent-green)] mt-0.5 flex-shrink-0">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login?tab=register"
                  className={`block w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    p.featured
                      ? "bg-gradient-to-r from-[var(--primary)] to-[var(--primary-light)] text-white shadow-lg shadow-[var(--primary)]/30 hover:shadow-[var(--primary)]/50 hover:scale-105"
                      : "border border-[var(--border)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  {p.tier === "FREE" ? "免费开始" : p.tier === "PRO" ? "开始试用 →" : "联系我们"}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 text-center">
        <div className="max-w-3xl mx-auto glass rounded-3xl p-10 md:p-16 gradient-border">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent-purple)] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-[var(--primary)]/20">
            <Sparkles size={32} className="text-white" />
          </div>
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] mb-4">
            下一步
          </span>
          <h2 className="text-2xl md:text-4xl font-bold mt-4 mb-4">准备好构建下一代语言学习平台了吗？</h2>
          <p className="text-[var(--muted)] mb-8 text-base leading-relaxed max-w-xl mx-auto">
            立项后重点保障：M2阶段API网关技术预研 → M3内容运营启动 → M4开发者招募。28周完成全部功能并正式上线。
          </p>
          <Link
            href="/login?tab=register"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-white shadow-xl shadow-[var(--primary)]/30 hover:shadow-[var(--primary)]/50 hover:scale-105 active:scale-95 transition-all duration-200 shine-hover group"
            style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
          >
            <Zap size={20} className="group-hover:rotate-12 transition-transform" />
            立即开始
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 font-bold text-lg mb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)]" />
                LangLearn Pro
              </div>
              <p className="text-sm text-[var(--muted)] leading-relaxed">模块化·可扩展·多API接入的智能语言学习平台。</p>
            </div>
            {[
              { t: "产品", l: ["核心模块", "API Hub", "定价方案", "插件市场"] },
              { t: "开发者", l: ["API文档", "SDK下载", "开发者中心", "适配器指南"] },
              { t: "关于", l: ["关于我们", "隐私政策", "用户协议", "联系我们"] }
            ].map((col) => (
              <div key={col.t}>
                <h4 className="text-xs font-semibold text-[var(--muted)] uppercase tracking-widest mb-3">{col.t}</h4>
                <ul className="space-y-2">
                  {col.l.map((link) => (
                    <li key={link}>
                      <a href="#" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors hover:translate-x-1 inline-block">
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-[var(--border)] pt-8 flex flex-col sm:flex-row justify-between text-xs text-[var(--muted)] gap-2">
            <span>© 2026 LangLearn Pro Team. All rights reserved.</span>
            <span>文档版本 V1.0 · 内部立项</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
