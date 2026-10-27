"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useApp } from "@/context/AppProvider";
import { Icon } from "@/components/Icon";
import { TimerRing } from "@/components/TimerRing";
import { Button, ConfirmDialog, DataGate, Dialog, LinkButton } from "@/components/ui";
import { useDraft } from "@/lib/useDraft";

const PRESETS = [15, 25, 50];
const STEPS = ["Pilih tugas", "Atur durasi", "Mulai fokus", "Istirahat", "Tandai selesai", "Lihat statistik"];

export default function TimerPage() {
  return (
    <DataGate>
      <TimerView />
    </DataGate>
  );
}

function TimerView() {
  const app = useApp();
  const { timer, tasks, settings, remainingMs } = app;

  const [draft, setDraft] = useDraft("fr:draft:timer", { taskId: "", minutes: "" });
  const [submitted, setSubmitted] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const minutesRef = useRef<HTMLInputElement>(null);

  const openTasks = tasks.filter((t) => !t.done);
  const selectedTaskId = openTasks.some((t) => t.id === draft.taskId) ? draft.taskId : "";
  const minutesStr = draft.minutes || String(settings.focusMin);
  const minutes = Number(minutesStr);
  const minutesError =
    !Number.isInteger(minutes) || minutes < 1 || minutes > 180 ? "Durasi harus berupa angka bulat antara 1 dan 180 menit." : "";

  const activeTask = tasks.find((t) => t.id === timer.taskId);
  const running = timer.status === "running" || timer.status === "paused";
  const paused = timer.status === "paused";
  const finished = timer.status === "finished";

  const start = () => {
    setSubmitted(true);
    if (minutesError) return minutesRef.current?.focus();
    app.startFocus(selectedTaskId || null, minutes);
    setImmersive(settings.distractionFree);
  };

  const step =
    timer.status === "idle" ? 0 : running && timer.phase === "focus" ? 2 : timer.phase === "focus" ? 3 : running ? 3 : 4;

  const nextBreakMin =
    (timer.cycle) % Math.max(1, settings.sessionsUntilLong) === 0 && timer.cycle > 0 ? settings.longBreakMin : settings.breakMin;

  const markDoneButton =
    activeTask && !activeTask.done ? (
      <Button onClick={() => app.toggleDone(activeTask.id)}>
        <Icon name="check" /> Tandai tugas selesai
      </Button>
    ) : null;

  return (
    <>
      <div className="page-head">
        <h1>Timer</h1>
        <p>Satu sesi, satu tugas. Pilih durasi, lalu mulai.</p>
      </div>

      <div className="timer-layout">
        <section className={`card timer-card${timer.status === "idle" ? " is-form" : ""}`} aria-label="Timer fokus">
          {/* ---------- 1. Belum mulai: form ---------- */}
          {timer.status === "idle" && (
            <form
              className="stack"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                start();
              }}
            >
              <div className="field">
                <label htmlFor="timer-task">Tugas yang dikerjakan</label>
                <select
                  id="timer-task"
                  className="select"
                  value={selectedTaskId}
                  onChange={(e) => setDraft({ ...draft, taskId: e.target.value })}
                >
                  <option value="">Tanpa tugas (sesi bebas)</option>
                  {openTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                {openTasks.length === 0 ? (
                  <p className="hint">
                    Belum ada tugas aktif. <Link href="/tugas">Tambah tugas</Link> atau mulai sesi bebas.
                  </p>
                ) : null}
              </div>

              <fieldset className="field">
                <legend>Durasi fokus</legend>
                <div className="chips">
                  {PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="chip"
                      aria-pressed={minutes === m}
                      onClick={() => setDraft({ ...draft, minutes: String(m) })}
                    >
                      {m} menit
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="field">
                <label htmlFor="timer-minutes">Durasi kustom (menit)</label>
                <input
                  id="timer-minutes"
                  ref={minutesRef}
                  className="input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={180}
                  value={minutesStr}
                  onChange={(e) => setDraft({ ...draft, minutes: e.target.value })}
                  aria-invalid={submitted && !!minutesError}
                  aria-describedby={submitted && minutesError ? "timer-min-err" : undefined}
                />
                {submitted && minutesError ? (
                  <p id="timer-min-err" className="error-text">
                    <Icon name="alert" size={16} /> {minutesError}
                  </p>
                ) : null}
              </div>

              <Button type="submit" variant="primary" className="btn-lg" block>
                <Icon name="play" /> Mulai fokus
              </Button>
            </form>
          )}

          {/* ---------- 2. Berjalan / dijeda ---------- */}
          {running && (
            <>
              <TimerRing
                remainingMs={remainingMs}
                totalMs={timer.totalMs}
                phase={timer.phase === "break" ? "break" : "focus"}
                paused={paused}
              />
              <p className="timer-task">
                {timer.phase === "break" ? "Lepaskan layar sejenak." : (activeTask?.title ?? "Sesi bebas")}
              </p>
              <div className="timer-controls">
                {paused ? (
                  <Button variant="primary" onClick={app.resumeTimer}>
                    <Icon name="play" /> Lanjutkan
                  </Button>
                ) : (
                  <Button variant="primary" onClick={app.pauseTimer}>
                    <Icon name="pause" /> Jeda
                  </Button>
                )}
                {timer.phase === "focus" ? (
                  <>
                    <Button onClick={() => setImmersive(true)}>
                      <Icon name="expand" /> Mode tanpa distraksi
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirmStop(true)}>
                      <Icon name="stop" /> Hentikan
                    </Button>
                  </>
                ) : (
                  <>
                    {markDoneButton}
                    <Button variant="ghost" onClick={app.resetTimer}>
                      Lewati istirahat
                    </Button>
                  </>
                )}
              </div>
            </>
          )}

          {/* ---------- 3. Selesai ---------- */}
          {finished && (
            <div className="result" role="status">
              <span className="result-mark">
                <Icon name="check" size={32} />
              </span>
              {timer.phase === "focus" ? (
                <>
                  <h2>Sesi fokus selesai</h2>
                  <p className="muted">
                    {timer.plannedMin} menit{activeTask ? ` untuk "${activeTask.title}"` : ""}. Sesi ini sudah tercatat di statistik.
                  </p>
                </>
              ) : (
                <>
                  <h2>Istirahat selesai</h2>
                  <p className="muted">Siap untuk sesi berikutnya? Tandai tugas jika sudah beres.</p>
                </>
              )}
              <div className="timer-controls" style={{ marginTop: 8 }}>
                {timer.phase === "focus" ? (
                  <Button variant="primary" onClick={app.startBreak}>
                    Mulai istirahat ({nextBreakMin} menit)
                  </Button>
                ) : (
                  <Button variant="primary" onClick={app.resetTimer}>
                    Mulai sesi berikutnya
                  </Button>
                )}
                {markDoneButton}
                {timer.phase === "focus" ? (
                  <Button variant="ghost" onClick={app.resetTimer}>
                    Lewati istirahat
                  </Button>
                ) : null}
                <LinkButton href="/statistik" variant="ghost">
                  Lihat statistik
                </LinkButton>
              </div>
            </div>
          )}
        </section>

        <aside className="card" aria-labelledby="flow-title">
          <h2 id="flow-title" className="section-title">
            Alur satu sesi
          </h2>
          <ol className="stepper">
            {STEPS.map((label, i) => (
              <li key={label} aria-current={i === step ? "step" : undefined} className={i < step ? "is-past" : undefined}>
                {label}
              </li>
            ))}
          </ol>
          <p className="muted" style={{ marginTop: 14, fontSize: "0.9rem" }}>
            Istirahat panjang ({settings.longBreakMin} menit) setiap {settings.sessionsUntilLong} sesi fokus.
          </p>
        </aside>
      </div>

      {/* Konfirmasi hentikan sesi */}
      <ConfirmDialog
        open={confirmStop}
        title="Hentikan sesi fokus?"
        body="Sesi akan dicatat sebagai belum selesai dan memengaruhi tingkat penyelesaian."
        confirmLabel="Hentikan sesi"
        cancelLabel="Lanjut fokus"
        danger
        onConfirm={app.stopTimer}
        onClose={() => setConfirmStop(false)}
      />

      {/* Mode tanpa distraksi: layar penuh, hanya timer dan tugas aktif */}
      <Dialog
        open={immersive && timer.phase === "focus" && running}
        onClose={() => setImmersive(false)}
        label="Mode tanpa distraksi"
        className="immersive"
      >
        <div className="immersive-body">
          <TimerRing remainingMs={remainingMs} totalMs={timer.totalMs} phase="focus" paused={paused} large />
          <p className="timer-task">{activeTask?.title ?? "Sesi bebas"}</p>
          <div className="timer-controls">
            {paused ? (
              <Button variant="primary" onClick={app.resumeTimer}>
                <Icon name="play" /> Lanjutkan
              </Button>
            ) : (
              <Button variant="secondary" onClick={app.pauseTimer}>
                <Icon name="pause" /> Jeda
              </Button>
            )}
            <Button variant="secondary" onClick={() => setImmersive(false)}>
              Keluar dari mode ini
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
