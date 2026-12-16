import { ArrowLeft, ArrowRight, CalendarDays } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { JourneyEntry } from '../data/journeyEntries'

const PAGE_SIZE = 6

function JourneyCard({ entry }: { entry: JourneyEntry }) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const hasGallery = entry.photos.length > 1

  useEffect(() => {
    setPhotoIndex(0)
    if (!hasGallery || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setPhotoIndex((current) => (current + 1) % entry.photos.length)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [entry.slug, entry.photos.length, hasGallery])

  return (
    <article className="journey-card">
      <div className="journey-card-media">
        <Link className="journey-card-image-link" to={`/perjalanan/${entry.slug}`} aria-label={`Buka detail ${entry.title}`}>
          <span className="journey-card-image-track" style={{ transform: `translate3d(-${photoIndex * 100}%, 0, 0)` }}>
            {entry.photos.map((photo, index) => (
              <span className="journey-card-image-slide" aria-hidden={index !== photoIndex} key={`${entry.slug}-photo-${index}`}>
                <img src={photo.src} alt={index === photoIndex ? photo.alt : ''} loading="lazy" />
              </span>
            ))}
          </span>
        </Link>

        {hasGallery && (
          <div className="journey-card-gallery-dots" aria-label={`Foto ${photoIndex + 1} dari ${entry.photos.length}`}>
            {entry.photos.map((photo, index) => (
              <button
                type="button"
                className={index === photoIndex ? 'is-active' : ''}
                onClick={() => setPhotoIndex(index)}
                aria-label={`Tampilkan foto ${index + 1}: ${photo.alt}`}
                aria-pressed={index === photoIndex}
                key={`${entry.slug}-${index}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="journey-card-copy">
        <div className="journey-card-meta"><span>{entry.category}</span><span><CalendarDays aria-hidden="true" />{entry.year}</span></div>
        <h3><Link to={`/perjalanan/${entry.slug}`}>{entry.title}</Link></h3>
        <p>{entry.description}</p>
        <Link className="journey-card-link" to={`/perjalanan/${entry.slug}`}>Lihat selengkapnya<ArrowRight aria-hidden="true" /></Link>
      </div>
    </article>
  )
}

export function JourneyArchive({ entries }: { entries: JourneyEntry[] }) {
  const [page, setPage] = useState(1)

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE))
  const visibleEntries = entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  function goToPage(nextPage: number) {
    setPage(nextPage)
    document.getElementById('perjalanan-koleksi')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="journey-archive" id="perjalanan-koleksi">
      {visibleEntries.length > 0 ? (
        <div className="journey-card-grid">
          {visibleEntries.map((entry) => <JourneyCard entry={entry} key={entry.slug} />)}
        </div>
      ) : (
        <div className="journey-empty-state">
          <span>Belum ada koleksi yang tersedia</span>
          <p>Koleksi perjalanan akan ditampilkan di sini.</p>
        </div>
      )}

      {totalPages > 1 && (
        <nav className="journey-pagination" aria-label="Halaman koleksi perjalanan">
          <button type="button" disabled={page === 1} onClick={() => goToPage(page - 1)} aria-label="Halaman sebelumnya"><ArrowLeft /></button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <button type="button" className={pageNumber === page ? 'is-active' : ''} aria-current={pageNumber === page ? 'page' : undefined} onClick={() => goToPage(pageNumber)} key={pageNumber}>{pageNumber}</button>
          ))}
          <button type="button" disabled={page === totalPages} onClick={() => goToPage(page + 1)} aria-label="Halaman berikutnya"><ArrowRight /></button>
        </nav>
      )}
    </div>
  )
}
