import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import {
  operationalCapabilities,
  preparationItems,
} from "@/lib/public-content";
import { InteractiveServiceCatalog } from "./InteractiveServiceCatalog";
import "./layanan.css";

export const metadata: Metadata = {
  title: "Layanan Konsultasi Asuransi Kesehatan Korporat | Neo Agency",
  description:
    "Bandingkan manfaat dasar dan pilihan PRUCorporate Medical dan PRUWorks Medical, lalu pilih prioritas konsultasi untuk perusahaan Anda.",
};

export default function ServicesPage() {
  return (
    <PublicPageShell className="neo-service-shell">
      <div className="service-page">
        <header className="service-page-intro">
          <div>
            <p className="service-page-label">ASURANSI KESEHATAN KARYAWAN</p>
            <h1>Manfaat apa yang tim Anda butuhkan?</h1>
          </div>
          <div className="service-page-intro-copy">
            <p>Bandingkan ketentuan kedua produk. Centang manfaat yang ingin Anda bahas, lalu pilih produk untuk membawa prioritas tersebut ke formulir konsultasi.</p>
            <Link href="/cara-kerja" className="service-page-text-link">
              Pelajari alur konsultasi <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <div id="katalog-modul" className="service-scroll-anchor">
          <InteractiveServiceCatalog />
        </div>

        <section id="kemudahan-operasional" className="service-page-features" aria-labelledby="service-features-title">
          <div className="service-page-section-heading">
            <div>
              <p className="service-page-label">KEMUDAHAN OPERASIONAL</p>
              <h2 id="service-features-title">Apa yang perlu diperiksa HR?</h2>
            </div>
            <p>
              Bahas prosedur penggunaan manfaat sebelum menyampaikan panduan kepada karyawan.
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

        <Link className="service-page-text-link" href="#topik-manfaat">Kembali ke perbandingan <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </PublicPageShell>
  );
}
