import type { DayPoint } from "@/lib/stats";

/** Grafik batang SVG yang menyesuaikan lebar kontainer, dengan tabel tersembunyi untuk pembaca layar. */
export function BarChart({ data, goal, unit = "menit" }: { data: DayPoint[]; goal?: number; unit?: string }) {
  const W = 340;
  const H = 190;
  const padL = 30;
  const padB = 28;
  const padT = 18;
  const plotH = H - padB - padT;
  const plotW = W - padL - 8;
  const maxVal = Math.max(goal ?? 0, ...data.map((d) => d.value), 10);
  const niceMax = Math.ceil(maxVal / 10) * 10;
  const slot = plotW / data.length;
  const barW = Math.min(30, slot * 0.58);
  const y = (v: number) => padT + plotH - (v / niceMax) * plotH;

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Grafik menit fokus 7 hari terakhir. ${data.map((d) => `${d.label} ${d.value} ${unit}`).join(", ")}.`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={padL} x2={W - 8} y1={y(niceMax * f)} y2={y(niceMax * f)} className="chart-grid" />
            <text x={padL - 6} y={y(niceMax * f) + 4} textAnchor="end" className="chart-axis">
              {Math.round(niceMax * f)}
            </text>
          </g>
        ))}
        {goal ? <line x1={padL} x2={W - 8} y1={y(goal)} y2={y(goal)} className="chart-goal" /> : null}
        {data.map((d, i) => {
          const x = padL + slot * i + (slot - barW) / 2;
          const h = Math.max(d.value > 0 ? 3 : 0, plotH - (y(d.value) - padT));
          return (
            <g key={i}>
              <rect x={x} y={padT + plotH - h} width={barW} height={h} rx={5} className={d.isToday ? "chart-bar chart-bar-today" : "chart-bar"} />
              {d.value > 0 ? (
                <text x={x + barW / 2} y={padT + plotH - h - 5} textAnchor="middle" className="chart-value">
                  {d.value}
                </text>
              ) : null}
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" className={d.isToday ? "chart-label chart-label-today" : "chart-label"}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      {goal ? (
        <figcaption className="chart-caption">
          <span className="legend-line" aria-hidden="true" /> Target harian {goal} {unit}
        </figcaption>
      ) : null}
      <table className="sr-only">
        <caption>Menit fokus per hari</caption>
        <thead>
          <tr><th>Hari</th><th>Menit</th></tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}><td>{d.label}</td><td>{d.value}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
