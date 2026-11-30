import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_SETTINGS, IDLE_TIMER } from "@/lib/defaults";
import { armNetworkError, loadData, makeEmptyData, makeSeedData, saveData } from "@/lib/repository";
import { computeStats } from "@/lib/stats";
import { formatClock, uid } from "@/lib/utils";
import { beep } from "@/lib/audio";
import { useSoundEngine } from "@/lib/useSoundEngine";
import { useCustomMusic } from "@/lib/useCustomMusic";

const Ctx = createContext(null);

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp harus dipakai di dalam AppProvider");
  return ctx;
}

export function AppProvider({ children }) {
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [timer, setTimer] = useState(IDLE_TIMER);
  const [now, setNow] = useState(0);
  const [toasts, setToasts] = useState([]);
  const sound = useSoundEngine(settings.volume);
  const customMusic = useCustomMusic(settings.volume);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const notify = useCallback(
    (message, tone = "success") => {
      const id = uid();
      setToasts((t) => [...t.slice(-2), { id, message, tone }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const reload = useCallback(() => {
    setStatus("loading");
    loadData()
      .then((d) => {
        setTasks(d.tasks);
        setSessions(d.sessions);
        setSettings(d.settings);
        setTimer(d.timer);
        setNow(Date.now());
        setStatus("ready");
      })
      .catch((e) => {
        setErrorMessage(e instanceof Error ? e.message : "Terjadi kesalahan yang tidak terduga.");
        setStatus("error");
      });
  }, []);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { if (status === "ready") saveData({ tasks, sessions, settings, timer }); }, [status, tasks, sessions, settings, timer]);

  const remainingMs =
    timer.status === "running" && timer.endsAt !== null ? Math.max(0, timer.endsAt - now) : timer.remainingMs;

  useEffect(() => {
    if (timer.status !== "running") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer.status, timer.endsAt]);

  useEffect(() => {
    document.title = timer.status === "running" ? `${formatClock(remainingMs)} · FocusRoom` : "FocusRoom";
  }, [timer.status, remainingMs]);

  const recordSession = (state, actualMin) => {
    const task = tasks.find((t) => t.id === timer.taskId);
    setSessions((s) => [
      ...s,
      {
        id: uid(), taskId: timer.taskId, taskTitle: task?.title ?? "Sesi bebas",
        plannedMin: timer.plannedMin, actualMin, status: state, startedAt: timer.startedAt ?? Date.now(),
      },
    ]);
  };

  const beginBreak = (cycle, taskId) => {
    const long = cycle % Math.max(1, settings.sessionsUntilLong) === 0;
    const minutes = long ? settings.longBreakMin : settings.breakMin;
    const t = Date.now();
    setNow(t);
    setTimer({ phase: "break", status: "running", totalMs: minutes * 60000, endsAt: t + minutes * 60000, remainingMs: minutes * 60000, taskId, plannedMin: minutes, startedAt: t, cycle });
  };

  const finishPhase = () => {
    beep();
    if (timer.phase === "focus") {
      recordSession("completed", timer.plannedMin);
      const cycle = timer.cycle + 1;
      if (settings.autoBreak) {
        notify("Sesi fokus selesai. Istirahat dimulai otomatis.");
        beginBreak(cycle, timer.taskId);
      } else {
        notify("Sesi fokus selesai. Waktunya istirahat.");
        setTimer({ ...timer, status: "finished", endsAt: null, remainingMs: 0, cycle });
      }
    } else {
      notify("Istirahat selesai. Siap untuk sesi berikutnya?", "info");
      setTimer({ ...timer, status: "finished", endsAt: null, remainingMs: 0 });
    }
  };

  useEffect(() => {
    if (timer.status === "running" && timer.endsAt !== null && now >= timer.endsAt) finishPhase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, timer.status, timer.endsAt]);

  const startFocus = (taskId, minutes) => {
    const t = Date.now();
    setNow(t);
    setTimer({ phase: "focus", status: "running", totalMs: minutes * 60000, endsAt: t + minutes * 60000, remainingMs: minutes * 60000, taskId, plannedMin: minutes, startedAt: t, cycle: timer.cycle });
    if (settings.soundWithFocus && settings.soundId) sound.play(settings.soundId);
    notify(`Sesi fokus ${minutes} menit dimulai.`, "info");
  };

  const pauseTimer = () => {
    if (timer.status !== "running" || timer.endsAt === null) return;
    setTimer({ ...timer, status: "paused", endsAt: null, remainingMs: Math.max(0, timer.endsAt - Date.now()) });
  };

  const resumeTimer = () => {
    if (timer.status !== "paused") return;
    const t = Date.now();
    setNow(t);
    setTimer({ ...timer, status: "running", endsAt: t + timer.remainingMs });
  };

  const stopTimer = () => {
    if (timer.phase === "focus" && (timer.status === "running" || timer.status === "paused")) {
      const left = timer.status === "running" && timer.endsAt !== null ? Math.max(0, timer.endsAt - Date.now()) : timer.remainingMs;
      recordSession("abandoned", Math.floor((timer.totalMs - left) / 60000));
      notify("Sesi dihentikan dan dicatat sebagai belum selesai.", "info");
    }
    setTimer({ ...IDLE_TIMER, cycle: timer.cycle });
  };

  const startBreak = () => beginBreak(timer.cycle, timer.taskId);
  const resetTimer = () => setTimer({ ...IDLE_TIMER, cycle: timer.cycle });

  const addTask = (input) => {
    setTasks((t) => [{ id: uid(), ...input, title: input.title.trim(), note: input.note.trim(), done: false, favorite: false, createdAt: Date.now() }, ...t]);
    notify("Tugas ditambahkan.");
  };

  const updateTask = (id, input) => {
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, ...input, title: input.title.trim(), note: input.note.trim() } : x)));
    notify("Perubahan tugas disimpan.");
  };

  const deleteTask = (id) => { setTasks((t) => t.filter((x) => x.id !== id)); notify("Tugas dihapus."); };

  const toggleDone = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
    notify(task.done ? "Tugas dibuka kembali." : "Tugas ditandai selesai.");
  };

  const toggleFavorite = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    setTasks((t) => t.map((x) => (x.id === id ? { ...x, favorite: !x.favorite } : x)));
    notify(task.favorite ? "Dihapus dari favorit." : "Ditambahkan ke favorit.");
  };

  const updateSettings = (patch) => setSettings((s) => ({ ...s, ...patch }));

  const applyData = (d) => { sound.stop(); setTasks(d.tasks); setSessions(d.sessions); setSettings(d.settings); setTimer(d.timer); };
  const resetData = () => { applyData(makeSeedData()); notify("Data contoh dikembalikan."); };
  const clearData = () => { applyData(makeEmptyData()); notify("Semua data dihapus.", "info"); };
  const simulateNetworkError = () => { armNetworkError(); reload(); };

  const stats = useMemo(() => computeStats(sessions, settings, now || Date.now()), [sessions, settings, now]);

  const value = {
    status, errorMessage, reload, tasks, sessions, settings, timer, remainingMs, stats, sound, customMusic, toasts,
    notify, dismissToast, addTask, updateTask, deleteTask, toggleDone, toggleFavorite, updateSettings,
    startFocus, pauseTimer, resumeTimer, stopTimer, startBreak, resetTimer, resetData, clearData, simulateNetworkError,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
