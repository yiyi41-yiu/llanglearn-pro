"use client";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import type { CustomLLMConfig } from "@/lib/store";
import { useRouter } from "next/navigation";
import { User, Key, Globe, Save, Eye, EyeOff, Check, Zap, Bell, Monitor, Languages, GraduationCap, Play, Loader2, Terminal, Trash2, Plus } from "lucide-react";
import { STAGE_CONFIG, type LearningStage } from "@/lib/store";
import { getStoredTheme, setStoredTheme } from "@/lib/theme";

type SettingsTab = "profile" | "llm" | "preferences";

export default function SettingsPage() {
  const { isLoggedIn, user, customLLMs, addCustomLLM, removeCustomLLM, updateCustomLLM, addToast, upgradeSubscription, setLearningStage } = useStore();
  const router = useRouter();
  const [tab, setTab] = useState<SettingsTab>("llm");

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  if (!isLoggedIn || !user) return null;

  const handleAddConfig = () => {
    addCustomLLM({ provider: "", apiKey: "", baseUrl: "https://api.openai.com/v1", model: "gpt-4o", enabled: false });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 pt-20">
      <h1 className="text-3xl font-extrabold mb-1">设置</h1>
      <p className="text-sm text-[var(--muted)] mb-8">个人资料 · API 配置 · 偏好设置</p>

      <div className="flex gap-2 mb-8 overflow-x-auto">
        {[
          { id: "llm" as const, label: "⚡ API 配置", icon: <Zap size={15} /> },
          { id: "profile" as const, label: "👤 个人资料", icon: <User size={15} /> },
          { id: "preferences" as const, label: "⚙️ 偏好设置", icon: <Bell size={15} /> },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap ${
              tab === t.id ? "bg-[var(--primary)]/10 text-[var(--primary-light)] border border-[var(--primary)]/30" : "glass text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--border-strong)]"
            }`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ── API 配置 ── */}
      {tab === "llm" && (
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6 md:p-8 hover-glow">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2"><Key size={18} className="text-[var(--primary)]" /> 自定义 LLM API</h3>
                <p className="text-xs text-[var(--muted)] mt-1">配置多个 API，按需启用。支持所有 OpenAI 兼容接口</p>
              </div>
              <button onClick={handleAddConfig}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                <Plus size={15} /> 添加 API
              </button>
            </div>

            {customLLMs.length === 0 ? (
              <div className="text-center py-16 border-2 border-dashed border-[var(--border)] rounded-2xl">
                <Globe size={40} className="mx-auto mb-3 text-[var(--muted)] opacity-40" />
                <p className="text-sm text-[var(--muted)] mb-4">尚未配置任何 API</p>
                <button onClick={handleAddConfig}
                  className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white hover:shadow-lg transition-all duration-200"
                  style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                  <Plus size={14} className="inline mr-1" /> 添加第一个 API
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {customLLMs.map((config, idx) => (
                  <ApiConfigCard key={idx} config={config} index={idx}
                    onUpdate={(c: Partial<CustomLLMConfig>) => updateCustomLLM(idx, c)}
                    onDelete={() => removeCustomLLM(idx)} />
                ))}
              </div>
            )}
          </div>
          <LibreTranslateSection />
        </div>
      )}

      {/* ── Profile ── */}
      {tab === "profile" && (
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6 md:p-8 hover-glow">
            <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><User size={18} className="text-[var(--primary)]" /> 个人资料</h3>
            <div className="grid sm:grid-cols-2 gap-5">
              {[{ label: "用户名", val: user.name }, { label: "邮箱", val: user.email }].map(f => (
                <div key={f.label}><label className="block text-xs font-semibold text-[var(--muted)] mb-1.5 ml-1">{f.label}</label>
                  <input defaultValue={f.val} className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all" /></div>
              ))}
              <div><label className="block text-xs font-semibold text-[var(--muted)] mb-1.5 ml-1">目标语言</label>
                <select defaultValue={user.targetLanguage} className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none">
                  <option>English</option><option>Japanese</option><option>French</option><option>Spanish</option></select></div>
              <div><label className="block text-xs font-semibold text-[var(--muted)] mb-1.5 ml-1">CEFR</label>
                <select defaultValue={user.level} className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none">
                  {["A1","A2","B1","B2","C1","C2"].map(l=><option key={l}>{l}</option>)}</select></div>
            </div>
            <StageSelector user={user} setLearningStage={setLearningStage} />
            <button onClick={()=>addToast("资料已保存","success")}
              className="mt-6 px-6 py-3 rounded-xl text-sm font-semibold text-white hover:shadow-lg active:scale-95 transition-all duration-200"
              style={{background:"linear-gradient(135deg,#BE9F89,#5399A0)"}}><Save size={14} className="inline mr-1.5"/> 保存资料</button>
          </div>
          <SubscriptionCard user={user} upgradeSubscription={upgradeSubscription} />
        </div>
      )}

      {/* ── Preferences ── */}
      {tab === "preferences" && (
        <div className="glass rounded-2xl p-6 md:p-8 hover-glow">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><Monitor size={18} className="text-[var(--primary)]" /> 显示与主题</h3>
          <div className="space-y-4">
            <ThemeToggle />
            {[{label:"语言",c:<select defaultValue="zh" className="bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-1.5 text-sm"><option>简体中文</option><option>English</option></select>},
              {label:"每日提醒",c:<select defaultValue="09:00" className="bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-1.5 text-sm"><option>09:00</option><option>12:00</option><option>18:00</option></select>},
            ].map(i=><div key={i.label} className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface)]/50 border border-[var(--border)]"><span className="text-sm">{i.label}</span>{i.c}</div>)}
            {[{l:"AI周报",d:"周一推送"},{l:"自动复习",d:"智能排期"}].map(i=>
              <div key={i.l} className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface)]/50 border border-[var(--border)]"><div><p className="text-sm">{i.l}</p><p className="text-xs text-[var(--muted)]">{i.d}</p></div>
                <Toggle on={true} /></div>)}
          </div>
          <button onClick={()=>addToast("设置已保存","success")}
            className="mt-6 px-6 py-3 rounded-xl text-sm font-semibold text-white hover:shadow-lg active:scale-95 transition-all duration-200"
            style={{background:"linear-gradient(135deg,#BE9F89,#5399A0)"}}><Save size={14} className="inline mr-1.5"/> 保存设置</button>
        </div>
      )}
    </div>
  );
}

// ═══════════════ Components ═══════════════

function Toggle({ on, setOn }: { on: boolean; setOn?: (v: boolean) => void }) {
  return <button onClick={()=>setOn?.(!on)} className={`w-11 h-6 rounded-full transition-colors relative ${on?"bg-[var(--accent-green)]":"bg-[var(--border)]"}`}>
    <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on?"translate-x-[22px]":"translate-x-0.5"}`} /></button>;
}

function ApiConfigCard({ config, index, onUpdate, onDelete }: {
  config: CustomLLMConfig; index: number; onUpdate: (c: Partial<CustomLLMConfig>) => void; onDelete: () => void;
}) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string; detail?: string } | null>(null);
  const [saved, setSaved] = useState(false);

  const handleTest = async () => {
    if (!config.apiKey.trim() || !config.baseUrl.trim()) return;
    setTesting(true); setTestResult(null);
    try {
      const url = config.baseUrl.replace(/\/$/, "") + "/chat/completions";
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.apiKey}` },
        body: JSON.stringify({ model: config.model, messages: [{ role: "user", content: "Say hello in 3 words." }], max_tokens: 30 }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await resp.json();
      if (resp.ok) {
        const reply = data.choices?.[0]?.message?.content || "(空)";
        setTestResult({ ok: true, msg: `✓ ${data.model || config.model} · ${data.usage?.total_tokens || "?"} tokens`, detail: reply });
      } else {
        const err = data.error?.message || `HTTP ${resp.status}`;
        setTestResult({ ok: false, msg: `✗ ${err}`, detail: JSON.stringify(data).slice(0, 200) });
      }
    } catch (e: any) {
      setTestResult({ ok: false, msg: "✗ 网络错误", detail: e.message });
    }
    setTesting(false);
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/30 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <button onClick={() => onUpdate({ enabled: !config.enabled })}
            className={`w-3 h-3 rounded-full transition-colors ${config.enabled ? "bg-[var(--accent-green)] shadow-[0_0_6px_var(--accent-green)]" : "bg-[var(--border)]"}`} />
          <input type="text" value={config.provider} onChange={e => onUpdate({ provider: e.target.value })}
            placeholder="配置名称"
            className="bg-transparent text-sm font-semibold outline-none w-48" />
          <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[var(--surface)] text-[var(--muted)]">#{index + 1}</span>
        </div>
        <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-[var(--accent-red)]/10 text-[var(--muted)] hover:text-[var(--accent-red)] transition-all">
          <Trash2 size={15} /></button>
      </div>
      <div className="p-4 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="text-[10px] text-[var(--muted)] mb-1 block">API 端点地址</label>
            <input type="text" value={config.baseUrl} onChange={e => onUpdate({ baseUrl: e.target.value })}
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-mono outline-none focus:border-[var(--primary)] transition-all" /></div>
          <div><label className="text-[10px] text-[var(--muted)] mb-1 block">模型名称</label>
            <input type="text" value={config.model} onChange={e => onUpdate({ model: e.target.value })}
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs outline-none focus:border-[var(--primary)] transition-all" /></div>
        </div>
        <div><label className="text-[10px] text-[var(--muted)] mb-1 block">API Key</label>
          <div className="relative">
            <input type={showKey ? "text" : "password"} value={config.apiKey} onChange={e => onUpdate({ apiKey: e.target.value })}
              placeholder="sk-..." className="w-full bg-[var(--background)] border border-[var(--border)] rounded-lg pl-3 pr-9 py-2 text-xs font-mono outline-none focus:border-[var(--primary)] transition-all" />
            <button onClick={() => setShowKey(!showKey)} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]">{showKey ? <EyeOff size={13} /> : <Eye size={13} />}</button>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={handleTest} disabled={testing}
            className="flex-1 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold hover:bg-[var(--surface-hover)] disabled:opacity-50 transition-all flex items-center justify-center gap-1">
            {testing ? <><Loader2 size={12} className="animate-spin"/> 测试中</> : <><Play size={12}/> 测试连接</>}</button>
          <button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2000); }}
            className="flex-1 py-2 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1 hover:shadow-lg active:scale-95 transition-all"
            style={{ background: saved ? "var(--accent-green)" : "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
            {saved ? <><Check size={12}/> 已保存</> : <><Save size={12}/> 保存</>}</button>
        </div>
        {testResult && (
          <div className={`p-3 rounded-lg text-xs animate-fade-in ${testResult.ok ? "bg-[var(--accent-green)]/5 border border-[var(--accent-green)]/20" : "bg-[var(--accent-red)]/5 border border-[var(--accent-red)]/20"}`}>
            <div className="flex items-center gap-1.5 mb-1"><Terminal size={11} className={testResult.ok ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"} />
              <span className={testResult.ok ? "text-[var(--accent-green)]" : "text-[var(--accent-red)]"}>{testResult.msg}</span></div>
            {testResult.detail && <p className="text-[var(--muted)] font-mono text-[11px]">{testResult.detail}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function StageSelector({ user, setLearningStage }: { user: any; setLearningStage: (s: LearningStage) => void }) {
  return (
    <div className="mt-6 pt-6 border-t border-[var(--border)]">
      <h4 className="font-bold mb-2 flex items-center gap-2"><GraduationCap size={16} className="text-[var(--accent-purple)]"/> 学习阶段</h4>
      <p className="text-xs text-[var(--muted)] mb-4">系统根据阶段自动调整词库、语法重点和阅读内容</p>
      {(["中小学","大学考试","留学","成人"] as const).map(cat => (
        <div key={cat}><p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2 mt-3">{cat}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.values(STAGE_CONFIG).filter(s => s.category === cat).map(s => (
              <button key={s.id} onClick={() => setLearningStage(s.id)}
                className={`p-3 rounded-xl border text-left transition-all duration-200 hover:scale-105 ${(user.learningStage||"cet4")===s.id ? "border-[var(--accent-purple)]/40 bg-[var(--accent-purple)]/10 ring-1 ring-[var(--accent-purple)]/20" : "border-[var(--border)] hover:border-[var(--accent-purple)]/30 hover:bg-[var(--surface-hover)]"}`}>
                <div className="flex items-center gap-1.5"><span className="text-base">{s.icon}</span><div><p className="text-xs font-semibold">{s.label}</p><p className="text-[9px] text-[var(--muted)]">{s.cefrLevel} · {s.vocabSize}+词</p></div></div>
              </button>))}
          </div></div>))}
    </div>
  );
}

function SubscriptionCard({ user, upgradeSubscription }: { user: any; upgradeSubscription: (t: "pro") => void }) {
  return (
    <div className="glass rounded-2xl p-6 hover-glow">
      <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Zap size={18} className="text-[var(--primary)]"/> 当前订阅</h3>
      <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--surface)]/50 border border-[var(--border)]">
        <div><p className="font-bold">{user.subscription.toUpperCase()} 方案</p><p className="text-xs text-[var(--muted)] mt-0.5">{user.subscription==="free"?"1000次/月 · 基础模块":user.subscription==="pro"?"无限API · 全部模块":"Pro全部+团队"}</p></div>
        {user.subscription==="free" && <button onClick={()=>upgradeSubscription("pro")} className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white hover:shadow-lg active:scale-95 transition-all" style={{background:"linear-gradient(135deg,#BE9F89,#5399A0)"}}>升级 Pro</button>}
      </div>
    </div>
  );
}

function LibreTranslateSection() {
  const { libreTranslateUrl, libreTranslateApiKey, setLibreTranslateUrl, setLibreTranslateApiKey, addToast } = useStore();
  const [url, setUrl] = useState(libreTranslateUrl);
  const [key, setKey] = useState(libreTranslateApiKey);
  const [saved, setSaved] = useState(false);
  useEffect(() => { setUrl(libreTranslateUrl); setKey(libreTranslateApiKey); }, [libreTranslateUrl, libreTranslateApiKey]);
  return (
    <div className="glass rounded-2xl p-6 md:p-8 hover-glow">
      <h3 className="font-bold text-lg mb-1 flex items-center gap-2"><Languages size={18} className="text-[var(--accent-green)]"/> LibreTranslate</h3>
      <p className="text-xs text-[var(--muted)] mb-6">开源免费翻译引擎</p>
      <div className="space-y-4">
        <div><label className="block text-xs font-semibold text-[var(--muted)] mb-1.5 ml-1">服务地址</label>
          <input type="text" value={url} onChange={e=>setUrl(e.target.value)} placeholder="http://127.0.0.1:5000" className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm font-mono outline-none focus:border-[var(--primary)] transition-all"/></div>
        <div><label className="block text-xs font-semibold text-[var(--muted)] mb-1.5 ml-1">API Key（可选）</label>
          <input type="password" value={key} onChange={e=>setKey(e.target.value)} placeholder="留空" className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all"/></div>
        <button onClick={()=>{setLibreTranslateUrl(url||"http://127.0.0.1:5000");setLibreTranslateApiKey(key);setSaved(true);addToast("翻译配置已保存","success");setTimeout(()=>setSaved(false),3000)}}
          className="px-6 py-3 rounded-xl text-sm font-semibold text-white flex items-center gap-2 hover:shadow-lg active:scale-95 transition-all"
          style={{background:saved?"var(--accent-green)":"linear-gradient(135deg,#22c55e,#16a34a)"}}>
          {saved?<><Check size={15}/>已保存</>:<><Save size={15}/>保存配置</>}</button>
      </div>
    </div>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"dark"|"light">("dark");
  useEffect(()=>{setTheme(getStoredTheme())},[]);
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface)]/50 border border-[var(--border)]">
      <div><p className="text-sm">界面主题</p><p className="text-xs text-[var(--muted)]">{theme==="dark"?"暗色":"亮色"}</p></div>
      <button onClick={()=>{const n=theme==="dark"?"light":"dark";setTheme(n);setStoredTheme(n)}}
        className={`w-11 h-6 rounded-full transition-colors relative ${theme==="light"?"bg-[var(--primary)]":"bg-[var(--border)]"}`}>
        <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow flex items-center justify-center text-[10px] transition-transform ${theme==="light"?"translate-x-[22px]":"translate-x-0.5"}`}>
          {theme==="dark"?"🌙":"☀️"}</div></button>
    </div>
  );
}
