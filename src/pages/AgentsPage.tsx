import { Link } from 'react-router-dom'
import { PageHero } from '../components/PageHero'
import { Reveal } from '../components/Reveal'
import { usePageSectionsState } from '../lib/cms'

const supportSystem = [
  {
    title: 'Komunitas yang positif',
    text: 'Ruang untuk bertukar pengalaman, membangun relasi, dan menjalani proses bersama orang-orang yang memiliki semangat berkembang.',
  },
  {
    title: 'Pendampingan leader',
    text: 'Leader berpengalaman membantu calon tenaga pemasar memahami proses kerja dan membangun kebiasaan profesional.',
  },
  {
    title: 'Pelatihan berkelanjutan',
    text: 'Pengembangan dilakukan melalui pelatihan di Neo Agency serta program yang tersedia dari kantor pusat.',
  },
]

export function AgentsPage() {
  const { sections, ready: sectionsReady, error: sectionsError } = usePageSectionsState('career')
  const useFallbackItems = !sectionsReady || sectionsError
  const managedSupport = supportSystem.map((item, index) => {
    const section = sections[`career_support_${index + 1}`]
    return section ? { title: section.title, text: section.body } : useFallbackItems ? item : null
  }).filter((item): item is (typeof supportSystem)[number] => item !== null)
  const managedRewards = ['Recognition atas pencapaian', 'Program reward sesuai ketentuan'].map((item, index) => {
    const section = sections[`career_reward_${index + 1}`]
    return section ? section.title : useFallbackItems ? item : null
  }).filter((item): item is string => item !== null)
  const careerHero = sections.career_hero
  const careerIntro = sections.career_intro
  const careerSupport = sections.career_support
  const careerRewards = sections.career_rewards
  const careerClosing = sections.career_closing
  const careerHeroImage = careerHero ? careerHero.image_url || undefined : sectionsReady ? '/assets/office/meeting.webp' : undefined
  const careerIntroImage = careerIntro ? careerIntro.image_url || undefined : '/assets/awards/koleksi-piala.jpeg'
  const careerRewardImage = careerRewards ? careerRewards.image_url || undefined : '/assets/awards/mdrt-2022-plaque-red-stage.webp'
  const careerIntroEyebrow = careerIntro ? careerIntro.eyebrow : 'Peluang bergabung'
  const careerIntroTitle = careerIntro ? careerIntro.title : 'Mengenal peluang bertumbuh bersama Neo Agency.'
  const careerIntroBody = careerIntro ? careerIntro.body : 'Halaman ini menjadi pengantar bagi pribadi yang ingin mengenal lingkungan pengembangan, cara kerja, dan proses awal untuk terhubung dengan Neo Agency.'
  const careerIntroButton = careerIntro ? careerIntro.button_label : 'Tanyakan proses bergabung'
  const careerIntroHasCopy = Boolean(careerIntroEyebrow.trim() || careerIntroTitle.trim() || careerIntroBody.trim() || careerIntroButton.trim())
  const careerRewardEyebrow = careerRewards ? careerRewards.eyebrow : 'Reward & recognition'
  const careerRewardTitle = careerRewards ? careerRewards.title : 'Setiap pencapaian memiliki bentuk penghargaan yang berbeda'
  const careerRewardBody = careerRewards ? careerRewards.body : 'Recognition serta reward mengikuti pencapaian dan ketentuan program yang berlaku.'
  const careerRewardHasCopy = Boolean(careerRewardEyebrow.trim() || careerRewardTitle.trim() || careerRewardBody.trim())
  const careerClosingEyebrow = careerClosing ? careerClosing.eyebrow : 'Langkah pertama'
  const careerClosingTitle = careerClosing ? careerClosing.title : 'Kenali Neo Agency dan ajukan pertanyaan Anda'
  const careerClosingBody = careerClosing ? careerClosing.body : 'Isi formulir minat untuk memulai percakapan dengan tim Neo Agency mengenai New Business Opportunity.'
  const careerClosingButton = careerClosing ? careerClosing.button_label : 'Isi formulir minat'
  const careerClosingHasCopy = Boolean(careerClosingEyebrow.trim() || careerClosingTitle.trim() || careerClosingBody.trim() || careerClosingButton.trim())

  return (
    <div className="career-page">
      <PageHero
        key={`career:${careerHeroImage || 'text-only'}`}
        index="04"
        eyebrow={careerHero ? careerHero.eyebrow : 'Karier & New Business Opportunity'}
        title={careerHero ? careerHero.title : <>Bangun bisnis dan bertumbuh bersama <span>Neo Agency</span></>}
        description={careerHero ? careerHero.body : 'Kenali peluang menjadi tenaga pemasar, sistem pendampingan, serta lingkungan pengembangan yang tersedia di Neo Agency.'}
        image={careerHeroImage}
        mobileImage={careerHero?.mobile_image_url}
        imageAlt={careerHero?.image_alt || 'Pengembangan dan pendampingan tim Neo Agency'}
        imagePosition={careerHero?.image_position || 'center top'}
        overlayStrength={careerHero?.overlay_strength ?? 58}
      />

      <section className="nbo-intro section-space">
        <div className={`page-width nbo-intro-grid${careerIntroImage ? '' : ' without-media'}${careerIntroHasCopy ? '' : ' is-media-only'}`}>
          {careerIntroHasCopy && <Reveal className="nbo-intro-copy">
            {careerIntroEyebrow && <span className="eyebrow">{careerIntroEyebrow}</span>}
            {careerIntroTitle && <h2>{careerIntroTitle}</h2>}
            {careerIntroBody && <p>{careerIntroBody}</p>}
            {careerIntroButton && <Link className="button button-dark" to={careerIntro?.button_url || '/kontak?interest=Karier%20dan%20NBO'}>{careerIntroButton}</Link>}
          </Reveal>}
          {careerIntroImage && <Reveal className="nbo-intro-photo" delay={100}>
            <img src={careerIntroImage} alt="Kebersamaan dan pengembangan tim Neo Agency" />
            {careerIntroHasCopy && <span>Lingkungan pengembangan Neo Agency</span>}
          </Reveal>}
        </div>
      </section>

      <section className="nbo-support section-space">
        <div className="page-width nbo-support-heading">
          <Reveal><span className="eyebrow eyebrow-light">{careerSupport?.eyebrow || 'Ekosistem pendukung'}</span><h2>{careerSupport?.title || 'Anda menjalani proses bersama tim'}</h2></Reveal>
          <Reveal delay={80}><p>{careerSupport?.body || 'Dukungan diberikan melalui komunitas, pendampingan, dan pembelajaran secara bertahap.'}</p></Reveal>
        </div>
        <div className="page-width nbo-support-grid">
          {managedSupport.map((item, index) => <Reveal className="nbo-support-item" delay={index * 70} key={item.title}>
            <span className="nbo-support-number">0{index + 1}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </Reveal>)}
        </div>
      </section>

      <section className="nbo-reward section-space">
        <div className={`page-width nbo-reward-grid${careerRewardImage ? '' : ' without-media'}${careerRewardHasCopy ? '' : ' is-media-only'}`}>
          {careerRewardImage && <Reveal className="nbo-reward-gallery">
            <img className="nbo-reward-main" src={careerRewardImage} alt="MDRT Experience 2026 qualifier Neo Agency" />
            <img className="nbo-reward-small" src="/assets/office/meeting.webp" alt="Star Club Leader Prague 2025 Neo Agency" />
          </Reveal>}
          {careerRewardHasCopy && <Reveal className="nbo-reward-copy" delay={100}>
            {careerRewardEyebrow && <span className="eyebrow">{careerRewardEyebrow}</span>}
            {careerRewardTitle && <h2>{careerRewardTitle}</h2>}
            {careerRewardBody && <p>{careerRewardBody}</p>}
            <div className="nbo-reward-points">{managedRewards.map((item, index) => <span key={index}><b>0{index + 1}</b>{item}</span>)}</div>
          </Reveal>}
        </div>
      </section>

      <section className={`career-invite nbo-closing${careerClosingHasCopy ? '' : ' is-media-only'}`}>
        <div className="career-photo" style={careerClosing?.image_url ? { backgroundImage: `url(${careerClosing.image_url})` } : undefined} aria-hidden="true" />
        {careerClosingHasCopy && <div className="career-overlay" aria-hidden="true" />}
        {careerClosingHasCopy && <div className="page-width career-content"><Reveal>{careerClosingEyebrow && <span>{careerClosingEyebrow}</span>}{careerClosingTitle && <h2>{careerClosingTitle}</h2>}{careerClosingBody && <p>{careerClosingBody}</p>}{careerClosingButton && <Link className="button button-light" to={careerClosing?.button_url || '/kontak?interest=Karier%20dan%20NBO'}>{careerClosingButton}</Link>}</Reveal></div>}
      </section>
    </div>
  )
}
