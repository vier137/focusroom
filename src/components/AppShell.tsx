"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useApp } from "@/context/AppProvider";
import { formatClock } from "@/lib/utils";
import { Icon, type IconName } from "./Icon";
import { ToastRegion } from "./ui";
import { ThemeToggle } from "./ThemeProvider";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Hari Ini", icon: "today" },
  { href: "/timer", label: "Timer", icon: "timer" },
  { href: "/tugas", label: "Tugas", icon: "tasks" },
  { href: "/statistik", label: "Statistik", icon: "stats" },
  { href: "/suara", label: "Suara", icon: "sound" },
  { href: "/pengaturan", label: "Pengaturan", icon: "settings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { timer, remainingMs } = useApp();
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const live = (timer.status === "running" || timer.status === "paused") && pathname !== "/timer";

  return (
    <div className="shell">
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>

      <header className="topbar">
        <span className="brand">FocusRoom</span>
        <div className="topbar-actions">
          <ThemeToggle />
          <Link href="/pengaturan" className="icon-btn" aria-label="Pengaturan" aria-current={active("/pengaturan") ? "page" : undefined}>
            <Icon name="settings" />
          </Link>
        </div>
      </header>

      <nav className="side" aria-label="Navigasi utama">
        <span className="brand brand-side">FocusRoom</span>
        <ul>
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={active(n.href) ? "page" : undefined}>
                <Icon name={n.icon} />
                <span>{n.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="side-foot">
          <ThemeToggle withLabel />
        </div>
      </nav>

      <main id="konten" className="main" tabIndex={-1}>
        <div className="content">
          {live ? (
            <Link href="/timer" className="live-pill">
              <Icon name="timer" size={18} />
              <span>
                {timer.phase === "focus" ? "Fokus" : "Istirahat"} {timer.status === "paused" ? "dijeda" : "berjalan"}
              </span>
              <strong>{formatClock(remainingMs)}</strong>
              <span className="live-pill-cta">Kembali ke timer</span>
            </Link>
          ) : null}
          {children}
        </div>
      </main>

      <nav className="bottom" aria-label="Navigasi utama">
        <ul>
          {NAV.slice(0, 5).map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={active(n.href) ? "page" : undefined}>
                <Icon name={n.icon} />
                <span>{n.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <ToastRegion />
    </div>
  );
}
