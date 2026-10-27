"use client";

import Link from "next/link";
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useApp } from "@/context/AppProvider";
import { Icon, type IconName } from "./Icon";

/* ---------- tombol ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "secondary",
  block,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return <button type="button" {...props} className={`btn btn-${variant}${block ? " btn-block" : ""} ${className}`} />;
}

export function LinkButton({
  href,
  variant = "secondary",
  children,
  block,
}: {
  href: string;
  variant?: Variant;
  children: ReactNode;
  block?: boolean;
}) {
  return (
    <Link href={href} className={`btn btn-${variant}${block ? " btn-block" : ""}`}>
      {children}
    </Link>
  );
}

export function IconButton({
  icon,
  label,
  filled,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; filled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} {...props} className={`icon-btn ${className}`}>
      <Icon name={icon} filled={filled} />
    </button>
  );
}

/* ---------- kartu & metrik ---------- */
export function StatCard({ label, value, unit, hint }: { label: string; value: string | number; unit?: string; hint?: string }) {
  return (
    <div className="card stat">
      <p className="stat-label">{label}</p>
      <p className="stat-value">
        {value}
        {unit ? <span className="stat-unit"> {unit}</span> : null}
      </p>
      {hint ? <p className="stat-hint">{hint}</p> : null}
    </div>
  );
}

/* ---------- state: loading / empty / error ---------- */
export function Skeleton({ h = 16, w = "100%" }: { h?: number; w?: string }) {
  return <div className="skeleton" style={{ height: h, width: w }} />;
}

export function PageSkeleton() {
  return (
    <div className="skeleton-page">
      <Skeleton h={34} w="40%" />
      <Skeleton h={16} w="60%" />
      <div className="grid-3">
        <Skeleton h={96} />
        <Skeleton h={96} />
        <Skeleton h={96} />
      </div>
      <Skeleton h={240} />
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="state state-empty">
      <p className="state-title">{title}</p>
      <p className="state-body">{body}</p>
      {action ? <div className="state-action">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state state-error" role="alert">
      <span className="state-icon">
        <Icon name="wifi" size={28} />
      </span>
      <p className="state-title">Data belum bisa dimuat</p>
      <p className="state-body">{message}</p>
      <div className="state-action">
        <Button variant="primary" onClick={onRetry}>
          Coba lagi
        </Button>
      </div>
    </div>
  );
}

/** Membungkus halaman: skeleton saat memuat, ErrorState saat gagal. */
export function DataGate({ children }: { children: ReactNode }) {
  const { status, errorMessage, reload } = useApp();
  if (status === "loading")
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Memuat data…</span>
        <div aria-hidden="true">
          <PageSkeleton />
        </div>
      </div>
    );
  if (status === "error") return <ErrorState message={errorMessage} onRetry={reload} />;
  return <>{children}</>;
}

/* ---------- dialog (native <dialog>: fokus terkunci & Esc otomatis) ---------- */
export function Dialog({
  open,
  onClose,
  labelledBy,
  label,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby={labelledBy}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget && !className.includes("immersive")) onClose();
      }}
    >
      {open ? children : null}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = "Batal",
  danger,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="confirm-title">
      <div className="dialog-body">
        <h2 id="confirm-title" className="dialog-title">
          {title}
        </h2>
        <p className="dialog-text">{body}</p>
        <div className="dialog-actions">
          <Button onClick={onClose}>{cancelLabel}</Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/* ---------- toast ---------- */
export function ToastRegion() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.tone}`}>
          <Icon name={t.tone === "error" ? "alert" : t.tone === "info" ? "info" : "check"} size={18} />
          <span className="toast-msg">{t.message}</span>
          <button type="button" className="toast-close" aria-label="Tutup notifikasi" onClick={() => dismissToast(t.id)}>
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
