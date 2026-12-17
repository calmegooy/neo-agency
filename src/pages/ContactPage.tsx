import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { ArrowRight, Check, Mail, MessageCircle, Phone } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Reveal } from '../components/Reveal'
import { contact } from '../data/siteContent'
import { submitContact, usePageSectionsState } from '../lib/cms'

const interestOptions = ['Informasi umum', 'Produk individu', 'Produk kumpulan', 'Karier dan NBO']

function normalizeInterest(value: string | null) {
  if (!value) return ''
  if (value.toLowerCase().includes('karier')) return 'Karier dan NBO'
  if (value.toLowerCase().includes('kumpulan')) return 'Produk kumpulan'
  if (value.toLowerCase().includes('produk')) return 'Produk individu'
  return interestOptions.includes(value) ? value : ''
}

export function ContactPage() {
  const { sections } = usePageSectionsState('contact')
  const intro = sections.contact_intro
  const formSection = sections.contact_form
  const [searchParams] = useSearchParams()
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [interest, setInterest] = useState(normalizeInterest(searchParams.get('interest')))
  const introImage = intro?.image_url || '/assets/office/contact-office-blur.webp'
  const introImagePosition = intro?.image_position || 'center center'
  const introOverlay = Math.max(0, Math.min(85, intro?.overlay_strength ?? 58)) / 100
  const introStyle = {
    '--contact-intro-opacity': introOverlay,
    '--contact-intro-mobile-opacity': introOverlay,
  } as CSSProperties
  const introEyebrow = intro ? intro.eyebrow : 'Hubungi kami'
  const introTitle = intro ? intro.title : 'Kami siap terhubung'
  const introBody = intro ? intro.body : 'Silakan pilih saluran komunikasi atau isi formulir ketertarikan untuk memulai percakapan.'
  const introHasCopy = Boolean(introEyebrow.trim() || introTitle.trim() || introBody.trim())

  useEffect(() => {
    const interestFromPage = normalizeInterest(searchParams.get('interest'))
    if (interestFromPage) setInterest(interestFromPage)
  }, [searchParams])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const details: Record<string, string> = {}
    for (const key of ['individualProduct', 'position', 'company', 'officePhone', 'extension', 'companyAddress', 'city', 'postalCode', 'employeeCount', 'age', 'social']) {
      const value = String(data.get(key) || '').trim()
      if (value) details[key] = value
    }
    setSubmitError('')
    setSubmitting(true)
    try {
      await submitContact({
        name: String(data.get('name') || '').trim(),
        phone: String(data.get('phone') || '').trim(),
        email: String(data.get('email') || '').trim(),
        interest: String(data.get('interest') || '').trim(),
        message: String(data.get('message') || '').trim(),
        consent: data.get('consent') === 'on',
        website: String(data.get('website') || ''),
        details,
      })
      setSubmitted(true)
      form.reset()
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Permintaan belum dapat dikirim. Coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
      <section className="contact-section contact-editorial section-space">
        <div className="page-width">
          <div className={`contact-editorial-heading${introHasCopy ? '' : ' is-media-only'}`} style={introStyle}>
            <picture className="contact-editorial-media">
              {intro?.mobile_image_url && <source media="(max-width: 600px)" srcSet={intro.mobile_image_url} />}
              <img src={introImage} alt={intro?.image_alt || 'Ruang konsultasi profesional Neo Agency'} style={{ objectPosition: introImagePosition }} />
            </picture>
            {introHasCopy && <Reveal className="contact-hero-copy">
              {introEyebrow && <span className="eyebrow">{introEyebrow}</span>}
              {introTitle && <h2>{introTitle}</h2>}
              {introBody && <p className="contact-intro">{introBody}</p>}
            </Reveal>}
          </div>

          <div className="contact-grid">
            <Reveal className="contact-details">
              <p className="contact-column-label">Saluran komunikasi</p>
              <div className="contact-list">
                <a href={contact.whatsappHref} target="_blank" rel="noreferrer">
                  <span className="contact-channel-icon"><MessageCircle /></span>
                  <div><small>WhatsApp</small><strong>Mulai percakapan</strong></div>
                  <span className="contact-channel-action">Kirim pesan <ArrowRight /></span>
                </a>
                <a href={contact.phoneHref}>
                  <span className="contact-channel-icon"><Phone /></span>
                  <div><small>Telepon</small><strong>{contact.phoneDisplay}</strong></div>
                  <span className="contact-channel-action">Hubungi <ArrowRight /></span>
                </a>
                <a href={`mailto:${contact.email}`}>
                  <span className="contact-channel-icon"><Mail /></span>
                  <div><small>Email</small><strong>{contact.email}</strong></div>
                  <span className="contact-channel-action">Kirim email <ArrowRight /></span>
                </a>
              </div>
            </Reveal>

            <Reveal className="contact-form-wrap" delay={120}>
              <div className="contact-form-heading">
                <span className="form-index">{formSection?.eyebrow || 'Formulir konsultasi'}</span>
                <h3>{formSection?.title || 'Ceritakan kebutuhan Anda'}</h3>
                <p className="form-admin-intro">{formSection?.body || 'Isi data berikut dan pilih jenis informasi yang ingin Anda ketahui.'}</p>
              </div>
            {submitted ? (
              <div className="form-success"><span><Check /></span><h4>Permintaan Anda sudah terkirim.</h4><p>Tim Neo Agency akan menghubungi Anda melalui kontak yang diberikan.</p><button type="button" className="text-link" onClick={() => setSubmitted(false)}>Kirim permintaan lain</button></div>
            ) : (
              <form onSubmit={handleSubmit}>
                <label className="contact-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
                <label>Nama lengkap<input name="name" type="text" placeholder="Masukkan nama Anda" autoComplete="name" required /></label>
                <div className="form-two-columns">
                  <label>Nomor WhatsApp<input name="phone" type="tel" placeholder="Contoh: 0812..." autoComplete="tel" inputMode="tel" required /></label>
                  <label>Email<input name="email" type="email" placeholder="nama@email.com" autoComplete="email" required /></label>
                </div>
                <label>Ketertarikan
                  <select name="interest" value={interest} onChange={(event) => setInterest(event.target.value)} required>
                    <option value="" disabled>Pilih topik</option>
                    {interestOptions.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>

                <label>Pesan<textarea name="message" rows={4} placeholder="Tuliskan hal yang ingin Anda konsultasikan" required /></label>
                <label className="consent"><input name="consent" type="checkbox" required /><span>Saya menyetujui penggunaan data yang saya berikan untuk keperluan menghubungi dan menindaklanjuti permintaan informasi ini.</span></label>
                {submitError && <p className="contact-submit-error" role="alert">{submitError}</p>}
                <button className="button button-gold contact-submit" type="submit" disabled={submitting}>{submitting ? 'Mengirim...' : 'Kirim permintaan'}</button>
              </form>
            )}
            </Reveal>
          </div>
        </div>
      </section>
  )
}