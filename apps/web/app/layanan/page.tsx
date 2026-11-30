import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import {
  consultationTopics,
  operationalCapabilities,
  preparationItems,
} from "@/lib/public-content";
import { InteractiveServiceCatalog } from "./InteractiveServiceCatalog";
import "./layanan.css";

export const metadata: Metadata = {
  title: "Layanan Konsultasi Asuransi Kesehatan Korporat | Neo Agency",
  description:
    "Katalog interaktif manfaat kesehatan karyawan dan contoh konsultasi program dalam prototipe Neo Agency.",
};

export default function ServicesPage() {
  return (
    <PublicPageShell className="neo-service-shell">
      <div className="service-page">
        {/* 1. Hero Section */}
        <section className="service-page-hero" aria-labelledby="service-hero-title">
          <img
            src="/neo-service-consultation-v1.png"
            alt="Konsultasi kesehatan korporat Neo Agency"
            width="1672"
            height="941"
          />
          <div className="service-page-hero-content">
            <p className="service-page-label">KONSULTASI KESEHATAN KARYAWAN &amp; KORPORAT</p>
            <h1 id="service-hero-title">Solusi perlindungan kesehatan terpadu untuk organisasi Anda.</h1>
            <p>
              Mulai dari pemetaan demografi tim, penyesuaian kelas manfaat rawat inap dan rawat jalan,
              hingga skema paket terstruktur maupun kustomisasi penuh sesuai kapasitas anggaran korporasi.
            </p>
            <div className="service-page-actions">
              <Link href="/kontak" className="service-page-button service-page-button-light">
                Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <a href="#katalog-modul" className="service-page-button service-page-button-ghost">
                Lihat modul &amp; produk <ArrowRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* 2. Intro Section */}
        <section className="service-page-intro" aria-labelledby="service-intro-title">
          <div>
            <p className="service-page-label">KEMITRAAN DUA ARAH (B2B2E)</p>
            <h2 id="service-intro-title">Menjawab kebutuhan manajemen, memudahkan tugas HR, menenangkan karyawan.</h2>
          </div>
          <div className="service-page-intro-copy">
            <p>
              Program kesehatan kumpulan korporat dirancang untuk memberikan kepastian proteksi medis bagi
              seluruh anggota tim dan keluarganya. Melalui tata kelola terintegrasi, manajemen memperoleh
              prediktabilitas biaya premi dan evaluasi rasio klaim yang transparan.
            </p>
            <p>
              Demo Neo Agency membantu HR dan PIC perusahaan menyiapkan kebutuhan organisasi,
              membandingkan jenis manfaat, dan memahami alur konsultasi awal.
            </p>
            <Link href="/cara-kerja" className="service-page-text-link">
              Pelajari alur pendampingan di Cara Kerja <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div id="katalog-modul" className="service-scroll-anchor">
          <InteractiveServiceCatalog />
        </div>

        {/* 4. Operational Capabilities */}
        <section id="kemudahan-operasional" className="service-page-features" aria-labelledby="service-features-title">
          <div className="service-page-section-heading">
            <div>
              <p className="service-page-label">KEMUDAHAN OPERASIONAL</p>
              <h2 id="service-features-title">Standar kenyamanan untuk HR dan seluruh peserta.</h2>
            </div>
            <p>
              Layanan kesehatan korporat didukung oleh infrastruktur operasional teruji untuk menjamin kelancaran
              administrasi bagi HR dan kemudahan berobat bagi karyawan.
            </p>
          </div>

          <div className="service-features-grid">
            {operationalCapabilities.map((capability) => (
              <article key={capability.number} className="service-feature-card">
                <span className="service-feature-number">{capability.number} / 03</span>
                <h3>{capability.title}</h3>
                <p>{capability.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 5. Consultation Space */}
        <section className="service-page-conversation" aria-labelledby="service-conversation-title">
          <div className="service-page-conversation-image">
            <img
              src="/neo-team-discussion-v1.png"
              alt="Tim konsultan Neo Agency berdiskusi bersama perwakilan perusahaan"
              width="1672"
              height="941"
              loading="lazy"
            />
          </div>
          <div className="service-page-conversation-copy">
            <p className="service-page-label">RUANG KONSULTASI</p>
            <h2 id="service-conversation-title">Bagaimana kami mendampingi perancangan program?</h2>
            <p className="service-page-conversation-lead">
              Setiap perusahaan memiliki susunan demografi dan toleransi anggaran yang khas. Pembahasan disusun
              terstruktur agar pimpinan dan HR mendapatkan telaah yang jernih.
            </p>
            <ol>
              {consultationTopics.map((topic) => (
                <li key={topic.number}>
                  <span>{topic.number}</span>
                  <div>
                    <h3>{topic.title}</h3>
                    <p>{topic.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/cara-kerja" className="service-page-text-link">
              Pelajari 4 tahap konsultasi di Cara Kerja <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 6. Preparation Checklist */}
        <section className="service-page-prepare" aria-labelledby="service-prep-title">
          <div>
            <p className="service-page-label">PERSIAPAN AWAL</p>
            <h2 id="service-prep-title">Informasi awal yang memudahkan pembahasan.</h2>
            <p>
              Anda dapat memulai dengan informasi yang sudah tersedia. Hal yang belum diketahui dapat menjadi
              agenda telaah bersama konsultan kami.
            </p>
          </div>
          <ul>
            {preparationItems.map((item) => (
              <li key={item}>
                <Check size={18} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 7. Closing CTA */}
        <section className="service-page-cta" aria-labelledby="service-cta-title">
          <img src="/neo-service-cta-v1.png" alt="" loading="lazy" />
          <div className="service-page-cta-content">
            <p className="service-page-label">MULAI KONSULTASI</p>
            <h2 id="service-cta-title">Mari bahas kebutuhan perlindungan perusahaan Anda.</h2>
            <p>
              Sampaikan gambaran perusahaan dan jadwalkan sesi konsultasi awal bersama tim konsultan Neo Agency.
            </p>
            <Link href="/kontak" className="service-page-button service-page-button-dark">
              Buka formulir konsultasi <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
