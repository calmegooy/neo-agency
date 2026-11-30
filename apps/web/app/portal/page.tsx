import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileSearch,
  MessageSquarePlus,
  ShieldCheck,
  Users,
} from "lucide-react";
import "./portal-dashboard.css";

const portalRoles = [
  {
    href: "/portal/admin",
    step: "01 • INTERNAL NEO AGENCY",
    title: "Admin & Konsultan",
    description:
      "Ruang kerja konsultan internal untuk mengelola antrean konsultasi korporat, menetapkan PIC, mencatat tindak lanjut, dan memverifikasi akses organisasi.",
    icon: ShieldCheck,
    emphasis: true,
    cta: "Masuk ke Portal Admin",
    features: [
      "Pemantauan antrean & verifikasi pengajuan serupa",
      "Penugasan konsultan PIC & pembaruan status",
      "Persetujuan akses ruang HR organisasi klien",
    ],
  },
  {
    href: "/portal/hr",
    step: "02 • MANAJEMEN PERUSAHAAN",
    title: "HR / PIC Perusahaan",
    description:
      "Ruang khusus perwakilan HR atau manajemen perusahaan klien terverifikasi untuk memantau perkembangan konsultasi dan informasi program kesehatan.",
    icon: Building2,
    emphasis: false,
    cta: "Masuk ke Portal HR / PIC",
    features: [
      "Pantau tahapan konsultasi skema kustom & paket",
      "Ringkasan tindak lanjut resmi dari tim konsultan",
      "Akses ringkasan program kesehatan organisasi",
    ],
  },
  {
    href: "/portal/peserta",
    step: "03 • PESERTA ORGANISASI",
    title: "Karyawan Peserta",
    description:
      "Ruang informasi bagi karyawan dari perusahaan klien aktif untuk membaca cakupan manfaat program kesehatan dan menyampaikan pertanyaan.",
    icon: Users,
    emphasis: false,
    cta: "Masuk ke Portal Peserta",
    features: [
      "Informasi cakupan manfaat rawat inap & jalan",
      "Panduan alur fasilitas kesehatan korporat",
      "Saluran pertanyaan manfaat program karyawan",
    ],
  },
];

export default function PortalIndex() {
  return (
    <div className="salleist-gateway">
      {/* Top Header with Official Logo */}
      <header className="salleist-gateway-header">
        <div className="salleist-gateway-header-inner">
          <Link href="/" aria-label="Beranda Neo Agency">
            <img
              src="/neo-logo-black.png"
              alt="Neo Agency"
              className="salleist-gateway-logo"
              width={165}
              height={44}
            />
          </Link>

          <nav className="salleist-gateway-nav" aria-label="Tautan Cepat">
            <Link href="/lacak" className="salleist-btn">
              <FileSearch size={14} /> Lacak Referensi
            </Link>
            <Link href="/kontak" className="salleist-btn">
              <MessageSquarePlus size={14} /> Ajukan Konsultasi
            </Link>
            <Link href="/" className="salleist-btn is-primary">
              <ArrowLeft size={14} /> Beranda Publik
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="main" className="salleist-gateway-main">
        <section className="salleist-gateway-hero" aria-labelledby="portal-gateway-title">
          <span className="salleist-gateway-eyebrow">
            <ShieldCheck size={14} /> Portal Akses Terintegrasi B2B2E
          </span>
          <h1 id="portal-gateway-title">Satu ekosistem konsultasi untuk setiap peran.</h1>
          <p>
            Pilih ruang kerja sesuai peran Anda. Seluruh akses portal dilindungi autentikasi akun untuk
            menjaga kerahasiaan data kebutuhan manfaat kesehatan perusahaan dan karyawan.
          </p>
        </section>

        {/* 3 Role Cards */}
        <section className="salleist-gateway-grid" aria-label="Pilihan Ruang Portal">
          {portalRoles.map((role) => {
            const IconComponent = role.icon;
            return (
              <Link
                key={role.href}
                href={role.href}
                className={`salleist-gateway-card ${role.emphasis ? "is-dark" : ""}`}
              >
                <div>
                  <div className="salleist-gateway-card-top">
                    <span className="salleist-gateway-step">{role.step}</span>
                    <div className="salleist-gateway-icon" aria-hidden="true">
                      <IconComponent size={20} />
                    </div>
                  </div>

                  <h2>{role.title}</h2>
                  <p>{role.description}</p>

                  <ul className="salleist-gateway-features">
                    {role.features.map((feat) => (
                      <li key={feat}>
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="salleist-gateway-cta">
                  <span>{role.cta}</span>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </section>

        {/* Bottom Public Assistance Banner */}
        <section className="salleist-gateway-banner" aria-label="Layanan Tanpa Akun Portal">
          <div>
            <h3>Belum memiliki akun organisasi atau baru ingin berkonsultasi?</h3>
            <p>
              Perusahaan dapat mengajukan konsultasi awal secara langsung tanpa akun atau memantau status
              pengajuan menggunakan nomor referensi.
            </p>
          </div>
          <div className="salleist-btn-group">
            <Link href="/lacak" className="salleist-btn">
              <FileSearch size={14} /> Pantau Nomor Referensi
            </Link>
            <Link href="/kontak" className="salleist-btn is-primary">
              Ajukan Konsultasi Baru <ArrowUpRight size={14} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="salleist-gateway-footer">
        <span>© {new Date().getFullYear()} Neo Agency — Layanan Konsultasi Asuransi Kesehatan Karyawan</span>
        <span>Sistem Informasi Terpadu B2B2E</span>
      </footer>
    </div>
  );
}
