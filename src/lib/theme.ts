"use client";
// Light/Dark theme toggle — palette: cream (#E0D7C7), teal (#5399A0), soft-teal (#98C3C7), taupe (#BE9F89)
export type Theme = "dark" | "light";

const STORAGE_KEY = "langlearn-theme";

export function getStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  return (localStorage.getItem(STORAGE_KEY) as Theme) || "dark";
}

export function setStoredTheme(theme: Theme) {
  localStorage.setItem(STORAGE_KEY, theme);
  applyTheme(theme);
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "light") {
    root.style.setProperty("--background", "#E0D7C7");
    root.style.setProperty("--foreground", "#2a2520");
    root.style.setProperty("--surface", "#ede5d6");
    root.style.setProperty("--surface-hover", "#e3dac8");
    root.style.setProperty("--border", "#c8bfb0");
    root.style.setProperty("--border-strong", "#b0a898");
    root.style.setProperty("--muted", "#7a7068");
    root.style.setProperty("--primary", "#5399A0");
    root.style.setProperty("--primary-light", "#6db8bf");
    root.style.setProperty("--accent-blue", "#98C3C7");
    root.style.setProperty("--accent-green", "#BE9F89");
    root.style.setProperty("--accent-purple", "#b89098");
    root.style.setProperty("--accent-red", "#c04045");
  } else {
    root.style.setProperty("--background", "#161514");
    root.style.setProperty("--foreground", "#ede5d8");
    root.style.setProperty("--surface", "#1e1c1a");
    root.style.setProperty("--surface-hover", "#262422");
    root.style.setProperty("--border", "#2a2722");
    root.style.setProperty("--border-strong", "#3d3832");
    root.style.setProperty("--muted", "#b0a898");
    root.style.setProperty("--primary", "#5399A0");
    root.style.setProperty("--primary-light", "#6db8bf");
    root.style.setProperty("--accent-blue", "#98C3C7");
    root.style.setProperty("--accent-green", "#BE9F89");
    root.style.setProperty("--accent-purple", "#c9a0b0");
    root.style.setProperty("--accent-red", "#e0555a");
  }
}
