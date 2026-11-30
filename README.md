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

Neo Agency mencatat kebutuhan perusahaan yang sedang mempertimbangkan program asuransi kesehatan untuk karyawannya. Pengunjung mengirim formulir, tim konsultasi meninjau permintaan, dan HR/PIC mengikuti tindak lanjut untuk perusahaannya. Karyawan menggunakan portal peserta untuk membaca informasi program dan mengirim pertanyaan. Alur ini mengikuti model **Business-to-Business-to-Employee (B2B2E)**.

**Daftar isi**

- [Fitur dan halaman](#fitur-dan-halaman)
- [Jalankan secara lokal](#jalankan-secara-lokal)
- [Coba alur demo](#coba-alur-demo)
- [Cara kerja aplikasi](#cara-kerja-aplikasi)
- [Struktur repositori](#struktur-repositori)
- [Pengujian](#pengujian)
- [Pengembangan berikutnya](#pengembangan-berikutnya)
- [Tim dan kontribusi](#tim-dan-kontribusi)

## Fitur dan halaman

| Halaman | Yang bisa dicoba |
| --- | --- |
| `/`, `/profil` | Beranda dan profil Neo Agency. |
| `/layanan` | Katalog rawat inap, rawat jalan, persalinan, perawatan gigi, dan kacamata. Setiap manfaat punya halaman detail. |
| `/cara-kerja`, `/faq` | Tahapan konsultasi dan jawaban atas pertanyaan umum. |
| `/kontak`, `/konfirmasi` | Ajukan konsultasi tanpa akun dan lihat nomor referensi pada halaman konfirmasi. |
| `/lacak` | Cari pengajuan dengan nomor referensi dan email, lalu masukkan kode verifikasi yang tampil di layar. Kode tidak dikirim lewat email. |
| `/portal/admin` | Tinjau daftar dan detail pengajuan, ubah status, catat penugasan dan tindak lanjut, serta coba pengelolaan akun, organisasi, dan program. |
| `/portal/hr` | Kirim kebutuhan perusahaan dan lihat contoh status, tindak lanjut yang dibagikan, serta informasi program. |
| `/portal/peserta` | Baca informasi program yang tersedia bagi akun contoh dan kirim pertanyaan. |

Neo Agency berfokus pada konsultasi dan informasi program. Penerbitan polis, underwriting, pembayaran premi, dan klaim berada di luar cakupan aplikasi.

## Jalankan secara lokal

Gunakan Node.js LTS dan npm. Jalankan perintah berikut dari folder tempat Anda ingin menyimpan proyek:

```bash
git clone https://github.com/calmegooy/neo-agency.git
cd neo-agency/apps/web
npm ci
npm run dev
```

Buka [http://127.0.0.1:3000](http://127.0.0.1:3000). Aplikasi tidak memerlukan database eksternal atau layanan email untuk demo lokal. Jalankan perintah aplikasi dari `apps/web`.

> [!IMPORTANT]
> Gunakan data fiktif dan jalankan aplikasi secara lokal. Login masih berupa simulasi di browser, dan API belum memeriksa hak akses di server. Jangan masukkan data pribadi atau medis nyata.

## Coba alur demo

### Pengajuan dan pelacakan

1. Buka `/kontak`, pilih layanan, lalu isi formulir dengan nama, email, dan kebutuhan perusahaan fiktif. Nomor telepon bersifat opsional.
2. Setelah pengajuan diterima oleh formulir, salin nomor referensi dari `/konfirmasi`.
3. Buka `/lacak` di tab yang sama. Gunakan nomor referensi dan email pengajuan, lalu masukkan kode yang ditampilkan untuk melihat status.

### Portal

Buka `/portal` dan pilih Admin, HR/PIC, atau Peserta. Ketiga portal menerima akun lokal `portal@neo.example` dengan sandi `demo-demo`.

- **Admin:** buka daftar permintaan, pilih satu pengajuan, lalu coba perubahan status atau pencatatan tindak lanjut.
- **HR/PIC:** buka daftar permintaan organisasi contoh dan lihat tindak lanjut yang ditampilkan di portal.
- **Peserta:** buka informasi program dan coba formulir pertanyaan.

## Cara kerja aplikasi

Antarmuka memakai **Next.js App Router**, **React**, **TypeScript**, dan CSS. Route handler Next.js menyediakan API konsultasi di aplikasi yang sama.

```mermaid
flowchart LR
    Form["Formulir konsultasi"] --> Browser["Sesi browser"]
    Browser --> Confirm["Konfirmasi dan pelacakan"]
    Browser --> Portal["Portal demo"]
    Form --> API["API konsultasi"]
    API --> JSON["File JSON lokal"]
```

- **Sesi browser:** formulir menyimpan pengajuan lokal untuk konfirmasi dan pelacakan. Portal memakai data contoh serta menyimpan sejumlah perubahan, seperti akun, organisasi, dan program, di `sessionStorage`. Hasil di tab lain bisa berbeda.
- **Penyimpanan server:** API memakai `apps/web/data/consultations.json`. File dibuat saat diperlukan dan tidak disertakan di Git. Konfirmasi formulir berasal dari sesi browser; tampilnya nomor referensi belum membuktikan bahwa salinan di server berhasil tersimpan.
- **Lampiran:** formulir mengirim nama dan ukuran berkas sebagai metadata. Isi berkas tidak diunggah.

## Struktur repositori

```text
neo-agency/
├── README.md
└── apps/web/
    ├── app/          Halaman publik, portal, dan route handler API
    ├── components/   Navigasi, layout, dan komponen antarmuka
    ├── lib/          Tipe data, konten, dan data contoh
    ├── public/       Logo, gambar, dan video situs
    ├── tests/        Pengujian regresi antarmuka
    └── package.json  Perintah aplikasi dan daftar dependensi
```

## Pengujian

Jalankan dari `apps/web`:

| Perintah | Pemeriksaan |
| --- | --- |
| `npm run build` | Buat build produksi dan periksa kompilasi halaman. |
| `npm run typecheck` | Periksa tipe TypeScript. Jalankan setelah `npm run build` pada clone baru agar tipe yang dihasilkan Next.js tersedia. |
| `node --test tests/responsive-buttons.test.mjs` | Periksa regresi tata letak tombol, navigasi portal, ukuran area sentuh, dan kontras. |

Tes otomatis tersebut memeriksa aturan tampilan. Gunakan langkah demo di atas untuk mengecek pengajuan, konfirmasi, pelacakan, dan tiap portal secara manual.

## Pengembangan berikutnya

- Pindahkan permintaan dan riwayat status dari file JSON ke basis data.
- Terapkan login dan pemeriksaan hak akses di server. Batasi data HR/PIC dan Peserta pada organisasi masing-masing.
- Hubungkan formulir dan portal ke backend. Tampilkan konfirmasi setelah server memastikan pengajuan tersimpan.
- Tambahkan uji alur pengajuan, perubahan status, dan pemisahan data antarorganisasi sebelum demo di-host.

## Tim dan kontribusi

| Anggota | Tanggung jawab |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis, backend, dan basis data. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend, QA, dan dokumentasi pengguna. |

Buat branch dari `main` sesuai tugas yang dikerjakan. Buat commit per perubahan yang bisa ditinjau, lalu buka pull request dengan ringkasan perubahan dan hasil pemeriksaan. Gabungkan ke `main` setelah review dan pengujian.
