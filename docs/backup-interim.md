# Cadangan Interim Data Konsultasi (JSON)

Panduan ini menjelaskan prosedur cadangan dan pemulihan berkas sementara `consultations.json` sebelum migrasi penuh ke PostgreSQL.

## Lokasi Penyimpanan

- Sumber data aktif: `apps/web/data/consultations.json` (atau `$env:NEO_DATA_DIR/consultations.json` bila diatur).
- Direktori cadangan: `backups/consultations-YYYY-MM-DD.json` pada akar repositori (diabaikan oleh Git).
- Retensi otomatis: skrip menyimpan maksimal **7 berkas cadangan terbaru** dan menghapus berkas yang lebih lama.

## Menjalankan Cadangan Harian

Dari folder `apps/web`:

```powershell
npm run backup:interim
```

Untuk menentukan tanggal secara eksplisit (misal saat simulasi/rotasi):

```powershell
npm run backup:interim -- --date 2026-12-06
```

## Memulihkan Data dari Cadangan

1. Hentikan proses aplikasi terlebih dahulu agar tidak terjadi penulisan bersamaan.
2. Jalankan perintah pemulihan dari folder `apps/web`:

```powershell
npm run restore:interim -- ..\..\backups\consultations-2026-12-06.json
```

3. Skrip memvalidasi isi array JSON lalu menulis secara atomik lewat berkas sementara sebelum mengganti `consultations.json`.
4. Jalankan kembali aplikasi dan periksa `/api/health` serta pencocokan jumlah data.
