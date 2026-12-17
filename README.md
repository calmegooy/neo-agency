<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/assets/neo-logo-white.png">
    <img src="public/assets/neo-logo-black.png" alt="Logo Neo Agency" width="160">
  </picture>
</p>

# Neo Agency

**B2B2E Consultation & Advisory Workspace untuk tim konsultan/agensi dan HR perusahaan dalam merancang program asuransi kesehatan karyawan.**

![Status: siap cPanel](https://img.shields.io/badge/status-terverifikasi%20%26%20siap%20cPanel-168362)
![React 19](https://img.shields.io/badge/React-19.1-149eca)
![Vite 7](https://img.shields.io/badge/Vite-7.1-646cff)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178c6)
![PHP 8.2+](https://img.shields.io/badge/PHP-8.2%2B-777bb4)
![Database](https://img.shields.io/badge/Database-MySQL%2FMariaDB%20%26%20SQLite-4479a1)
![Tests](https://img.shields.io/badge/Tests-41%2F41%20Passing-2f855a)

Neo Agency adalah aplikasi operasional berbasis web untuk mengelola seluruh siklus konsultasi program asuransi kesehatan kumpulan secara terstruktur, aman, dan dapat ditelusuri. Melalui model **Business-to-Business-to-Employee (B2B2E)**, HR/PIC perusahaan atau pengunjung publik menyampaikan kebutuhan program manfaat, tim admin/konsultan meninjau dan menindaklanjuti dalam satu antrean kerja terukur, HR memantau progres 5 tahap serta ringkasan keputusan bersama (termasuk manajemen direktori perusahaan), dan karyawan peserta membaca panduan program resmi serta mengajukan pertanyaan privat tanpa data medis maupun NIK.

**Daftar isi**

- [Ringkasan produk dan nilai utama](#ringkasan-produk-dan-nilai-utama)
- [Peran pengguna dan alur B2B2E](#peran-pengguna-dan-alur-b2b2e)
- [Arsitektur sistem (React + Vite + PHP + MySQL/MariaDB)](#arsitektur-sistem-react--vite--php--mysqlmariadb)
- [Status modul dan endpoint](#status-modul-dan-endpoint)
- [Keamanan, privasi, dan batas ruang lingkup](#keamanan-privasi-dan-batas-ruang-lingkup)
- [Struktur repositori](#struktur-repositori)
- [Menjalankan secara lokal dan paket hosting cPanel](#menjalankan-secara-lokal-dan-paket-hosting-cpanel)
- [Pengujian dan operasional](#pengujian-dan-operasional)
- [Peta jalan pengembangan](#peta-jalan-pengembangan)
- [Tim pengembang](#tim-pengembang)

---

## Ringkasan produk dan nilai utama

Formulir kontak umum dan profil perusahaan statis belum cukup untuk operasional konsultasi manfaat korporat. Neo Agency berfokus pada **kejelasan proses, isolasi multi-tenant, dan efisiensi kolaborasi HR–konsultan** melalui fitur-fitur utama berikut:

1. **Brief kebutuhan terstruktur & Corporate Scheme Fit Advisor:** mengumpulkan skala perusahaan, target waktu, tanggungan, dan topik manfaat (rawat inap, rawat jalan, perawatan gigi, persalinan, kacamata) lengkap dengan rekomendasi real-time antara skema `PRUCorporate Medical` (mulai 5 karyawan) vs `PRUWorks Medical` (mulai 20 karyawan) serta *Checklist Persiapan Pertemuan Awal HR*.
2. **Antrean kerja konsultan, Radar SLA < 24 jam, & hasil bisnis WON/LOST:** setiap pengajuan memiliki konsultan PIC (dengan rekomendasi beban kerja terendah), status terkendali, peringatan melewati SLA tinjauan > 24 jam / stagnan > 3 hari, metrik konversi keputusan bisnis (`WON` / `LOST`), serta grafik tren bulanan WIB dan ekspor rekap CSV agregat.
3. **Deteksi duplikasi & pemisahan tegas catatan internal vs dibagikan:** pengajuan identik dalam 24 jam ditolak (`409`), sedangkan pengajuan serupa ditandai untuk peninjauan duplikasi. Analisis internal konsultan terpisah ketat dari ringkasan maupun catatan bertanda `shared` yang boleh dibaca HR.
4. **Ruang HR perusahaan & pembagian akses berjejak audit:** HR dapat mengajukan konsultasi langsung dari dalam portal (otomatis terikat ke organisasinya), memantau 5 tahapan progres, menyalin ringkasan rapat manajemen, serta memeriksa direktori akun perusahaannya hanya setelah organisasi terverifikasi.
5. **Knowledge Flywheel & CMS operasional:** karyawan peserta dapat mengakses panduan program organisasi masing-masing dan mengirim pertanyaan terstruktur yang dapat diubah admin menjadi draf FAQ publik (`Jadikan draf FAQ`) tanpa membocorkan identitas penanya, lengkap dengan `Log audit`, `Katalog layanan`, serta CMS halaman dan aset website.

---

## Peran pengguna dan alur B2B2E

| Peran | Ruang lingkup akses |
| --- | --- |
| **Pengunjung publik** | Membaca profil layanan, produk individu & kumpulan, panduan cepat skema perusahaan, FAQ, perjalanan Neo Agency, mengirim pengajuan konsultasi awal (`/konsultasi`) tanpa akun, serta melacak progres (`/lacak`) menggunakan nomor referensi & kode rahasia. |
| **HR / PIC perusahaan** | Masuk melalui `/portal`, mengajukan konsultasi baru langsung dari dalam portal (`brief_create`), memantau progres 5 tahap & konsultan pendamping, membaca ringkasan serta catatan berstatus `dibagikan`, melihat panduan program & direktori akun organisasinya sendiri (`org_members`). |
| **Konsultan internal** | Masuk melalui `/portal`, melihat dan memperbarui kasus yang ditugaskan kepadanya (`workspace_update`), memilih visibilitas tindak lanjut (`internal` vs `shared`) atau penutupan final (`closed`), serta memantau prioritas SLA. |
| **Admin operasional & CMS** | Masuk melalui `/admin` (dilindungi Cloudflare Turnstile & sesi server), mengelola seluruh antrean konsultasi, penugasan PIC, hasil bisnis `WON`/`LOST`, verifikasi organisasi (`org_code`, kontak PIC, skala karyawan), berbagi/cabut akses HR, verifikasi duplikat, akun pengguna, program kesehatan & FAQ, jawaban pertanyaan peserta, katalog layanan, laporan CSV, `Log audit`, serta seluruh konten CMS website. |
| **Karyawan peserta** | Masuk melalui `/portal`, membaca ringkasan manfaat & panduan program khusus organisasinya, serta mengajukan pertanyaan privat tanpa mengekspos data konsultasi perusahaan maupun laporan admin. |

```mermaid
flowchart LR
    HR["Pengunjung / HR mengirim brief kebutuhan"] --> Save["API PHP memvalidasi, cek duplikat 24j,\ndan menerbitkan referensi + kode rahasia"]
    Save --> Assign["Admin meninjau SLA, verifikasi organisasi,\ndan menugaskan Konsultan PIC"]
    Assign --> FollowUp["Konsultan mencatat tindak lanjut\n(internal vs dibagikan ke HR)"]
    FollowUp --> Summary["Penerbitan ringkasan bersama,\npencatatan WON/LOST, & Log Audit"]
    Summary --> Portal["HR memantau 5 tahap progres;\nPeserta membaca panduan & bertanya privat"]
```

---

## Arsitektur sistem (React + Vite + PHP + MySQL/MariaDB)

Neo Agency dibangun dengan **frontend SPA React/TypeScript (Vite)** dan **backend API PHP terpadu** yang berjalan seragam pada **SQLite (pengembangan lokal/uji integrasi)** maupun **MySQL/MariaDB (hosting cPanel Medium Cloud)** melalui PDO prepared statements dan migrasi skema otomatis yang aman.

- **Frontend (`src/`):** **React 19.1**, **React Router 7**, **TypeScript 5.9**, dan **Vite 7.1** dengan CSS terstruktur bertema Neo Agency (charcoal, ivory hangat, white, antique gold, emerald) serta lazy-loading untuk area `/admin`.
- **Backend API (`api/`):** 4 modul PHP 8.2+ terstruktur:
  - `api/index.php` — inti autentikasi admin, Turnstile, sesi PHP strict, CSRF, upload gambar tervalidasi, `activity_logs`, CMS konten, formulir kontak publik, dan dispatcher aksi.
  - `api/workspace.php` — skema operasional B2B2E, migrasi kolom aman `workspace_ensure_columns()`, pengajuan/pelacakan, RBAC & isolasi organisasi, antrean konsultasi, penugasan, berbagi akses HR teraudit, deteksi duplikat, hasil `WON`/`LOST`, seeder instalasi kosong `workspace_seed_demo`, dan `workspace_audit`.
  - `api/resources.php` — pengelolaan program kesehatan per organisasi/audiens (`draft`/`published`/`archived`) & FAQ publik.
  - `api/questions.php` — ruang tanya manfaat terisolasi organisasi antara karyawan peserta dan admin.
- **Konfigurasi produksi cPanel (`hosting/` + `scripts/cpanel.py`):** memisahkan berkas statis publik (`public_html/`) dan file sensitif PHP/konfigurasi (`neo-private/` di luar web root) lengkap dengan `.htaccess` SPA fallback, proteksi folder upload, dan penyesuaian header HTTPS proxy.

```mermaid
flowchart TB
    Client["Browser (Desktop, Tablet, & Mobile)"] --> Web["src/ — React 19 + TypeScript + Vite 7"]
    Web --> EntryAPI["public_html/api/index.php (cPanel Proxy)\natau scripts/router.php (Lokal)"]
    EntryAPI --> CorePHP["neo-private/api/\nindex.php · workspace.php · resources.php · questions.php"]
    CorePHP --> SQLite[("SQLite (Lokal & CI Tests)\napi/storage/neo-agency.sqlite")]
    CorePHP --> MySQL[("MySQL 8 / MariaDB (cPanel Produksi)\norganizations, members, consultations,\nhistory, shares, reviews, resources, activity_logs, CMS")]
```

---

## Status modul dan endpoint

| Modul / Rute | Status implementasi | Keterangan |
| --- | --- | --- |
| `/`, `/visi-misi`, `/produk-individu`, `/produk-kumpulan`, `/karier-nbo`, `/perjalanan/:slug`, `/kontak` | **Aktif & terverifikasi** | Halaman publik penuh yang dikelola dari CMS (`page_sections`, `products`, `recognition`, `journeys`, `faq`), dilengkapi panduan cepat skema korporat dan formulir kontak publik dengan batasan privasi mitra. |
| `/konsultasi`, `/lacak` | **Aktif & terverifikasi** | Wizard konsultasi 3 langkah dengan Corporate Scheme Fit Advisor, preset cepat, kesiapan brief, tanda terima `NA-YYYYMMDD-...` + kode rahasia HMAC, serta pelacakan progres 5 tahap melalui `POST`. |
| `/portal` | **Aktif & terverifikasi** | Portal masuk 3 peran (`Konsultan`, `HR/PIC Perusahaan`, `Karyawan Peserta`) dengan metrik KPI, pengajuan in-portal HR, direktori `Akun perusahaan` terisolasi HR, panduan program, dan pertanyaan privat peserta. |
| `/admin` | **Aktif & terverifikasi** | Pusat operasional B2B2E (Ringkasan & grafik tren bezier WIB, Antrean konsultasi + Radar SLA & WON/LOST, Verifikasi duplikasi, Organisasi, Kelola akun, Program & FAQ, Pertanyaan peserta, Katalog layanan, Laporan CSV, Log audit) serta CMS halaman & media. |
| `/api/index.php?action=brief_create\|brief_track` | **Aktif & terverifikasi** | Idempotensi permintaan, penolakan duplikat identik 24 jam (`409`), penandaan `possible` duplikat, rate-limiting IP & email, dan verifikasi hash token. |
| `/api/index.php?action=workspace_*\|resource_*\|benefit_*` | **Aktif & terverifikasi** | Sesi strict `HttpOnly`, CSRF token, optimistic locking `version`, penguncian status final `closed`, pemisahan catatan `internal` vs `shared`, audit persetujuan/pencabutan berbagi HR, serta `workspace_audit`. |

---

## Keamanan, privasi, dan batas ruang lingkup

- **Batas layanan domain:** Neo Agency memfasilitasi konsultasi, pemetaan kebutuhan perusahaan, perbandingan manfaat, dan penyampaian informasi program resmi (dengan tautan dokumen RIPLAY). Penerbitan polis, underwriting, perhitungan/penagihan premi Rupiah, pembayaran, serta keputusan klaim berada di luar aplikasi.
- **Minimalisasi & isolasi data:** aplikasi hanya memproses parameter kebutuhan korporat (tanpa pengumpulan NIK atau rekam medis). Karyawan peserta hanya melihat manfaat & program organisasinya; HR hanya melihat pengajuan organisasinya sendiri atau pengajuan publik yang disetujui secara eksplisit pada organisasi terverifikasi (`consultation_shares`), serta tidak pernah menerima catatan internal konsultan, penandaan duplikat, atau tabel akun lintas organisasi.
- **Autentikasi, lockout, & integritas data:** kata sandi di-hash dengan `password_hash`, akun nonaktif / organisasi `suspended` langsung ditolak masuk dan sesinya dicabut pada permintaan berikutnya, 5 kali gagal login memicu penguncian 15 menit, seluruh mutasi divalidasi dengan CSRF token dan `version` optimistic locking, `/admin` memakai Cloudflare Turnstile, serta seluruh aksi operasional & CMS tercatat di `activity_logs`.

---

## Struktur repositori

```text
Neo_Agency/
├── README.md
├── package.json
├── vite.config.ts
├── api/
│   ├── index.php                API inti CMS, login admin, Turnstile, kontak, upload, audit
│   ├── workspace.php            API B2B2E (organisasi, akun, konsultasi, SLA, audit, seeder)
│   ├── resources.php            API program kesehatan per organisasi & FAQ publik
│   ├── questions.php            API tanya manfaat peserta ↔ admin
│   ├── composer.json            Dependensi PHPMailer (reset kata sandi opsional)
│   └── storage/.htaccess        Proteksi direktori sesi dan basis data SQLite
├── hosting/
│   ├── index.php                Entrypoint publik API cPanel (memuat ../neo-private/api)
│   ├── config.example.php       Templat konfigurasi privat DSN MySQL/MariaDB & Turnstile
│   └── .htaccess                Routing SPA + header keamanan Apache/cPanel
├── public/assets/               Logo Neo Agency (hitam & putih) dan aset gambar terkurasi
├── scripts/
│   ├── dev.mjs                  Runner pengembangan serentak Vite + PHP server
│   ├── router.php               Router PHP CLI lokal dengan header statis/SPA
│   ├── setup-admin.php/.ps1     Utilitas pengaturan kredensial admin awal
│   └── cpanel.py                Pemaket arsip produksi terverifikasi ke neoagency-cpanel.zip
├── src/
│   ├── App.tsx                  Router utama publik, /portal, dan lazy /admin
│   ├── admin/                   Antarmuka CMS & operasional AdminApp
│   ├── components/ & pages/     Komponen tata letak dan halaman profil/produk Neo Agency
│   ├── consultation/            Wizard konsultasi publik, Scheme Fit Advisor, & pelacakan
│   └── workspace/               Komponen portal B2B2E (Dashboard, Insights, OperationalPanels, Management, Review, Resources, Questions)
└── tests/                       8 berkas uji regresi unit, privasi, kontrak API, & integrasi SQLite (41 skenario)
```

---

## Menjalankan secara lokal dan paket hosting cPanel

### Menjalankan secara lokal

Gunakan **Node.js 22/24 LTS**, **npm**, dan **PHP 8.2+** (dengan ekstensi `pdo_sqlite`, `mbstring`, `curl`, `openssl`, `fileinfo`, `gd`):

```bash
git clone -b Main-FIX https://github.com/calmegooy/neo-agency.git
cd neo-agency
npm ci
php scripts/setup-admin.php
npm run dev
```

Buka [http://127.0.0.1:5194](http://127.0.0.1:5194) (Vite otomatis meneruskan panggilan `/api` ke server PHP di `http://127.0.0.1:8194` dengan `NEO_AGENCY_TURNSTILE_TEST=1` pada mode lokal).

### Membangun paket produksi cPanel (PHP + MySQL/MariaDB)

```bash
npm run build
python scripts/cpanel.py
```

Perintah tersebut menghasilkan arsip `neoagency-cpanel.zip` (berisi folder bersaudara `public_html/` dan `neo-private/`) yang diekstrak langsung di direktori **Home cPanel** (bukan di dalam `public_html`), lalu salin `neo-private/api/config.example.php` menjadi `neo-private/api/config.local.php` dan isi DSN MySQL/MariaDB serta kunci Turnstile domain produksi.

---

## Pengujian dan operasional

Seluruh pemeriksaan dapat dijalankan dari akar repositori:

| Perintah | Kegunaan & cakupan verifikasi |
| --- | --- |
| `php -l api/*.php hosting/*.php` | Memeriksa sintaks seluruh skrip PHP backend dan bootstrap hosting. |
| `NEO_INTEGRATION=1 npm test` | Menjalankan seluruh **41 pengujian** (`tests/*.test.mjs`): kontrak API, privasi mitra, alur konsultasi, SSR peran portal, serta integrasi penuh pada SQLite sementara (`verify`, `share`, `review`, duplikat 24j, optimistic lock, status `closed`, `org_members`, `workspace_audit`, `workspace_seed_demo`). |
| `npm run build` | Pemeriksaan tipe penuh (`tsc -b`) dan kompilasi bundle produksi (`vite build`). |
| `python scripts/cpanel.py` | Mengemas aset distribusi & PHP menjadi `neoagency-cpanel.zip` sekaligus memvalidasi daftar berkas, ukuran non-nol, serta ketiadaan kebocoran file lokal/rahasia. |

---

## Peta jalan pengembangan

1. **Fondasi website publik, CMS, & privasi (selesai):** pemisahan penuh konfigurasi/aset Neo Agency, CMS konten & galeri penghargaan/perjalanan, serta formulir kontak publik dengan rate-limit.
2. **Portal B2B2E 4 peran & backend PHP multi-database (selesai):** skema kompatibel SQLite & MySQL/MariaDB (`workspace_ensure_columns`), autentikasi sesi strict, isolasi multi-tenant, serta pengendalian SLA dan duplikasi.
3. **Panel operasional lengkap & efisiensi korporat (selesai):** penambahan panel `Katalog layanan`, `Log audit`, `Akun perusahaan` HR, pengajuan langsung in-portal HR, profil `org_code`/`contact_name`/`employee_estimate`, grafik tren bezier WIB, konversi `WON`/`LOST`, Scheme Fit Advisor, Knowledge Flywheel, dan perombakan tampilan lintas halaman.
4. **Deploy cPanel & UAT produksi (tahap berjalan):** unggah `neoagency-cpanel.zip` ke paket cPanel Medium Cloud (`neoagency.skom.id`), konfigurasi `config.local.php` + MySQL/MariaDB + Turnstile domain live, lalu verifikasi end-to-end dan User Acceptance Test (UAT).

---

## Tim pengembang

| Anggota | Fokus |
| --- | --- |
| [Yoga Adiyatma](https://github.com/calmegooy) | Project Manager, Scrum Master, analis sistem, arsitektur backend PHP, basis data MySQL/SQLite, dan operasional server/cPanel. |
| [Ratih Intan Dwyatmasari](https://github.com/ratihintandwy) | UI/UX, integrasi frontend React/TypeScript, QA, pengujian skenario, dan dokumentasi pengguna. |
