# Changelog

Semua perubahan penting pada proyek Neo Agency dicatat pada berkas ini.

Format mengacu pada [Keep a Changelog](https://keepachangelog.com/id/1.0.0/).

## [Unreleased]

### Added
- Skrip cadangan dan pemulihan JSON interim (`apps/web/scripts/backup-consultations.mjs`, `restore-consultations.mjs`) beserta dokumentasi operasional `docs/backup-interim.md`.
- Endpoint pemeriksaan kesiapan penyimpanan `GET /api/health` (`200 ok` / `503 unavailable`) tanpa membocorkan path internal.
- Modul validasi dan normalisasi bersama klien/server di `apps/web/lib/validation.ts`.
- Penanganan `Idempotency-Key` 24 jam pada `POST /api/consultations` dan penguncian tombol submit pada formulir `/kontak`.
- Generator nomor referensi kriptografis bebas karakter ambigu (`NA-YYYYMMDD-XXXXXX`) dengan pengecekan tabrakan di `apps/web/lib/server/reference.ts`.
- Skrip verifikasi `scripts/verify.ps1` / `scripts/verify.sh`, templat issue/PR, dokumen arsitektur, kontrak API, dan tata kelola repositori.

### Changed
- Upgrade Next.js dari `16.4.2` ke `16.5.0` serta mematok versi eksplisit `react` (`19.3.1`) dan `react-dom` (`19.3.1`).
- Alur `/kontak` menunggu respons sukses server sebelum membuka `/konfirmasi?ref=...`, dan `/konfirmasi` membaca ringkasan non-sensitif dari query parameter dalam `<Suspense>`.
- Pembaruan `README.md` dilengkapi diagram alur kerja dan arsitektur hybrid (`docs/assets/workflow.svg`, `docs/assets/architecture.svg`).

### Security
- Menutup akses terbuka `GET /api/consultations` lintas perusahaan; endpoint kini mewajibkan `ref` dan `email` serta hanya mengembalikan subset status publik.
- Penulisan berkas konsultasi memakai metode atomik (`.tmp` → rename) dan mengembalikan HTTP `500` bila penyimpanan gagal.

### Removed
- Menghapus input unggah berkas sementara dan payload `fileName`/`fileSize` dari `/kontak` serta `POST /api/consultations`.
