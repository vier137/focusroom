"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useApp } from "@/context/AppProvider";
import { Icon } from "@/components/Icon";
import { Button, ConfirmDialog, DataGate, EmptyState, ErrorState, IconButton } from "@/components/ui";
import { SOUNDS } from "@/lib/useSoundEngine";
import { formatBytes, formatSeconds } from "@/lib/utils";

export default function SoundPage() {
  return (
    <DataGate>
      <Sound />
    </DataGate>
  );
}

function Sound() {
  const { sound, customMusic, settings, updateSettings, notify } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deletingTrackId, setDeletingTrackId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const playingAmbientName = SOUNDS.find((s) => s.id === sound.playingId)?.name;
  const trackToDelete = customMusic.tracks.find((t) => t.id === deletingTrackId);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    let addedCount = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.type.startsWith("audio/") || /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(file.name)) {
          await customMusic.addTrack(file);
          addedCount++;
        }
      }
      if (addedCount > 0) {
        notify(`${addedCount} lagu berhasil ditambahkan ke pemutar.`);
        // Jika belum ada yang diputar, otomatis putar lagu pertama yang baru ditambahkan
        if (!customMusic.isPlaying && customMusic.tracks.length === 0) {
          const first = customMusic.tracks[0];
          if (first) void customMusic.playTrack(first.id);
        }
      } else {
        notify("Format file tidak didukung. Harap pilih file audio (.mp3, .wav, .m4a, dll).", "error");
      }
    } catch {
      notify("Terjadi kesalahan saat menyimpan file audio.", "error");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const confirmDelete = async () => {
    if (deletingTrackId) {
      await customMusic.deleteTrack(deletingTrackId);
      notify("Lagu berhasil dihapus.");
      setDeletingTrackId(null);
    }
  };

  return (
    <div className="stack-lg">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>Suara & Musik Fokus</h1>
        <p>
          Putar lagu lokal yang sudah diunduh di perangkat Anda, atau pilih suara latar alami peredam bising selama sesi fokus.
        </p>
      </div>

      {!sound.supported ? (
        <ErrorState
          message="Browser ini tidak mendukung pemutaran suara. Buka FocusRoom di browser Chrome, Edge, Safari, atau Firefox versi terbaru."
          onRetry={() => window.location.reload()}
        />
      ) : (
        <>
          {/* ================= BAGIAN 1: LAGU DARI PERANGKAT ================= */}
          <section className="card stack" aria-labelledby="custom-music-title">
            <div className="page-head-row" style={{ marginBottom: 4 }}>
              <div>
                <h2 id="custom-music-title" className="section-title" style={{ marginBottom: 2 }}>
                  <Icon name="music" /> Lagu dari Perangkat Anda
                </h2>
                <p className="muted" style={{ fontSize: "0.9rem" }}>
                  Unggah lagu kesukaan (.mp3, .wav, .m4a) dari laptop atau HP Anda. File tersimpan aman di penyimpanan lokal browser.
                </p>
              </div>
              <Button
                variant="primary"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                <Icon name="upload" /> {isUploading ? "Memuat..." : "Tambah Lagu"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac"
                multiple
                style={{ display: "none" }}
                onChange={handleFileUpload}
              />
            </div>

            {/* Panel Player Aktif jika ada lagu */}
            {customMusic.tracks.length > 0 ? (
              <div className="music-box">
                {customMusic.currentTrack && (
                  <div className="music-player-panel" role="region" aria-label="Pemutar lagu aktif">
                    <div className="music-player-header">
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <span className="badge badge-brand" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Icon name="music" size={14} /> Sedang Diputar
                        </span>
                        <p className="music-track-title">{customMusic.currentTrack.name}</p>
                      </div>
                      <span className="badge">{formatBytes(customMusic.currentTrack.size)}</span>
                    </div>

                    {/* Timeline Slider */}
                    <div className="music-timeline">
                      <span>{formatSeconds(customMusic.currentTime)}</span>
                      <input
                        type="range"
                        className="range"
                        min={0}
                        max={customMusic.duration || 100}
                        step={0.5}
                        value={customMusic.currentTime}
                        onChange={(e) => customMusic.seek(Number(e.target.value))}
                        aria-label="Posisi pemutaran lagu"
                        aria-valuetext={`${formatSeconds(customMusic.currentTime)} dari ${formatSeconds(customMusic.duration)}`}
                      />
                      <span>{formatSeconds(customMusic.duration)}</span>
                    </div>

                    {/* Kontrol Utama: Prev, Play/Pause, Next, Loop, Volume */}
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                      <div className="music-controls">
                        <Button
                          variant="ghost"
                          onClick={() => void customMusic.playPrev()}
                          aria-label="Lagu sebelumnya"
                          disabled={customMusic.tracks.length <= 1}
                        >
                          <Icon name="skipBack" size={18} />
                        </Button>
                        <Button
                          variant="primary"
                          onClick={() => void customMusic.togglePlay()}
                          aria-label={customMusic.isPlaying ? "Jeda lagu" : "Lanjutkan lagu"}
                        >
                          <Icon name={customMusic.isPlaying ? "pause" : "play"} />
                          {customMusic.isPlaying ? "Jeda" : "Putar"}
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => void customMusic.playNext()}
                          aria-label="Lagu berikutnya"
                          disabled={customMusic.tracks.length <= 1}
                        >
                          <Icon name="skipForward" size={18} />
                        </Button>
                        <Button
                          variant={customMusic.isLoop ? "primary" : "ghost"}
                          onClick={customMusic.toggleLoop}
                          aria-label="Ulangi lagu saat selesai"
                          title={customMusic.isLoop ? "Ulangi aktif" : "Ulangi nonaktif"}
                        >
                          <Icon name="repeat" size={16} /> {customMusic.isLoop ? "Loop On" : "Loop Off"}
                        </Button>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 160 }}>
                        <Icon name="volume" size={18} />
                        <label htmlFor="music-vol" className="sr-only">
                          Volume lagu
                        </label>
                        <input
                          id="music-vol"
                          type="range"
                          className="range"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(customMusic.volume * 100)}
                          onChange={(e) => customMusic.setVolume(Number(e.target.value) / 100)}
                          aria-label="Volume pemutar lagu"
                        />
                        <span style={{ fontSize: "0.85rem", color: "var(--muted)", width: 36, textAlign: "right" }}>
                          {Math.round(customMusic.volume * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Daftar Playlist Lagu */}
                <div>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 8, color: "var(--muted)" }}>
                    Daftar Lagu ({customMusic.tracks.length})
                  </h3>
                  <ul className="music-list" aria-label="Daftar lagu lokal">
                    {customMusic.tracks.map((t) => {
                      const isThisPlaying = customMusic.currentTrackId === t.id && customMusic.isPlaying;
                      const isThisSelected = customMusic.currentTrackId === t.id;

                      return (
                        <li key={t.id} className={`music-item${isThisSelected ? " is-current" : ""}`}>
                          <div className="music-item-info">
                            <span className="music-item-title">
                              {t.name}{" "}
                              {isThisPlaying ? (
                                <span className="eq" aria-hidden="true" style={{ marginLeft: 6 }}>
                                  <i /> <i /> <i />
                                </span>
                              ) : null}
                            </span>
                            <span className="music-item-meta">{formatBytes(t.size)}</span>
                          </div>
                          <div className="music-item-actions">
                            <Button
                              variant={isThisPlaying ? "primary" : "secondary"}
                              onClick={() => void customMusic.togglePlay(t.id)}
                              aria-label={isThisPlaying ? `Jeda ${t.name}` : `Putar ${t.name}`}
                            >
                              <Icon name={isThisPlaying ? "pause" : "play"} size={16} />
                              {isThisPlaying ? "Jeda" : "Putar"}
                            </Button>
                            <IconButton
                              icon="trash"
                              label={`Hapus ${t.name}`}
                              onClick={() => setDeletingTrackId(t.id)}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            ) : (
              <div
                className="music-upload-zone"
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                }}
              >
                <div style={{ color: "var(--brand)", marginBottom: 4 }}>
                  <Icon name="upload" size={32} />
                </div>
                <p style={{ fontWeight: 700, fontSize: "1.05rem" }}>Belum ada lagu dari perangkat</p>
                <p className="muted" style={{ fontSize: "0.9rem", maxWidth: 440 }}>
                  Klik di sini untuk memilih lagu kesukaan atau instrumen lo-fi yang sudah Anda unduh (.mp3, .wav, .m4a).
                </p>
              </div>
            )}
          </section>

          {/* ================= BAGIAN 2: SUARA LATAR ALAMI ================= */}
          <section className="card stack" aria-labelledby="ambient-title">
            <div>
              <h2 id="ambient-title" className="section-title" style={{ marginBottom: 2 }}>
                <Icon name="sound" /> Suara Latar Alami (Ambient Focus)
              </h2>
              <p className="muted" style={{ fontSize: "0.9rem" }}>
                Frekuensi akustik lembut yang dirancang untuk meredam kebisingan sekitar tanpa desis kasar.
              </p>
            </div>

            <p className="sr-only" role="status" aria-live="polite">
              {playingAmbientName ? `Memutar suara latar ${playingAmbientName}` : "Suara latar alami dimatikan"}
            </p>

            <ul className="sound-grid">
              {SOUNDS.map((s) => {
                const on = sound.playingId === s.id;
                return (
                  <li key={s.id} className={`card sound-card${on ? " is-playing" : ""}`}>
                    <div>
                      <p className="sound-name">
                        {s.name}{" "}
                        {on ? (
                          <span className="eq" aria-hidden="true">
                            <i /> <i /> <i />
                          </span>
                        ) : null}
                      </p>
                      <p className="sound-desc">{s.desc}</p>
                    </div>
                    <Button
                      variant={on ? "primary" : "secondary"}
                      aria-pressed={on}
                      aria-label={on ? `Jeda ${s.name}` : `Putar ${s.name}`}
                      onClick={() => {
                        if (on) sound.stop();
                        else {
                          sound.play(s.id);
                          updateSettings({ soundId: s.id });
                        }
                      }}
                    >
                      <Icon name={on ? "pause" : "play"} /> {on ? "Jeda" : "Putar"}
                    </Button>
                  </li>
                );
              })}
            </ul>

            <div className="field" style={{ marginTop: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label htmlFor="ambient-volume" style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                  Volume Suara Latar
                </label>
                <span className="muted" style={{ fontSize: "0.85rem" }}>
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>
              <input
                id="ambient-volume"
                className="range"
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.volume * 100)}
                onChange={(e) => updateSettings({ volume: Number(e.target.value) / 100 })}
                aria-valuetext={`${Math.round(settings.volume * 100)} persen`}
              />
              <p className="hint">
                Tip: Anda dapat memutar lagu dari perangkat dan suara hujan alami secara bersamaan untuk pengalaman audio fokus yang imersif!
              </p>
            </div>
          </section>
        </>
      )}

      {/* Dialog Konfirmasi Hapus Lagu */}
      <ConfirmDialog
        open={deletingTrackId !== null}
        title="Hapus lagu ini?"
        body={trackToDelete ? `Lagu "${trackToDelete.name}" akan dihapus dari pemutar dan penyimpanan lokal browser.` : ""}
        confirmLabel="Hapus lagu"
        danger
        onConfirm={confirmDelete}
        onClose={() => setDeletingTrackId(null)}
      />
    </div>
  );
}
