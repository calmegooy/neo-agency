<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/neo-logo-white.png">
    <img src="apps/web/public/neo-logo-black.png" alt="Logo Neo Agency" width="160">
  </picture>
</p>

# Neo Agency

**Aplikasi web B2B2E untuk konsultasi program asuransi kesehatan karyawan.**

![Status: dalam pengembangan](https://img.shields.io/badge/status-dalam%20pengembangan-353535)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000)
![React 19](https://img.shields.io/badge/React-19-149eca)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6)

Neo Agency menyediakan satu tempat untuk mengajukan dan meninjau permintaan konsultasi program kesehatan karyawan. HR/PIC mewakili perusahaan dalam proses konsultasi, sementara karyawan membaca informasi program lewat portal peserta.

[Jalankan secara lokal](#jalankan-secara-lokal) · [Fitur saat ini](#fitur-saat-ini) · [Pengembangan berikutnya](#pengembangan-berikutnya) · [Tim](#tim)

## Fitur saat ini

| Bagian | Yang bisa dicoba |
| --- | --- |
| Situs publik | Profil, katalog lima manfaat, cara kerja, dan FAQ. |
| Pengajuan konsultasi | Isi formulir di `/kontak` dan lihat nomor referensi di `/konfirmasi`. API memakai penyimpanan JSON lokal. |
| Portal | Coba alur Admin, HR/PIC, dan Peserta dengan akun dan data demo di `/portal`. |
| Pelacakan dan lampiran | OTP di `/lacak` berjalan sebagai simulasi di browser. Formulir hanya mencatat metadata lampiran. |

Neo Agency berfokus pada konsultasi dan informasi program. Aplikasi ini tidak menerbitkan polis, menerima premi, atau memproses klaim.

## Jalankan secara lokal

Gunakan Node.js LTS dan npm.

```bash
git clone https://github.com/calmegooy/neo-agency.git
cd neo-agency/apps/web
npm ci
npm run dev
```

Buka `http://127.0.0.1:3000`. Untuk mencoba portal, pilih Admin, HR/PIC, atau Peserta di `/portal`, lalu masuk dengan `portal@neo.example` dan sandi `demo-demo`.

> [!NOTE]
> Jalankan secara lokal dengan data fiktif. Login masih berupa simulasi di browser dan API belum memeriksa hak akses di server.

Jalankan pemeriksaan berikut dari `apps/web`:

```bash
npm run build
npm run typecheck
node --test tests/responsive-buttons.test.mjs
```

### Struktur repositori

```text
apps/web/
├── app/          Halaman, portal, dan API konsultasi
├── components/   Komponen antarmuka bersama
├── lib/          Model dan data sintetis untuk demo
├── public/       Aset visual situs
└── tests/        Regresi tampilan dan tombol responsif
```

## Pengembangan berikutnya

- Pindahkan data konsultasi dan riwayat status ke basis data.
- Terapkan autentikasi server dan batasi akses sesuai peran dan organisasi.
- Hubungkan formulir dan portal ke backend, lalu uji pengajuan, tindak lanjut, serta pemisahan akses antarorganisasi.

## Tim

| Anggota | Tanggung jawab |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis, backend, dan basis data. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend, QA, dan dokumentasi pengguna. |

Perubahan masuk ke `main` lewat pull request. Sertakan ringkasan perubahan dan hasil uji yang sudah dijalankan.
