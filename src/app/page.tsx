"use client";

import Link from "next/link";
import { useApp } from "@/context/AppProvider";
import { BarChart } from "@/components/BarChart";
import { DataGate, EmptyState, LinkButton, StatCard } from "@/components/ui";
import { formatClock, formatLongDate } from "@/lib/utils";

export default function TodayPage() {
  return (
    <DataGate>
      <Today />
    </DataGate>
  );
}

function Today() {
  const { tasks, stats, settings, timer, remainingMs } = useApp();
  const open = tasks
    .filter((t) => !t.done)
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));
  const next = open[0];
  const inProgress = timer.status === "running" || timer.status === "paused";

  return (
    <div className="stack-lg">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>Hari ini</h1>
        <p>{formatLongDate(Date.now())}</p>
      </div>

      <section className="card hero" aria-labelledby="hero-title">
        {inProgress ? (
          <>
            <h2 id="hero-title">
              {timer.phase === "focus" ? "Sesi fokus" : "Istirahat"} sedang berjalan, sisa {formatClock(remainingMs)}
            </h2>
            <p>Lanjutkan di halaman timer. Kemajuanmu tidak hilang saat berpindah halaman.</p>
            <LinkButton href="/timer" variant="primary">
              Kembali ke timer
            </LinkButton>
          </>
        ) : (
          <>
            <h2 id="hero-title">{next ? `Berikutnya: ${next.title}` : "Siap mulai sesi fokus?"}</h2>
            <p>
              {next
                ? `Estimasi ${next.estimate} sesi. Sesi pertama ${settings.focusMin} menit, tanpa gangguan.`
                : "Tambahkan tugas supaya sesi punya tujuan, atau mulai sesi bebas sekarang."}
            </p>
            <LinkButton href="/timer" variant="primary">
              Mulai fokus
            </LinkButton>
          </>
        )}
      </section>

      <section aria-label="Ringkasan hari ini" className="grid-3">
        <StatCard label="Menit fokus" value={stats.todayMin} unit="menit" hint={`Target ${settings.dailyGoalMin} menit`} />
        <StatCard label="Sesi selesai" value={stats.todayCompleted} unit="sesi" hint="Hari ini" />
        <StatCard label="Produktif" value={`${stats.productivePct}%`} hint="Menit fokus dibanding target harian" />
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="today-tasks">
          <h2 id="today-tasks" className="section-title">
            Tugas aktif
          </h2>
          {open.length === 0 ? (
            <EmptyState
              title="Belum ada tugas aktif"
              body="Tulis satu hal yang ingin kamu selesaikan, lalu pilih saat memulai timer."
              action={<LinkButton href="/tugas" variant="primary">Tambah tugas</LinkButton>}
            />
          ) : (
            <>
              <ul>
                {open.slice(0, 4).map((t) => (
                  <li key={t.id} className="task-mini">
                    <span className="task-mini-title">{t.title}</span>
                    <span className="badge">{t.estimate} sesi</span>
                  </li>
                ))}
              </ul>
              <p style={{ marginTop: 12 }}>
                <Link href="/tugas">Lihat semua tugas</Link>
              </p>
            </>
          )}
        </section>

        <section className="card" aria-labelledby="week-title">
          <h2 id="week-title" className="section-title">
            Insight mingguan
          </h2>
          {stats.weekTotal === 0 ? (
            <EmptyState title="Belum ada data minggu ini" body="Selesaikan satu sesi fokus dan grafiknya akan muncul di sini." />
          ) : (
            <>
              <BarChart data={stats.week} goal={settings.dailyGoalMin} />
              <p className="muted" style={{ marginTop: 10 }}>
                Total {stats.weekTotal} menit dalam 7 hari. Hari terbaik: {stats.bestDay?.label} ({stats.bestDay?.value} menit).
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
