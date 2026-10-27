export type Task = {
  id: string;
  title: string;
  note: string;
  estimate: number; // estimasi jumlah sesi
  done: boolean;
  favorite: boolean;
  createdAt: number;
};

export type TaskInput = { title: string; note: string; estimate: number };

export type FocusSession = {
  id: string;
  taskId: string | null;
  taskTitle: string;
  plannedMin: number;
  actualMin: number;
  status: "completed" | "abandoned";
  startedAt: number;
};

export type SoundId = "rain" | "waves" | "cafe" | "white";

export type Settings = {
  focusMin: number;
  breakMin: number;
  longBreakMin: number;
  sessionsUntilLong: number;
  dailyGoalMin: number;
  autoBreak: boolean;
  distractionFree: boolean; // buka mode tanpa distraksi otomatis saat fokus dimulai
  soundWithFocus: boolean; // putar suara latar saat fokus dimulai
  soundId: SoundId | null;
  volume: number; // 0..1
};

export type TimerState = {
  phase: "idle" | "focus" | "break";
  status: "idle" | "running" | "paused" | "finished";
  totalMs: number;
  endsAt: number | null;
  remainingMs: number;
  taskId: string | null;
  plannedMin: number;
  startedAt: number | null;
  cycle: number; // jumlah sesi fokus selesai (untuk istirahat panjang)
};

export type AppData = {
  tasks: Task[];
  sessions: FocusSession[];
  settings: Settings;
  timer: TimerState;
};
