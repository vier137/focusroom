import type { Settings, TimerState } from "./types";

export const DEFAULT_SETTINGS: Settings = {
  focusMin: 25,
  breakMin: 5,
  longBreakMin: 15,
  sessionsUntilLong: 4,
  dailyGoalMin: 120,
  autoBreak: false,
  distractionFree: false,
  soundWithFocus: false,
  soundId: null,
  volume: 0.5,
};

export const IDLE_TIMER: TimerState = {
  phase: "idle",
  status: "idle",
  totalMs: 0,
  endsAt: null,
  remainingMs: 0,
  taskId: null,
  plannedMin: 0,
  startedAt: null,
  cycle: 0,
};
