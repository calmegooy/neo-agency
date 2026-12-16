# Neo Agency

Neo Agency membantu tim HR menyiapkan konsultasi asuransi kesehatan kumpulan. HR dapat membandingkan manfaat, memilih prioritas, lalu mengirim satu ringkasan kebutuhan tanpa mengunggah daftar karyawan.

**Status: demo lokal dengan data fiktif.** Aplikasi tidak menghitung premi, menentukan kelayakan, atau menerbitkan polis. Jangan gunakan data peserta atau perusahaan yang sebenarnya.

## Coba alur konsultasi

1. Buka `/layanan`. Bandingkan PRUCorporate Medical dan PRUWorks Medical. Setiap produk memiliki tautan ke Ringkasan Informasi Produk dan Layanan (RIPLAY). Ketentuan resmi tetap mengacu pada dokumen produk dan polis.
2. Pilih **Rawat jalan** lalu buka formulir untuk salah satu produk. Prioritas tersebut ikut masuk ke `/kontak`. Jika jumlah karyawan atau tanggungan belum pasti, pilih **Belum tahu**.
3. Tinjau ringkasan, isi kontak fiktif, dan berikan persetujuan. Setelah server menyimpan pengajuan, `/konfirmasi` menampilkan nomor referensi.
4. Buka `/lacak` di tab baru. Masukkan nomor referensi dan email yang sama untuk melihat status dan waktu pembaruan. Nama perusahaan dan isi konsultasi tidak ditampilkan.

Lihat `/cara-kerja`, `/faq`, dan `/privasi` untuk memahami proses dan batas penggunaan data.

## Jalankan secara lokal

Gunakan Node.js 24 dan npm. Dari akar repositori:

```sh
cd apps/web
npm ci
npm run dev
```

Buka http://127.0.0.1:3000. Aplikasi Next.js menggunakan Route Handlers dan penyimpanan JSON lokal. `NEO_DATA_DIR` menentukan direktori data yang dapat ditulis oleh server. Periksa `GET /api/health` sebelum mengirim pengajuan.

## Pengujian

Jalankan dari `apps/web`:

```sh
node --test tests/*.test.mjs
npm run typecheck
npm run build
```

Untuk pengujian integrasi, gunakan direktori sementara terpisah dan dua terminal Bash di `apps/web`. Jangan jalankan bersamaan dengan build.

```sh
# Terminal 1
NEO_DATA_DIR="$(mktemp -d)" npm run dev -- --port 3187
# Terminal 2
NEO_LOCAL_TEST=1 node --test tests/consultation-local.mjs
```

## Arsitektur dan batas operasional

| Bagian | Implementasi |
| --- | --- |
| `apps/web/app` | Halaman publik, portal simulasi, dan API Next.js. |
| `apps/web/lib` | Aturan manfaat, penyusunan ringkasan, validasi, dan penyimpanan server. |
| `apps/web/tests` | Regresi antarmuka, aturan bisnis, privasi, dan integrasi lokal. |
| `apps/api` | Rencana backend Rust dan PostgreSQL, belum menjadi dependensi runtime. |

Portal admin, HR, dan peserta masih menggunakan simulasi browser. Perubahan di portal tidak boleh dianggap sebagai perubahan status di server. Sebelum dibuka ke publik, operasi admin perlu autentikasi dan otorisasi server, pemisahan akses antarorganisasi, serta penyimpanan persisten dan pembatasan permintaan. Hosting statis saja tidak menjalankan API ini.

[Arsitektur](docs/architecture.md) · [Kontrak API](docs/api-contract.md) · [Cadangan dan pemulihan](docs/backup-interim.md)

## Tim

| Anggota | Fokus |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis, backend Rust (`apps/api`), basis data, dan operasional server. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend (`apps/web`), QA, skenario uji, dan dokumentasi pengguna. |

Panduan pengembangan lokal ada di [CONTRIBUTING.md](CONTRIBUTING.md), pelaporan kerentanan di [SECURITY.md](SECURITY.md), riwayat perubahan di [CHANGELOG.md](CHANGELOG.md), kode etik di [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), dan lisensi di [LICENSE](LICENSE).
