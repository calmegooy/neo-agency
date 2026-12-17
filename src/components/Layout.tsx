import { useEffect, useState, type PropsWithChildren } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowUpRight, Mail, Menu, MessageCircle, Phone, X } from 'lucide-react'
import { contact } from '../data/siteContent'
import { usePageSections } from '../lib/cms'

const navigation = [
  ['/', 'Beranda'],
  ['/produk-individu', 'Produk Individu'],
  ['/produk-kumpulan', 'Produk Kumpulan'],
  ['/karier-nbo', 'Karier & NBO'],
  ['/kontak', 'Kontak'],
] as const

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      window.requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
      })
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    const titles: Record<string, string> = {
      '/': 'Neo Agency | Building People, Serving Families, Growing Together',
      '/visi-misi': 'Visi & Misi | Neo Agency',
      '/produk-individu': 'Produk Individu | Neo Agency',
      '/produk-kumpulan': 'Produk Kumpulan | Neo Agency',
      '/karier-nbo': 'Karier & New Business Opportunity | Neo Agency',
      '/konsultasi': 'Konsultasi Perusahaan | Neo Agency',
      '/lacak': 'Lacak Konsultasi | Neo Agency',
      '/kontak': 'Hubungi Kami | Neo Agency',
    }
    document.title = pathname.startsWith('/perjalanan/') ? 'Perjalanan Neo Agency' : (titles[pathname] ?? titles['/'])
  }, [pathname, hash])
  return null
}

export function Layout({ children }: PropsWithChildren) {
  const [open, setOpen] = useState(false)
  const [menuClosing, setMenuClosing] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [heroHeaderHidden, setHeroHeaderHidden] = useState(false)
  const { pathname } = useLocation()
  const globalSections = usePageSections('global')
  const navKeys = ['global_nav_home', 'global_nav_individual', 'global_nav_group', 'global_nav_career', 'global_nav_contact']
  const menuItems = [...navigation.map(([href, label], index) => [href, globalSections[navKeys[index]]?.title || label] as const), ['/portal', 'Portal'] as const]
  const allLinks = [...menuItems, ['/konsultasi', 'Konsultasi perusahaan'] as const, ['/lacak', 'Lacak konsultasi'] as const]
  const brandEyebrow = globalSections.global_brand?.eyebrow || 'Agensi Asuransi'
  const brandSubtitle = globalSections.global_brand?.title || 'Neo Agency'
  const headerCtaLabel = globalSections.global_header_cta?.button_label || 'Mulai konsultasi'
  const configuredUrl = globalSections.global_header_cta?.button_url
  const headerCtaUrl = !configuredUrl || configuredUrl === '/kontak?interest=Informasi%20umum' ? '/konsultasi' : configuredUrl
  const footerSection = globalSections.global_footer
  const footerDescription = footerSection?.title || 'Lingkungan profesional untuk belajar, melayani, dan bertumbuh bersama.'
  const footerMotto = footerSection?.body || 'Building People · Serving Families · Growing Together'
  const footerCtaLabel = footerSection?.button_label || 'Mulai percakapan'
  const footerCtaUrl = footerSection?.button_url || '/kontak?interest=Informasi%20umum'
  const emailHref = `mailto:${contact.email}`
  const hasPublicHero = pathname === '/konsultasi' || pathname === '/lacak' || navigation.some(([href]) => href === pathname)
  const usesEditorialFooter = hasPublicHero || pathname.startsWith('/perjalanan/')

  useEffect(() => {
    setOpen(false)
    setMenuClosing(false)
  }, [pathname])

  useEffect(() => {
    if (!menuClosing) return
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800
    const timeout = window.setTimeout(() => setMenuClosing(false), duration)
    return () => window.clearTimeout(timeout)
  }, [menuClosing])

  useEffect(() => {
    const onScroll = () => {
      const hero = document.querySelector<HTMLElement>('.home-hero, .page-hero, .contact-editorial-heading')
      const threshold = hasPublicHero && hero ? Math.max(18, hero.offsetHeight - 100) : 18
      const pastHero = window.scrollY > threshold
      setScrolled(pastHero)
      setHeroHeaderHidden(hasPublicHero && window.scrollY > 110 && !pastHero)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [pathname, hasPublicHero])

  useEffect(() => {
    document.body.style.overflow = open || menuClosing ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open, menuClosing])

  return (
    <>
      <ScrollToTop />
      <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
      <header className={`site-header ${hasPublicHero ? 'is-home' : ''} ${open || menuClosing ? 'is-menu-open' : ''} ${scrolled ? 'is-scrolled' : ''} ${hasPublicHero && heroHeaderHidden && !open ? 'is-passing-hero' : ''}`}>
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="Neo Agency - Beranda">
            <img src={hasPublicHero && !scrolled && !open && !menuClosing ? '/assets/neo-logo-white.png' : '/assets/neo-logo-black.png'} alt="Neo Agency" />
            <span className="brand-context" aria-hidden="true">
              <strong>{brandEyebrow}</strong>
              <small>{brandSubtitle}</small>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Navigasi utama">
            {menuItems.map(([href, label]) => (
              <NavLink key={href} to={href} end={href === '/'}>{label}</NavLink>
            ))}
          </nav>
          <Link className="button button-small header-cta" to={headerCtaUrl}>{headerCtaLabel}</Link>
          <button className="menu-button" type="button" aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open} onClick={() => {
            if (open) {
              setOpen(false)
              setMenuClosing(true)
            } else {
              setMenuClosing(false)
              setOpen(true)
            }
          }}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div className={`mobile-menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <div className="mobile-menu-links">
          <span className="eyebrow eyebrow-light">Navigasi</span>
          {allLinks.map(([href, label], index) => (
            <NavLink key={href} to={href} end={href === '/'}><small>0{index + 1}</small>{label}</NavLink>
          ))}
        </div>
        <div className="mobile-menu-contact">
          <a href={contact.phoneHref}><Phone size={17} /> {contact.phoneDisplay}</a>
          <a href={emailHref}><Mail size={17} /> {contact.email}</a>
        </div>
      </div>
      <main id="main-content" className={pathname === '/' ? 'main-home' : hasPublicHero ? 'main-subpage' : undefined}>{children}</main>
      <footer className={'site-footer' + (usesEditorialFooter ? ' site-footer--home' : '')}>
        <div className={usesEditorialFooter ? 'footer-home-card page-width' : 'footer-regular'}>
        <div className="footer-top page-width">
          <div className="footer-brand">
            <img src={usesEditorialFooter ? '/assets/neo-logo-white.png' : '/assets/neo-logo-black.png'} alt="Neo Agency" />
            <p>{footerDescription}</p>
            <Link className="footer-primary-link" to={footerCtaUrl}><span>{footerCtaLabel}</span><ArrowUpRight /></Link>
          </div>
          <nav className="footer-nav" aria-label="Navigasi footer">
            <span className="footer-label">Navigasi</span>
            {allLinks.map(([href, label]) => <Link key={href} to={href}>{label}</Link>)}
          </nav>
          <div className="footer-contact">
            <span className="footer-label">Hubungi kami</span>
            <a href={contact.phoneHref}><Phone size={16} /><span>{contact.phoneDisplay}</span></a>
            <a href={emailHref}><Mail size={16} /><span>{contact.email}</span></a>
            <a href={contact.whatsappHref} target="_blank" rel="noreferrer"><MessageCircle size={16} /><span>WhatsApp</span></a>
          </div>
        </div>
        <div className="footer-bottom page-width">
          <span className="footer-copyright">© {new Date().getFullYear()} Neo Agency</span>
          <div className="footer-bottom-meta"><span>{brandEyebrow} — {brandSubtitle}</span><span>{footerMotto}</span></div>
        </div>
        </div>
      </footer>
    </>
  )
}
