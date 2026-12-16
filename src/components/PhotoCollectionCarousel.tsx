import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

export interface CollectionPhoto {
  src: string
  alt: string
}

interface PhotoCollectionCarouselProps {
  category: string
  title: string
  description: string
  photos: CollectionPhoto[]
  href?: string
}

export function PhotoCollectionCarousel({ category, title, description, photos, href }: PhotoCollectionCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const hasMultiplePhotos = photos.length > 1
  const hasCopy = Boolean(category.trim() || title.trim() || description.trim() || href)

  function showPrevious() {
    setActiveIndex((current) => (current - 1 + photos.length) % photos.length)
  }

  function showNext() {
    setActiveIndex((current) => (current + 1) % photos.length)
  }

  return (
    <article className={`collection-card${hasCopy ? '' : ' is-media-only'}`}>
      <div className="collection-card-media">
        {photos.map((photo, index) => (
          <img
            className={index === activeIndex ? 'is-active' : ''}
            src={photo.src}
            alt={photo.alt}
            loading={activeIndex === index ? 'eager' : 'lazy'}
            key={photo.src}
          />
        ))}

        {hasMultiplePhotos && (
          <>
            <div className="collection-card-controls">
              <button type="button" onClick={showPrevious} aria-label={`Foto sebelumnya dari ${title}`}><ChevronLeft /></button>
              <button type="button" onClick={showNext} aria-label={`Foto berikutnya dari ${title}`}><ChevronRight /></button>
            </div>
            <div className="collection-card-dots" aria-label={`Pilih foto untuk ${title}`}>
              {photos.map((photo, index) => (
                <button
                  type="button"
                  className={index === activeIndex ? 'is-active' : ''}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Tampilkan foto ${index + 1} dari ${photos.length}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                  key={photo.src}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {hasCopy && <div className="collection-card-copy">
        {category && <span>{category}</span>}
        {title && <h3>{title}</h3>}
        {description && <p>{description}</p>}
        {href && <a className="collection-card-link" href={href} target="_blank" rel="noreferrer">Lihat informasi terkait</a>}
        <small>{String(activeIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</small>
      </div>}
    </article>
  )
}
