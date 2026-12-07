<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/neo-logo-white.png">
    <img src="apps/web/public/neo-logo-black.png" alt="Logo Neo Agency" width="140">
  </picture>
</p>

<h1 align="center">Neo Agency</h1>

<p align="center">
  <strong>B2B2E consultation &amp; advisory workspace untuk tim konsultan dan HR perusahaan.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.5-21262d?style=flat-square&labelColor=161b22" alt="Next.js 16.5">
  <img src="https://img.shields.io/badge/React-19-21262d?style=flat-square&labelColor=161b22" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-21262d?style=flat-square&labelColor=161b22" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Rust-Axum%20%2B%20SQLx-30363d?style=flat-square&labelColor=161b22" alt="Rust Axum + SQLx">
  <img src="https://img.shields.io/badge/PostgreSQL-16-21262d?style=flat-square&labelColor=161b22" alt="PostgreSQL 16">
  <img src="https://img.shields.io/badge/status-in%20progress-21262d?style=flat-square&labelColor=161b22" alt="Status in progress">
</p>

> Neo Agency menata alur konsultasi asuransi kesehatan karyawan dari pengajuan brief HR, antrean penugasan konsultan, pemisahan catatan internal dan catatan untuk HR, hingga ringkasan keputusan rapat. Penerbitan polis, underwriting, perhitungan premi, dan keputusan klaim berada di luar aplikasi.

<p align="center">
  <img src="docs/assets/workflow.svg" alt="Alur konsultasi B2B2E Neo Agency" width="860">
</p>

**Contents:** [Mengapa](#mengapa) · [Jalankan](#jalankan) · [Cara kerja](#cara-kerja) · [Status modul](#status-modul) · [Keamanan & privasi](#keamanan--privasi) · [Struktur](#struktur) · [Pengujian](#pengujian) · [Peta jalan](#peta-jalan) · [Tim](#tim)

---

## Mengapa

Formulir kontak biasa hanya melempar pesan ke kotak masuk tanpa status dan penanggung jawab. Neo Agency dibuat untuk merapikan empat hal yang paling sering macet dalam konsultasi korporat:

- **Brief terstruktur sejak awal.** HR mengisi profil perusahaan, rentang jumlah tim, dan prioritas manfaat dalam satu format agar konsultan tidak perlu bolak-balik menanyakan data dasar.
- **Satu antrean dengan kepemilikan jelas.** Admin melihat pengajuan masuk, menunjuk konsultan penanggung jawab, dan menetapkan tenggat tindak lanjut.
- **Catatan internal terpisah dari catatan HR.** Analisis teknis konsultan disimpan sebagai `INTERNAL`, sedangkan poin yang relevan untuk klien dibagikan melalui `SHARED`.
- **Ringkasan keputusan siap rapat.** Konsultan menerbitkan ringkasan berversi berisi poin yang disepakati, pertanyaan terbuka, dan langkah berikutnya supaya HR tidak perlu merangkum ulang percakapan.

---

## Jalankan

Aplikasi web saat ini berjalan lokal menggunakan **Node.js LTS** dan **npm** tanpa ketergantungan database eksternal:

```bash
git clone https://github.com/calmegooy/neo-agency.git
cd neo-agency/apps/web
npm ci
npm run dev
```

Buka `http://127.0.0.1:3000`. Untuk memeriksa alur yang sudah terhubung ke API:

```bash
# Cek kesiapan direktori penyimpanan
curl http://127.0.0.1:3000/api/health

# Cek status publik berdasarkan nomor referensi dan email pengaju
curl "http://127.0.0.1:3000/api/consultations?ref=NA-YYYYMMDD-XXXXXX&email=pengaju@perusahaan.example"
```

1. Buka `/kontak`, pilih layanan, isi formulir dengan data perusahaan contoh, lalu kirim. Tombol terkunci selama proses berlangsung dan konfirmasi `/konfirmasi?ref=...` hanya terbuka setelah server mengembalikan nomor referensi tersimpan.
2. Buka `/portal` (Admin, HR/PIC, atau Peserta) untuk melihat antarmuka kerja sementara dengan akun lokal `portal@neo.example` dan sandi `demo-demo`.

*(Pengembangan service backend `apps/api` pada tahap berikutnya memerlukan toolchain Rust lewat `rustup` dan PostgreSQL 16.)*

---

## Cara kerja

<p align="center">
  <img src="docs/assets/architecture.svg" alt="Arsitektur hybrid Next.js dan Rust Neo Agency" width="860">
</p>

Frontend memakai **Next.js 16.5 (App Router)**, **React 19**, **TypeScript 5**, dan CSS manual tanpa framework UI tambahan. Backend dirancang memakai model hybrid agar antarmuka tetap stabil sementara logika data inti berjalan di service Rust:

- **Validasi bersama & penulisan atomik.** Input formulir dan `POST /api/consultations` memakai satu modul validasi (`apps/web/lib/validation.ts`). Data ditulis ke berkas sementara (`.tmp`) sebelum di-rename; jika gagal, server mengembalikan HTTP `500` dan isian formulir tetap dipertahankan.
- **Anti kirim ganda & referensi kriptografis.** Formulir mengirim `Idempotency-Key` berumur 24 jam agar klik ulang mengembalikan tiket yang sama (`idempotent_replay`). Nomor referensi memakai format `NA-YYYYMMDD-XXXXXX` dari generator kriptografis dengan pengecekan tabrakan di `apps/web/lib/server/reference.ts`.
- **Pelacakan tersanitasi.** `GET /api/consultations` menolak permintaan tanpa `ref` dan `email` (`400`) serta membuang seluruh field sensitif (`requesterEmail`, `requesterPhone`, catatan internal, dan akses organisasi) dari respons publik.
- **Lampiran & portal saat ini.** Kolom unggah berkas palsu telah dihapus dari `/kontak`. Antarmuka `/lacak` dan `/portal/*` masih memakai `sessionStorage` sebagai simulasi sampai `apps/api` (Rust Axum + SQLx + PostgreSQL 16) selesai dibangun.

---

## Status modul

| Modul / Endpoint | Status | Keterangan |
| --- | --- | --- |
| `/`, `/profil`, `/layanan`, `/cara-kerja`, `/faq` | Aktif | Halaman publik statis dan 5 topik manfaat (rawat inap, rawat jalan, persalinan, gigi, kacamata). |
| `/kontak`, `/konfirmasi` | Aktif | Validasi bersama, `Idempotency-Key`, kunci tombol kirim, dan konfirmasi menunggu respons sukses server. |
| `POST /api/consultations` | Aktif | Penulisan atomik, HTTP `500` saat gagal tulis, replay idempoten, dan referensi acak unik. |
| `GET /api/consultations?ref=...&email=...` | Aktif | Daftar terbuka lintas perusahaan ditutup (`400`); hanya mengembalikan ringkasan status publik. |
| `GET /api/health` | Aktif | Memeriksa izin tulis direktori penyimpanan (`200 ok` / `503 unavailable`) tanpa path internal. |
| `/lacak`, `/portal/admin`, `/portal/hr`, `/portal/peserta` | Simulasi | Login dan state portal masih berjalan di `sessionStorage` browser hingga backend autentikasi & database siap. |
| `apps/api` (Rust Axum + SQLx + PostgreSQL 16) | Tahap berikutnya | Service backend untuk skema 10 tabel, sesi cookie `HttpOnly`, isolasi antarperusahaan, dan audit log. |

---

## Keamanan & privasi

- **Batas peran produk:** aplikasi hanya mengelola konsultasi dan informasi program; penerbitan polis, underwriting, premi, dan klaim tetap ditangani penyedia asuransi berwenang.
- **Data tingkat organisasi:** formulir hanya mengumpulkan kontak PIC, estimasi rentang tim, dan prioritas manfaat. Daftar nama karyawan maupun rekam medis individu tidak dikumpulkan.
- **Isolasi & otorisasi server:** pembatasan akses per peran dan pemisahan data antarperusahaan ditempatkan di server, bukan hanya disembunyikan di UI.
- **Kejujuran interaksi:** konfirmasi hanya tampil setelah server benar-benar menyimpan pengajuan, dan tidak ada klaim unggah berkas tanpa penyimpanan berkas nyata.

---

## Struktur

```text
neo-agency/
├── .github/                 Templat issue dan PR
├── apps/
│   ├── web/                 Frontend Next.js 16.5 + API interim (aktif)
│   │   ├── app/             Halaman publik, portal, /api/consultations, /api/health
│   │   ├── components/      Navigasi, layout, dan komponen antarmuka
│   │   ├── lib/             Validator bersama, utilitas server, dan data contoh
│   │   ├── public/          Logo, foto, dan aset statis
│   │   ├── scripts/         Skrip backup & restore JSON interim
│   │   ├── tests/           14 tes regresi responsif dan kontras
│   │   └── package.json
│   └── api/                 (Tahap berikutnya) Spesifikasi backend Rust (Axum + SQLx)
├── docs/
│   ├── assets/              Diagram SVG alur kerja dan arsitektur
│   ├── api-contract.md      Kontrak HTTP endpoint aktif & target
│   ├── architecture.md      Rancangan teknis hybrid Next.js + Rust
│   └── backup-interim.md    Prosedur backup & restore JSON sementara
├── scripts/                 Skrip verifikasi lintas platform (verify.ps1 / verify.sh)
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
└── SECURITY.md
```

Rujukan teknis lanjutan tersedia pada [arsitektur sistem](docs/architecture.md) dan [kontrak API](docs/api-contract.md).

---

## Pengujian

Jalankan seluruh perintah dari `apps/web`:

| Perintah | Fungsi |
| --- | --- |
| `npm run typecheck` | Memeriksa tipe TypeScript (`tsc --noEmit`). |
| `npm run build` | Membuat build produksi Next.js dan memeriksa kompilasi rute. |
| `node --test tests/responsive-buttons.test.mjs` | Menjalankan 14 tes regresi layout tombol, portal mobile, target sentuh, dan kontras. |
| `npm run backup:interim` | Menyalin `consultations.json` ke `backups/` (menyimpan maksimal 7 salinan terbaru). |
| `npm run restore:interim -- <path-backup>` | Memulihkan `consultations.json` secara atomik dari berkas cadangan (lihat `docs/backup-interim.md`). |

---

## Peta jalan

1. **Stabilitas dasar (selesai):** upgrade & patok Next.js `16.5.0`, penulisan atomik, penutupan kebocoran daftar `GET`, `Idempotency-Key`, referensi kriptografis, validator bersama, konfirmasi tunggu server, penghapusan lampiran palsu, backup/restore interim, dan `/api/health`.
2. **Database & kerangka Rust (`apps/api`):** setup Axum + SQLx + PostgreSQL 16, migrasi 10 tabel inti, seed ter-hash, migrasi data JSON, transaksi repository, indeks antrean, serta backup/restore `pg_dump`.
3. **Autentikasi & otorisasi server:** hash sandi `argon2id`, cookie sesi `HttpOnly`/`Secure`/`SameSite=Lax`, isolasi lintas organisasi (`404` untuk ID perusahaan lain), undangan/pencabutan akun, rate limit login, CSRF, dan `AuditLog`.
4. **API konsultasi penuh:** filter antrean, matriks transisi status, penugasan & tenggat, tindak lanjut `INTERNAL` vs `SHARED`, ringkasan keputusan berversi, dan pelacakan bertoken acak.
5. **Integrasi penuh formulir & portal:** menyambungkan seluruh rute publik dan `/portal/*` ke `apps/api` serta menghapus `sessionStorage`.
6. **Penyelarasan materi, privasi & uji rilis:** katalog satu sumber bermetadata rujukan, halaman pemberitahuan privasi, unit test + otorisasi + E2E, dan deployment VPS Indonesia.

---

## Tim

| Anggota | Fokus |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis, backend Rust (`apps/api`), basis data, dan operasional server. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend (`apps/web`), QA, skenario uji, dan dokumentasi pengguna. |

Panduan pengembangan lokal ada di [CONTRIBUTING.md](CONTRIBUTING.md), pelaporan kerentanan di [SECURITY.md](SECURITY.md), riwayat perubahan di [CHANGELOG.md](CHANGELOG.md), kode etik di [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), dan lisensi di [LICENSE](LICENSE).
