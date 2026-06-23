"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import Link from "next/link";
import { Eye, EyeOff, Lock, User, ChevronRight } from "lucide-react";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[var(--background)]"><p className="text-[var(--muted)]">加载中...</p></div>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login, register, isLoggedIn, user } = useStore();
  const [tab, setTab] = useState<"login" | "register">((params?.get("tab") as "register") || "login");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Form state — only username + password
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!username || !password) { setError("请填写用户名和密码"); return; }
    setLoading(true);
    try {
      let success: boolean;
      if (tab === "login") {
        success = await login(username, password);
      } else {
        success = await register(username, password);
      }
      if (success) router.push("/dashboard");
      else setError(tab === "login" ? "用户名或密码错误" : "注册失败，请重试");
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[var(--background)]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex w-[45%] items-center justify-center relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, rgba(83,153,160,0.15) 0%, rgba(15,15,19,0) 60%)" }}>
        <div className="relative z-10 text-center px-12">
          <div className="w-20 h-20 rounded-2xl bg-[var(--primary)]/20 flex items-center justify-center mx-auto mb-8">
            <span className="text-4xl">📚</span>
          </div>
          <h1 className="text-3xl font-extrabold mb-4">LangLearn <span style={{ color: "var(--primary)" }}>Pro</span></h1>
          <p className="text-[var(--muted)] leading-relaxed mb-8 text-sm">
            模块化 · 可扩展 · 多API接入<br />
            构建从输入到输出的完整学习闭环
          </p>
          <div className="space-y-3 text-left max-w-xs mx-auto">
            {[
              { icon: "🔌", text: "自由接入多种大语言模型与翻译引擎" },
              { icon: "🧩", text: "插件化拓展模块承载第三方内容与工具" },
              { icon: "📊", text: "学习数据可一键导出，真正归属用户" },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3 text-xs text-[var(--muted)]">
                <span>{item.icon}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Tab Switcher */}
          <div className="flex bg-[var(--surface)] border border-[var(--border)] rounded-lg p-1 mb-8">
            <button
              onClick={() => { setTab("login"); setError(""); }}
              className={`flex-1 py-2.5 rounded-md text-sm font-semibold transition-all ${
                tab === "login" ? "bg-[var(--primary)] text-white shadow" : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              登录
            </button>
            <button
              onClick={() => { setTab("register"); setError(""); }}
              className={`flex-1 py-2.5 rounded-md text-sm font-semibold transition-all ${
                tab === "register" ? "bg-[var(--primary)] text-white shadow" : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              注册
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-[var(--accent-red)]/10 border border-[var(--accent-red)]/30 text-sm text-[var(--accent-red)]">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-xs font-semibold text-[var(--muted)] mb-1.5">用户名</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="你的用户名"
                  autoComplete="username"
                  className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--primary)] transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-[var(--muted)] mb-1.5">密码</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  id="password"
                  name="password"
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tab === "register" ? "至少8位密码" : "输入密码"}
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[var(--primary)] transition-colors"
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]">
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg font-semibold text-sm text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
            >
              {loading ? "处理中..." : tab === "login" ? "登录" : "创建账号"}
              {!loading && <ChevronRight size={16} />}
            </button>
          </form>

          <p className="text-center text-xs text-[var(--muted)] mt-8">
            {tab === "login" ? (
              <>还没有账号？ <button onClick={() => setTab("register")} className="text-[var(--primary)] font-semibold hover:underline">立即注册</button></>
            ) : (
              <>已有账号？ <button onClick={() => setTab("login")} className="text-[var(--primary)] font-semibold hover:underline">立即登录</button></>
            )}
          </p>

          <p className="text-center text-[10px] text-[var(--muted)] mt-6">
            注册即表示同意 <a href="#" className="hover:text-[var(--foreground)]">用户协议</a> 和 <a href="#" className="hover:text-[var(--foreground)]">隐私政策</a>
          </p>
        </div>
      </div>
    </div>
  );
}
