import { useMemo, useState } from 'react'
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Laptop,
  MessageCircle,
  PiggyBank,
  ShieldAlert,
  Users,
  WalletCards,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHero } from '../components/PageHero'
import { publicCopy } from '../lib/publicCopy'
import { Reveal } from '../components/Reveal'
import { usePageSectionsState, usePublicResource, type PageSectionRecord, type ProductRecord } from '../lib/cms'

type IndividualProduct = {
  name: string
  summary: string
  detail: string
  href: string
  image: string
}

type IndividualCategory = {
  id: string
  label: string
  intro: string
  heroImage: string
  heroAlt: string
  buttonLabel?: string
  buttonUrl?: string
  icon: typeof HeartPulse
  products: IndividualProduct[]
}

function ProductName({ name }: { name: string }) {
  const groupAccent = 'Asuransi Kumpulan (Group)'
  if (name.startsWith(`${groupAccent} `)) {
    return (
      <span className="product-wordmark product-wordmark-stacked">
        <b>{groupAccent}</b>
        <span>{name.slice(groupAccent.length + 1)}</span>
      </span>
    )
  }

  const accent = 'Asuransi'
  const hasAccent = name.startsWith(`${accent} `)

  return (
    <span className="product-wordmark">
      <span>{hasAccent ? <><b>{accent}</b>{name.slice(accent.length)}</> : name}</span>
    </span>
  )
}

const individualCategories: IndividualCategory[] = [
  {
    id: 'kesehatan',
    label: 'Kesehatan',
    intro: 'Pilihan perlindungan kesehatan murni tanpa unsur investasi, dengan cakupan dan tingkat manfaat yang berbeda.',
    heroImage: '/assets/products/individual/hero-kesehatan.webp',
    heroAlt: 'Konsultasi kesehatan keluarga bersama dokter',
    icon: HeartPulse,
    products: [
      {
        name: 'PRUWell Medical',
        summary: 'Perlindungan kesehatan komprehensif',
        detail: 'Pilihan manfaat rawat inap dengan wilayah pertanggungan dan plan yang dapat disesuaikan dengan kebutuhan, sesuai ketentuan produk.',
        href: 'https://www.prudential.co.id/id/products/asuransi-kesehatan/pruwell-medical/',
        image: '/assets/products/individual/asuransi-well-medical.webp',
      },
      {
        name: 'PRUSehat',
        summary: 'Perlindungan kesehatan dasar',
        detail: 'Perlindungan untuk kebutuhan perawatan di Indonesia dengan pilihan plan dan manfaat sesuai ketentuan produk.',
        href: 'https://www.prudential.co.id/id/products/asuransi-kesehatan/prusehat/',
        image: '/assets/products/individual/asuransi-sehat.webp',
      },
    ],
  },
  {
    id: 'kritis',
    label: 'Penyakit kritis',
    intro: 'Santunan penyakit kritis membantu menjaga kesiapan finansial ketika kondisi kesehatan menghambat aktivitas dan pekerjaan.',
    heroImage: '/assets/products/individual/hero-penyakit-kritis.webp',
    heroAlt: 'Stetoskop dan catatan medis di ruang konsultasi',
    icon: ShieldAlert,
    products: [
      {
        name: 'PRUCritical Benefit 88',
        summary: 'Perlindungan kondisi kritis hingga usia 88 tahun',
        detail: 'Manfaat dibayarkan sesuai ketentuan ketika tertanggung mengalami kondisi kritis, meninggal dunia, atau tetap hidup pada usia 88 tahun. Pilihan masa bayar tersedia 5, 10, 15 tahun, atau satu kali bayar.',
        href: 'https://www.prudential.co.id/id/products/asuransi-penyakit-kritis/prucritical-benefit-88/',
        image: '/assets/products/individual/asuransi-critical-benefit-88.webp',
      },
      {
        name: 'PRUCritical Amanah',
        summary: 'Perlindungan kondisi kritis dari tahap awal hingga akhir',
        detail: 'Tersedia Plan Basic dan Plan Plus dengan pilihan masa pembayaran 5, 10, atau 15 tahun.',
        href: 'https://www.prudentialsyariah.co.id/id/products/asuransi-penyakit-kritis/prucritical-amanah/',
        image: '/assets/products/individual/asuransi-critical-amanah.webp',
      },
      {
        name: 'PRUSolusi Kondisi Kritis Syariah',
        summary: 'Perlindungan kondisi kritis murni dengan santunan pemulihan',
        detail: 'Perlindungan dapat diperpanjang setiap tahun hingga usia 120 tahun dan mencakup manfaat meninggal dunia sesuai ketentuan produk.',
        href: 'https://www.prudentialsyariah.co.id/id/products/asuransi-penyakit-kritis/prusolusi-kondisi-kritis-syariah/',
        image: '/assets/products/individual/asuransi-solusi-kondisi-kritis-syariah.webp',
      },
      {
        name: 'PRULady',
        summary: 'Perlindungan terhadap risiko kanker payudara',
        detail: 'Tersedia Plan Basic dan Plan Plus dengan pilihan masa pembayaran 5, 10, atau 15 tahun.',
        href: 'https://www.prudential.co.id/id/products/asuransi-penyakit-kritis/prulady/',
        image: '/assets/products/individual/asuransi-lady.webp',
      },
    ],
  },
  {
    id: 'hari-tua',
    label: 'Hari tua',
    intro: 'Perencanaan dana hari tua membantu menjaga kemandirian finansial dan standar hidup pada masa pensiun.',
    heroImage: '/assets/products/individual/hero-hari-tua.webp',
    heroAlt: 'Pasangan senior merencanakan masa pensiun bersama',
    icon: PiggyBank,
    products: [
      {
        name: 'PRUMapan',
        summary: 'Asuransi jiwa dwiguna tradisional',
        detail: 'Menggabungkan Manfaat Dana Mapan dan manfaat meninggal dunia, dengan masa pembayaran premi serta manfaat yang lebih pasti.',
        href: 'https://www.prudential.co.id/id/products/asuransi-jiwa/prumapan/',
        image: '/assets/products/individual/asuransi-mapan.webp',
      },
    ],
  },
  {
    id: 'pendidikan',
    label: 'Pendidikan',
    intro: 'Persiapan dana pendidikan membantu menjaga keberlanjutan rencana belajar anak saat risiko kehidupan terjadi.',
    heroImage: '/assets/products/individual/hero-pendidikan.webp',
    heroAlt: 'Ibu mendampingi anak belajar di rumah',
    icon: GraduationCap,
    products: [
      {
        name: 'PRUCerah',
        summary: 'Asuransi dengan manfaat dana pendidikan',
        detail: 'Menyediakan manfaat dana pendidikan dan manfaat pembebasan kontribusi bagi orang tua sesuai ketentuan produk.',
        href: 'https://www.prudentialsyariah.co.id/id/products/asuransi-pendidikan/prucerah/',
        image: '/assets/products/individual/asuransi-cerah.webp',
      },
    ],
  },
  {
    id: 'endowment',
    label: 'Endowment',
    intro: 'Asuransi dwiguna memadukan perlindungan jiwa dengan manfaat nilai tunai untuk kebutuhan keuangan yang terencana.',
    heroImage: '/assets/products/individual/hero-endowment.webp',
    heroAlt: 'Perencanaan keuangan jangka panjang di rumah',
    icon: WalletCards,
    products: [
      {
        name: 'PRUSmart Plan',
        summary: 'Asuransi endowment dengan peningkatan manfaat nilai tunai',
        detail: 'Tersedia pilihan masa pembayaran 6 atau 8 tahun serta pilihan proses underwriting GIO dan SIO sesuai ketentuan.',
        href: 'https://www.prudential.co.id/id/products/asuransi-jiwa/prusmart-plan/',
        image: '/assets/products/individual/asuransi-smart-plan.webp',
      },
    ],
  },
  {
    id: 'jiwa',
    label: 'Jiwa',
    intro: 'Pilihan perlindungan jiwa tradisional untuk membantu keluarga menghadapi dampak finansial dari risiko meninggal dunia.',
    heroImage: '/assets/products/individual/hero-jiwa.webp',
    heroAlt: 'Keluarga lintas generasi berjalan bersama',
    icon: HeartHandshake,
    products: [
      {
        name: 'PRUFuture',
        summary: 'Asuransi jiwa murni dengan perlindungan hingga usia 100 tahun',
        detail: 'Tersedia pilihan masa pembayaran premi 5, 10, atau 15 tahun.',
        href: 'https://www.prudential.co.id/id/products/asuransi-jiwa/prufuture/',
        image: '/assets/products/individual/asuransi-future.webp',
      },
      {
        name: 'PRUCinta',
        summary: 'Asuransi jiwa murni dengan masa kepesertaan 20 tahun',
        detail: 'Dilengkapi manfaat pengembalian kontribusi sesuai ketentuan produk, dengan masa pembayaran 10 tahun.',
        href: 'https://www.prudentialsyariah.co.id/id/products/asuransi-jiwa/prucinta/',
        image: '/assets/products/individual/asuransi-cinta.webp',
      },
      {
        name: 'PRUAnugerah Syariah',
        summary: 'Perlindungan jiwa hingga usia 120 tahun',
        detail: 'Memberikan santunan asuransi hingga 150% dan Manfaat Dana Usia Mapan sesuai ketentuan produk.',
        href: 'https://www.prudentialsyariah.co.id/id/products/asuransi-jiwa/pruanugerah-syariah/',
        image: '/assets/products/individual/asuransi-anugerah-syariah.webp',
      },
      {
        name: 'PRUHeritage Syariah',
        summary: 'Perlindungan jiwa hingga usia 100 tahun',
        detail: 'Menyediakan peningkatan manfaat meninggal dunia hingga 150% serta pilihan masa pembayaran yang beragam.',
        href: 'https://www.prudentialsyariah.co.id/id/products/asuransi-jiwa/pruheritage-syariah/',
        image: '/assets/products/individual/asuransi-heritage-syariah.webp',
      },
      {
        name: 'PRUTahapan Cemerlang',
        summary: 'Perlindungan jiwa dengan manfaat dana tahapan',
        detail: 'Tersedia Plan Pro dan Plan Max, manfaat pembebasan kontribusi, serta santunan sesuai risiko yang dipertanggungkan.',
        href: 'https://www.prudentialsyariah.co.id/id/products/asuransi-jiwa/prutahapan-cemerlang/',
        image: '/assets/products/individual/asuransi-tahapan-cemerlang.webp',
      },
    ],
  },
]

const corporateSolutions = [
  {
    slug: 'prucorporate',
    eyebrow: 'Sistem paket',
    name: 'Asuransi Kumpulan (Group) Corporate',
    minimum: 'Minimum 5 karyawan',
    image: '/assets/products/group/corporate.jpg',
    imageAlt: 'Tim perusahaan merayakan hasil kerja bersama',
    description: 'Pilihan paket perlindungan bagi badan usaha yang membutuhkan proses awal lebih sederhana.',
    benefits: [
      ['Medical', 'Penggantian biaya rawat inap dengan pilihan manfaat tambahan seperti persalinan, rawat jalan, gigi, dan kacamata.'],
      ['Personal Accident', 'Perlindungan meninggal dunia karena kecelakaan dengan pilihan manfaat cacat tetap total dan biaya medis akibat kecelakaan.'],
      ['Life', 'Perlindungan meninggal dunia karena sakit atau kecelakaan, dengan pilihan tambahan manfaat cacat tetap total atau penyakit kritis.'],
    ],
    href: 'https://www.prudential.co.id/id/products/korporasi/prucorporate/',
  },
  {
    slug: 'pruworks-custom',
    eyebrow: 'Sistem custom',
    name: 'Asuransi Kumpulan (Group) Works Custom',
    minimum: 'Minimum 20 karyawan',
    image: '/assets/products/group/works-custom.jpg',
    imageAlt: 'Tim perusahaan membahas kebutuhan perlindungan karyawan',
    description: 'Perlindungan yang dapat disesuaikan dengan kebutuhan dan struktur manfaat perusahaan.',
    benefits: [
      ['Medical', 'Rawat inap dengan pilihan rawat jalan, persalinan, gigi, kacamata, dan perawatan pencegahan.'],
      ['Personal Accident', 'Perlindungan meninggal dunia karena kecelakaan dengan pilihan manfaat cacat tetap dan penggantian biaya medis.'],
      ['Life', 'Perlindungan jiwa berjangka dengan pilihan manfaat tambahan sesuai kebutuhan perusahaan.'],
    ],
    href: 'https://www.prudential.co.id/id/products/korporasi/pruworks/',
  },
]

function ProductGuidance({ interest, section, className = '' }: { interest: string; section?: PageSectionRecord; className?: string }) {
  return (
    <section className={`product-guidance section-space${className ? ` ${className}` : ''}`}>
      <div className="page-width product-guidance-layout">
        <div className="product-guidance-icon"><MessageCircle /></div>
        <div className="product-guidance-copy">
          <span className="eyebrow">{section?.eyebrow || 'Butuh bantuan memilih?'}</span>
          <h2>{section?.title || 'Bicarakan kebutuhan Anda bersama kami'}</h2>
          <p>{section?.body || 'Setiap kebutuhan perlindungan berbeda. Tim Neo Agency siap membantu menjelaskan pilihan yang tersedia dan mengarahkan Anda ke informasi produk yang sesuai.'}</p>
          <div className="product-guidance-actions">
            <Link className="button button-dark" to={section?.button_url || `/kontak?interest=${encodeURIComponent(interest)}`}>{section?.button_label || 'Konsultasikan kebutuhan'}</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function ProductContext({
  image,
  alt,
  eyebrow,
  title,
  description,
  reverse = false,
  tone = 'paper',
}: {
  image?: string
  alt: string
  eyebrow: string
  title: string
  description: string
  reverse?: boolean
  tone?: 'paper' | 'surface'
}) {
  const hasCopy = Boolean(eyebrow.trim() || title.trim() || description.trim())
  return (
    <section className={`product-context${image ? '' : ' without-media'}${hasCopy ? '' : ' is-media-only'}${reverse ? ' is-reversed' : ''}${tone === 'surface' ? ' is-surface' : ''}`}>
      <div className="page-width product-context-grid">
        {image && <Reveal className="product-context-photo"><img src={image} alt={alt} /></Reveal>}
        {hasCopy && <Reveal className="product-context-copy" delay={80}>
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          {title && <h2>{title}</h2>}
          {description && <p>{description}</p>}
        </Reveal>}
      </div>
    </section>
  )
}

export function IndividualProductsPage() {
  const managedProducts = usePublicResource<ProductRecord>('products', [])
  const { sections, ready: sectionsReady } = usePageSectionsState('individual')
  const hero = sections.individual_hero
  const context = sections.individual_context
  const catalogue = sections.individual_catalogue
  const guidance = sections.individual_guidance
  const displayCategories = useMemo(() => individualCategories.map((category) => {
    const categoryContent = sections[`individual_category_${category.id.replaceAll('-', '_')}`]
    const heroImage = categoryContent?.image_url || category.heroImage
    const heroAlt = categoryContent?.image_alt || category.heroAlt
    const buttonLabel = categoryContent?.button_label || 'Lihat semua produk'
    const buttonUrl = categoryContent?.button_url || '#pilihan-produk'
    const records = managedProducts
      .filter((product) => product.audience === 'individual' && product.category.toLocaleLowerCase('id-ID') === category.label.toLocaleLowerCase('id-ID'))
      .sort((left, right) => left.sort_order - right.sort_order)
    if (!records.length) {
      return {
        ...category,
        label: categoryContent?.title || category.label,
        intro: categoryContent?.body || category.intro,
        heroImage,
        heroAlt,
        buttonLabel,
        buttonUrl,
      }
    }
    return {
      ...category,
      label: categoryContent?.title || category.label,
      intro: categoryContent?.body || category.intro,
      heroImage,
      heroAlt,
      buttonLabel,
      buttonUrl,
      products: records.map((record) => {
        const existing = category.products.find((product) => product.name === record.name)
        return {
          name: record.name,
          summary: existing?.summary || 'Informasi produk',
          detail: record.summary,
          href: record.official_url || existing?.href || '#',
          image: record.image_url || existing?.image || '',
        }
      }),
    }
  }), [managedProducts, sections])
  const [activeCategory, setActiveCategory] = useState(individualCategories[0].id)
  const selectedCategory = displayCategories.find((category) => category.id === activeCategory) ?? displayCategories[0]
  const selectedCategoryIndex = displayCategories.findIndex((category) => category.id === selectedCategory.id)
  const heroImage = hero ? hero.image_url || undefined : sectionsReady ? '/assets/office/lounge.webp' : undefined

  return (
    <>
      <PageHero
        key={`individual:${heroImage || 'text-only'}`}
        index="02"
        eyebrow={hero ? hero.eyebrow : 'Produk individu'}
        title={hero ? hero.title : <>Pilihan perlindungan yang berangkat dari <span>kebutuhan Anda</span></>}
        description={hero ? hero.body : 'Jelajahi kelompok perlindungan untuk kesehatan, penyakit kritis, hari tua, pendidikan, endowment, dan jiwa. Informasi lengkap tetap mengacu pada materi resmi penyedia asuransi.'}
        image={heroImage}
        mobileImage={hero?.mobile_image_url}
        imageAlt={hero?.image_alt || 'Seminar kesehatan bersama Neo Agency'}
        imagePosition={hero?.image_position || 'center center'}
        overlayStrength={hero?.overlay_strength ?? 58}
      />

      <ProductContext
        tone="surface"
        image={context ? context.image_url || undefined : '/assets/office/meeting.webp'}
        alt={context?.image_alt || 'Tim Neo Agency berdiskusi bersama dalam ruang pertemuan'}
        eyebrow={context ? context.eyebrow : 'Konsultasi produk individu'}
        title={context ? context.title : 'Kenali pilihan yang sesuai dengan kebutuhan Anda'}
        description={context ? context.body : 'Tim Neo Agency membantu Anda memahami pilihan awal sebelum melihat informasi lengkap pada halaman resmi penyedia asuransi.'}
      />

      <section className="individual-products section-space" id="kategori-produk">
        <div className="page-width product-section-heading">
          <Reveal><span className="eyebrow">{catalogue?.eyebrow || 'Pilih kategori'}</span><h2>{catalogue?.title || 'Enam kelompok kebutuhan agar lebih mudah dipahami'}</h2></Reveal>
          <Reveal delay={80}><p>{catalogue?.body || 'Pilih kategori untuk membaca ringkasan singkat. Tautan pada setiap produk akan membawa Anda ke halaman resmi penyedia asuransi.'}</p></Reveal>
        </div>

        <div className="page-width individual-product-layout">
          <div className="individual-category-tabs" role="tablist" aria-label="Kategori produk individu">
            <div className="individual-category-tabs-heading">
              <span>Kategori perlindungan</span>
              <strong>{String(selectedCategoryIndex + 1).padStart(2, '0')} / {String(displayCategories.length).padStart(2, '0')}</strong>
            </div>
            {displayCategories.map((category, index) => (
              <button
                key={category.id}
                id={`category-tab-${category.id}`}
                type="button"
                role="tab"
                aria-controls={`category-panel-${category.id}`}
                aria-selected={category.id === activeCategory}
                className={category.id === activeCategory ? 'is-active' : ''}
                onClick={() => setActiveCategory(category.id)}
              >
                <span className="individual-category-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="individual-category-name">{category.label}</span>
                <ChevronRight className="individual-category-arrow" aria-hidden="true" />
              </button>
            ))}
            <div className="individual-category-note">
              <span aria-hidden="true" />
              <p>Setiap kebutuhan memiliki jalur perlindungan yang berbeda.</p>
              <small>Pilih kategori yang paling mendekati rencana hidup Anda.</small>
            </div>
          </div>

          <div
            className="individual-product-content"
            id={`category-panel-${selectedCategory.id}`}
            key={selectedCategory.id}
            role="tabpanel"
            aria-labelledby={`category-tab-${selectedCategory.id}`}
          >
            <div className="individual-category-hero">
              <div className="individual-category-hero-copy">
                <small>Kategori</small>
                <h3>{selectedCategory.label}</h3>
                <p>{selectedCategory.intro}</p>
                <a
                  href={selectedCategory.buttonUrl || '#pilihan-produk'}
                  target={selectedCategory.buttonUrl && !selectedCategory.buttonUrl.startsWith('#') ? '_blank' : undefined}
                  rel={selectedCategory.buttonUrl && !selectedCategory.buttonUrl.startsWith('#') ? 'noreferrer' : undefined}
                >
                  {selectedCategory.buttonLabel || 'Lihat semua produk'} <ChevronRight size={16} />
                </a>
              </div>
              <figure className="individual-category-hero-media">
                <img src={selectedCategory.heroImage} alt={selectedCategory.heroAlt} />
                <figcaption><strong>{String(selectedCategoryIndex + 1).padStart(2, '0')}</strong><span>dari {String(displayCategories.length).padStart(2, '0')}</span></figcaption>
              </figure>
            </div>
            <div className="individual-product-list-heading" id="pilihan-produk">
              <span>Pilihan produk</span>
              <h3>Produk untuk {selectedCategory.label}</h3>
            </div>
            <div className="individual-product-grid">
              {selectedCategory.products.map((product, index) => {
                const name = publicCopy(product.name)
                const image = product.image
                return (
                  <article className="individual-product-card" key={product.name}>
                    {image && (
                      <figure className="individual-product-card-media">
                        <img src={image} alt={`Ilustrasi ${name}`} loading="lazy" />
                      </figure>
                    )}
                    <div className="individual-product-card-body">
                      <div className="individual-product-card-meta">
                        <span className="individual-product-label">{selectedCategory.label}</span>
                        <span className="individual-product-number">{String(index + 1).padStart(2, '0')}</span>
                      </div>
                      <h3><ProductName name={name} /></h3>
                      <p className="individual-product-summary">{publicCopy(product.summary)}</p>
                      <p className="individual-product-detail">{publicCopy(product.detail)}</p>
                      <a href={product.href} target="_blank" rel="noreferrer"><span>Informasi selengkapnya</span><ExternalLink size={16} /></a>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <ProductGuidance interest="Produk individu" section={guidance} />
    </>
  )
}

export function GroupProductsPage() {
  const managedProducts = usePublicResource<ProductRecord>('products', [])
  const { sections, ready: sectionsReady } = usePageSectionsState('group')
  const [matcherSize, setMatcherSize] = useState<'small' | 'mid' | 'large'>('small')
  const [matcherStyle, setMatcherStyle] = useState<'package' | 'custom'>('package')
  const recommendedSlug = matcherSize !== 'small' && matcherStyle === 'custom' ? 'pruworks' : 'prucorporate'
  const recommendedLabel = recommendedSlug === 'pruworks' ? 'Asuransi Kumpulan (Group) Works Custom' : 'Asuransi Kumpulan (Group) Corporate'
  const recommendedNote = matcherSize === 'small' && matcherStyle === 'custom'
    ? 'Untuk tim 5–19 karyawan, skema paket PRUCorporate lebih praktis karena skema kustom penuh umumnya dimulai dari 20 peserta.'
    : recommendedSlug === 'pruworks'
      ? 'Sesuai untuk perusahaan beranggotakan 20+ peserta yang menginginkan penyesuaian struktur manfaat lintas jenjang.'
      : 'Cocok untuk efisiensi implementasi dengan paket terstandar yang tetap mendukung pilihan rawat jalan dan perlindungan keluarga.'
  const hero = sections.group_hero
  const context = sections.group_context
  const productsSection = sections.group_products
  const portals = sections.group_portals
  const portalHr = sections.group_portal_hr
  const portalEmployee = sections.group_portal_employee
  const guidance = sections.group_guidance
  const portalsEyebrow = portals ? portals.eyebrow : '02 · Portal resmi Asuransi Works'
  const portalsTitle = portals ? portals.title : 'Akses untuk HR dan karyawan'
  const portalsBody = portals ? portals.body : 'Portal ini ditujukan bagi pengguna yang sudah memiliki akses ke sistem pusat Asuransi Works. Pilih portal sesuai peran Anda; pertanyaan dan permintaan informasi tetap dilayani melalui formulir kontak Neo Agency.'
  const portalsHasCopy = Boolean(portalsEyebrow.trim() || portalsTitle.trim() || portalsBody.trim())
  const displaySolutions = useMemo(() => {
    const records = managedProducts.filter((product) => product.audience === 'group').sort((left, right) => left.sort_order - right.sort_order)
    if (!records.length) return corporateSolutions
    return records.map((record, index) => {
      const base = corporateSolutions.find(item => item.slug === record.slug) || corporateSolutions[index] || corporateSolutions[corporateSolutions.length - 1]
      const managedBenefits = (record.benefits_text || '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
        const [title, ...description] = line.split('|')
        return [title.trim(), description.join('|').trim()] as [string, string]
      }).filter((item) => item[0] && item[1])
      return {
        ...base,
        slug: record.slug,
        name: record.name,
        minimum: record.minimum_participants ? `Minimum ${record.minimum_participants}` : base.minimum,
        description: record.summary,
        href: record.official_url,
        benefits: managedBenefits.length ? managedBenefits : base.benefits,
      }
    })
  }, [managedProducts])
  const heroImage = hero ? hero.image_url || undefined : sectionsReady ? '/assets/sector-factory-exterior-v1.webp' : undefined

  return (
    <>
      <PageHero
        key={`group:${heroImage || 'text-only'}`}
        index="03"
        eyebrow={hero ? hero.eyebrow : 'Produk kumpulan'}
        title={hero ? hero.title : <>Perlindungan karyawan yang menyesuaikan <span>kebutuhan perusahaan</span></>}
        description={hero ? hero.body : 'Kenali pilihan awal perlindungan kumpulan melalui Asuransi Kumpulan (Group) Corporate dan Asuransi Kumpulan (Group) Works Custom. Pembahasan manfaat selanjutnya mengikuti kebutuhan perusahaan dan ketentuan resmi yang berlaku.'}
        image={heroImage}
        mobileImage={hero?.mobile_image_url}
        imageAlt={hero?.image_alt || 'Lingkungan perusahaan untuk perlindungan karyawan'}
        imagePosition={hero?.image_position || 'center center'}
        overlayStrength={hero?.overlay_strength ?? 58}
      />

      <section className="group-overview" aria-labelledby="group-overview-title">
        <div className="page-width group-overview-grid">
          <Reveal className="group-overview-media">
            <figure className="group-overview-photo group-overview-photo-main">
              <img src="/assets/office/lounge.webp" alt="Tim perusahaan berdiskusi dalam ruang kerja modern" />
            </figure>
            <span className="group-overview-caption">Tentang<br />produk kumpulan</span>
          </Reveal>
          <Reveal className="group-overview-copy" delay={80}>
            <span className="eyebrow">{context?.eyebrow || 'Kebutuhan perusahaan'}</span>
            <h2 id="group-overview-title">{context?.title || 'Pembahasan awal untuk perlindungan karyawan'}</h2>
            <p>{context?.body || 'Neo Agency membantu PIC atau HR memahami perbedaan pilihan perlindungan kumpulan sebelum pembahasan dilanjutkan berdasarkan jumlah peserta dan kebutuhan manfaat perusahaan.'}</p>
            <a href="#solusi-perusahaan">Pelajari pilihannya <ChevronRight size={15} /></a>
          </Reveal>
        </div>
      </section>

      <section className="corporate-products group-products-editorial section-space" id="solusi-perusahaan">
        <div className="page-width product-section-heading">
          <Reveal><span className="eyebrow">{productsSection?.eyebrow || '01 · Informasi produk'}</span><h2>{productsSection?.title || 'Kenali Asuransi Kumpulan (Group) Corporate dan Asuransi Kumpulan (Group) Works Custom'}</h2></Reveal>
          <Reveal delay={80}><p>{productsSection?.body || 'Asuransi Kumpulan (Group) Corporate menyediakan sistem paket, sedangkan Asuransi Kumpulan (Group) Works Custom memberi ruang penyesuaian manfaat yang lebih luas. Gunakan tautan pada setiap pilihan untuk membuka halaman resmi penyedia asuransi.'}</p></Reveal>
        </div>
        <div className="page-width group-matcher" aria-label="Panduan cepat skema perusahaan">
          <div>
            <span className="eyebrow">Panduan cepat skema</span>
            <h3>Temukan jalur yang efisien sesuai skala tim Anda</h3>
            <div className="group-matcher-controls">
              <div className="group-matcher-group">
                <span>Perkiraan jumlah peserta</span>
                <div className="group-matcher-pills" role="group" aria-label="Perkiraan jumlah peserta">
                  {([['small', '5–19 karyawan'], ['mid', '20–49 karyawan'], ['large', '50+ karyawan']] as const).map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={matcherSize === key} onClick={() => setMatcherSize(key)}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="group-matcher-group">
                <span>Kebutuhan struktur manfaat</span>
                <div className="group-matcher-pills" role="group" aria-label="Kebutuhan struktur manfaat">
                  {([['package', 'Paket standar praktis'], ['custom', 'Kustomisasi lintas jabatan']] as const).map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={matcherStyle === key} onClick={() => setMatcherStyle(key)}>{label}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="group-matcher-result">
            <small>Rekomendasi awal</small>
            <strong>{recommendedLabel}</strong>
            <p>{recommendedNote}</p>
            <Link className="button button-gold" to={`/konsultasi?product=${recommendedSlug}&size=${encodeURIComponent(matcherSize === 'small' ? '5–19 karyawan' : matcherSize === 'mid' ? '20–49 karyawan' : '50–150 karyawan')}`}>
              Ajukan konsultasi skema ini <ChevronRight size={16} />
            </Link>
          </div>
        </div>
        <div className="page-width corporate-product-grid">
          {displaySolutions.map((solution, index) => (
            <Reveal className="corporate-product-card" delay={index * 90} key={solution.name}>
              <div className="corporate-product-visual">
                <img src={solution.image} alt={solution.imageAlt} loading="lazy" />
                <div className="corporate-product-overlay">
                  <div className="corporate-product-title"><span>{solution.eyebrow}</span><strong>{solution.minimum}</strong></div>
                  <h3><ProductName name={publicCopy(solution.name)} /></h3>
                  <p>{publicCopy(solution.description)}</p>
                  <a className="corporate-product-action" href={solution.href} target="_blank" rel="noreferrer" aria-label={`Buka halaman produk resmi ${publicCopy(solution.name)}`}>
                    <span>Informasi produk</span><ExternalLink size={16} />
                  </a>
                </div>
              </div>
              <div className="corporate-benefits">
                {solution.benefits.map(([title, text]) => <div key={title}><CheckCircle2 /><p><strong>{publicCopy(title)}</strong>{publicCopy(text)}</p></div>)}
              </div>
              <Link className="group-consult" to={solution.slug === 'prucorporate' ? '/konsultasi?product=prucorporate' : solution.slug === 'pruworks-custom' ? '/konsultasi?product=pruworks' : '/konsultasi'}>
                Bandingkan manfaat <ChevronRight size={18} />
              </Link>
            </Reveal>
          ))}
        </div>

        <div className="page-width pruworks-portals" aria-labelledby="pruworks-portals-title">
          {portalsHasCopy && <div className="portal-intro">
            <Laptop />
            <div>
              {portalsEyebrow && <span className="eyebrow">{portalsEyebrow}</span>}
              {portalsTitle && <h3 id="pruworks-portals-title">{portalsTitle}</h3>}
              {portalsBody && <p>{portalsBody}</p>}
            </div>
          </div>}
          <div className="portal-links">
            <a href={portalHr?.button_url || 'https://pruworks.prudential.co.id/employer'} target="_blank" rel="noreferrer" aria-label="Buka Portal HR Manager resmi Asuransi Works">
              <span className="portal-link-icon"><Building2 /></span>
              <span className="portal-link-copy"><small>{portalHr?.eyebrow || 'Untuk PIC dan HR perusahaan'}</small><strong>{portalHr?.title || 'Portal HR Manager'}</strong><span>{portalHr?.body || 'Kelola data peserta dan layanan perusahaan'}</span><b>{portalHr?.button_label || 'Masuk ke Portal HR'} <ExternalLink /></b></span>
            </a>
            <a href={portalEmployee?.button_url || 'https://pruworks.prudential.co.id/home/employee/account/login'} target="_blank" rel="noreferrer" aria-label="Buka Portal Karyawan resmi Asuransi Works">
              <span className="portal-link-icon"><Users /></span>
              <span className="portal-link-copy"><small>{portalEmployee?.eyebrow || 'Untuk peserta atau karyawan'}</small><strong>{portalEmployee?.title || 'Portal Karyawan'}</strong><span>{portalEmployee?.body || 'Lihat manfaat dan layanan kepesertaan'}</span><b>{portalEmployee?.button_label || 'Masuk ke Portal Karyawan'} <ExternalLink /></b></span>
            </a>
          </div>
          <div
            className="portal-photo"
            role="img"
            aria-label={portals?.image_alt || 'Lingkungan perusahaan untuk layanan Asuransi Works'}
            style={{ backgroundImage: `url(${portals?.image_url || '/assets/office/consultation.webp'})` }}
          />
        </div>
      </section>

      <ProductGuidance interest="Produk kumpulan" section={guidance} className="group-product-guidance" />
    </>
  )
}