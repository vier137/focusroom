import { formatClock } from "@/lib/utils";

export function TimerRing({
  remainingMs,
  totalMs,
  phase,
  paused,
  large,
}: {
  remainingMs: number;
  totalMs: number;
  phase: "focus" | "break";
  paused?: boolean;
  large?: boolean;
}) {
  const R = 88;
  const C = 2 * Math.PI * R;
  const elapsed = totalMs > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / totalMs)) : 0;
  const clock = formatClock(remainingMs);
  const label = phase === "focus" ? "Fokus" : "Istirahat";

  return (
    <div className={`ring ring-${phase}${large ? " ring-large" : ""}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r={R} className="ring-track" />
        <circle
          cx="100"
          cy="100"
          r={R}
          className="ring-progress"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - elapsed)}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div className="ring-text">
        <span className="ring-time" role="timer" aria-label={`${label}, sisa ${clock}${paused ? ", dijeda" : ""}`}>
          {clock}
        </span>
        <span className="ring-phase">{paused ? `${label} · dijeda` : label}</span>
      </div>
    </div>
  );
}
