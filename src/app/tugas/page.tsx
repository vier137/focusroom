"use client";

import { useRef, useState, type FormEvent } from "react";
import { useApp } from "@/context/AppProvider";
import { Icon } from "@/components/Icon";
import { Button, ConfirmDialog, DataGate, Dialog, EmptyState, IconButton } from "@/components/ui";
import { useDraft } from "@/lib/useDraft";
import type { Task, TaskInput } from "@/lib/types";

type Filter = "all" | "active" | "done" | "favorite";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "active", label: "Aktif" },
  { id: "done", label: "Selesai" },
  { id: "favorite", label: "Favorit" },
];

export default function TasksPage() {
  return (
    <DataGate>
      <Tasks />
    </DataGate>
  );
}

function Tasks() {
  const { tasks, sessions, toggleDone, toggleFavorite, deleteTask } = useApp();
  const [filter, setFilter] = useState<Filter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const shown = tasks.filter((t) =>
    filter === "all" ? true : filter === "active" ? !t.done : filter === "done" ? t.done : t.favorite
  );
  const doneCount = (id: string) => sessions.filter((s) => s.taskId === id && s.status === "completed").length;

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1>Tugas</h1>
          <p>Pilih satu tugas, lalu mulai sesi fokus dari halaman Timer.</p>
        </div>
        <Button variant="primary" onClick={openNew}>
          <Icon name="plus" /> Tambah tugas
        </Button>
      </div>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filter tugas">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <p className="muted" aria-live="polite">
          {shown.length} tugas
        </p>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title="Belum ada tugas"
          body="Mulai dengan satu tugas kecil yang bisa selesai dalam satu atau dua sesi."
          action={<Button variant="primary" onClick={openNew}>Tambah tugas pertama</Button>}
        />
      ) : shown.length === 0 ? (
        <EmptyState
          title="Tidak ada tugas yang cocok"
          body="Tidak ada tugas pada filter ini. Coba pilih filter lain."
          action={<Button onClick={() => setFilter("all")}>Tampilkan semua tugas</Button>}
        />
      ) : (
        <ul className="task-list">
          {shown.map((t) => (
            <li key={t.id} className={`task${t.done ? " is-done" : ""}`}>
              <span className="check-wrap">
                <input
                  type="checkbox"
                  className="check"
                  checked={t.done}
                  onChange={() => toggleDone(t.id)}
                  aria-label={`Tandai selesai: ${t.title}`}
                />
              </span>
              <div className="task-main">
                <p className="task-title">{t.title}</p>
                <div className="task-meta">
                  <span>
                    {doneCount(t.id)}/{t.estimate} sesi
                  </span>
                  {t.note ? <span>{t.note}</span> : null}
                </div>
              </div>
              <div className="task-actions">
                <IconButton
                  icon="star"
                  filled={t.favorite}
                  className={t.favorite ? "is-on" : ""}
                  label={t.favorite ? `Hapus dari favorit: ${t.title}` : `Jadikan favorit: ${t.title}`}
                  aria-pressed={t.favorite}
                  onClick={() => toggleFavorite(t.id)}
                />
                <IconButton
                  icon="edit"
                  label={`Ubah tugas: ${t.title}`}
                  onClick={() => {
                    setEditing(t);
                    setFormOpen(true);
                  }}
                />
                <IconButton icon="trash" className="icon-btn-danger" label={`Hapus tugas: ${t.title}`} onClick={() => setDeleting(t)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} labelledBy="task-form-title">
        <TaskForm editing={editing} onDone={() => setFormOpen(false)} />
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Hapus tugas ini?"
        body={deleting ? `"${deleting.title}" akan dihapus permanen. Riwayat sesinya tetap tersimpan.` : ""}
        confirmLabel="Hapus tugas"
        danger
        onConfirm={() => deleting && deleteTask(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

const EMPTY: TaskInput = { title: "", note: "", estimate: 1 };

function TaskForm({ editing, onDone }: { editing: Task | null; onDone: () => void }) {
  const { addTask, updateTask } = useApp();
  const [draft, setDraft, clearDraft] = useDraft<TaskInput>("fr:draft:task", EMPTY);
  const [local, setLocal] = useState<TaskInput>(
    editing ? { title: editing.title, note: editing.note, estimate: editing.estimate } : EMPTY
  );
  const values = editing ? local : draft;
  const setValues = editing ? setLocal : setDraft;
  const [submitted, setSubmitted] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const estimateRef = useRef<HTMLInputElement>(null);

  const titleError = !values.title.trim()
    ? "Judul tugas wajib diisi."
    : values.title.trim().length > 80
      ? "Judul terlalu panjang. Gunakan maksimal 80 karakter."
      : "";
  const estimateError =
    !Number.isInteger(values.estimate) || values.estimate < 1 || values.estimate > 12
      ? "Estimasi harus berupa angka bulat antara 1 dan 12 sesi."
      : "";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (titleError) return titleRef.current?.focus();
    if (estimateError) return estimateRef.current?.focus();
    if (editing) updateTask(editing.id, values);
    else {
      addTask(values);
      clearDraft();
    }
    onDone();
  };

  return (
    <form className="dialog-body" onSubmit={submit} noValidate>
      <h2 id="task-form-title" className="dialog-title">
        {editing ? "Ubah tugas" : "Tambah tugas"}
      </h2>

      <div className="field">
        <label htmlFor="task-title">Judul tugas</label>
        <input
          id="task-title"
          ref={titleRef}
          className="input"
          value={values.title}
          maxLength={120}
          onChange={(e) => setValues({ ...values, title: e.target.value })}
          aria-invalid={submitted && !!titleError}
          aria-describedby={submitted && titleError ? "task-title-err" : undefined}
          autoComplete="off"
        />
        {submitted && titleError ? (
          <p id="task-title-err" className="error-text">
            <Icon name="alert" size={16} /> {titleError}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="task-note">Catatan (opsional)</label>
        <textarea
          id="task-note"
          className="textarea"
          value={values.note}
          onChange={(e) => setValues({ ...values, note: e.target.value })}
        />
      </div>

      <div className="field">
        <label htmlFor="task-estimate">Estimasi jumlah sesi</label>
        <input
          id="task-estimate"
          ref={estimateRef}
          className="input"
          type="number"
          inputMode="numeric"
          min={1}
          max={12}
          value={Number.isNaN(values.estimate) ? "" : values.estimate}
          onChange={(e) => setValues({ ...values, estimate: e.target.value === "" ? NaN : Number(e.target.value) })}
          aria-invalid={submitted && !!estimateError}
          aria-describedby={submitted && estimateError ? "task-est-err" : "task-est-hint"}
        />
        {submitted && estimateError ? (
          <p id="task-est-err" className="error-text">
            <Icon name="alert" size={16} /> {estimateError}
          </p>
        ) : (
          <p id="task-est-hint" className="hint">
            Satu sesi biasanya 25 menit.
          </p>
        )}
      </div>

      <div className="dialog-actions">
        <Button onClick={onDone}>Batal</Button>
        <Button type="submit" variant="primary">
          {editing ? "Simpan perubahan" : "Simpan tugas"}
        </Button>
      </div>
    </form>
  );
}
