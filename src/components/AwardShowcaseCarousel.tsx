import { useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from 'react'

const awards = [
  {
    image: '/assets/awards/koleksi-piala.jpeg',
    alt: 'Deretan koleksi piala milik True Agency',
    title: 'Koleksi Piala True Agency',
    description: 'Dokumentasi piala dan plakat yang menjadi bagian dari perjalanan True Agency.',
  },
  {
    image: '/assets/awards/01-mdrt-member-2021-2022.webp',
    alt: 'Plakat MDRT Member 2021 dan 2022',
    title: 'MDRT Member 2021–2022',
    description: 'Plakat MDRT Member dalam koleksi penghargaan True Agency.',
  },
  {
    image: '/assets/awards/04-collection-plates-budapest-salzburg.webp',
    alt: 'Koleksi piring penghargaan perjalanan Budapest dan Salzburg',
    title: 'Penghargaan perjalanan',
    description: 'Dokumentasi penghargaan perjalanan Budapest dan Salzburg.',
  },
  {
    image: '/assets/awards/mdrt-2022-committee-red-stage.webp',
    alt: 'Plakat Komite MDRT 2022',
    title: 'Komite MDRT 2022',
    description: 'Plakat apresiasi kontribusi pada Komite MDRT 2022.',
  },
]

function positionFor(index: number, activeIndex: number) {
  const forward = (index - activeIndex + awards.length) % awards.length
  return forward > awards.length / 2 ? forward - awards.length : forward
}

export function AwardShowcaseCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const pointerStart = useRef<{ x: number; id: number } | null>(null)
  const wheelState = useRef({ distance: 0, lastEvent: 0, lastMove: 0 })

  function moveTo(index: number) {
    setActiveIndex((index + awards.length) % awards.length)
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('a, button')) return
    pointerStart.current = { x: event.clientX, id: event.pointerId }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (pointerStart.current?.id !== event.pointerId) return
    const distance = pointerStart.current.x - event.clientX
    if (Math.abs(distance) > 45) moveTo(activeIndex + (distance > 0 ? 1 : -1))
    pointerStart.current = null
  }

  function onWheel(event: WheelEvent<HTMLDivElement>) {
    if (Math.abs(event.deltaX) < Math.abs(event.deltaY) * 1.2 || Math.abs(event.deltaX) < 2) return
    event.preventDefault()
    const now = performance.now()
    const state = wheelState.current
    if (now - state.lastEvent > 250) state.distance = 0
    state.lastEvent = now
    if (now - state.lastMove < 480) return
    state.distance += event.deltaX
    if (Math.abs(state.distance) < 65) return
    moveTo(activeIndex + (state.distance > 0 ? 1 : -1))
    state.distance = 0
    state.lastMove = now
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      moveTo(activeIndex + (event.key === 'ArrowRight' ? 1 : -1))
    }
  }

  return (
    <div className="award-showcase" aria-label="Koleksi Piala True Agency">
      <div
        className="award-showcase-stage"
        role="region"
        aria-roledescription="carousel"
        aria-label="Foto koleksi piala True Agency"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { pointerStart.current = null }}
        onWheel={onWheel}
      >
        {awards.map((award, index) => {
          const position = positionFor(index, activeIndex)
          const active = position === 0
          const visible = Math.abs(position) <= 1
          return (
            <article
              className={'award-showcase-card' + (active ? ' is-active' : '') + (visible ? '' : ' is-away')}
              aria-hidden={!active}
              style={{
                transform: 'translateX(calc(-50% + ' + position * 92 + '%)) scale(' + (active ? 1 : .88) + ')',
                zIndex: active ? 3 : visible ? 2 : 1,
              }}
              key={award.image}
            >
              <div className="award-showcase-image">
                <img src={award.image} alt={active ? award.alt : ''} loading={index === 0 ? 'eager' : 'lazy'} draggable={false} />
              </div>
              <div className="award-showcase-copy">
                <span>Penghargaan True Agency</span>
                <h4>{award.title}</h4>
                <p>{award.description}</p>
              </div>
            </article>
          )
        })}
      </div>

      <div className="award-showcase-progress" aria-label="Pilih foto penghargaan">
        {awards.map((award, index) => (
          <button
            type="button"
            className={index === activeIndex ? 'is-active' : ''}
            onClick={() => moveTo(index)}
            aria-label={'Tampilkan ' + award.title}
            aria-current={index === activeIndex ? 'true' : undefined}
            key={award.image}
          />
        ))}
      </div>
    </div>
  )
}
