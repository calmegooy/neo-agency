import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import "./cara-kerja.css";

export const metadata: Metadata = {
  title: "Cara mengajukan dan melacak konsultasi | Neo Agency",
  description:
    "Panduan untuk HR: susun ringkasan kebutuhan perusahaan, kirim permintaan konsultasi, dan cek status dengan nomor referensi dan email.",
};

const steps = [
  {
    number: "01",
    title: "Pilih topik",
    text: "Pilih manfaat yang ingin dibahas. Tambahkan perkiraan jumlah peserta dan pertanyaan utama HR.",
  },
  {
    number: "02",
    title: "Periksa isi formulir",
    text: "Ubah ringkasan kebutuhan sebelum mengirim formulir. Pastikan semua informasi, termasuk kontak HR, bersifat fiktif.",
  },
  {
    number: "03",
    title: "Simpan nomor referensi",
    text: "Setelah server menyimpan permintaan, nomor referensi muncul di layar. Catat nomor itu beserta email yang Anda masukkan.",
  },
  {
    number: "04",
    title: "Cek status",
    text: "Buka halaman pelacakan. Masukkan nomor referensi dan email yang sama dengan yang Anda gunakan di formulir.",
  },
] as const;

const preparationItems = [
  {
    number: "01",
    title: "Perkiraan peserta",
    text: "Gunakan jumlah karyawan secara keseluruhan. Jangan sertakan daftar nama, nomor identitas, atau riwayat kesehatan.",
  },
  {
    number: "02",
    title: "Prioritas manfaat",
    text: "Misalnya, perusahaan ingin mempertahankan rawat inap dan mempertimbangkan tambahan rawat jalan.",
  },
  {
    number: "03",
    title: "Batas anggaran",
    text: "Jika belum ada angka, sebutkan hal yang ingin dibandingkan, misalnya biaya dengan dan tanpa manfaat tambahan.",
  },
  {
    number: "04",
    title: "Pertanyaan untuk konsultan",
    text: "Tulis satu pertanyaan yang paling mendesak agar konsultan tahu bagian mana yang perlu dibahas lebih dulu.",
  },
] as const;

const discussionQuestions = [
  {
    number: "01",
    badge: "Kepesertaan",
    question: "Bisakah keluarga ikut?",
    detail:
      "Tanyakan syarat untuk pasangan dan anak serta apakah batas manfaat berlaku per orang atau per keluarga.",
  },
  {
    number: "02",
    badge: "Batas biaya",
    question: "Berapa biaya yang diganti?",
    detail:
      "Periksa apakah ada batas per kunjungan selain batas tahunan dan siapa yang menanggung selisihnya.",
  },
  {
    number: "03",
    badge: "Cara berobat",
    question: "Kapan perlu membayar dulu?",
    detail:
      "Tanyakan cara memeriksa fasilitas kesehatan rekanan dan dokumen yang diperlukan untuk meminta penggantian biaya.",
  },
] as const;

const benefitExamples = [
  {
    badge: "Manfaat dasar",
    name: "Rawat inap",
    focus: "Batas biaya selama perawatan",
    description:
      "Gunakan biaya kamar sebagai titik awal untuk membandingkan ketentuan rawat inap.",
    features: [
      "Berapa batas biaya kamar per hari?",
      "Apakah ada batas jumlah hari perawatan?",
      "Bagaimana jika kamar sesuai hak peserta penuh?",
      "Biaya apa saja yang dihitung terpisah?",
    ],
  },
  {
    badge: "Manfaat opsional",
    name: "Rawat jalan",
    focus: "Biaya kunjungan dan obat",
    description:
      "Jika perusahaan mempertimbangkan tambahan rawat jalan, periksa syaratnya sebelum menghitung biaya.",
    features: [
      "Apakah perlu rujukan untuk ke dokter spesialis?",
      "Apakah biaya pemeriksaan laboratorium termasuk?",
      "Bagaimana batas penggantian biaya obat dihitung?",
      "Apakah ada bagian biaya yang dibayar peserta?",
    ],
  },
] as const;

const followUp = [
  {
    number: "01",
    title: "Jika status belum muncul",
    text: "Salin nomor referensi dari layar konfirmasi dan periksa ejaan email. Gunakan email yang tercantum pada permintaan tersebut.",
  },
  {
    number: "02",
    title: "Jika perlu penjelasan",
    text: "Konsultan dapat membantu memperjelas kebutuhan HR dan pertanyaan yang perlu diajukan kepada perusahaan asuransi.",
  },
  {
    number: "03",
    title: "Jika ingin mendaftar",
    text: "Formulir ini hanya untuk konsultasi. Perusahaan asuransi yang menilai pengajuan, menerbitkan polis, dan memutuskan klaim.",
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
            <p className="how-page-label">PANDUAN UNTUK HR</p>
            <h1 id="how-hero-title">Cara mengajukan dan melacak konsultasi.</h1>
            <p>
              Siapkan ringkasan kebutuhan perusahaan. Gunakan data fiktif saja selama layanan ini masih dalam pengembangan.
            </p>
            <div className="how-page-actions">
              <Link href="/kontak#formulir-konsultasi" className="how-page-button how-page-button-light">
                Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/lacak" className="how-page-button how-page-button-ghost">
                Cek status konsultasi <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Intro Section */}
        <section className="how-page-intro" aria-labelledby="how-intro-title">
          <div>
            <p className="how-page-label">CONTOH RINGKASAN</p>
            <h2 id="how-intro-title">Mulai dari satu pertanyaan HR.</h2>
          </div>
          <div className="how-page-intro-copy">
            <p>
              &ldquo;Tim kami bekerja di dua kota. Kami ingin mempertahankan rawat inap dan sedang
              mempertimbangkan rawat jalan. Bagaimana cara membandingkan akses klinik di kedua kota?&rdquo;
            </p>
            <p>
              Tambahkan perkiraan jumlah peserta untuk seluruh perusahaan. Konsultan cukup mengetahui
              kebutuhan kelompok, tanpa rincian medis tiap orang.
            </p>
            <p>
              Gunakan nama perusahaan dan kontak rekaan. Untuk email, misalnya, gunakan hr@example.com.
            </p>
            <Link href="/layanan" className="how-page-text-link">
              Lihat pilihan topik <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 3. Empat Tahap Alur Konsultasi */}
        <section className="how-page-steps" aria-labelledby="how-steps-title">
          <div className="how-page-section-heading">
            <div>
              <p className="how-page-label">TAHAPAN KONSULTASI</p>
              <h2 id="how-steps-title">Dari formulir hingga cek status.</h2>
            </div>
            <p>
              Jika Anda sudah punya nomor referensi, langsung buka halaman pelacakan tanpa mengirim formulir lagi.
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
              src="/neo-office-workspace-v2.webp"
              alt=""
              width="1600"
              height="1200"
              loading="lazy"
            />
          </div>
          <div className="how-page-prepare-copy">
            <p className="how-page-label">SEBELUM MENGIRIM</p>
            <h2 id="how-prepare-title">Apa saja isi ringkasan kebutuhan?</h2>
            <p className="how-page-prepare-lead">
              Pakai daftar ini untuk memeriksa ringkasan Anda. Tidak perlu mengirim dokumen perusahaan.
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
              <h2 id="how-questions-title">Pertanyaan yang bisa Anda gunakan.</h2>
            </div>
            <p>
              Pilih pertanyaan yang sesuai dengan kebutuhan tim, lalu sesuaikan kalimatnya di formulir.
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
              <p className="how-page-label">CONTOH PERBANDINGAN</p>
              <h2 id="how-schemes-title">Bedakan manfaat dasar dan opsional.</h2>
            </div>
            <p>
              Dalam contoh ini, rawat inap adalah manfaat dasar dan rawat jalan merupakan pilihan tambahan.
              Cakupan dan batas biaya mengikuti ketentuan polis.
            </p>
          </div>

          <div className="how-schemes-grid">
            {benefitExamples.map((scheme) => (
              <div key={scheme.name} className="how-scheme-card">
                <span className="how-scheme-badge">{scheme.badge}</span>
                <h3>{scheme.name}</h3>
                <p className="how-scheme-min">{scheme.focus}</p>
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
              <p className="how-page-label">SETELAH MENGIRIM</p>
              <h2 id="how-commitments-title">Apa arti status konsultasi?</h2>
            </div>
            <p>
              Status menunjukkan perkembangan permintaan konsultasi. Nomor referensi bukan nomor polis atau bukti kepesertaan.
            </p>
          </div>

          <div className="how-commitments-grid">
            {followUp.map((item) => (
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
            <h2 id="how-cta-title">Susun pertanyaan untuk konsultan.</h2>
            <p>
              Periksa kembali ringkasan dan kontak HR sebelum mengirim. Gunakan data fiktif saja.
            </p>
            <Link href="/kontak#formulir-konsultasi" className="how-page-button how-page-button-dark">
              Buka formulir konsultasi <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
