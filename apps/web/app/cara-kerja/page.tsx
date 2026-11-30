import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import "./cara-kerja.css";

export const metadata: Metadata = {
  title: "Cara Kerja & Metodologi Konsultasi | Neo Agency",
  description:
    "Pelajari alur konsultasi asuransi kesehatan karyawan terstruktur di Neo Agency: pemetaan profil risiko, perbandingan opsi program, hingga implementasi kepesertaan dan sosialisasi tim.",
};

const steps = [
  {
    number: "01",
    title: "Pengajuan Kebutuhan & Pemetaan Tim",
    text: "HR atau PIC menyampaikan gambaran organisasi, jumlah peserta, dan prioritas manfaat. Permintaan dicatat dengan nomor referensi unik untuk pelacakan mandiri.",
  },
  {
    number: "02",
    title: "Analisis Komparasi Opsi Program",
    text: "Konsultan menyusun telaah komparasi antara Sistem Paket Korporat dan Sistem Kustom Terintegrasi, simulasi limit kamar, serta proyeksi efisiensi anggaran premi.",
  },
  {
    number: "03",
    title: "Penyelarasan Manajemen & Finalisasi Polis",
    text: "Mendampingi HR mempresentasikan rekomendasi objektif kepada pimpinan dan memfasilitasi pengesahan polis resmi bersama pihak penyedia asuransi.",
  },
  {
    number: "04",
    title: "Aktivasi Kepesertaan & Sosialisasi Karyawan",
    text: "Pendaftaran data peserta, aktivasi e-card fasilitas penjaminan cashless RS rekanan, serta sosialisasi buku panduan manfaat agar seluruh tim memahami haknya.",
  },
] as const;

const preparationItems = [
  {
    number: "01",
    title: "Komposisi & Demografi Peserta",
    text: "Perkiraan jumlah karyawan aktif, rentang usia, dan rencana perluasan perlindungan ke pasangan serta anak sah (skema 1+3).",
  },
  {
    number: "02",
    title: "Prioritas Manfaat Medis",
    text: "Kebutuhan utama organisasi—apakah fokus pada rawat inap dan ICU, atau perlu penambahan rawat jalan, gigi, persalinan, dan kacamata.",
  },
  {
    number: "03",
    title: "Evaluasi Program Eksisting",
    text: "Catatan kendala pelayanan atau utilisasi klaim asuransi sebelumnya (bila ada) sebagai bahan perbaikan efisiensi premi.",
  },
  {
    number: "04",
    title: "Penentu Keputusan & Jadwal",
    text: "Pihak manajemen yang akan mengesahkan program serta target waktu implementasi atau jadwal pembaharuan polis (renewal).",
  },
] as const;

const discussionQuestions = [
  {
    number: "01",
    badge: "Komposisi Peserta",
    question: "Siapa yang akan dilindungi?",
    detail:
      "Menentukan hierarki perlindungan karyawan dan apakah skema dibuka untuk pasangan dan anak sah (skema keluarga 1+3).",
  },
  {
    number: "02",
    badge: "Struktur Plafon Manfaat",
    question: "Sejauh mana batas cakupannya?",
    detail:
      "Menimbang pilihan antara batasan tabel plafon (Inner Limit) atau perlindungan komprehensif sesuai tagihan kuitansi rumah sakit (As Charge).",
  },
  {
    number: "03",
    badge: "Akses & Kemudahan Tim",
    question: "Bagaimana kemudahan penggunaannya?",
    detail:
      "Memastikan sistem klaim mengutamakan fasilitas Cashless di ribuan RS rekanan agar karyawan tidak terbebani dana talangan di muka.",
  },
] as const;

const corporateSchemes = [
  {
    badge: "Mulai 5 Karyawan · Proses Cepat",
    name: "Sistem Paket Korporat",
    minimum: "Pilihan efisien untuk badan usaha berkembang dan UKM",
    description:
      "Solusi perlindungan kesehatan terpadu dengan paket pre-packaged yang efisien dan proses administrasi awal yang ringkas tanpa pemeriksaan medis rumit.",
    features: [
      "Perlindungan rawat inap dan pembedahan dengan opsi tambahan rawat jalan dan santunan harian.",
      "Proteksi jiwa kumpulan dan santunan risiko kecelakaan kerja untuk kelengkapan ketenagakerjaan.",
      "Kemudahan administrasi dengan proses penerbitan Guaranteed Issue Offer (GIO).",
      "Fasilitas berobat cashless di jaringan rumah sakit dan klinik rekanan nasional.",
    ],
  },
  {
    badge: "Mulai 20 Karyawan · Fleksibilitas Penuh",
    name: "Sistem Kustom Terintegrasi",
    minimum: "Skema komprehensif untuk perusahaan menengah hingga korporasi besar",
    description:
      "Perlindungan menyeluruh yang dapat dikonfigurasikan sesuai hierarki jabatan, profil risiko industri, serta strategi retensi talenta perusahaan.",
    features: [
      "Penjenjangan kelas manfaat dan limit tahunan berdasarkan level jabatan (Direksi, Manajer, Staf).",
      "Pilihan penggantian biaya medis secara Inner Limit atau As Charge (sesuai tagihan).",
      "Perluasan modul untuk persalinan, gigi, kacamata, medical check-up, hingga keluarga (1+3).",
      "Laporan utilisasi klaim triwulanan untuk evaluasi renewal premi yang lebih terukur.",
    ],
  },
] as const;

const serviceCommitments = [
  {
    number: "01",
    title: "Kerahasiaan & Kepatuhan Privasi (UU PDP)",
    text: "Seluruh data demografi karyawan dan informasi finansial perusahaan dijaga ketat kerahasiaannya untuk analisis kebutuhan semata.",
  },
  {
    number: "02",
    title: "Telaah Objektif & Bebas Konflik",
    text: "Rekomendasi disusun murni berdasarkan kesesuaian profil kebutuhan dan kemampuan anggaran organisasi Anda, tanpa bias produk.",
  },
  {
    number: "03",
    title: "Pendampingan Sepanjang Siklus Program",
    text: "Hadir mendampingi HR di sepanjang tahun kepesertaan: mulai dari pendaftaran awal, rekonsiliasi bulanan, hingga evaluasi rasio klaim tahunan.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <PublicPageShell className="neo-how-shell">
      <div className="how-page">
        {/* 1. Hero Section */}
        <section className="how-page-hero" aria-labelledby="how-hero-title">
          <img
            src="/neo-office-meeting-v2.webp"
            alt="Diskusi perencanaan program kesehatan korporat di ruang kerja"
            width="1600"
            height="900"
          />
          <div className="how-page-hero-content">
            <p className="how-page-label">METODOLOGI &amp; CARA KERJA</p>
            <h1 id="how-hero-title">Alur konsultasi terstruktur dari telaah awal hingga implementasi program.</h1>
            <p>
              Membantu manajemen dan HR menavigasi perancangan asuransi kesehatan karyawan secara terukur,
              transparan, dan bebas dari kerumitan teknis.
            </p>
            <div className="how-page-actions">
              <Link href="/kontak" className="how-page-button how-page-button-light">
                Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/layanan" className="how-page-button how-page-button-ghost">
                Lihat topik layanan <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Intro Section */}
        <section className="how-page-intro" aria-labelledby="how-intro-title">
          <div>
            <p className="how-page-label">ALUR KONSULTASI B2B2E</p>
            <h2 id="how-intro-title">Proses bertahap yang mendampingi perusahaan di setiap fase.</h2>
          </div>
          <div className="how-page-intro-copy">
            <p>
              Merancang program kesehatan kumpulan korporat menuntut keseimbangan antara kepastian efisiensi
              anggaran perusahaan dan ketenangan perlindungan medis bagi karyawan. Di Neo Agency, setiap
              pendampingan dimulai dari kondisi riil organisasi—mulai dari jumlah peserta, demografi tim,
              hingga prioritas manfaat yang paling mendesak.
            </p>
            <p>
              Kami memandu tim HR menyusun parameter kebutuhan, menganalisis matriks perbandingan program,
              mendampingi presentasi pengesahan pimpinan, hingga menyiapkan materi sosialisasi yang mudah
              dicerna karyawan.
            </p>
            <p>
              Dengan alur kerja yang teratur, manajemen dapat mengambil keputusan strategis secara percaya
              diri tanpa harus dipusingkan oleh jargon asuransi yang rumit.
            </p>
            <Link href="/kontak" className="how-page-text-link">
              Ajukan konsultasi perusahaan <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 3. Empat Tahap Alur Konsultasi */}
        <section className="how-page-steps" aria-labelledby="how-steps-title">
          <div className="how-page-section-heading">
            <div>
              <p className="how-page-label">TAHAPAN KONSULTASI</p>
              <h2 id="how-steps-title">Empat langkah terpadu dari pengajuan hingga sosialisasi.</h2>
            </div>
            <p>
              Alur pendampingan profesional yang memastikan setiap keputusan perlindungan didukung oleh data
              dan kebutuhan nyata organisasi.
            </p>
          </div>
          <div className="how-page-steps-list">
            {steps.map((step) => (
              <div key={step.number} className="how-page-step-row">
                <span className="how-page-step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Persiapan Pembahasan (Split Image + List) */}
        <section className="how-page-prepare" aria-labelledby="how-prepare-title">
          <div className="how-page-prepare-image">
            <img
              src="/neo-team-discussion-v1.png"
              alt="Tim konsultan berdiskusi bersama perwakilan perusahaan di ruang pertemuan"
              width="1672"
              height="941"
              loading="lazy"
            />
          </div>
          <div className="how-page-prepare-copy">
            <p className="how-page-label">PERSIAPAN PEMBAHASAN</p>
            <h2 id="how-prepare-title">Informasi dasar yang memudahkan diskusi awal.</h2>
            <p className="how-page-prepare-lead">
              Anda tidak perlu menyiapkan berkas formal yang rumit sekaligus. Poin-poin dasar berikut sudah
              cukup untuk memulai telaah bersama konsultan kami:
            </p>
            <ol className="how-page-prepare-list">
              {preparationItems.map((item) => (
                <li key={item.number}>
                  <span>{item.number}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Tiga Pertanyaan Kunci */}
        <section className="how-page-questions" aria-labelledby="how-questions-title">
          <div className="how-page-section-heading">
            <div>
              <p className="how-page-label">FOKUS DISKUSI</p>
              <h2 id="how-questions-title">Tiga pertanyaan kunci untuk memperjelas arah kebijakan.</h2>
            </div>
            <p>
              Pertanyaan ini membantu manajemen dan HR menyelaraskan ekspektasi sebelum meninjau opsi produk
              asuransi secara spesifik.
            </p>
          </div>
          <div className="how-page-questions-grid">
            {discussionQuestions.map((item) => (
              <article key={item.number} className="how-page-question-card">
                <span className="how-page-question-number">{item.number} / 03</span>
                <h3>{item.question}</h3>
                <strong className="how-page-question-label">{item.badge}</strong>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 6. Pilihan Pendekatan Program (Paket vs Kustom) */}
        <section className="how-page-schemes" aria-labelledby="how-schemes-title">
          <div className="how-page-section-heading">
            <div>
              <p className="how-page-label">PENDEKATAN PROGRAM</p>
              <h2 id="how-schemes-title">Dua jalur solusi yang menyesuaikan skala korporasi.</h2>
            </div>
            <p>
              Mengacu pada katalog solusi di Layanan, kami membantu menimbang pendekatan yang paling tepat
              untuk kapasitas organisasi Anda:
            </p>
          </div>

          <div className="how-schemes-grid">
            {corporateSchemes.map((scheme) => (
              <div key={scheme.name} className="how-scheme-card">
                <span className="how-scheme-badge">{scheme.badge}</span>
                <h3>{scheme.name}</h3>
                <p className="how-scheme-min">{scheme.minimum}</p>
                <p>{scheme.description}</p>
                <ul className="how-scheme-benefits">
                  {scheme.features.map((feat) => (
                    <li key={feat}>
                      <Check size={16} aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Komitmen Layanan & Kerahasiaan */}
        <section className="how-page-commitments" aria-labelledby="how-commitments-title">
          <div className="how-page-section-heading">
            <div>
              <p className="how-page-label">KOMITMEN PENDAMPINGAN</p>
              <h2 id="how-commitments-title">Integritas dan transparansi di setiap interaksi.</h2>
            </div>
            <p>
              Setiap proses konsultasi bersama Neo Agency dijalankan dengan kepatuhan regulasi dan komitmen
              bebas konflik kepentingan.
            </p>
          </div>

          <div className="how-commitments-grid">
            {serviceCommitments.map((item) => (
              <article key={item.number} className="how-commitment-card">
                <span className="how-commitment-number">{item.number} / 03</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 8. Bottom CTA */}
        <section className="how-page-cta" aria-labelledby="how-cta-title">
          <img src="/neo-office-closing-v2.webp" alt="" loading="lazy" />
          <div className="how-page-cta-content">
            <p className="how-page-label">SIAP MEMULAI?</p>
            <h2 id="how-cta-title">Bicarakan kebutuhan perlindungan tim Anda.</h2>
            <p>
              Mulai dari pertanyaan awal hingga perbandingan opsi program, konsultan kami siap mendampingi
              organisasi Anda.
            </p>
            <Link href="/kontak" className="how-page-button how-page-button-dark">
              Buka formulir konsultasi <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
