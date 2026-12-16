# Panduan Kontribusi

Dokumen ini menjelaskan cara menyiapkan lingkungan lokal dan memeriksa perubahan sebelum mengirim pembaruan ke repositori Neo Agency.

## Prasyarat lingkungan

- **Node.js 24 LTS** (lihat `.nvmrc`) dan **npm** untuk frontend dan API interim di `apps/web`.
- **Rust (`rustup` + `cargo`)** dan **PostgreSQL 16** akan diperlukan saat pengembangan service backend di `apps/api` dimulai.

## Penyiapan awal

```bash
git clone https://github.com/calmegooy/neo-agency.git
cd neo-agency/apps/web
npm ci
npm run dev
```

Jika perlu menyesuaikan direktori penyimpanan sementara atau variabel lingkungan lokal, salin `.env.example` menjadi berkas konfigurasi lokal tanpa menyertakan rahasia nyata ke dalam riwayat Git.

## Verifikasi sebelum mengirim perubahan

Jalankan skrip verifikasi dari akar repositori agar pemeriksaan TypeScript, build produksi Next.js, dan uji regresi tampilan berjalan konsisten:

- **Windows (PowerShell):**

  ```powershell
  .\scripts\verify.ps1
  ```

- **Linux / macOS:**

  ```bash
  ./scripts/verify.sh
  ```

Jalankan `npm run typecheck`, `npm run build`, dan `node --test tests/*.test.mjs` dari `apps/web`. Untuk perubahan alur pengajuan atau pelacakan, jalankan juga pengujian integrasi dengan direktori data sementara sesuai [README](README.md#pengujian).

## Konvensi kode

- Pertahankan gaya desain monokrom editorial dan CSS per modul pada `apps/web` tanpa menambah framework CSS baru.
- Gunakan `apps/web/lib/validation.ts` sebagai sumber tunggal normalisasi dan validasi input formulir publik.
- Jangan sertakan data runtime, berkas konfigurasi rahasia, atau data pribadi/medis nyata dalam uji maupun fixture contoh.
