import { useState, type CSSProperties, type ReactNode } from 'react'
import { Reveal } from './Reveal'

interface PageHeroProps {
  eyebrow: string
  title: ReactNode
  description: string
  index: string
  image?: string
  mobileImage?: string
  imageAlt?: string
  imagePosition?: string
  overlayStrength?: number
}

function PageHeroMedia({ image, mobileImage, imageAlt, onError }: { image: string; mobileImage?: string; imageAlt: string; onError: () => void }) {
  const [ready, setReady] = useState(false)

  return (
    <picture className={`page-hero-media${ready ? ' is-ready' : ''}`}>
      {mobileImage && <source media="(max-width: 600px)" srcSet={mobileImage} />}
      <img src={image} alt={imageAlt} decoding="async" onLoad={() => setReady(true)} onError={onError} />
    </picture>
  )
}

export function PageHero({ eyebrow, title, description, image, mobileImage, imageAlt = '', imagePosition = 'center center', overlayStrength = 58 }: PageHeroProps) {
  const [failedImage, setFailedImage] = useState('')
  const visibleImage = image && image !== failedImage ? image : undefined
  const style = {
    '--page-hero-position': imagePosition,
    '--page-hero-overlay': Math.max(0, Math.min(85, overlayStrength)) / 100,
  } as CSSProperties
  const hasCopy = Boolean(eyebrow.trim() || title || description.trim())

  return (
    <section className={`page-hero${visibleImage ? ' has-media' : ''}${hasCopy ? '' : ' is-media-only'}`} style={style}>
      {visibleImage && <PageHeroMedia key={`${visibleImage}|${mobileImage || ''}`} image={visibleImage} mobileImage={mobileImage} imageAlt={imageAlt} onError={() => setFailedImage(visibleImage)} />}
      {visibleImage && hasCopy && <div className="page-hero-overlay" aria-hidden="true" />}
      {hasCopy && <div className="page-width page-hero-grid">
        <Reveal className="page-hero-copy">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          {title && <h1>{title}</h1>}
          {description && <p className="page-hero-description">{description}</p>}
        </Reveal>
      </div>}
    </section>
  )
}
