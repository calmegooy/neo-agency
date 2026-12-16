# Kontrak API Neo Agency

Dokumen ini mencatat endpoint HTTP yang sudah aktif di `apps/web` serta kontrak target yang disiapkan untuk layanan `apps/api` (Rust Axum).

---

## 1. Endpoint aktif saat ini (`apps/web`)

### `GET /api/health`
Memeriksa kesiapan dan izin tulis direktori penyimpanan data.

- **Respons `200 OK`:**
  ```json
  { "status": "ok", "version": "0.1.0" }
  ```
- **Respons `503 Service Unavailable`:**
  ```json
  { "status": "unavailable", "version": "0.1.0" }
  ```

### `POST /api/consultations`
Menyimpan pengajuan brief konsultasi baru secara atomik.

- **Header opsional:** `Idempotency-Key: <uuid>` (pengiriman ulang dengan kunci yang sama dalam 24 jam mengembalikan tiket yang sama).
- **Body JSON:**
  ```json
  {
    "serviceId": "SRV-CUSTOM-20",
    "serviceName": "Program kustom",
    "requesterName": "Nama PIC",
    "requesterEmail": "pic@perusahaan.example",
    "requesterPhone": "081234567890",
    "companyName": "PT Contoh",
    "subject": "Konsultasi Program Kesehatan",
    "consent": true,
    "message": "Penjelasan kebutuhan minimal 20 karakter."
  }
  ```
- **Respons `200 OK` (baru / duplikat isi / replay idempoten):**
  - `kind`: `"accepted" | "idempotent_replay"`. Penanda potensi duplikasi hanya untuk peninjauan internal.
  - `consultation`: hanya berisi `id` (`NA-YYYYMMDD-XXXXXX`).
- **Respons `400 Bad Request`:** validasi input gagal (`{ "error": "...", "fields": { ... } }`).
- **Respons `409 Conflict`:** kunci yang sama digunakan dengan isi berbeda. Buat kunci baru jika pengajuan diubah.
- **Respons `500 Internal Server Error`:** penulisan ke penyimpanan gagal (klien tidak menampilkan konfirmasi).

### `POST /api/consultations/track`

Halaman `/lacak` mengirim JSON `{"ref":"NA-20261216-ABCDEF","email":"pic@example.invalid"}` agar email tidak masuk ke URL. `GET /api/consultations` dinonaktifkan (`405`).

- **Parameter wajib:** `ref` dan `email`. Permintaan tanpa salah satu parameter ditolak dengan `400 Bad Request`.
- **Respons `200 OK`:** mengembalikan subset publik (`id`, `status`, `createdAt`, `updatedAt`, dan `statusHistory` berisi `newStatus` dan `changedAt` tanpa `changedByName`, `requesterEmail`, `requesterPhone`, `internalNote`, maupun `orgAccess`).
- **Respons `404 Not Found`:** kombinasi referensi dan email tidak cocok.

---

## 2. Endpoint target backend Rust (`apps/api` — tahap berikutnya)

| Kelompok | Endpoint | Fungsi target |
| --- | --- | --- |
| Autentikasi | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Sesi cookie `HttpOnly` + verifikasi `argon2id`. |
| Konsultasi | `GET /api/consultations`, `GET /api/consultations/:id` | Antrean terfilter, pagination kursor, dan isolasi organisasi di server. |
| Alur kerja | `PATCH /api/consultations/:id/status`, `POST /api/consultations/:id/assign` | Matriks transisi status (`409` bila tidak sah), tenggat, dan audit log aktor sesi. |
| Tindak lanjut & ringkasan | CRUD tindak lanjut, `POST /api/consultations/:id/summary` | Pemisahan visibilitas `INTERNAL`/`SHARED` dan penerbitan ringkasan berversi. |
| Pelacakan bertoken | `GET /api/track/:token` | Pelacakan publik bertoken acak dengan pembatasan laju permintaan. |
