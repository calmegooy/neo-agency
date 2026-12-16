# Arsitektur Sistem Neo Agency

Neo Agency dirancang dengan **arsitektur hybrid** yang memisahkan antarmuka web (`apps/web`) dari layanan backend inti berkinerja tinggi berbasis Rust (`apps/api`).

![Arsitektur hybrid Next.js dan Rust Neo Agency](assets/architecture.svg)

## 1. Komponen sistem

### Frontend & API interim (`apps/web` — aktif)
- **Framework:** Next.js 16.5 (App Router), React 19, TypeScript 5.
- **Gaya antarmuka:** CSS manual monokrom editorial per rute, diuji melalui tes regresi di `apps/web/tests`.
- **Lapisan interim aktif:**
  - `apps/web/lib/validation.ts`: validasi dan normalisasi input tunggal untuk klien dan server.
  - `apps/web/lib/server/consultation-store.ts`: penulisan atomik JSON (`.tmp` → rename), manajemen `Idempotency-Key` 24 jam, serta probe kesiapan direktori data.
  - `apps/web/lib/server/reference.ts`: generator nomor referensi acak berbasis `node:crypto` (`NA-YYYYMMDD-XXXXXX`).
  - `apps/web/app/api/consultations/route.ts` dan `apps/web/app/api/health/route.ts`.

### Layanan backend target (`apps/api` — tahap pengembangan berikutnya)
- **Runtime:** Rust (`Axum`, `Tokio`, `SQLx`, `Argon2id`).
- **Basis data:** PostgreSQL 16 dengan migrasi terstruktur, transaksi multi-tabel untuk perubahan status + riwayat + audit log, serta indeks komposit untuk antrean kerja konsultan.
- **Keamanan server:** sesi cookie `HttpOnly`/`Secure`/`SameSite=Lax`, CSRF untuk mutasi, rate limiting login & pelacakan, serta isolasi tenant wajib berbasis `organizationId`.

## 2. Alur data inti B2B2E

![Alur konsultasi B2B2E Neo Agency](assets/workflow.svg)

1. **Pengajuan brief HR/PIC:** dikirim dari `/kontak` dengan `Idempotency-Key` dan divalidasi secara seragam di klien dan server.
2. **Persistensi sebelum konfirmasi:** nomor referensi hanya ditampilkan di `/konfirmasi` setelah penyimpanan di server mengembalikan sukses.
3. **Antrean & penugasan konsultan (target `apps/api`):** admin menetapkan penanggung jawab dan tenggat tindak lanjut.
4. **Pemisahan tindak lanjut (target `apps/api`):** catatan `INTERNAL` hanya dapat dibaca tim konsultan, sedangkan catatan `SHARED` dan ringkasan keputusan berversi tampil di portal HR.
5. **Tampilan peserta:** karyawan hanya dapat membaca informasi program yang diizinkan untuk organisasinya.

## 3. Batasan arsitektur saat ini

- Halaman `/lacak` membaca status dari `POST /api/consultations/track`. Portal `/portal/*` (`admin`, `hr`, `peserta`) saat ini masih berjalan sebagai simulasi browser menggunakan `sessionStorage` dan akan dipindahkan penuh ke `apps/api` + PostgreSQL 16 pada fase integrasi backend.
- Penulisan ke `apps/web/data/consultations.json` bersifat interim untuk pengembangan lokal dan dilengkapi skrip rotasi cadangan di `apps/web/scripts/`.
