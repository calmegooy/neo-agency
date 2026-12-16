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
npm --prefix apps/web ci
npm run dev
```

Buka http://127.0.0.1:3000. Aplikasi Next.js menggunakan Route Handlers dan penyimpanan JSON lokal. `NEO_DATA_DIR` menentukan direktori data yang dapat ditulis oleh server. Periksa `GET /api/health` sebelum mengirim pengajuan.

## Pengujian

Dari akar repositori:

```sh
npm test
npm run typecheck
npm run build
```

Untuk pengujian integrasi, gunakan direktori sementara terpisah dan dua terminal di `apps/web`. Jangan jalankan bersamaan dengan build.

```sh
# Terminal 1
NEO_DATA_DIR="$(mktemp -d)" npm run dev -- --port 3187
# Terminal 2
NEO_LOCAL_TEST=1 node --test tests/consultation-local.mjs
```

## Struktur proyek

| Bagian | Implementasi |
| --- | --- |
| `apps/web/app` | Halaman publik, portal simulasi, dan API Next.js. |
| `apps/web/lib` | Aturan manfaat, penyusunan ringkasan, validasi, dan penyimpanan server. |
| `apps/web/tests` | Regresi antarmuka, aturan bisnis, privasi, dan integrasi lokal. |

Portal admin, HR, dan peserta masih menggunakan simulasi browser. Perubahan di portal tidak boleh dianggap sebagai perubahan status di server. Sebelum dibuka ke publik, operasi admin perlu autentikasi dan otorisasi server, pemisahan akses antarorganisasi, serta penyimpanan persisten dan pembatasan permintaan. Hosting statis saja tidak menjalankan API ini.

## Tim

| Anggota | Fokus |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis, arsitektur backend, basis data, dan operasional server. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend (`apps/web`), QA, skenario uji, dan dokumentasi pengguna. |
