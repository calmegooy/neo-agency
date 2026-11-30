<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/neo-logo-white.png">
    <img src="apps/web/public/neo-logo-black.png" alt="Logo Neo Agency" width="160">
  </picture>
</p>

# Neo Agency

**Prototipe web B2B2E untuk konsultasi program asuransi kesehatan karyawan.**

![Status: prototipe akademik](https://img.shields.io/badge/status-prototipe%20akademik-353535)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000)
![React 19](https://img.shields.io/badge/React-19-149eca)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6)

Neo Agency membantu perusahaan menyampaikan kebutuhan program kesehatan karyawan dan memberi tim konsultasi satu tempat untuk meninjau permintaan dan mencatat tindak lanjut. Dalam model **Business-to-Business-to-Employee (B2B2E)**, perusahaan menyampaikan kebutuhan melalui HR/PIC dan karyawan memperoleh informasi program melalui portal peserta.

[Mulai secara lokal](#mulai-secara-lokal) · [Status implementasi](#status-implementasi) · [Acuan akademik](#acuan-akademik) · [Alur kerja tim](#alur-kerja-tim)

> [!IMPORTANT]
> Versi awal ini untuk demo lokal dengan data sintetis. Login dan pemeriksaan akses masih simulasi di browser. API prototipe belum menegakkan otorisasi server. Jangan gunakan data pribadi atau medis nyata, dan jangan jalankan prototipe ini sebagai layanan publik.

## Ruang lingkup

| Pengguna | Peran dalam rancangan |
| --- | --- |
| Pengunjung | Membaca profil dan katalog layanan, mengajukan konsultasi tanpa akun, dan menerima nomor referensi. |
| Admin | Meninjau dan menugaskan permintaan, mencatat perubahan status dan tindak lanjut, serta mengelola organisasi dan akses. |
| HR/PIC | Mengajukan kebutuhan organisasi dan melihat status serta tindak lanjut `SHARED` setelah akses disetujui. |
| Karyawan | Membaca informasi program `PUBLISHED` yang tersedia bagi organisasinya dan mengirim pertanyaan. |

Sistem berfokus pada konsultasi dan informasi program. Penerbitan polis, underwriting, pembayaran premi, klaim, dan integrasi dengan sistem penyedia asuransi berada di luar ruang lingkup.

### Alur konsultasi yang dirancang

```mermaid
sequenceDiagram
    actor P as Pengunjung
    participant W as Website
    participant A as API
    participant D as Basis data
    actor N as Admin
    actor H as HR/PIC

    P->>W: Kirim formulir konsultasi
    W->>A: Kirim permintaan
    A->>A: Validasi isian, frekuensi, anti-bot, dan duplikasi
    alt Pengajuan sah
        A->>D: Simpan permintaan NEW dan riwayat awal
        A-->>W: Kembalikan nomor referensi
        W-->>P: Tampilkan konfirmasi
        N->>A: Tinjau, tugaskan, dan catat tindak lanjut
        N->>A: Setujui akses organisasi terverifikasi
        H->>A: Minta status dan tindak lanjut
        A-->>H: Tampilkan status dan catatan SHARED jika akses aktif
    else Pengajuan ditolak
        A-->>W: Kembalikan pesan penolakan
    end
```

Pada rancangan TPDB dan RPL, **nomor referensi adalah bukti pengajuan**. Akses HR/PIC memerlukan akun aktif, organisasi terverifikasi, dan izin aktif untuk permintaan tersebut. Catatan `INTERNAL` dan detail penugasan tetap untuk Admin. Karyawan hanya menerima informasi program yang diizinkan dan tidak mengikuti alur tindak lanjut permintaan.

## Status implementasi

| Bagian | Tersedia di prototipe | Rancangan atau pekerjaan lanjutan |
| --- | --- | --- |
| Situs publik | Beranda, profil, katalog lima manfaat, cara kerja, FAQ. | Pengelolaan konten dan layanan dengan status publikasi di server. |
| Pengajuan konsultasi | `/kontak`, `/konfirmasi`, dan route handler `/api/consultations` dengan penyimpanan JSON lokal. | Penyimpanan basis data, riwayat status, validasi dan aturan duplikasi di server. |
| Pelacakan dan lampiran | `/lacak` mensimulasikan OTP di browser. Formulir hanya mencatat metadata lampiran. | TPDB/RPL membatasi nomor referensi pada konfirmasi. MPTI menjadwalkan OTP email dan unggah lampiran. Lingkup akhir kedua fitur perlu diselaraskan. |
| Portal | Tampilan Admin, HR/PIC, dan Peserta memakai akun serta data contoh. | Sesi server, otorisasi per peran dan organisasi, serta pembatasan akses pada respons API. |

**Stack aktif:** Next.js App Router, React, TypeScript, dan CSS. **Stack yang diusulkan di laporan:** NestJS, PostgreSQL, Prisma, dan Docker Compose.

## Mulai secara lokal

Gunakan Node.js LTS dan npm.

```bash
git clone https://github.com/calmegooy/neo-agency.git
cd neo-agency/apps/web
npm ci
npm run dev
```

Buka `http://127.0.0.1:3000`. Coba pengajuan dari `/kontak` menggunakan data fiktif. Untuk mencoba portal, buka `/portal`, pilih Admin, HR/PIC, atau Peserta, lalu gunakan `portal@neo.example` dengan sandi contoh `demo-demo`. Sandi ini hanya digunakan untuk simulasi lokal.

Jalankan pemeriksaan berikut dari `apps/web`:

```bash
npm run build
npm run typecheck
node --test tests/responsive-buttons.test.mjs
```

### Struktur repositori

```text
apps/web/
├── app/          Halaman, portal, dan API prototipe
├── components/   Komponen antarmuka bersama
├── lib/          Model dan data sintetis untuk demo
├── public/       Aset visual situs
└── tests/        Regresi tampilan dan tombol responsif
```

## Acuan akademik

| Mata kuliah | Laporan | Acuan implementasi |
| --- | --- | --- |
| Tugas Proyek Digital Business (TPDB) | Revisi Tugas 6 | Ruang lingkup B2B2E, kebutuhan `KF-01`–`KF-24`, aturan bisnis, UML, dan ERD. |
| Rekayasa Perangkat Lunak (RPL) | SRS dan Sequence Diagram, Pertemuan 12–13 | Pengajuan (`FR-006`), akses server (`FR-010`), dan batas akses organisasi serta program (`FR-019`–`FR-021`). |
| Manajemen Proyek Teknologi Informasi (MPTI) | Tugas Manajemen Kualitas dan Komunikasi Proyek | Pembagian peran, WBS, black-box per increment, regresi, dan rencana UAT. |

Ketiga dokumen dipakai sebagai acuan rancangan dan tidak disertakan di repositori.

## Alur kerja tim

| Anggota | Tanggung jawab |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis, backend, dan basis data. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend, QA, dan dokumentasi pengguna. |

`main` memuat baseline yang bisa dijalankan. Pekerjaan berikutnya masuk melalui branch tugas dan pull request. Setiap PR mencatat kebutuhan terkait, perubahan, dan hasil uji aktual. Black-box, regresi, serta UAT hak akses dicatat sebagai target pengujian sesuai MPTI; tes otomatis saat ini berfokus pada tampilan dan keterbacaan antarmuka.

Proyek akademik Sistem Informasi, Fakultas Ilmu Komputer, Universitas AMIKOM Yogyakarta.
