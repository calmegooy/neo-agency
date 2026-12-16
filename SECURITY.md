# Kebijakan Keamanan

## Pelaporan kerentanan

Jika Anda menemukan celah keamanan pada repositori atau layanan Neo Agency, jangan membuka issue publik yang mengekspos detail eksploitasi. Laporkan secara privat melalui:

- **GitHub Security Advisories:** <https://github.com/calmegooy/neo-agency/security/advisories/new>

Sertakan langkah reproduksi, endpoint atau berkas terdampak, serta estimasi dampaknya. Laporan akan ditinjau dan ditindaklanjuti sesuai prioritas dampak.

## Cakupan dan status implementasi saat ini

| Komponen | Status kontrol keamanan |
| --- | --- |
| `POST /api/consultations` | Aktif: validasi input terpusat, proteksi duplikasi `Idempotency-Key`, referensi kriptografis, dan penulisan atomik. |
| `POST /api/consultations/track` | Referensi dan email dikirim dalam badan JSON. Respons hanya berisi nomor, status dan waktu. Metode GET untuk pelacakan dinonaktifkan. |
| `GET /api/health` | Aktif: memeriksa izin tulis penyimpanan (`200`/`503`) tanpa membocorkan path internal atau stack trace. |
| `apps/web/app/portal/*` & `PATCH /api/consultations` | Simulasi sementara: autentikasi portal, isolasi lintas perusahaan, dan otorisasi mutasi server sedang dipindahkan ke service backend `apps/api` (Rust + PostgreSQL). |

## Prinsip penanganan data

- **Minimalisasi data:** aplikasi hanya mengumpulkan kontak PIC dan parameter kebutuhan tingkat organisasi. Daftar karyawan, nomor identitas pribadi, diagnosis medis, dan riwayat klaim individu tidak boleh dikumpulkan atau disimpan.
- **Kebersihan repositori:** rahasia konfigurasi lokal, data runtime (`apps/web/data/`), dan cadangan (`backups/`) diabaikan oleh Git. Gunakan `.env.example` hanya sebagai templat variabel tanpa nilai sensitif nyata.
