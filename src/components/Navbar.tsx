"use client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { Menu, Search, Bell, ChevronDown, LogOut, User, Settings, Zap } from "lucide-react";
import { useState, useRef, useEffect } from "react";

export default function Navbar() {
  const { user, isLoggedIn, logout, toggleSidebar, learningStats } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (pathname === "/login" || (!isLoggedIn && pathname === "/")) return null;

  const navLinks = [
    { href: "/dashboard", label: "仪表盘", icon: "📊" },
    { href: "/learn/vocabulary", label: "学习", icon: "📚" },
    { href: "/games", label: "游戏", icon: "🎮" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-14 glass-strong border-b border-[var(--border)] flex items-center px-4 gap-4">
      {/* Logo & Toggle */}
      <div className="flex items-center gap-3">
        <button onClick={toggleSidebar} className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] transition-all duration-200 hover:scale-105" title="Toggle sidebar" aria-label="切换侧边栏">
          <Menu size={18} />
        </button>
        <Link href="/dashboard" className="flex items-center gap-1.5 font-bold text-base group">
          <span className="w-2 h-2 rounded-full bg-[var(--primary)] block relative">
            <span className="absolute inset-0 w-2 h-2 rounded-full bg-[var(--primary)] animate-ping opacity-40" />
          </span>
          <span className="hidden sm:inline bg-gradient-to-r from-[var(--foreground)] to-[var(--muted)] bg-clip-text text-transparent group-hover:from-[var(--primary)] group-hover:to-[var(--primary-light)] transition-all duration-300">
            LangLearn Pro
          </span>
        </Link>
      </div>

      {/* Nav links */}
      <div className="hidden md:flex items-center gap-1 ml-2">
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              pathname.startsWith(link.href)
                ? "bg-[var(--primary)]/10 text-[var(--primary-light)] border border-[var(--primary)]/20"
                : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-hover)] hover:scale-105"
            }`}
          >
            <span className="mr-1.5">{link.icon}</span>
            {link.label}
          </Link>
        ))}
      </div>

      <div className="flex-1" />

      {/* Search */}
      <button
        onClick={() => setShowSearch(!showSearch)}
        className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] hover:scale-105 transition-all duration-200 text-[var(--muted)]"
        title="全局搜索 (⌘K)"
        aria-label="搜索"
      >
        <Search size={18} />
      </button>

      {/* Notifications */}
      <button className="p-1.5 rounded-lg hover:bg-[var(--surface-hover)] hover:scale-105 transition-all duration-200 text-[var(--muted)] relative" aria-label="通知">
        <Bell size={18} />
        <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[var(--accent-red)] pulse-ring" />
      </button>

      {/* User menu */}
      {isLoggedIn && user && (
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-[var(--surface-hover)] transition-all duration-200"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-light)] flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-[var(--primary)]/20">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium hidden sm:inline">{user.name}</span>
            <ChevronDown size={14} className="text-[var(--muted)]" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 glass rounded-xl shadow-2xl overflow-hidden animate-fade-in-down border border-[var(--border)]">
              <div className="px-4 py-3 border-b border-[var(--border)]">
                <p className="text-sm font-bold">{user.name}</p>
                <p className="text-xs text-[var(--muted)]">{user.email}</p>
                <span className={`inline-block mt-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${
                  user.subscription === "pro" ? "bg-[var(--primary)]/20 text-[var(--primary-light)]" :
                  user.subscription === "team" ? "bg-[var(--accent-purple)]/20 text-[var(--accent-purple)]" :
                  "bg-[var(--muted)]/20 text-[var(--muted)]"
                }`}>
                  {user.subscription.toUpperCase()}
                </span>
              </div>
              <div className="py-1">
                <Link href="/settings" className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-[var(--surface-hover)] transition-colors"
                  onClick={() => setShowUserMenu(false)}>
                  <Settings size={15} /> 个人设置
                </Link>
                {user.subscription === "free" && (
                  <button className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-[var(--surface-hover)] transition-colors text-[var(--primary)]"
                    onClick={() => { useStore.getState().upgradeSubscription("pro"); setShowUserMenu(false); }}>
                    <Zap size={15} /> 升级 Pro
                  </button>
                )}
              </div>
              <div className="border-t border-[var(--border)] py-1">
                <button
                  onClick={() => { logout(); router.push("/"); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-[var(--accent-red)] hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <LogOut size={15} /> 退出登录
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search overlay */}
      {showSearch && (
        <div className="absolute top-full left-0 right-0 glass-strong border-b border-[var(--border)] shadow-2xl p-4 animate-fade-in-down">
          <div className="max-w-xl mx-auto">
            <div className="flex items-center gap-2 px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl focus-within:border-[var(--primary)]/50 transition-all">
              <Search size={16} className="text-[var(--muted)]" />
              <input
                autoFocus
                placeholder="搜索功能、词卡、文章... (⌘K)"
                className="flex-1 bg-transparent border-none outline-none text-sm"
                onKeyDown={(e) => { if (e.key === "Escape") setShowSearch(false); }}
              />
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-hover)] text-[var(--muted)]">ESC</kbd>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
