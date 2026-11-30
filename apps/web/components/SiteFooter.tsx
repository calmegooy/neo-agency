import Link from "next/link";

export function SiteFooter({ backToTopHref = "#main" }: { backToTopHref?: string }) {
  return (
    <footer className="site-footer">
      <div className="page-width footer-content">
        <div className="footer-identity">
          <Link href="/" className="footer-logo-link" aria-label="Neo Agency, kembali ke beranda">
            <img src="/neo-logo-white.png" alt="" width="723" height="389" />
          </Link>
          <p>Konsultasi program asuransi kesehatan karyawan untuk perusahaan.</p>
        </div>
        <div className="footer-nav-columns">
          <nav aria-label="Jelajahi website">
            <span>JELAJAHI</span>
            <Link href="/profil">Profil</Link>
            <Link href="/layanan">Layanan</Link>
            <Link href="/cara-kerja">Cara Kerja</Link>
            <Link href="/faq">FAQ</Link>
          </nav>
          <nav aria-label="Layanan pengunjung">
            <span>AKSES</span>
            <Link href="/lacak">Lacak permintaan</Link>
            <Link href="/kontak">Hubungi Kami</Link>
          </nav>
        </div>
        <div className="footer-disclaimer">
          <p>
            <strong>Prototipe akademik.</strong> Neo Agency mendemonstrasikan alur konsultasi program
            kesehatan karyawan. Aplikasi ini tidak menerbitkan polis, menerima premi, atau memproses klaim.
          </p>
        </div>
        <div className="footer-bottom">
          <span>© 2026 NEO AGENCY</span>
          <a href={backToTopHref}>Kembali ke atas ↑</a>
        </div>
      </div>
    </footer>
  );
}
