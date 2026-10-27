import type { AppData, FocusSession, Task } from "./types";
import { DEFAULT_SETTINGS, IDLE_TIMER } from "./defaults";
import { DAY, startOfDay, uid } from "./utils";

export function makeSeedData(): AppData {
  const now = Date.now();
  const today = startOfDay(now);

  const tasks: Task[] = [
    { id: "t1", title: "Menulis bab 2 laporan", note: "Fokus pada tinjauan pustaka.", estimate: 4, done: false, favorite: true, createdAt: now - 3 * DAY },
    { id: "t2", title: "Belajar materi UI responsif", note: "Grid, flexbox, dan breakpoint.", estimate: 3, done: false, favorite: false, createdAt: now - 2 * DAY },
    { id: "t3", title: "Balas email klien", note: "", estimate: 1, done: false, favorite: false, createdAt: now - DAY },
    { id: "t4", title: "Rapikan catatan kuliah", note: "", estimate: 2, done: true, favorite: false, createdAt: now - 5 * DAY },
  ];

  // [selisih hari, jam mulai, menit rencana, status]
  const plan: [number, number, number, "completed" | "abandoned"][] = [
    [6, 9, 25, "completed"], [6, 10, 25, "completed"],
    [5, 14, 50, "completed"],
    [4, 8, 25, "completed"], [4, 9, 25, "abandoned"], [4, 11, 25, "completed"],
    [3, 13, 50, "completed"], [3, 15, 25, "completed"],
    [2, 9, 25, "completed"],
    [1, 10, 50, "completed"], [1, 14, 25, "completed"], [1, 16, 25, "completed"],
    [0, 8, 25, "completed"],
  ];

  const sessions: FocusSession[] = plan.map(([back, hour, planned, status], i) => {
    const task = tasks[i % 3];
    return {
      id: uid(),
      taskId: task.id,
      taskTitle: task.title,
      plannedMin: planned,
      actualMin: status === "completed" ? planned : Math.round(planned / 3),
      status,
      startedAt: today - back * DAY + hour * 3600 * 1000,
    };
  });

  return { tasks, sessions, settings: { ...DEFAULT_SETTINGS }, timer: { ...IDLE_TIMER } };
}

export function makeEmptyData(): AppData {
  return { tasks: [], sessions: [], settings: { ...DEFAULT_SETTINGS }, timer: { ...IDLE_TIMER } };
}
