import type { FocusSession, Settings } from "./types";
import { DAY, startOfDay } from "./utils";

export type DayPoint = { label: string; value: number; isToday: boolean };

export type Stats = {
  todayMin: number;
  todayCompleted: number;
  productivePct: number; // menit fokus hari ini / target harian
  week: DayPoint[];
  weekTotal: number;
  bestDay: DayPoint | null;
  started: number;
  completed: number;
  completionRate: number; // % sesi dimulai yang diselesaikan (indikator PRD: target 70%)
  streak: number;
};

export function computeStats(sessions: FocusSession[], settings: Settings, nowTs: number): Stats {
  const day0 = startOfDay(nowTs);

  const week: DayPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const start = day0 - i * DAY;
    const value = sessions
      .filter((s) => s.startedAt >= start && s.startedAt < start + DAY)
      .reduce((sum, s) => sum + s.actualMin, 0);
    week.push({
      label: new Date(start).toLocaleDateString("id-ID", { weekday: "short" }),
      value,
      isToday: i === 0,
    });
  }

  const todaySessions = sessions.filter((s) => s.startedAt >= day0 && s.startedAt < day0 + DAY);
  const todayMin = todaySessions.reduce((sum, s) => sum + s.actualMin, 0);
  const todayCompleted = todaySessions.filter((s) => s.status === "completed").length;
  const productivePct = Math.min(100, Math.round((todayMin / Math.max(1, settings.dailyGoalMin)) * 100));

  const weekTotal = week.reduce((sum, d) => sum + d.value, 0);
  const bestDay = weekTotal > 0 ? week.reduce((a, b) => (b.value > a.value ? b : a)) : null;

  const started = sessions.length;
  const completed = sessions.filter((s) => s.status === "completed").length;
  const completionRate = started ? Math.round((completed / started) * 100) : 0;

  const hasCompletedOn = (start: number) =>
    sessions.some((s) => s.status === "completed" && s.startedAt >= start && s.startedAt < start + DAY);
  let streak = 0;
  let cursor = hasCompletedOn(day0) ? day0 : day0 - DAY;
  while (hasCompletedOn(cursor)) {
    streak++;
    cursor -= DAY;
  }

  return { todayMin, todayCompleted, productivePct, week, weekTotal, bestDay, started, completed, completionRate, streak };
}
