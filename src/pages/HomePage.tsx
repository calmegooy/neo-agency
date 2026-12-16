import { Building2, HeartHandshake, Users } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { JourneyArchive } from '../components/JourneyArchive'
import { AwardShowcaseCarousel } from '../components/AwardShowcaseCarousel'
import { audiences, missions, vision } from '../data/siteContent'
import { defaultJourneyRecords, normalizeJourneyEntries } from '../data/journeyEntries'
import { usePageSectionsState, usePublicResource, type JourneyRecord } from '../lib/cms'

const audienceIcons = [Building2, HeartHandshake, Users]

const metrics = [
  { value: '2016', countTo: 2016, startFrom: 2000, label: 'Berdiri dan bertumbuh dari Semarang' },
  { value: '5×', countTo: 5, suffix: '×', label: 'Top Agency Jawa Tengah & DIY' },
  { value: '100+', countTo: 100, suffix: '+', label: 'Agen dan leader aktif didukung' },
]

const heroSlides = [
  { image: '/assets/awards/koleksi-piala.jpeg', position: 'center 52%', alt: 'Koleksi piala True Agency' },
  { image: '/assets/awards/03-top-3-life-club-2025.webp', position: 'center 50%', alt: 'Penghargaan Top 3 Life Club True Agency' },
  { image: '/assets/awards/mdrt-2022-committee-red-stage.webp', position: 'center 48%', alt: 'Medali dan plakat Komite MDRT 2022' },
]

function AnimatedMetric({ value, countTo, startFrom = 0, suffix = '' }: { value: string; countTo?: number; startFrom?: number; suffix?: string }) {
  const elementRef = useRef<HTMLSpanElement>(null)
  const [displayValue, setDisplayValue] = useState(countTo === undefined ? value : `${startFrom}${suffix}`)

  useEffect(() => {
    if (countTo === undefined) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      setDisplayValue(`${countTo}${suffix}`)
      return
    }

    let frame = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const startedAt = performance.now()
      const duration = 2100

      const update = (now: number) => {
        const progress = Math.min((now - startedAt) / duration, 1)
        const eased = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2
        setDisplayValue(`${Math.round(startFrom + (countTo - startFrom) * eased)}${suffix}`)
        if (progress < 1) frame = window.requestAnimationFrame(update)
      }

      frame = window.requestAnimationFrame(update)
    }, { threshold: 0.45 })

    if (elementRef.current) observer.observe(elementRef.current)
    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [countTo, startFrom, suffix])

  return <span ref={elementRef} aria-label={value}>{displayValue}</span>
}

export function HomePage() {
  const [heroIndex, setHeroIndex] = useState(0)
  const managedJourneys = usePublicResource<JourneyRecord>('journeys', defaultJourneyRecords)
  const { sections, ready: sectionsReady, error: sectionsError } = usePageSectionsState('home')
  const useFallbackItems = !sectionsReady || sectionsError
  const managedAudiences = audiences.map((item, index) => {
    const section = sections[`home_audience_${index + 1}`]
    return section ? { ...item, title: section.title, text: section.body } : useFallbackItems ? item : null
  }).filter((item): item is (typeof audiences)[number] => item !== null)
  const managedMetrics = metrics.map((metric, index) => {
    const section = sections[`home_metric_${index + 1}`]
    if (!section && !useFallbackItems) return null
    const value = section?.title || metric.value
    const match = value.match(/^(\d+)(.*)$/)
    return {
      ...metric,
      value,
      label: section?.body ?? metric.label,
      countTo: match ? Number(match[1]) : undefined,
      startFrom: match && index === 0 && Number(match[1]) >= 1000 ? Number(match[1]) - 16 : 0,
      suffix: match ? match[2] : '',
    }
  }).filter((metric): metric is NonNullable<typeof metric> => metric !== null)
  const homeHero = sections.home_hero
  const homeHeroSecond = sections.home_hero_2
  const homeHeroThird = sections.home_hero_3
  const homeNeeds = sections.home_needs
  const managedHomeAbout = sections.home_about
  const homeVision = sections.home_vision
  const homeJourney = sections.home_journey
  const journeyArchiveEntries = normalizeJourneyEntries(managedJourneys.filter((entry) => entry.status !== 'hidden'))
  const homeClosing = sections.home_closing
  const homeHeroButton = homeHero ? homeHero.button_label : 'Hubungi Neo Agency'
  const homeHeroButtonUrl = homeHero ? homeHero.button_url : '/kontak?interest=Informasi%20umum'
  const managedHeroSections = [homeHero, homeHeroSecond, homeHeroThird]
  const resolvedHeroSlides = heroSlides.map((slide, index) => {
    const managed = managedHeroSections[index]
    return {
      ...slide,
      image: managed ? managed.image_url : slide.image,
      mobileImage: managed?.mobile_image_url || '',
      alt: managed?.image_alt || slide.alt,
      position: managed?.image_position || slide.position,
      overlay: managed?.overlay_strength ?? 58,
    }
  })
  const visibleHeroSlides = resolvedHeroSlides.filter((slide) => slide.image)
  const displayHeroSlides = visibleHeroSlides.length ? visibleHeroSlides : [{ ...resolvedHeroSlides[0], image: '', mobileImage: '' }]
  const managedHomeAboutImage = managedHomeAbout ? managedHomeAbout.image_url || undefined : '/assets/awards/koleksi-piala.jpeg'
  const homeAboutEyebrow = managedHomeAbout ? managedHomeAbout.eyebrow : 'Tentang Neo Agency'
  const homeAboutTitle = managedHomeAbout ? managedHomeAbout.title : 'Tempat bertumbuh bagi manusia, kepemimpinan, dan pelayanan'
  const homeAboutBody = managedHomeAbout ? managedHomeAbout.body : 'Mitra kami, True Agency, merupakan Kantor Pemasaran Mandiri Asuransi SM7 di Semarang. Sejak 2016, agensi ini berkembang melalui pengembangan tenaga pemasar, lingkungan kerja profesional, dan pelayanan yang bertanggung jawab.'
  const homeAboutButton = managedHomeAbout ? managedHomeAbout.button_label : 'Lihat visi dan misi kami'
  const homeAboutHasCopy = Boolean(homeAboutEyebrow.trim() || homeAboutTitle.trim() || homeAboutBody.trim() || homeAboutButton.trim())
  useEffect(() => {
    if (heroIndex >= displayHeroSlides.length) setHeroIndex(0)
  }, [displayHeroSlides.length, heroIndex])

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion || displayHeroSlides.length < 2) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setHeroIndex((current) => (current + 1) % displayHeroSlides.length)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [displayHeroSlides.length])

  return (
    <>
      <section className="home-hero">
        <div className="hero-carousel">
          {displayHeroSlides.map((slide, index) => slide.image && <picture className={index === heroIndex ? 'is-active' : ''} aria-hidden={index !== heroIndex} key={`${slide.image}-${index}`}>
            {slide.mobileImage && <source media="(max-width: 600px)" srcSet={slide.mobileImage} />}
            <img src={slide.image} alt={index === heroIndex ? slide.alt : ''} style={{ objectPosition: slide.position }} />
          </picture>)}
        </div>
        <div className="hero-overlay" aria-hidden="true" style={{ '--home-hero-overlay': displayHeroSlides[heroIndex].overlay / 100 } as CSSProperties} />
        <div className="page-width hero-content">
          <h1 className="home-hero-sr-only">Neo Agency</h1>
          <Reveal className="hero-copy">
            <div className="hero-actions">
              <Link className="button button-gold" to={homeHeroButtonUrl || '/kontak'}>{homeHeroButton || 'Hubungi Neo Agency'}</Link>
              <a className="hero-secondary" href="#tentang">Kenali Neo Agency</a>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="needs-strip" aria-label="Pilihan kebutuhan">
        <div className="page-width needs-panel">
          <div className="needs-heading">
            <div><span className="eyebrow">{homeNeeds?.eyebrow || 'Pilihan kebutuhan'}</span><h2>{homeNeeds?.title || 'Temukan jalur yang sesuai'}</h2></div>
            <p>{homeNeeds?.body || 'Pilih kebutuhan Anda untuk melihat informasi yang lebih relevan.'}</p>
          </div>
          <div className="needs-grid">
            {managedAudiences.map((item, index) => {
              const Icon = audienceIcons[index]
              return <Link className="need-link" to={item.href} key={item.number}><Icon aria-hidden="true" /><div><small>{item.number}</small><strong>{item.title}</strong><span>{item.text}</span></div></Link>
            })}
          </div>
        </div>
      </section>

      <section className="hero-metrics" aria-label="Catatan pertumbuhan True Agency">
        <div className="page-width"><span className="eyebrow">Profil mitra · True Agency</span></div>
        <div className="page-width hero-metrics-grid">
          {managedMetrics.map((metric, index) => (
            <Reveal className="hero-metric" key={metric.value} delay={index * 90}>
              <AnimatedMetric value={metric.value} countTo={metric.countTo} startFrom={metric.startFrom} suffix={metric.suffix} />
              <p>{metric.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className={`home-about section-space${managedHomeAboutImage ? '' : ' without-media'}${homeAboutHasCopy ? '' : ' is-media-only'}`} id="tentang">
        <div className="page-width about-layout">
          {homeAboutHasCopy && <Reveal className="about-copy">
            {homeAboutEyebrow && <span className="eyebrow">{homeAboutEyebrow}</span>}
            {homeAboutTitle && <h2>{homeAboutTitle}</h2>}
            {homeAboutBody && <p>{homeAboutBody}</p>}
            {homeAboutButton && <a className="text-link" href={managedHomeAbout?.button_url && !['/#visi-misi', '#visi-misi'].includes(managedHomeAbout.button_url) ? managedHomeAbout.button_url : '/visi-misi'}>{homeAboutButton}</a>}
          </Reveal>}
          {managedHomeAboutImage && <Reveal className="about-photo-composition" delay={100}>
            <figure className="about-photo-main"><img src={managedHomeAboutImage} alt={managedHomeAbout?.image_alt || 'Ruang pertemuan'} /></figure>

            <span className="about-year">Berdiri sejak<b>2016</b></span>
          </Reveal>}
        </div>
      </section>

      <section className="vision-preview section-space" id="visi-misi">
        <div className="page-width vision-preview-grid">
          <Reveal className="vision-statement"><span className="eyebrow eyebrow-light">{homeVision?.eyebrow || 'Visi Neo Agency'}</span><h2>“{homeVision?.title || vision}”</h2></Reveal>
          <div className="mission-list">
            {homeVision?.body && <p className="vision-admin-body">{homeVision.body}</p>}
            <span className="mission-label">3 misi mulia</span>
            {missions.map(([number, title], index) => <Reveal className="mission-row" key={number} delay={index * 70}><span>{number}</span><strong>{title}</strong></Reveal>)}
          </div>
        </div>
      </section>

      <section className="home-journey section-space" id="perjalanan">
        <div className="page-width home-journey-heading">
          <Reveal><span className="eyebrow">{homeJourney?.eyebrow || 'Perjalanan dan penghargaan'}</span><h2>{homeJourney?.title || 'Setiap pencapaian tumbuh dari proses bersama'}</h2></Reveal>
          <Reveal delay={80}><p>{homeJourney?.body || 'Dokumentasi ini merupakan bagian dari perjalanan individu, pemimpin, dan tim di lingkungan True Agency.'}</p></Reveal>
        </div>
        <div className="page-width"><AwardShowcaseCarousel /></div>
        <div className="page-width"><JourneyArchive entries={journeyArchiveEntries} /></div>
      </section>

      <section className="closing-cta"><div className="page-width closing-cta-inner"><div><span className="eyebrow">{homeClosing?.eyebrow || 'Mari terhubung'}</span><h2>{homeClosing?.title || 'Mulai dari percakapan yang tepat'}</h2></div><div><p>{homeClosing?.body || 'Ceritakan kebutuhan Anda. Tim Neo Agency akan membantu mengarahkan pada informasi dan jalur konsultasi yang tersedia.'}</p><Link className="button button-dark" to={homeClosing?.button_url || '/kontak?interest=Informasi%20umum'}>{homeClosing?.button_label || 'Hubungi kami'}</Link></div></div></section>
    </>
  )
}
