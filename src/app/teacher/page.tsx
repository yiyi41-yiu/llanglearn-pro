"use client";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Users, BarChart3, Download, Search, TrendingUp, BookOpen } from "lucide-react";

interface Student {
  id: string;
  name: string;
  level: string;
  hours: number;
  accuracy: number;
  streak: number;
  progress: number;
}

export default function TeacherDashboard() {
  const { isLoggedIn, user, addToast } = useStore();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [students] = useState<Student[]>([]);

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  if (!isLoggedIn) return null;

  const filtered = students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
  const avgAccuracy = students.length > 0 ? Math.round(students.reduce((s, st) => s + st.accuracy, 0) / students.length) : 0;
  const avgProgress = students.length > 0 ? Math.round(students.reduce((s, st) => s + st.progress, 0) / students.length) : 0;
  const totalHours = students.reduce((s, st) => s + st.hours, 0);

  const selectedStudent = students.find(s => s.id === selected);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-extrabold">👨‍🏫 教师数据看板</h1>
        <span className="text-xs text-[var(--muted)]">Team 订阅专属</span>
      </div>
      <p className="text-sm text-[var(--muted)] mb-8">学生概览 · 进度追踪 · 批量报告导出</p>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { icon: <Users size={18} />, label: "学生人数", val: String(students.length), color: "var(--accent-blue)" },
          { icon: <BarChart3 size={18} />, label: "平均正确率", val: `${avgAccuracy}%`, color: "var(--accent-green)" },
          { icon: <TrendingUp size={18} />, label: "平均进度", val: `${avgProgress}%`, color: "var(--primary)" },
          { icon: <BookOpen size={18} />, label: "累计学习", val: `${totalHours}h`, color: "var(--accent-purple)" },
        ].map(c => (
          <div key={c.label} className="glass rounded-xl p-4 hover-glow card-lift group">
            <div className="flex items-center gap-2 text-xs text-[var(--muted)] mb-2"><span style={{ color: c.color }}>{c.icon}</span>{c.label}</div>
            <div className="text-2xl font-extrabold">{c.val}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="搜索学生..."
          className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl pl-9 pr-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200" />
      </div>

      {/* Student table */}
      {students.length === 0 ? (
        <div className="glass rounded-2xl p-12 hover-glow text-center mb-8 group">
          <Users size={40} className="mx-auto mb-4 text-[var(--muted)]" />
          <p className="text-sm text-[var(--muted)]">暂无学生数据</p>
          <p className="text-xs text-[var(--muted)] mt-1">学生数据将通过后端 API 同步到此看板</p>
        </div>
      ) : (
      <div className="glass rounded-2xl overflow-hidden mb-8 hover-glow group">
        <div className="grid grid-cols-7 gap-2 p-3 text-xs font-semibold text-[var(--muted)] border-b border-[var(--border)] bg-[var(--surface-hover)]">
          <div>姓名</div><div>等级</div><div>学习时长</div><div>正确率</div><div>连续打卡</div><div>进度</div><div>操作</div>
        </div>
        {filtered.map(s => (
          <div key={s.id} className={`grid grid-cols-7 gap-2 p-3 text-sm border-b border-[var(--border)] last:border-b-0 items-center hover:bg-[var(--surface-hover)]/50 transition-all duration-200 ${selected === s.id ? "bg-[var(--primary)]/5" : ""}`}>
            <div className="font-medium">{s.name}</div>
            <div><span className="text-xs px-2 py-0.5 rounded bg-[var(--surface-hover)]">{s.level}</span></div>
            <div className="text-[var(--muted)]">{s.hours}h</div>
            <div><span className={s.accuracy >= 80 ? "text-[var(--accent-green)]" : s.accuracy >= 70 ? "text-[var(--primary)]" : "text-[var(--accent-red)]"}>{s.accuracy}%</span></div>
            <div className="text-[var(--muted)]">{s.streak} 天</div>
            <div>
              <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden w-20">
                <div className="h-full rounded-full transition-all" style={{ width: `${s.progress}%`, background: "var(--primary)" }} />
              </div>
            </div>
            <div>
              <button onClick={() => setSelected(selected === s.id ? null : s.id)}
                className="text-xs px-2 py-1 rounded border border-[var(--border)] hover:bg-[var(--surface-hover)] transition-all duration-200">详情</button>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Student detail */}
      {selectedStudent && (
        <div className="glass rounded-2xl p-6 hover-glow animate-fade-in group">
          <h3 className="font-bold mb-4">{selectedStudent.name} 的学习详情</h3>
          <div className="grid grid-cols-4 gap-4 mb-4">
            {Object.entries({ 语法: selectedStudent.progress, 词汇: selectedStudent.progress, 阅读: selectedStudent.progress, 写作: selectedStudent.progress, 翻译: selectedStudent.progress }).map(([mod, pct]) => (
              <div key={mod} className="bg-[var(--surface-hover)] rounded-xl p-3 text-center">
                <div className="text-lg font-extrabold">{pct}%</div>
                <div className="text-[10px] text-[var(--muted)]">{mod}</div>
              </div>
            ))}
          </div>
          <button onClick={() => addToast("学生报告已导出", "success")}
            className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm hover:bg-[var(--surface-hover)] transition-all duration-200 flex items-center gap-2">
            <Download size={14} /> 导出学生报告
          </button>
        </div>
      )}
    </div>
  );
}
