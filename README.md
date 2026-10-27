# FocusRoom

Prototipe frontend produktivitas fokus (Next.js App Router + TypeScript, mobile-first, tanpa backend).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # cek tipe
npm run build && npm start
```

Butuh Node.js 18.18+.

## Halaman

| Rute | Isi |
|---|---|
| `/` Hari Ini | Ringkasan hari ini, CTA "Mulai fokus", tugas aktif, insight mingguan |
| `/timer` | Pilih tugas, atur durasi, fokus, istirahat, tandai selesai; mode tanpa distraksi |
| `/tugas` | Tambah/ubah/hapus, selesai, favorit, filter |
| `/statistik` | Metrik, grafik 7 hari, tingkat penyelesaian, streak, riwayat |
| `/suara` | 4 suara latar (dibuat lewat Web Audio, tanpa file audio) + volume |
| `/pengaturan` | Durasi, perilaku timer, reset/hapus data, simulasi gagal muat |

## Struktur

```
src/
  app/            halaman (route) + globals.css (design token)
  components/     AppShell, ui (Button, Dialog, Toast, EmptyState, ErrorState, ...), BarChart, TimerRing, Icon
  context/        AppProvider: state global, timer, aksi
  lib/            types, repository (lapisan data), seed, stats, audio, useDraft
```

**Mengganti dummy dengan API:** cukup ubah `src/lib/repository.ts` (`loadData`, `saveData`).
Fungsinya sudah asinkron, jadi komponen UI tidak perlu diubah.

## Keputusan desain (untuk poin yang ambigu di PRD)

- **Persen produktif** = menit fokus hari ini / target harian (default 120 menit, bisa diatur).
- **Tingkat penyelesaian** = sesi selesai / sesi dimulai. Sesi yang dihentikan dicatat sebagai `abandoned`,
  sehingga indikator keberhasilan PRD (70%) bisa diukur.
- **Istirahat** manual secara default; bisa otomatis lewat Pengaturan. Istirahat panjang setiap N sesi fokus.
- **Mode tanpa distraksi** = dialog layar penuh berisi timer dan tugas aktif saja (Esc untuk keluar).
- **Persistensi**: data di `localStorage`; timer tetap berjalan saat pindah halaman atau refresh;
  isian form (tugas baru, timer) disimpan sebagai draft.
- **Navigasi** mengikuti 6 halaman PRD (bukan label template di mockup). Mobile: bottom-nav 5 item +
  ikon Pengaturan di header; tablet: rail ikon; desktop: sidebar.

## State yang tersedia

- **Loading**: skeleton saat data dimuat (latensi simulasi 450 ms)
- **Empty**: tugas kosong, hasil filter kosong, statistik kosong, tidak ada data minggu ini
- **Error**: Pengaturan > "Simulasikan gagal muat", lalu "Coba lagi". Juga browser tanpa Web Audio.
- **Success**: toast untuk setiap perubahan data, layar "Sesi fokus selesai"

Untuk menguji empty state: Pengaturan > "Hapus semua data".

## Checklist pengujian responsif (untuk bukti deliverable)

Uji di 360, 768, dan 1280 px (Chrome DevTools > Toggle device toolbar), lalu screenshot tiap halaman:

- [ ] Tidak ada teks terpotong atau elemen bertumpuk
- [ ] Tidak ada scroll horizontal
- [ ] Navigasi: bottom-nav (360) / rail (768) / sidebar (1280)
- [ ] Alur utama selesai tanpa dead-end: Tugas > Timer > Istirahat > Tandai selesai > Statistik
- [ ] Navigasi keyboard (Tab, Enter, Esc) dan fokus terlihat
- [ ] Lighthouse Accessibility >= 90

Tips uji cepat: set durasi kustom 1 menit di Timer untuk melihat alur sampai selesai.

## Di luar scope (sesuai PRD)

Login sosial, pembayaran, push notification produksi, panel admin, analitik AI.
