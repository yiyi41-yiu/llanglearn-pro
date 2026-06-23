"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, Zap, Puzzle, User, Trophy } from "lucide-react";

const tabs = [
  { href: "/dashboard", label: "首页", icon: Home },
  { href: "/learn/vocabulary", label: "学习", icon: BookOpen },
  { href: "/games", label: "游戏", icon: Trophy },
  { href: "/api-hub", label: "API", icon: Zap },
  { href: "/settings", label: "设置", icon: User },
];

export default function MobileTabs() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] lg:hidden">
      <div className="flex items-center justify-around h-16 safe-bottom">
        {tabs.map((tab) => {
          const active = pathname === tab.href || (tab.href !== "/dashboard" && pathname.startsWith(tab.href));
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 min-w-0 transition-colors ${
                active ? "text-[var(--primary-light)]" : "text-[var(--muted)]"
              }`}
            >
              <tab.icon size={20} strokeWidth={active ? 2.5 : 1.5} />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
