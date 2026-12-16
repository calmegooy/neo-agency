import Link from "next/link";
import { ArrowUpRight, Mail, Phone } from "lucide-react";

export function SiteFooter({ backToTopHref = "#main" }: { backToTopHref?: string }) {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim();
  return (
    <footer className="site-footer">
      <div className="page-width footer-content">
        <div className="footer-identity">
          <Link href="/" className="footer-logo-link" aria-label="Neo Agency, kembali ke beranda">
            <img src="/neo-logo-white.png" alt="" width="723" height="389" />
          </Link>
          <p>Asuransi kesehatan kumpulan untuk karyawan dan keluarga.</p>
        </div>
        <div className="footer-nav-columns">
          <nav aria-label="Jelajahi website">
            <span>JELAJAHI</span>
            <Link href="/profil">Profil</Link>
            <Link href="/layanan">Layanan</Link>
            <Link href="/cara-kerja">Cara Kerja</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/privasi">Privasi</Link>
          </nav>
          <nav aria-label="Layanan pengunjung">
            <span>AKSES</span>
            <Link href="/lacak">Lacak permintaan</Link>
            <Link href="/kontak">Susun ringkasan</Link>
          </nav>
        </div>
        {(email || phone) && (
          <section className="footer-contact" aria-labelledby="contact-title">
            <h2 id="contact-title">Hubungi kami</h2>
            <div className="footer-channels">
              {email && <a href={`mailto:${email}`}><Mail size={18} aria-hidden="true" />{email}<ArrowUpRight size={16} aria-hidden="true" /></a>}
              {phone && <a href={`tel:${phone}`}><Phone size={18} aria-hidden="true" />{phone.replace(/^(\d{4})(\d{4})(\d{3,5})$/, "$1 $2 $3")}<ArrowUpRight size={16} aria-hidden="true" /></a>}
            </div>
          </section>
        )}
        <div className="footer-bottom">
          <span>© 2026 NEO AGENCY</span>
          <a href={backToTopHref}>Kembali ke atas ↑</a>
        </div>
      </div>
    </footer>
  );
}