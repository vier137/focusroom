"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "@/context/AppProvider";
import { Icon } from "@/components/Icon";
import { Button, ConfirmDialog, DataGate } from "@/components/ui";
import { useTheme, type ThemeMode } from "@/components/ThemeProvider";
import type { Settings } from "@/lib/types";

export default function SettingsPage() {
  return (
    <DataGate>
      <SettingsForm />
    </DataGate>
  );
}

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: "system", label: "Ikuti sistem" },
  { id: "light", label: "Terang" },
  { id: "dark", label: "Gelap" },
];

type NumKey = "focusMin" | "breakMin" | "longBreakMin" | "sessionsUntilLong" | "dailyGoalMin";
const NUMBER_FIELDS: { key: NumKey; label: string; min: number; max: number; unit: string }[] = [
  { key: "focusMin", label: "Durasi fokus bawaan", min: 1, max: 180, unit: "menit" },
  { key: "breakMin", label: "Istirahat pendek", min: 1, max: 60, unit: "menit" },
  { key: "longBreakMin", label: "Istirahat panjang", min: 1, max: 90, unit: "menit" },
  { key: "sessionsUntilLong", label: "Sesi fokus sebelum istirahat panjang", min: 2, max: 8, unit: "sesi" },
  { key: "dailyGoalMin", label: "Target fokus harian", min: 10, max: 600, unit: "menit" },
];

function SettingsForm() {
  const { settings, updateSettings, notify, resetData, clearData, simulateNetworkError } = useApp();
  const [nums, setNums] = useState<Record<NumKey, string>>(() => ({
    focusMin: String(settings.focusMin),
    breakMin: String(settings.breakMin),
    longBreakMin: String(settings.longBreakMin),
    sessionsUntilLong: String(settings.sessionsUntilLong),
    dailyGoalMin: String(settings.dailyGoalMin),
  }));
  const [toggles, setToggles] = useState({
    autoBreak: settings.autoBreak,
    distractionFree: settings.distractionFree,
    soundWithFocus: settings.soundWithFocus,
  });
  const [submitted, setSubmitted] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "clear" | null>(null);
  const { mode, setMode } = useTheme();

  const errorFor = (f: (typeof NUMBER_FIELDS)[number]) => {
    const n = Number(nums[f.key]);
    return nums[f.key] === "" || !Number.isInteger(n) || n < f.min || n > f.max
      ? `${f.label} harus berupa angka bulat antara ${f.min} dan ${f.max} ${f.unit}.`
      : "";
  };
  const hasError = NUMBER_FIELDS.some((f) => errorFor(f));

  const save = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasError) {
      const first = NUMBER_FIELDS.find((f) => errorFor(f));
      if (first) document.getElementById(`set-${first.key}`)?.focus();
      return;
    }
    const patch: Partial<Settings> = { ...toggles };
    NUMBER_FIELDS.forEach((f) => {
      patch[f.key] = Number(nums[f.key]);
    });
    updateSettings(patch);
    notify("Pengaturan disimpan.");
  };

  return (
    <div className="stack-lg">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>Pengaturan</h1>
        <p>Atur durasi sesi dan perilaku timer sesuai ritme kerjamu.</p>
      </div>

      <form className="card stack" onSubmit={save} noValidate>
        <h2 className="section-title" style={{ marginBottom: 0 }}>
          Durasi
        </h2>
        <div className="form-grid form-grid-2">
          {NUMBER_FIELDS.map((f) => {
            const err = submitted ? errorFor(f) : "";
            return (
              <div className="field" key={f.key}>
                <label htmlFor={`set-${f.key}`}>
                  {f.label} ({f.unit})
                </label>
                <input
                  id={`set-${f.key}`}
                  className="input"
                  type="number"
                  inputMode="numeric"
                  min={f.min}
                  max={f.max}
                  value={nums[f.key]}
                  onChange={(e) => setNums({ ...nums, [f.key]: e.target.value })}
                  aria-invalid={!!err}
                  aria-describedby={err ? `err-${f.key}` : undefined}
                />
                {err ? (
                  <p id={`err-${f.key}`} className="error-text">
                    <Icon name="alert" size={16} /> {err}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        <h2 className="section-title" style={{ margin: "8px 0 0" }}>
          Perilaku
        </h2>
        <div>
          <label className="switch-row">
            <span className="switch-text">
              Mulai istirahat otomatis
              <small>Istirahat langsung berjalan setelah sesi fokus selesai.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={toggles.autoBreak} onChange={(e) => setToggles({ ...toggles, autoBreak: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span className="switch-text">
              Buka mode tanpa distraksi saat fokus dimulai
              <small>Layar penuh dengan timer dan tugas aktif saja.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={toggles.distractionFree} onChange={(e) => setToggles({ ...toggles, distractionFree: e.target.checked })} />
          </label>
          <label className="switch-row">
            <span className="switch-text">
              Putar suara latar saat fokus dimulai
              <small>Memakai suara terakhir yang kamu pilih di halaman Suara.</small>
            </span>
            <input type="checkbox" role="switch" className="switch" checked={toggles.soundWithFocus} onChange={(e) => setToggles({ ...toggles, soundWithFocus: e.target.checked })} />
          </label>
        </div>

        <div>
          <Button type="submit" variant="primary">
            Simpan pengaturan
          </Button>
        </div>
      </form>

      <section className="card stack" aria-labelledby="theme-title">
        <h2 id="theme-title" className="section-title" style={{ marginBottom: 0 }}>
          Tampilan
        </h2>
        <div className="chips" role="group" aria-label="Tema tampilan">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="chip"
              aria-pressed={mode === t.id}
              onClick={() => {
                setMode(t.id);
                notify(`Tampilan diubah: ${t.label}.`, "info");
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="muted">Pilihan ini langsung berlaku dan diingat di browser ini.</p>
      </section>

      <section className="card stack" aria-labelledby="data-title">
        <h2 id="data-title" className="section-title" style={{ marginBottom: 0 }}>
          Data prototipe
        </h2>
        <p className="muted">
          Data disimpan di browser ini saja. Gunakan tombol di bawah untuk menguji tampilan kosong dan kesalahan jaringan.
        </p>
        <div className="timer-controls" style={{ justifyContent: "flex-start" }}>
          <Button onClick={() => setConfirm("reset")}>Kembalikan data contoh</Button>
          <Button onClick={() => setConfirm("clear")}>Hapus semua data</Button>
          <Button onClick={simulateNetworkError}>
            <Icon name="wifi" /> Simulasikan gagal muat
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={confirm === "reset"}
        title="Kembalikan data contoh?"
        body="Tugas, riwayat sesi, dan pengaturanmu akan diganti dengan data contoh awal."
        confirmLabel="Kembalikan"
        onConfirm={resetData}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "clear"}
        title="Hapus semua data?"
        body="Semua tugas dan riwayat sesi akan dihapus permanen dari browser ini."
        confirmLabel="Hapus semua"
        danger
        onConfirm={clearData}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
