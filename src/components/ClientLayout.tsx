"use client";
import { useEffect } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import MobileTabs from "./MobileTabs";
import Toasts from "./Toast";
import AchievementModal from "./AchievementModal";
import GlobalSearch from "./GlobalSearch";
import SimulationBadge from "./SimulationBadge";
import { OfflineBanner, ErrorBoundary } from "./ErrorBoundary";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { getStoredTheme, applyTheme } from "@/lib/theme";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoggedIn, sidebarOpen } = useStore();
  const isLearnPage = pathname.startsWith("/learn");
  const isFullPage = pathname === "/" || pathname === "/login";
  const showMobileTabs = isLoggedIn && !isFullPage;

  // Initialize theme on mount
  useEffect(() => { applyTheme(getStoredTheme()); }, []);

  return (
    <>
      <Navbar />
      <Sidebar />
      <OfflineBanner />
      <GlobalSearch />
      {/* Main content area */}
      <div className={`${isFullPage ? "" : `min-h-screen pt-14 ${isLearnPage ? (sidebarOpen ? "lg:pl-56" : "") : ""} ${showMobileTabs ? "pb-16" : ""}`}`}>
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </div>
      {showMobileTabs && <MobileTabs />}
      <AchievementModal />
      <SimulationBadge />
      <Toasts />
    </>
  );
}
