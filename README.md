<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/neo-logo-white.png">
    <img src="apps/web/public/neo-logo-black.png" alt="Logo Neo Agency" width="160">
  </picture>
</p>

# Neo Agency

**B2B2E Consultation & Advisory Workspace untuk tim konsultan/agensi berlisensi dan HR klien dalam merancang program asuransi kesehatan karyawan.**

![Status: dalam pengembangan](https://img.shields.io/badge/status-dalam%20pengembangan-353535)
![Next.js 16.5](https://img.shields.io/badge/Next.js-16.5-000000)
![React 19](https://img.shields.io/badge/React-19-149eca)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6)
![Rust](https://img.shields.io/badge/Rust-Axum%20%2B%20SQLx-dea584)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-336791)

Neo Agency adalah perangkat lunak operasional berbasis web untuk mengelola seluruh siklus konsultasi program asuransi kesehatan kumpulan secara terstruktur dan dapat ditelusuri. Melalui model **Business-to-Business-to-Employee (B2B2E)**, perusahaan (HR/PIC) menyampaikan brief kebutuhan, tim konsultan meninjau dan menindaklanjuti dalam satu antrean kerja, HR menerima ringkasan keputusan yang siap dibawa ke rapat manajemen, dan karyawan peserta mengakses informasi program yang diizinkan untuk organisasinya.

**Daftar isi**

- [Ringkasan produk dan nilai utama](#ringkasan-produk-dan-nilai-utama)
- [Peran pengguna dan alur B2B2E](#peran-pengguna-dan-alur-b2b2e)
- [Arsitektur sistem (Next.js + Rust)](#arsitektur-sistem-nextjs--rust)
- [Status modul dan endpoint](#status-modul-dan-endpoint)
- [Keamanan, privasi, dan batas ruang lingkup](#keamanan-privasi-dan-batas-ruang-lingkup)
- [Struktur repositori](#struktur-repositori)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Pengujian dan operasional](#pengujian-dan-operasional)
- [Peta jalan pengembangan](#peta-jalan-pengembangan)
- [Tim pengembang](#tim-pengembang)

---

## Ringkasan produk dan nilai utama

Katalog manfaat dan formulir kontak umum belum cukup untuk operasional konsultasi korporat. Neo Agency berfokus pada **kejelasan proses** dengan empat pembeda utama:

1. **Brief kebutuhan terstruktur:** mengumpulkan parameter organisasi yang relevan sejak awal sehingga konsultan tidak perlu meminta ulang informasi dasar.
2. **Antrean kerja konsultan yang terukur:** setiap pengajuan memiliki penanggung jawab, status yang terkendali, dan tenggat tindak lanjut yang jelas.
3. **Pemisahan tegas catatan internal vs dibagikan:** analisis internal konsultan terpisah dari catatan tindak lanjut yang boleh dibaca oleh HR klien.
4. **Ringkasan keputusan berversi untuk HR:** merangkum kebutuhan yang disepakati, opsi yang dibahas, pertanyaan terbuka, dan langkah berikutnya agar dapat langsung dibawa HR ke rapat manajemen tanpa menyusun ulang percakapan.

---

## Peran pengguna dan alur B2B2E

| Peran | Ruang lingkup akses |
| --- | --- |
| **Pengunjung publik** | Membaca profil layanan, topik manfaat, cara kerja, FAQ, serta mengirim pengajuan konsultasi awal tanpa membuat akun. |
| **HR / PIC perusahaan** | Mengirim kebutuhan organisasi, memantau status pengajuan milik organisasinya sendiri, dan membaca ringkasan keputusan terbit. |
| **Admin / konsultan** | Mengelola antrean pengajuan, menetapkan penanggung jawab dan tenggat, mencatat tindak lanjut (`INTERNAL` / `SHARED`), serta menerbitkan ringkasan keputusan. |
| **Karyawan peserta** | Membaca informasi program kesehatan yang diizinkan untuk organisasinya tanpa akses ke data konsultasi internal HR. |

```mermaid
flowchart LR
    HR["HR / PIC mengirim brief kebutuhan"] --> Save["Server menyimpan & menerbitkan\nnomor referensi unik"]
    Save --> Assign["Admin meninjau, menetapkan\npenanggung jawab & tenggat"]
    Assign --> FollowUp["Konsultan mencatat tindak lanjut\n(INTERNAL vs SHARED)"]
    FollowUp --> Summary["Penerbitan ringkasan keputusan\nberversi untuk HR"]
    Summary --> Portal["HR membawa ringkasan ke rapat;\nPeserta membaca info program"]
```

---

## Arsitektur sistem (Next.js + Rust)

Neo Agency dirancang dengan **arsitektur hybrid** untuk menjaga stabilitas antarmuka sekaligus efisiensi memori dan keamanan eksekusi di sisi backend:

- **Frontend (`apps/web` — aktif):** dibangun dengan **Next.js 16.5 (App Router)**, **React 19**, **TypeScript 5**, dan CSS manual bergaya monokrom editorial tanpa ketergantungan framework CSS eksternal.
- **Backend API (`apps/api` — arsitektur target Rust, sedang dibangun bertahap):** service API terpisah berbasis **Rust** (**Axum**, **SQLx**, **Tokio**, **Argon2id**) dengan **PostgreSQL 16** untuk transaksi multi-tabel, sesi autentikasi server, isolasi data antarorganisasi, matriks transisi status, dan `AuditLog`.
- **Lapisan API interim (aktif saat ini di `apps/web`):** route handler `POST /api/consultations`, `GET /api/consultations?ref&email`, dan `GET /api/health` yang telah diperkuat dengan penulisan atomik (`.tmp` → rename), validasi bersama klien/server (`lib/validation.ts`), `Idempotency-Key` 24 jam, dan generator nomor referensi kriptografis (`NA-YYYYMMDD-XXXXXX`).

```mermaid
flowchart TB
    Client["Browser (Desktop & Mobile)"] --> Web["apps/web\nNext.js 16.5 App Router + React 19 + TypeScript"]
    Web --> InterimAPI["API Interim (Aktif Saat Ini)\n/api/consultations & /api/health"]
    InterimAPI --> JsonStore["Penyimpanan Atomik Sementara\nconsultations.json & idempotency-keys.json"]
    Web -. "Integrasi Tahap Berikutnya" .-> RustAPI["apps/api (Target Backend Rust)\nAxum + SQLx + Argon2id"]
    RustAPI -.-> Postgres[("PostgreSQL 16\nOrganizations, Users, Consultations,\nFollowUps, SharedSummaries, AuditLogs, Sessions")]
```

---

## Status modul dan endpoint

| Modul / Rute | Status implementasi | Keterangan |
| --- | --- | --- |
| `/`, `/profil`, `/layanan`, `/cara-kerja`, `/faq` | **Aktif** | Halaman publik statis dan katalog topik manfaat (rawat inap, rawat jalan, persalinan, perawatan gigi, kacamata). |
| `/kontak`, `/konfirmasi` | **Aktif & terverifikasi** | Validasi bersama klien/server (`lib/validation.ts`), kunci tombol submit + `Idempotency-Key`, dan konfirmasi hanya muncul setelah server berhasil menyimpan data. |
| `POST /api/consultations` | **Aktif & terverifikasi** | Penulisan atomik, gagal tulis mengembalikan HTTP `500`, replay idempoten 24 jam, nomor referensi kriptografis `NA-YYYYMMDD-XXXXXX`, dan tanpa unggah berkas palsu. |
| `GET /api/consultations?ref=...&email=...` | **Aktif & terverifikasi** | Daftar terbuka lintas perusahaan sudah ditutup (`400` tanpa `ref` & `email`); respons hanya mengembalikan subset status publik tanpa PII/catatan internal. |
| `GET /api/health` | **Aktif & terverifikasi** | Memeriksa izin tulis direktori penyimpanan (`200 ok` / `503 unavailable`) tanpa membocorkan path internal. |
| `/lacak`, `/portal/admin`, `/portal/hr`, `/portal/peserta` | **Simulasi sementara** | Antarmuka sudah tersedia, namun autentikasi dan state portal masih menggunakan `sessionStorage` browser hingga service Rust (`apps/api`) dan PostgreSQL aktif. |
| `apps/api` (Rust Axum + SQLx + PostgreSQL 16) | **Tahap berikutnya** | Sedang masuk tahap pembangunan basis data, autentikasi sesi server, isolasi multi-tenant, dan API konsultasi penuh. |

---

## Keamanan, privasi, dan batas ruang lingkup

- **Batas layanan:** Neo Agency membantu pemetaan kebutuhan, konsultasi, dan informasi program. Penerbitan polis, underwriting, perhitungan/penagihan premi, dan keputusan klaim berada di luar cakupan aplikasi dan menjadi kewenangan penyedia asuransi berwenang.
- **Minimalisasi data:** aplikasi hanya mengumpulkan data kebutuhan tingkat organisasi (nama PIC, email kerja, kontak, profil/ukuran perusahaan, prioritas manfaat). Daftar karyawan beserta data kesehatan atau rekam medis individu tidak dikumpulkan.
- **Prinsip otorisasi:** pembatasan akses per peran dan isolasi data antarperusahaan ditegakkan di sisi server; antarmuka hanya menyembunyikan elemen, bukan menjadi batas keamanan.
- **Kejujuran antarmuka:** konfirmasi nomor referensi hanya ditampilkan setelah penyimpanan server berhasil, dan bidang lampiran berkas sementara telah dihapus agar antarmuka tidak menyiratkan unggahan yang belum disimpan.

---

## Struktur repositori

```text
neo-agency/
├── README.md
├── docs/
│   └── backup-interim.md    Prosedur cadangan dan pemulihan data interim
├── apps/
│   ├── web/                 Frontend Next.js 16.5 + API interim (aktif)
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   ├── consultations/  API pengajuan & pelacakan tersanitasi
│   │   │   │   └── health/         Endpoint pemeriksaan kesiapan penyimpanan
│   │   │   └── ...                 Halaman publik dan portal workspace
│   │   ├── components/      Navigasi, layout, dan komponen antarmuka
│   │   ├── lib/
│   │   │   ├── server/      Penyimpanan atomik & generator referensi kriptografis
│   │   │   ├── validation.ts  Validator dan normalisasi bersama klien/server
│   │   │   └── ...          Tipe data, konten, dan data contoh
│   │   ├── public/          Logo, gambar, dan aset statis
│   │   ├── scripts/         Skrip cadangan dan pemulihan JSON interim
│   │   ├── tests/           Pengujian regresi antarmuka (14 skenario)
│   │   └── package.json     Perintah aplikasi dan dependensi terpatok
│   └── api/                 (Tahap berikutnya) Service backend Rust (Axum + SQLx)
└── .gitignore
```

---

## Menjalankan secara lokal

Gunakan **Node.js LTS** dan **npm**. Jalankan perintah dari direktori `apps/web`:

```bash
git clone https://github.com/calmegooy/neo-agency.git
cd neo-agency/apps/web
npm ci
npm run dev
```

Buka [http://127.0.0.1:3000](http://127.0.0.1:3000). Aplikasi frontend beserta API interim dapat berjalan langsung tanpa database eksternal.

### Alur pemeriksaan cepat
1. **Pengajuan & konfirmasi:** buka `/kontak`, isi brief dengan data contoh, lalu kirim. Server menyimpan data secara atomik dan mengarahkan ke `/konfirmasi?ref=NA-...`.
2. **Pemeriksaan API:** cek `GET /api/health` untuk status penyimpanan dan `GET /api/consultations?ref=<REFERENSI>&email=<EMAIL>` untuk ringkasan status publik tersanitasi.
3. **Portal (simulasi sementara):** buka `/portal` dan pilih Admin, HR/PIC, atau Peserta dengan akun lokal `portal@neo.example` dan sandi `demo-demo`.

*(Prasyarat tambahan untuk pengembangan backend `apps/api` pada tahap berikutnya: toolchain Rust melalui `rustup` dan PostgreSQL 16.)*

---

## Pengujian dan operasional

Jalankan dari `apps/web`:

| Perintah | Kegunaan |
| --- | --- |
| `npm run typecheck` | Memeriksa tipe TypeScript (`tsc --noEmit`). |
| `npm run build` | Membuat build produksi Next.js dan memverifikasi kompilasi semua rute. |
| `node --test tests/responsive-buttons.test.mjs` | Menjalankan 14 tes regresi tata letak tombol, navigasi portal, area sentuh, dan kontras. |
| `npm run backup:interim` | Membuat salinan harian `consultations.json` ke `backups/` dengan retensi 7 salinan terbaru. |
| `npm run restore:interim -- <path-backup>` | Memulihkan `consultations.json` secara atomik dari berkas cadangan (lihat `docs/backup-interim.md`). |

---

## Peta jalan pengembangan

1. **Stabilitas dasar (selesai):** upgrade & patok versi Next.js `16.5.0`, penulisan atomik + error handling `500`, penutupan kebocoran daftar `GET`, `Idempotency-Key` + kunci tombol kirim, nomor referensi kriptografis, validator bersama klien/server, konfirmasi tunggu server, penghapusan lampiran palsu, skrip backup/restore interim, dan `/api/health`.
2. **Basis data & kerangka backend Rust (`apps/api`):** inisialisasi service Axum + SQLx + PostgreSQL 16, migrasi skema 10 tabel inti, seed ter-hash, migrasi data JSON, repository transaksional, indeks antrean, serta cadangan/pemulihan `pg_dump`.
3. **Autentikasi & otorisasi server:** hash sandi `argon2id`, cookie sesi `HttpOnly`/`Secure`/`SameSite=Lax`, penjaga peran dan isolasi lintas organisasi (`404` untuk ID organisasi lain), undangan/pencabutan akun, rate limit login, CSRF, dan `AuditLog`.
4. **API konsultasi penuh:** daftar berfilter + cursor pagination, detail sesuai visibilitas peran, matriks transisi status, penugasan + tenggat, CRUD tindak lanjut, ringkasan keputusan berversi, dan pelacakan bertoken acak.
5. **Integrasi penuh formulir & portal:** menghubungkan seluruh halaman publik dan portal `apps/web` ke `apps/api` serta menghapus ketergantungan `sessionStorage`.
6. **Katalog bersumber resmi, privasi & pengujian menyeluruh:** penyelarasan teks manfaat dengan dokumen rujukan resmi, halaman pemberitahuan privasi, unit test + test otorisasi + E2E, dan rilis pilot tertutup di VPS Indonesia.

---

## Tim pengembang

| Anggota | Tanggung jawab |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis, backend Rust (`apps/api`), basis data, dan operasional server. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend (`apps/web`), QA, pengujian skenario, dan dokumentasi pengguna. |
