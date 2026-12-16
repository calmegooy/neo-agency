import { ArrowRight, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHero } from '../components/PageHero'
import { PhotoCollectionCarousel } from '../components/PhotoCollectionCarousel'
import { Reveal } from '../components/Reveal'
import { ScrollPhotoStory } from '../components/ScrollPhotoStory'
import { foundations, missions, vision } from '../data/siteContent'
import { usePageSections } from '../lib/cms'

const documentationCollections = [
  {
    category: 'Pengembangan tim',
    title: 'Ruang belajar yang tumbuh bersama',
    description: 'Dokumentasi presentasi, diskusi, dan proses pengembangan di lingkungan Neo Agency.',
    photos: [
      { src: '/assets/office/meeting.webp', alt: 'Sesi pengembangan tenaga pemasar Neo Agency' },
      { src: '/assets/office/workspace.webp', alt: 'Presentasi pada kegiatan pengembangan profesional' },
      { src: '/assets/office/meeting.webp', alt: 'Seminar bisnis yang diikuti tim Neo Agency' },
      { src: '/assets/office/meeting.webp', alt: 'Kegiatan belajar bersama di lingkungan Neo Agency' },
    ],
  },
  {
    category: 'Kegiatan profesional',
    title: 'Pertemuan yang memperluas wawasan',
    description: 'Dokumentasi kegiatan industri dan pertemuan profesional yang diikuti tim Neo Agency.',
    photos: [
      { src: '/assets/office/lounge.webp', alt: 'Seminar kesehatan yang diikuti tim Neo Agency' },
      { src: '/assets/office/workspace.webp', alt: 'Pertemuan profesional dengan peserta perusahaan' },
      { src: '/assets/office/consultation.webp', alt: 'Kegiatan profesional di ruang pertemuan' },
      { src: '/assets/office/lounge.webp', alt: 'Pertemuan perusahaan yang diikuti tim Neo Agency' },
    ],
  },
  {
    category: 'Aktivitas agency',
    title: 'Hadir lebih dekat dengan masyarakat',
    description: 'Kegiatan agency menjadi ruang untuk berbagi informasi dan membangun hubungan secara langsung.',
    photos: [
      { src: '/assets/office/closing.webp', alt: 'Stan asuransi pada kegiatan publik' },
      { src: '/assets/awards/koleksi-piala.jpeg', alt: 'Penerima apresiasi pada kegiatan Booster Activity Neo Agency' },
    ],
  },
]

export function VisionPage() {
  const [activeFoundation, setActiveFoundation] = useState(0)
  const sections = usePageSections('home')
  const homeVision = sections.home_vision
  const homeFoundations = sections.home_foundations
  const homeGallery = sections.home_gallery
  const gallerySections = [sections.home_gallery_1, sections.home_gallery_2, sections.home_gallery_3]
  const managedDocumentationCollections = gallerySections
    .filter((section) => section?.image_url)
    .map((section) => ({
      category: section!.eyebrow,
      title: section!.title,
      description: section!.body,
      photos: [{ src: section!.image_url, alt: section!.title }],
    }))
  const displayDocumentationCollections = gallerySections.some(Boolean) ? managedDocumentationCollections : documentationCollections
  const storyDefaults = [
    { eyebrow: 'Ruang pengembangan', title: 'Tumbuh melalui pertemuan yang nyata', body: 'Belajar, berdiskusi, dan berbagi pengalaman menjadi bagian dari perjalanan tim Neo Agency.', image_url: '/assets/office/meeting.webp', image_alt: 'Kegiatan pengembangan tim Neo Agency', image_position: 'center center' },
    { eyebrow: 'Penghargaan', title: 'Pencapaian yang menyimpan cerita', body: 'Penghargaan ini mendokumentasikan kontribusi pada Komite MDRT 2022.', image_url: '/assets/awards/mdrt-2022-committee-red-stage.webp', image_alt: 'Plakat dan medali penghargaan Komite MDRT 2022', image_position: 'center center' },
    { eyebrow: 'Bersama tim', title: 'Setiap langkah dijalani bersama', body: 'Dokumentasi kegiatan memperlihatkan orang-orang dan proses di balik Neo Agency.', image_url: '/assets/awards/koleksi-piala.jpeg', image_alt: 'Tim Neo Agency', image_position: 'center center' },
  ]
  const storyChapters = storyDefaults.map((fallback, index) => {
    const managed = sections['home_story_' + (index + 1)]
    return managed ? { ...fallback, ...managed } : fallback
  }).filter((chapter) => chapter.image_url && chapter.title)


  return (
    <>
      <PageHero index="02" eyebrow="Visi dan misi Neo Agency" title={<>Arah yang jelas.<br />Pertumbuhan yang <span>bermakna.</span></>} description="Visi dan misi menjadi landasan pelayanan, pengembangan manusia, dan perjalanan Neo Agency ke depan." />

      <section className="vision-detail section-space" id="visi-misi">
        <div className="page-width vision-detail-grid">
          <Reveal className="vision-detail-copy"><span className="eyebrow">{homeVision?.eyebrow || "Visi Neo Agency"}</span><h2>{homeVision?.title || vision}</h2>{homeVision?.body && <p>{homeVision.body}</p>}</Reveal>
          <div className="vision-detail-image"><img src="/assets/office/consultation.webp" alt="Diskusi dan pengembangan tim Neo Agency" /><span>Diskusi & pengembangan tim</span></div>
        </div>
        <div className="page-width mission-detail-grid">
          <span className="mission-detail-label">Tiga misi mulia</span>
          {missions.map(([number, title], index) => <Reveal className="mission-detail-item" key={number} delay={index * 70}><span>{number}</span><h3>{title}</h3></Reveal>)}
        </div>
      </section>

      <section className="foundation-section section-space" id="arah-pengembangan">
        <div className="page-width foundation-heading">
          <Reveal><span className="eyebrow">{homeFoundations?.eyebrow || 'Arah pengembangan'}</span><h2>{homeFoundations?.title || 'Empat landasan untuk pertumbuhan berkelanjutan'}</h2></Reveal>
          <Reveal delay={100}><p>{homeFoundations?.body || 'Neo Agency menempatkan pengembangan manusia, lingkungan profesional, kebutuhan nasabah, dan pertumbuhan jangka panjang dalam satu arah yang saling mendukung.'}</p></Reveal>
        </div>
        <div className="page-width foundation-showcase">
          <div className="foundation-tabs" aria-label="Pilih landasan pengembangan">
            {foundations.map((item, index) => (
              <button
                className={index === activeFoundation ? 'foundation-tab is-active' : 'foundation-tab'}
                type="button"
                key={item.number}
                aria-pressed={index === activeFoundation}
                aria-controls="foundation-detail"
                onClick={() => setActiveFoundation(index)}
              >
                <span>{item.number}</span>
                <span><small>{item.label}</small><strong>{item.title}</strong></span>
                <ChevronRight aria-hidden="true" />
              </button>
            ))}
          </div>
          <Reveal className="foundation-detail" delay={90}>
            <div
              className="foundation-detail-content"
              id="foundation-detail"
              key={foundations[activeFoundation].number}
              aria-live="polite"
            >
              <div className="foundation-detail-topline">
                <span>{foundations[activeFoundation].label}</span>
                <small>{String(activeFoundation + 1).padStart(2, '0')} / {String(foundations.length).padStart(2, '0')}</small>
              </div>
              <h3>{foundations[activeFoundation].title}</h3>
              <p>{foundations[activeFoundation].text}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <ScrollPhotoStory chapters={storyChapters} />

      <section className="documentation-gallery section-space" aria-labelledby="documentation-gallery-title">
        <div className="page-width documentation-gallery-heading">
          <Reveal><span className="eyebrow">{homeGallery?.eyebrow || 'Kegiatan dan dokumentasi'}</span><h2 id="documentation-gallery-title">{homeGallery?.title || 'Cerita Neo Agency melalui foto'}</h2></Reveal>
          <Reveal delay={80}><p>{homeGallery?.body || 'Setiap koleksi menyatukan beberapa foto dari kegiatan yang sama agar dokumentasi tetap teratur, tidak berulang, dan mudah dijelajahi.'}</p></Reveal>
        </div>
        <div className="page-width collection-grid">
          {displayDocumentationCollections.map((collection, index) => <Reveal key={collection.title} delay={index * 70}><PhotoCollectionCarousel {...collection} /></Reveal>)}
        </div>
      </section>

      <section className="simple-cta"><div className="page-width simple-cta-inner"><h2>Building People. Serving Families. Growing Together.</h2><Link className="button button-dark" to="/kontak">Terhubung dengan kami <ArrowRight size={17} /></Link></div></section>
    </>
  )
}
