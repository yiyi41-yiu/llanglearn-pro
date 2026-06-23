"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { BookOpen, Pencil, FileText, Languages, PhoneCall, Headphones, GraduationCap, AlertCircle, Ear, Zap, ChevronLeft } from "lucide-react";

const subModules = [
  { href: "/learn/vocabulary", label: "词汇", icon: BookOpen, available: true },
  { href: "/learn/grammar", label: "语法", icon: FileText, available: true },
  { href: "/learn/reading", label: "阅读", icon: BookOpen, available: true },
  { href: "/learn/writing", label: "写作", icon: Pencil, available: true },
  { href: "/learn/translation", label: "翻译", icon: Languages, available: true },
  { href: "/learn/conversation", label: "对话练习", icon: PhoneCall, available: true },
  { href: "/learn/listening", label: "听力", icon: Headphones, available: true },
  { href: "/learn/exam", label: "模拟考试", icon: GraduationCap, available: true },
  { href: "/learn/mistakes", label: "错题本", icon: AlertCircle, available: true },
  { href: "/learn/pronunciation", label: "发音训练", icon: Ear, available: true },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen } = useStore();

  if (!pathname.startsWith("/learn")) return null;

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-14 left-0 bottom-0 z-40 glass border-r border-[var(--border)] transition-transform duration-300 w-56 flex flex-col ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="p-3 border-b border-[var(--border)]">
          <p className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-widest px-2">
            专业模块
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto p-2">
          {subModules.map((mod, i) => (
            <Link
              key={mod.href}
              href={mod.available ? mod.href : "#"}
              onClick={() => { if (window.innerWidth < 1024) setSidebarOpen(false); }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm mb-0.5 transition-all duration-200 ${
                !mod.available
                  ? "opacity-40 cursor-not-allowed"
                  : pathname === mod.href
                  ? "bg-[var(--primary)]/10 text-[var(--primary-light)] font-medium border border-[var(--primary)]/20"
                  : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] hover:translate-x-1"
              }`}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <mod.icon size={17} />
              <span>{mod.label}</span>
              {!mod.available && (
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[var(--muted)]/15 text-[var(--muted)]">
                  即将推出
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-[var(--border)]">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] transition-all duration-200 group"
            onClick={() => { if (window.innerWidth < 1024) setSidebarOpen(false); }}
          >
            <ChevronLeft size={15} className="group-hover:-translate-x-1 transition-transform" />
            返回仪表盘
          </Link>
        </div>
      </aside>
    </>
  );
}
