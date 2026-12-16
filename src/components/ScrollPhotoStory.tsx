import { useEffect, useRef, useState } from 'react'
import type { PageSectionRecord } from '../lib/cms'

type Chapter = Pick<PageSectionRecord, 'eyebrow' | 'title' | 'body' | 'image_url' | 'image_alt' | 'image_position'>

export function ScrollPhotoStory({ chapters }: { chapters: Chapter[] }) {
  const chapterRefs = useRef<Array<HTMLElement | null>>([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    const update = () => {
      const focus = window.innerHeight * .53
      let nearest = 0
      let distance = Number.POSITIVE_INFINITY
      chapterRefs.current.forEach((element, index) => {
        if (!element) return
        const rect = element.getBoundingClientRect()
        const delta = Math.abs(rect.top + rect.height / 2 - focus)
        if (delta < distance) { distance = delta; nearest = index }
      })
      setActive(nearest)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [chapters.length])

  if (!chapters.length) return null

  return <section className="scroll-story" aria-label="Cerita Neo Agency melalui foto">
    <div className="scroll-story-grid page-width">
      <div className="scroll-story-sticky">
        <div className="scroll-story-media">
          {chapters.map((chapter, index) => <img
            key={chapter.image_url + index}
            src={chapter.image_url}
            alt={chapter.image_alt || chapter.title}
            style={{ objectPosition: chapter.image_position || 'center center' }}
            className={active === index ? 'is-active' : ''}
            aria-hidden={active !== index}
          />)}
          <span className="scroll-story-counter">{String(active + 1).padStart(2, '0')} <i /> {String(chapters.length).padStart(2, '0')}</span>
        </div>
      </div>
      <div className="scroll-story-chapters">
        {chapters.map((chapter, index) => <article
          className={active === index ? 'scroll-story-chapter is-active' : 'scroll-story-chapter'}
          key={chapter.title + index}
          ref={(element) => { chapterRefs.current[index] = element }}
        >
          <span className="scroll-story-index">{String(index + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}</span>
          {chapter.eyebrow && <span className="eyebrow">{chapter.eyebrow}</span>}
          <h2>{chapter.title}</h2>
          <p>{chapter.body}</p>
          <img className="scroll-story-mobile-image" src={chapter.image_url} alt={chapter.image_alt || chapter.title} />
        </article>)}
      </div>
    </div>
  </section>
}
