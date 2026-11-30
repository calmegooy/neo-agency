"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [compact, setCompact] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const update = () => {
      const hero = document.querySelector(".hero-track");
      setPastHero(pathname !== "/" || !hero || hero.getBoundingClientRect().bottom <= 76);
      setCompact(window.scrollY > 48);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  const onFilm = pathname === "/" && !pastHero;

  return (
    <header className={`site-header ${onFilm ? "is-on-film" : "is-scrolled"}${compact ? " is-compact" : ""}${open ? " has-open-menu" : ""}`}>
      <div className="site-header-inner page-width">
        <Link className="site-brand" href="/" aria-label="Neo Agency — beranda" onClick={() => setOpen(false)}>
          <img src="/neo-logo-black.svg" alt="Neo Agency" width="82" height="44" />
        </Link>
        <button className="menu-toggle" type="button" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
        <div className={open ? "site-nav-shell is-open" : "site-nav-shell"}>
          <nav className="site-nav-left" aria-label="Jelajahi website">
            <Link href="/" onClick={() => setOpen(false)}>Beranda</Link>
            <Link href="/profil" className={pathname === "/profil" ? "active" : ""} onClick={() => setOpen(false)}>Profil</Link>
            <Link href="/layanan" className={pathname === "/layanan" || pathname.startsWith("/layanan/") ? "active" : ""} onClick={() => setOpen(false)}>Layanan</Link>
            <Link href="/cara-kerja" onClick={() => setOpen(false)}>Cara Kerja</Link>
            <Link href="/faq" onClick={() => setOpen(false)}>FAQ</Link>
          </nav>
          <nav className="site-nav" aria-label="Navigasi utama">
            <Link href="/lacak" className={pathname === "/lacak" ? "active" : ""} onClick={() => setOpen(false)}>Lacak</Link>
            <Link href="/kontak" className="button nav-cta" onClick={() => setOpen(false)}>Hubungi Kami <span aria-hidden>↗</span></Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
