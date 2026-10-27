"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export type ThemeMode = "system" | "light" | "dark";
type Resolved = "light" | "dark";

type ThemeCtx = { mode: ThemeMode; resolved: Resolved; setMode: (m: ThemeMode) => void };
const Ctx = createContext<ThemeCtx | null>(null);
const KEY = "fr:theme";

export function useTheme(): ThemeCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme harus dipakai di dalam ThemeProvider");
  return ctx;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [ready, setReady] = useState(false);
  const [systemDark, setSystemDark] = useState(false);

  // Baca pilihan tersimpan + pantau tema sistem
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark") setModeState(saved);
    } catch {
      /* abaikan */
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    setReady(true);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Terapkan ke <html>
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    if (mode === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", mode);
    try {
      if (mode === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, mode);
    } catch {
      /* abaikan */
    }
  }, [mode, ready]);

  const resolved: Resolved = mode === "system" ? (systemDark ? "dark" : "light") : mode;

  return <Ctx.Provider value={{ mode, resolved, setMode: setModeState }}>{children}</Ctx.Provider>;
}

/** Tombol cepat: beralih terang <-> gelap. */
export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { resolved, setMode } = useTheme();
  const toDark = resolved === "light";
  const label = toDark ? "Aktifkan mode gelap" : "Aktifkan mode terang";
  const icon = <Icon name={toDark ? "moon" : "sun"} />;

  if (withLabel)
    return (
      <button type="button" className="theme-btn" onClick={() => setMode(toDark ? "dark" : "light")} aria-label={label} title={label}>
        {icon}
        <span className="theme-label">{toDark ? "Mode gelap" : "Mode terang"}</span>
      </button>
    );

  return (
    <button type="button" className="icon-btn" onClick={() => setMode(toDark ? "dark" : "light")} aria-label={label} title={label}>
      {icon}
    </button>
  );
}
