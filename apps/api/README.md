# Neo Agency API (`apps/api`)

Direktori ini disiapkan untuk layanan backend utama Neo Agency berbasis **Rust** (**Axum + SQLx + Tokio + Argon2id**) dan **PostgreSQL 16**.

## Status saat ini

Implementasi layanan Rust dimulai pada tahap pembangunan basis data dan autentikasi server berikutnya. Saat ini seluruh halaman web dan API interim (`POST /api/consultations`, `GET /api/consultations?ref&email`, dan `GET /api/health`) berjalan dari `apps/web`.

## Cakupan yang direncanakan

- **Basis data & migrasi:** skema PostgreSQL 16 (`organizations`, `users`, `services`, `consultations`, `status_history`, `assignments`, `follow_ups`, `shared_summaries`, `audit_logs`, `sessions`) melalui `sqlx migrate`.
- **Autentikasi & isolasi tenant:** hash sandi `argon2id`, cookie sesi `HttpOnly`/`Secure`/`SameSite=Lax`, pemeriksaan peran (`ADMIN`, `HR_PIC`, `EMPLOYEE`), serta isolasi data berbasis `organizationId`.
- **Operasional alur inti:** matriks transisi status, penugasan + tenggat tindak lanjut, pemisahan visibilitas `INTERNAL` vs `SHARED`, ringkasan keputusan berversi, dan pelacakan publik bertoken acak.

Lihat [arsitektur sistem](../../docs/architecture.md) dan [kontrak API](../../docs/api-contract.md) untuk rincian desain antarmuka layanan.
