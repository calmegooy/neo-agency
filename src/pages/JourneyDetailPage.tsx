import { ArrowLeft, ArrowRight, CalendarDays, ExternalLink } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { defaultJourneyRecords, normalizeJourneyEntries } from '../data/journeyEntries'
import { usePublicResourceState, type JourneyRecord } from '../lib/cms'

export function JourneyDetailPage() {
  const { slug = '' } = useParams()
  const journeys = usePublicResourceState<JourneyRecord>('journeys', defaultJourneyRecords)
  const entries = useMemo(() => normalizeJourneyEntries(journeys.items.filter((item) => item.status !== 'hidden')), [journeys.items])
  const entry = entries.find((item) => item.slug === slug)
  const headerImage = entry?.photos[0]?.src
  const related = entry ? entries.filter((item) => item.slug !== entry.slug).slice(0, 3) : []

  useEffect(() => {
    if (entry) document.title = `${entry.title} | Neo Agency`
  }, [entry])

  if (!entry && journeys.loading && !journeys.ready) {
    return <section className="journey-detail-status"><span>Memuat koleksi...</span></section>
  }

  if (!entry) {
    return (
      <section className="journey-not-found">
        <div className="page-width">
          <span className="eyebrow">Perjalanan True Agency</span>
          <h1>Koleksi tidak ditemukan</h1>
          <p>Halaman yang Anda cari mungkin sudah dipindahkan atau belum tersedia.</p>
          <Link className="button button-dark" to="/#perjalanan">Kembali ke perjalanan</Link>
        </div>
      </section>
    )
  }

  return (
    <article className="journey-detail">
      <header className={`journey-detail-header${headerImage ? ' has-image' : ''}`}>
        {headerImage && (
          <img className="journey-detail-header-image" src={headerImage} alt="" width={1920} height={1072} fetchPriority="high" />
        )}
        <div className="page-width">
          <Link className="journey-detail-back" to="/#perjalanan"><ArrowLeft aria-hidden="true" />Kembali ke perjalanan</Link>
          <div className="journey-detail-meta"><span>{entry.category}</span><span><CalendarDays aria-hidden="true" />{entry.year}</span></div>
          <h1>{entry.title}</h1>
          <p>{entry.description}</p>
          <small>Arsip True Agency · Gambar ilustrasi</small>
        </div>
      </header>

      <div className="page-width journey-detail-layout">
        <main className="journey-detail-main">
          <Reveal className="journey-detail-cover">
            <img src={entry.photos[0].src} alt={entry.photos[0].alt} />
          </Reveal>

          <div className="journey-detail-body">
            {entry.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>

          {entry.externalUrl && (
            <a className="journey-external-link" href={entry.externalUrl} target="_blank" rel="noreferrer">Lihat informasi terkait<ExternalLink aria-hidden="true" /></a>
          )}
        </main>

        <aside className="journey-related" aria-labelledby="journey-related-title">
          <span className="eyebrow">Koleksi lainnya</span>
          <h2 id="journey-related-title">Perjalanan terbaru</h2>
          <div>
            {related.map((item) => (
              <Link to={`/perjalanan/${item.slug}`} key={item.slug}>
                <img src={item.photos[0].src} alt="" loading="lazy" />
                <span><small>{item.category} · {item.year}</small><strong>{item.title}</strong></span>
                <ArrowRight aria-hidden="true" />
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </article>
  )
}
