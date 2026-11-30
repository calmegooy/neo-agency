import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import { frequentlyAskedQuestions } from "@/lib/public-content";
import "./faq.css";

export const metadata: Metadata = {
  title: "FAQ & Pertanyaan Umum Konsultasi | Neo Agency",
  description:
    "Jawaban praktis dan transparan seputar konsultasi asuransi kesehatan karyawan: perbedaan Sistem Paket vs Kustom, fasilitas cashless RS, perlindungan privasi data, dan batas kewenangan konsultan.",
};

export default function FaqPage() {
  return (
    <PublicPageShell className="neo-faq-shell">
      <div className="faq-page">
        {/* 1. Hero Section */}
        <section className="faq-page-hero" aria-labelledby="faq-hero-title">
          <img
            src="/neo-consultation-nook-v1.webp"
            alt="Ruang konsultasi profesional Neo Agency"
            width="1600"
            height="900"
          />
          <div className="faq-page-hero-content">
            <p className="faq-page-label">PERTANYAAN UMUM</p>
            <h1 id="faq-hero-title">Kejelasan informasi sebelum melangkah.</h1>
            <p>
              Temukan jawaban praktis mengenai topik konsultasi, informasi yang perlu disiapkan HR,
              perbedaan skema program, fasilitas penjaminan cashless, hingga batas kewenangan konsultan.
            </p>
            <div className="faq-page-actions">
              <Link href="/kontak" className="faq-page-button faq-page-button-light">
                Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/cara-kerja" className="faq-page-button faq-page-button-ghost">
                Lihat cara kerja <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Intro Section */}
        <section className="faq-page-intro" aria-labelledby="faq-intro-title">
          <div>
            <p className="faq-page-label">KEJELASAN INFORMASI</p>
            <h2 id="faq-intro-title">Jawaban transparan seputar proses dan ketentuan.</h2>
          </div>
          <div className="faq-page-intro-copy">
            <p>
              Merancang program perlindungan kesehatan kumpulan sering kali memunculkan berbagai pertanyaan teknis
              dari tim HR maupun pimpinan perusahaan. Kami merangkum sepuluh pertanyaan yang paling sering diajukan
              agar Anda memiliki gambaran yang terang sebelum memulai diskusi.
            </p>
            <p>
              Kami memegang batas peran yang tegas: Neo Agency adalah konsultan independen yang membantu
              merumuskan kebutuhan, menyusun komparasi opsi berimbang, dan menyiapkan materi sosialisasi bagi
              karyawan. Penerbitan polis resmi dan pemrosesan klaim medis tetap menjadi kewenangan penyedia
              asuransi berwenang yang dipilih perusahaan.
            </p>
            <p>
              Jika ada kebutuhan khusus organisasi Anda yang belum tercantum di bawah ini, tim konsultan kami
              selalu siap berdiskusi secara langsung.
            </p>
            <Link href="/kontak" className="faq-page-text-link">
              Diskusikan pertanyaan perusahaan Anda <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 3. FAQ Accordion List Section */}
        <section className="faq-page-list-section" aria-labelledby="faq-list-title">
          <div className="faq-page-section-heading">
            <div>
              <p className="faq-page-label">DAFTAR PERTANYAAN</p>
              <h2 id="faq-list-title">Sepuluh hal yang sering ditanyakan.</h2>
            </div>
            <p>
              Klik pada setiap pertanyaan untuk membuka rincian penjelasan mengenai alur konsultasi,
              skema program, fasilitas penjaminan, dan kerahasiaan data.
            </p>
          </div>

          <div className="faq-quick-links-strip" style={{ marginTop: "28px" }} aria-label="Tautan navigasi cepat">
            <Link href="/layanan#skema-solusi" className="faq-quick-pill">
              Skema Program <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href="/layanan#topik-manfaat" className="faq-quick-pill">
              Topik Manfaat <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href="/cara-kerja" className="faq-quick-pill">
              Alur &amp; Cara Kerja <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href="/profil" className="faq-quick-pill">
              Batas Kewenangan <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href="/lacak" className="faq-quick-pill">
              Lacak Permintaan <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="faq-accordion-list">
            {frequentlyAskedQuestions.map((item, index) => (
              <details className="faq-accordion-item" key={item.question}>
                <summary className="faq-accordion-summary">
                  <span className="faq-accordion-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="faq-accordion-question">{item.question}</span>
                  <span className="faq-accordion-icon" aria-hidden="true">
                    +
                  </span>
                </summary>
                <div className="faq-accordion-content">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* 4. Bottom CTA Section */}
        <section className="faq-page-cta" aria-labelledby="faq-cta-title">
          <img src="/neo-office-closing-v2.webp" alt="" loading="lazy" />
          <div className="faq-page-cta-content">
            <p className="faq-page-label">MASIH ADA PERTANYAAN?</p>
            <h2 id="faq-cta-title">Mulai dari kebutuhan perusahaan Anda.</h2>
            <p>
              Sampaikan pertanyaan Anda atau jadwalkan sesi konsultasi awal bersama tim konsultan kami.
            </p>
            <Link href="/kontak" className="faq-page-button faq-page-button-dark">
              Buka formulir konsultasi <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
