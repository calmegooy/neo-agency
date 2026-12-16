"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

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

  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const outside = (event: Event) => {
      if (event.target instanceof Node && !toggle.current?.closest("header")?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  const onFilm = pathname === "/" && !pastHero;

  return (
    <header className={`site-header ${onFilm ? "is-on-film" : "is-scrolled"}${compact ? " is-compact" : ""}${open ? " has-open-menu" : ""}`}>
      <div className="site-header-inner page-width">
        <Link className="site-brand" href="/" aria-label="Neo Agency — beranda" onClick={() => setOpen(false)}>
          <img src="/neo-logo-black.svg" alt="Neo Agency" width="82" height="44" />
        </Link>
        <button ref={toggle} aria-controls="site-menu" className="menu-toggle" type="button" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
        <div id="site-menu" className={open ? "site-nav-shell is-open" : "site-nav-shell"}>
          <nav className="site-nav-left" aria-label="Jelajahi website">
            <Link href="/" aria-current={pathname === "/" ? "page" : undefined} onClick={() => setOpen(false)}>Beranda</Link>
            <Link href="/profil" aria-current={pathname === "/profil" ? "page" : undefined} className={pathname === "/profil" ? "active" : ""} onClick={() => setOpen(false)}>Profil</Link>
            <Link href="/layanan" aria-current={pathname === "/layanan" ? "page" : undefined} className={pathname === "/layanan" || pathname.startsWith("/layanan/") ? "active" : ""} onClick={() => setOpen(false)}>Layanan</Link>
            <Link href="/cara-kerja" aria-current={pathname === "/cara-kerja" ? "page" : undefined} onClick={() => setOpen(false)}>Cara Kerja</Link>
            <Link href="/faq" aria-current={pathname === "/faq" ? "page" : undefined} onClick={() => setOpen(false)}>FAQ</Link>
          </nav>
          <nav className="site-nav" aria-label="Navigasi utama">
            <Link href="/lacak" aria-current={pathname === "/lacak" ? "page" : undefined} className={pathname === "/lacak" ? "active" : ""} onClick={() => setOpen(false)}>Lacak</Link>
            <Link href="/kontak" aria-current={pathname === "/kontak" ? "page" : undefined} className="button nav-cta" onClick={() => setOpen(false)}>Hubungi Kami <span aria-hidden>↗</span></Link>
          </nav>
        </div>
      </div>
    </header>
  );
}