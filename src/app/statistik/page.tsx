"use client";

import { useApp } from "@/context/AppProvider";
import { BarChart } from "@/components/BarChart";
import { Icon } from "@/components/Icon";
import { DataGate, EmptyState, LinkButton, StatCard } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export default function StatsPage() {
  return (
    <DataGate>
      <Stats />
    </DataGate>
  );
}

function Stats() {
  const { stats, sessions, settings } = useApp();

  if (sessions.length === 0) {
    return (
      <>
        <div className="page-head">
          <h1>Statistik</h1>
          <p>Lihat ritme fokusmu dari waktu ke waktu.</p>
        </div>
        <EmptyState
          title="Belum ada sesi fokus"
          body="Selesaikan satu sesi di halaman Timer, lalu statistik dan riwayat akan muncul di sini."
          action={<LinkButton href="/timer" variant="primary">Mulai sesi pertama</LinkButton>}
        />
      </>
    );
  }

  const history = [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 12);
  const target = 70;

  return (
    <div className="stack-lg">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>Statistik</h1>
        <p>Lihat ritme fokusmu dari waktu ke waktu.</p>
      </div>

      <section aria-label="Ringkasan statistik" className="grid-4">
        <StatCard label="Fokus 7 hari" value={stats.weekTotal} unit="menit" />
        <StatCard label="Sesi selesai" value={stats.completed} unit={`dari ${stats.started}`} />
        <StatCard
          label="Tingkat penyelesaian"
          value={`${stats.completionRate}%`}
          hint={stats.completionRate >= target ? `Mencapai target ${target}%` : `Target ${target}%`}
        />
        <StatCard label="Streak" value={stats.streak} unit="hari" hint="Hari berturut-turut dengan sesi selesai" />
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="chart-title">
          <h2 id="chart-title" className="section-title">
            Menit fokus per hari
          </h2>
          <BarChart data={stats.week} goal={settings.dailyGoalMin} />
        </section>

        <section className="card" aria-labelledby="history-title">
          <h2 id="history-title" className="section-title">
            Riwayat aktivitas
          </h2>
          <ul className="history">
            {history.map((s) => (
              <li key={s.id}>
                <div>
                  <p className="history-title">{s.taskTitle}</p>
                  <p className="history-meta">
                    {formatDateTime(s.startedAt)} · {s.actualMin} dari {s.plannedMin} menit
                  </p>
                </div>
                {s.status === "completed" ? (
                  <span className="badge badge-ok">
                    <Icon name="check" size={14} /> Selesai
                  </span>
                ) : (
                  <span className="badge badge-warn">Dihentikan</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
