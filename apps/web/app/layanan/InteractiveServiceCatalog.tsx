"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ExternalLink, ShieldCheck } from "lucide-react";

export type BenefitCategory = {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  slug: string;
  tagline: string;
  badge: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
};

export const benefitCategories: BenefitCategory[] = [
  {
    id: "rawat-inap",
    number: "01",
    title: "Rawat Inap & Pembedahan",
    shortTitle: "Rawat Inap",
    slug: "rawat-inap",
    tagline: "Fondasi Utama Proteksi Medis Karyawan",
    badge: "Fondasi Proteksi Medis",
    description:
      "Perlindungan esensial yang menjamin penggantian biaya rawat inap rumah sakit, tindakan bedah komprehensif, ruang perawatan intensif (ICU/ICCU), visite dokter spesialis, serta perawatan sebelum dan sesudah opname secara cashless di ribuan RS rekanan.",
    imageSrc: "/neo-manfaat-rawat-inap.webp",
    imageAlt: "Modul perlindungan rawat inap dan pembedahan rumah sakit",
  },
  {
    id: "rawat-jalan",
    number: "02",
    title: "Rawat Jalan & Spesialis",
    shortTitle: "Rawat Jalan",
    slug: "rawat-jalan",
    tagline: "Pemeriksaan Medis Rutin & Penanganan Cepat Tanpa Menginap",
    badge: "Perawatan Tanpa Rawat Inap",
    description:
      "Menanggung biaya konsultasi dokter umum dan spesialis, obat resep farmasi resmi, tes diagnostik laboratorium, radiologi, dan fisioterapi tanpa perlu karyawan menjalani rawat inap di rumah sakit.",
    imageSrc: "/neo-manfaat-rawat-jalan.webp",
    imageAlt: "Modul perlindungan rawat jalan dan konsultasi dokter spesialis",
  },
  {
    id: "persalinan",
    number: "03",
    title: "Santunan Melahirkan",
    shortTitle: "Persalinan / Maternity",
    slug: "persalinan",
    tagline: "Dukungan Kesejahteraan Bagi Karyawan & Keluarga",
    badge: "Perlindungan Ibu & Buah Hati",
    description:
      "Manfaat istimewa untuk mendukung karyawan wanita maupun istri sah karyawan pria dalam menyambut kehadiran buah hati, mencakup persalinan normal, penyulit kehamilan, hingga operasi caesar.",
    imageSrc: "/neo-manfaat-persalinan.webp",
    imageAlt: "Modul santunan persalinan dan maternity karyawan",
  },
  {
    id: "perawatan-gigi",
    number: "04",
    title: "Perawatan Gigi (Dental)",
    shortTitle: "Perawatan Gigi",
    slug: "perawatan-gigi",
    tagline: "Kesehatan Oral Dasar Hingga Tindakan Bedah Minor",
    badge: "Kesehatan Oral & Gigi",
    description:
      "Melindungi kesehatan gigi seluruh karyawan dari pembersihan karang gigi (scaling), penambalan, pencabutan gigi impaksi, hingga tindakan pembedahan minor di klinik dental rekanan.",
    imageSrc: "/neo-manfaat-perawatan-gigi.webp",
    imageAlt: "Modul perawatan gigi dan dental care karyawan",
  },
  {
    id: "kacamata",
    number: "05",
    title: "Santunan Kacamata (Optical)",
    shortTitle: "Kacamata / Optical",
    slug: "kacamata",
    tagline: "Kenyamanan Penglihatan & Produktivitas Visual Kerja",
    badge: "Koreksi Penglihatan Kerja",
    description:
      "Mendukung fokus kerja karyawan di depan monitor dengan penggantian biaya pemeriksaan refraksi optik, pembelian lensa korektif (minus/plus/silinder), dan bingkai kacamata di optik rekanan ternama.",
    imageSrc: "/neo-manfaat-kacamata.webp",
    imageAlt: "Modul santunan kacamata dan pemeriksaan visual",
  },
];

export function InteractiveServiceCatalog() {
  const [activeSlug, setActiveSlug] = useState<string>("rawat-inap");

  const currentCategory =
    benefitCategories.find((cat) => cat.slug === activeSlug) ?? benefitCategories[0];

  return (
    <div className="service-catalog-wrapper">
      {/* 1. Header Section: Pilih Kategori */}
      <section className="service-catalog-header" aria-labelledby="catalog-header-title">
        <div className="service-catalog-header-left">
          <p className="service-page-label">PILIH KATEGORI</p>
          <h2 id="catalog-header-title">
            Lima modul perlindungan kesehatan agar lebih mudah dikonfigurasikan
          </h2>
        </div>
        <div className="service-catalog-header-right">
          <p>
            Pilih modul di bawah untuk membaca ringkasan singkat. Anda dapat langsung
            mengonsultasikan perancangannya bersama konsultan kami atau menelaah detail ketentuannya.
          </p>
        </div>
      </section>

      <section className="service-catalog-layout" aria-label="Katalog Modul Perlindungan">
        {/* Kolom Kiri: Sidebar Tabs Kategori */}
        <aside className="service-catalog-sidebar" aria-label="Daftar Kategori Perlindungan">
          <div className="service-catalog-sidebar-top">
            <span className="service-catalog-sidebar-label">KATEGORI PERLINDUNGAN</span>
            <span className="service-catalog-sidebar-counter">
              {currentCategory.number} / 05
            </span>
          </div>

          <nav className="service-catalog-nav" role="tablist" aria-label="Kategori Manfaat">
            {benefitCategories.map((category) => {
              const isActive = category.slug === activeSlug;
              return (
                <button
                  key={category.slug}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panel-${category.slug}`}
                  id={`tab-${category.slug}`}
                  className={`service-catalog-tab-btn ${isActive ? "is-active" : ""}`}
                  onClick={() => setActiveSlug(category.slug)}
                >
                  <span className="catalog-tab-number">{category.number}</span>
                  <span className="catalog-tab-title">{category.title}</span>
                  <span className="catalog-tab-arrow" aria-hidden="true">
                    ›
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="service-catalog-sidebar-footer">
            <div className="sidebar-divider" />
            <p>
              Setiap organisasi memiliki struktur risiko dan prioritas anggaran yang berbeda. Pilih
              modul yang paling mendekati rencana kesejahteraan tim Anda.
            </p>
          </div>
        </aside>

        {/* Kolom Kanan: Panel Konten (Hero Modul Ringkas + Produk Kemitraan Langsung) */}
        <div
          id={`panel-${currentCategory.slug}`}
          role="tabpanel"
          aria-labelledby={`tab-${currentCategory.slug}`}
          className="service-catalog-content-panel"
        >
          {/* A. Hero Card Modul: Foto Proporsional Horizontal (Tidak Ter-Crop!) */}
          <div className="service-category-hero-card">
            <div className="service-category-hero-copy">
              <span className="service-page-label">KATEGORI</span>
              <h3 className="hero-copy-title">{currentCategory.title}</h3>
              <p className="hero-copy-tagline">{currentCategory.tagline}</p>
              <p className="hero-copy-desc">{currentCategory.description}</p>
              <div className="hero-copy-actions">
                <Link
                  href={`/kontak?service=${currentCategory.slug}`}
                  className="service-page-button service-page-button-dark hero-consult-btn"
                >
                  Konsultasikan Modul Ini <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link
                  href={`/layanan/manfaat/${currentCategory.slug}`}
                  className="hero-detail-link"
                >
                  Baca telaah detail <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <figure className="service-category-hero-media">
              <img
                src={currentCategory.imageSrc}
                alt={currentCategory.imageAlt}
                width="720"
                height="480"
                className="hero-media-img"
              />
              <figcaption className="hero-media-badge">
                <strong>{currentCategory.number}</strong>
                <span>dari 05</span>
              </figcaption>
            </figure>
          </div>

          <div className="catalog-products-heading" id="pilihan-produk">
            <span className="service-page-label">REFERENSI PRODUK</span>
            <h3>Solusi Produk untuk {currentCategory.title}</h3>
            <p>
              Produk ditampilkan sebagai referensi diskusi. Lihat situs penyedia untuk
              syarat kepesertaan, cakupan manfaat, dan ketentuan polis.
            </p>
          </div>

          <div className="catalog-products-grid">
            {/* Kartu 1: PRUCorporate */}
            <article className="catalog-product-card">
              <figure className="catalog-product-media">
                <img
                  src="/neo-office-meeting-v2.webp"
                  alt="Ilustrasi ruang pertemuan"
                  width="640"
                  height="360"
                  className="catalog-product-thumb"
                  loading="lazy"
                />
              </figure>
              <div className="catalog-product-body">
                <div className="catalog-product-meta">
                  <span className="catalog-product-meta-label">SISTEM PAKET TERSTRUKTUR</span>
                  <span className="catalog-product-meta-number">01</span>
                </div>
                <h4 className="catalog-product-title">PRUCorporate</h4>
                <p className="catalog-product-summary">
                  Referensi program kesehatan kumpulan untuk diskusi tentang paket manfaat karyawan.
                </p>

                <div className="product-card-actions">
                  <Link
                    href="/kontak?product=prucorporate"
                    className="service-page-button service-page-button-dark product-action-btn"
                  >
                    Konsultasikan PRUCorporate <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <a
                    href="https://www.prudential.co.id/id/products/korporasi/prucorporate/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="product-secondary-link"
                  >
                    Lihat di Situs Resmi Prudential <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>

            {/* Kartu 2: PRUWorks Custom */}
            <article className="catalog-product-card">
              <figure className="catalog-product-media">
                <img
                  src="/neo-office-workspace-v2.webp"
                  alt="Ilustrasi ruang kerja perusahaan"
                  width="640"
                  height="360"
                  className="catalog-product-thumb"
                  loading="lazy"
                />
              </figure>
              <div className="catalog-product-body">
                <div className="catalog-product-meta">
                  <span className="catalog-product-meta-label">SISTEM KUSTOMISASI PENUH</span>
                  <span className="catalog-product-meta-number">02</span>
                </div>
                <h4 className="catalog-product-title">PRUWorks Custom</h4>
                <p className="catalog-product-summary">
                  Referensi program kesehatan kumpulan untuk diskusi tentang kebutuhan manfaat per organisasi.
                </p>

                <div className="product-card-actions">
                  <Link
                    href="/kontak?product=pruworks"
                    className="service-page-button service-page-button-dark product-action-btn"
                  >
                    Konsultasikan PRUWorks <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <a
                    href="https://www.prudential.co.id/id/products/korporasi/pruworks/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="product-secondary-link"
                  >
                    Lihat di Situs Resmi Prudential <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          </div>

          <div className="service-legal-partnership-box">
            <ShieldCheck size={22} aria-hidden="true" className="legal-partnership-icon" />
            <div className="legal-partnership-copy">
              <strong>Batas prototipe:</strong>
              <p>
                Neo Agency mendemonstrasikan alur konsultasi B2B2E. Prototipe tidak menerbitkan proposal
                resmi atau polis, tidak menerima premi, dan tidak memproses klaim.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
