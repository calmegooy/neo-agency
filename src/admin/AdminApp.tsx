import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Award,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  ContactRound,
  ExternalLink,
  FileImage,
  Eye,
  EyeOff,
  FileText,
  Filter,
  HeartPulse,
  Home,
  Image,
  ImageOff,
  Images,
  Info,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Pencil,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  Monitor,
  Mail,
  X,
} from 'lucide-react'
import {
  adminMutation,
  getAdminSession,
  getTurnstileConfig,
  requestPasswordReset,
  resetAdminPassword,
  loginAdmin,
  signalPublicContentUpdate,
  uploadAdminImage,
  type AdminPayload,
  type ContentStatus,
  type PageSectionRecord,
  type ProductRecord,
  type RecognitionRecord,
  type JourneyRecord,
  type ContactSubmission,
} from '../lib/cms'
import { slugifyJourney } from '../data/journeyEntries'
import './admin-refresh.css'
import { Workspace } from '../workspace/Workspace'
import { Users, ClipboardList, CopyCheck, MessagesSquare, BookOpen, ChartColumn, Layers, History, FileSpreadsheet } from 'lucide-react'

type AdminTab = 'overview' | 'inbox' | 'site' | 'global' | 'home' | 'individual' | 'group' | 'career' | 'contact' | 'journey'
type ContentView = 'content' | 'products' | 'media' | 'journeys' | 'settings'

const statusLabels: Record<ContentStatus, string> = {
  published: 'Tayang',
  draft: 'Draft',
  hidden: 'Disembunyikan',
}

const pageMeta: Record<AdminTab, { title: string; description: string; icon: typeof Home }> = {
  overview: { title: 'Ringkasan', description: 'Pantau kesiapan konten website dari satu tempat.', icon: LayoutDashboard },
  inbox: { title: 'Pesan masuk', description: 'Tinjau dan tindak lanjuti permintaan dari formulir Kontak.', icon: Mail },
  site: { title: 'Status website', description: 'Atur tampilan publik saat situs perlu dipelihara.', icon: Monitor },
  global: { title: 'Header & footer', description: 'Kelola identitas, navigasi, kontak, dan ajakan yang muncul di semua halaman.', icon: FileText },
  home: { title: 'Beranda', description: 'Kelola hero, profil, visi dan misi, serta konten dokumentasi.', icon: Home },
  individual: { title: 'Produk Individu', description: 'Kelola penjelasan kebutuhan, produk, gambar, dan tautan resmi.', icon: HeartPulse },
  group: { title: 'Produk Kumpulan', description: 'Kelola produk perusahaan, portal PRUWorks, serta ajakan konsultasi.', icon: Building2 },
  career: { title: 'Karier & NBO', description: 'Kelola materi peluang, dukungan, reward, dan ajakan bergabung.', icon: BriefcaseBusiness },
  contact: { title: 'Kontak', description: 'Kelola pengantar dan formulir kontak.', icon: ContactRound },
  journey: { title: 'Perjalanan & Koleksi', description: 'Kelola kartu, halaman detail, galeri, dan publikasi perjalanan Neo Agency.', icon: Images },
}

const blankAward: RecognitionRecord = {
  year: String(new Date().getFullYear()),
  title: '',
  label: 'Penghargaan',
  caption: '',
  image_url: '',
  direct_url: '',
  sort_order: 1,
  status: 'draft',
}

const blankProduct = (audience: ProductRecord['audience'], sortOrder: number): ProductRecord => ({
  audience,
  category: audience === 'individual' ? 'Kesehatan' : 'Employee Benefit',
  name: '',
  slug: '',
  summary: '',
  official_url: '',
  pdf_url: '',
  minimum_participants: '',
  benefits_text: '',
  sort_order: sortOrder,
  status: 'draft',
})

const blankJourney = (sortOrder: number): JourneyRecord => ({
  slug: '',
  category: '',
  title: '',
  description: '',
  year: String(new Date().getFullYear()),
  publishedAt: new Date().toISOString().slice(0, 10),
  photos: [],
  body: [''],
  externalUrl: '',
  sort_order: sortOrder,
  status: 'draft',
})

const imageEnabledSections = new Set([
  'home_hero', 'home_hero_2', 'home_hero_3', 'home_about', 'home_gallery_1', 'home_gallery_2', 'home_gallery_3',
  'individual_hero', 'individual_context',
  'individual_category_kesehatan', 'individual_category_kritis', 'individual_category_hari_tua',
  'individual_category_pendidikan', 'individual_category_endowment', 'individual_category_jiwa',
  'group_hero', 'group_context', 'group_portals', 'career_hero', 'career_intro',
  'career_rewards', 'career_closing', 'contact_intro',
])

const defaultSectionImages: Record<string, string> = {
  home_hero: '/assets/awards/koleksi-piala.jpeg',
  home_hero_2: '/assets/awards/03-top-3-life-club-2025.webp',
  home_hero_3: '/assets/awards/mdrt-2022-committee-red-stage.webp',
  home_about: '/assets/awards/koleksi-piala.jpeg',
  home_gallery_1: '/assets/office/meeting.webp',
  home_gallery_2: '/assets/office/workspace.webp',
  home_gallery_3: '/assets/office/closing.webp',
  individual_hero: '/assets/office/consultation.webp',
  individual_context: '/assets/office/meeting.webp',
  individual_category_kesehatan: '/assets/products/individual/hero-kesehatan.webp',
  individual_category_kritis: '/assets/products/individual/hero-penyakit-kritis.webp',
  individual_category_hari_tua: '/assets/products/individual/hero-hari-tua.webp',
  individual_category_pendidikan: '/assets/products/individual/hero-pendidikan.webp',
  individual_category_endowment: '/assets/products/individual/hero-endowment.webp',
  individual_category_jiwa: '/assets/products/individual/hero-jiwa.webp',
  group_hero: '/assets/sector-factory-exterior-v1.webp',
  group_context: '/assets/office/lounge.webp',
  group_portals: '/assets/sector-factory-exterior-v1.webp',
  career_hero: '/assets/office/corridor.webp',
  career_intro: '/assets/office/lounge.webp',
  career_rewards: '/assets/awards/mdrt-2022-plaque-red-stage.webp',
  career_closing: '/assets/awards/koleksi-piala.jpeg',
  contact_intro: '/assets/office/contact-office-blur.webp',
}

const buttonEnabledSections = new Set([
  'home_hero', 'home_about', 'home_closing', 'individual_guidance',
  'individual_category_kesehatan', 'individual_category_kritis', 'individual_category_hari_tua',
  'individual_category_pendidikan', 'individual_category_endowment', 'individual_category_jiwa',
  'group_portal_hr', 'group_portal_employee',
  'group_guidance', 'career_intro', 'career_closing', 'contact_form',
  'global_header_cta', 'global_footer',
])

const openingSectionKeys = new Set([
  'home_hero', 'home_hero_2', 'home_hero_3',
  'individual_hero', 'group_hero', 'career_hero',
])

function isOpeningSection(sectionKey: string) {
  return openingSectionKeys.has(sectionKey)
}

function openingSectionName(sectionKey: string) {
  if (sectionKey === 'home_hero') return 'Hero Beranda · Slide 1'
  if (sectionKey === 'home_hero_2') return 'Hero Beranda · Slide 2'
  if (sectionKey === 'home_hero_3') return 'Hero Beranda · Slide 3'
  return 'Hero halaman'
}

type AdminTurnstile = { render: (element: HTMLElement, options: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void }
declare global { interface Window { turnstile?: AdminTurnstile } }

function LoginScreen({ onLogin }: { onLogin: (payload: AdminPayload) => void }) {
  const [username, setUsername] = useState('')
  const resetToken = useRef(new URLSearchParams(window.location.hash.slice(1)).get('reset') || '')
  const [screen, setScreen] = useState<'login' | 'forgot' | 'reset'>(() => resetToken.current ? 'reset' : 'login')
  const [resetPasswordValue, setResetPasswordValue] = useState('')
  const [resetConfirm, setResetConfirm] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (resetToken.current) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  }, [])
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [securityToken, setSecurityToken] = useState('')
  const [securityError, setSecurityError] = useState('')
  const [testMode, setTestMode] = useState(false)
  const widgetContainer = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let attempts = 0
    const setup = async () => {
      try {
        const config = await getTurnstileConfig()
        if (cancelled) return
        setTestMode(config.testMode)
        if (!window.turnstile && !document.querySelector('script[data-admin-turnstile]')) {
          const script = document.createElement('script')
          script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
          script.async = true
          script.dataset.adminTurnstile = 'true'
          document.head.appendChild(script)
        }
        const render = () => {
          if (cancelled) return
          if (!window.turnstile || !widgetContainer.current) {
            if (++attempts < 48) { timer = setTimeout(render, 250); return }
            setSecurityError('Verifikasi keamanan tidak dapat dimuat. Periksa koneksi lalu muat ulang halaman.')
            return
          }
          widgetId.current = window.turnstile.render(widgetContainer.current, {
            sitekey: config.siteKey,
            callback: (token: string) => { setSecurityToken(token); setSecurityError('') },
            'expired-callback': () => { setSecurityToken(''); setSecurityError('Verifikasi kedaluwarsa. Silakan verifikasi kembali.') },
            'error-callback': () => { setSecurityToken(''); setSecurityError('Verifikasi gagal dimuat. Periksa koneksi Anda.') },
          })
        }
        render()
      } catch { if (!cancelled) setSecurityError('Verifikasi keamanan belum tersedia. Hubungi pengelola website.') }
    }
    void setup()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current)
      widgetId.current = null
    }
  }, [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (screen === 'login') {
        onLogin(await loginAdmin(username, password, securityToken))
      } else if (screen === 'forgot') {
        const result = await requestPasswordReset(username, securityToken)
        setNotice(result.message)
        setSecurityToken('')
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current)
      } else {
        if (resetPasswordValue !== resetConfirm) throw new Error('Konfirmasi password belum sama.')
        const result = await resetAdminPassword(resetToken.current, resetPasswordValue)
        resetToken.current = ''
        setResetPasswordValue('')
        setResetConfirm('')
        setScreen('login')
        setNotice(result.message)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Permintaan belum dapat diproses.')
      if (screen !== 'reset') {
        setSecurityToken('')
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current)
      }
    } finally { setBusy(false) }
  }
  const switchScreen = (next: 'login' | 'forgot') => {
    setError('')
    setNotice('')
    setScreen(next)
  }

  return (
    <main className="admin-login-shell">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <div className="admin-login-brand"><img src="/assets/neo-logo-black.png" alt="Neo Agency" /><span>Administrasi</span></div>
        <span className="admin-kicker"><LockKeyhole /> Area internal</span>
        <h1 id="admin-login-title">{screen === 'forgot' ? 'Lupa password?' : screen === 'reset' ? 'Buat password baru' : 'Masuk ke Admin'}</h1>
        <p>{screen === 'forgot' ? 'Masukkan username atau email pemulihan yang terdaftar. Kami akan mengirimkan petunjuk jika akun ditemukan.' : screen === 'reset' ? 'Gunakan password baru dengan minimal 12 karakter.' : 'Kelola konsultasi, akses perusahaan, dan konten Neo Agency.'}</p>
        <form onSubmit={submit}>
          {screen !== 'reset' && <label>{screen === 'forgot' ? 'Username atau email pemulihan' : 'Username'}<input autoComplete={screen === 'forgot' ? 'username' : 'username'} value={username} onChange={(event) => setUsername(event.target.value)} required /></label>}
          {screen === 'login' && <label>Password<span className="admin-password-field"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button className="admin-password-toggle" type="button" aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button></span></label>}
          {screen === 'reset' && <><label>Password baru<input type="password" autoComplete="new-password" minLength={12} maxLength={72} value={resetPasswordValue} onChange={(event) => setResetPasswordValue(event.target.value)} required /></label><label>Konfirmasi password baru<input type="password" autoComplete="new-password" minLength={12} maxLength={72} value={resetConfirm} onChange={(event) => setResetConfirm(event.target.value)} required /></label></>}
          <div style={{ display: screen === 'reset' ? 'none' : undefined }}><div className="admin-turnstile" ref={widgetContainer} aria-label="Verifikasi keamanan" />{testMode && <small className="admin-turnstile-note">Mode pengujian lokal — belum melindungi website online.</small>}</div>
          {screen !== 'reset' && securityError && <div className="admin-alert" role="status">{securityError}</div>}
          {error && <div className="admin-alert" role="alert">{error}</div>}
          {notice && <div className="admin-login-notice" role="status">{notice}</div>}
          <button className="admin-primary" type="submit" disabled={busy || (screen !== 'reset' && !securityToken)}>{busy ? 'Memproses…' : screen === 'forgot' ? 'Kirim tautan pemulihan' : screen === 'reset' ? 'Simpan password baru' : 'Masuk'}</button>
          {screen === 'login' ? <button className="admin-reset-link" type="button" onClick={() => switchScreen('forgot')}>Lupa password?</button> : <button className="admin-reset-link" type="button" onClick={() => switchScreen('login')}>Kembali ke halaman masuk</button>}
        </form>
        <small><ShieldCheck /> Gunakan akun admin yang telah diberikan kepada Anda.</small>
      </section>
    </main>
  )
}

export function AdminApp() {
  const [payload, setPayload] = useState<AdminPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [connectionError, setConnectionError] = useState('')

  const connectAdmin = useCallback(async () => {
    setLoading(true)
    setConnectionError('')
    let lastError: unknown

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        setPayload(await getAdminSession())
        setLoading(false)
        return
      } catch (reason) {
        lastError = reason
        if (attempt < 4) {
          await new Promise((resolve) => window.setTimeout(resolve, 500))
        }
      }
    }

    setConnectionError(lastError instanceof Error ? lastError.message : 'Backend admin belum berjalan.')
    setLoading(false)
  }, [])

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Admin | Neo Agency'
    void connectAdmin()
    return () => { document.title = previousTitle }
  }, [connectAdmin])

  if (loading) return <div className="admin-loading">Menyiapkan area admin…</div>
  if (connectionError) return <main className="admin-login-shell"><section className="admin-login-card admin-server-error"><ShieldCheck /><h1>Admin belum terhubung</h1><p>{connectionError}</p><p>Jalankan proyek dengan satu perintah berikut. Backend admin dan website akan menyala bersama.</p><code>npm run dev</code><button className="admin-primary" type="button" onClick={() => void connectAdmin()}>Coba sambungkan lagi</button></section></main>
  if (!payload?.authenticated || new URLSearchParams(window.location.hash.slice(1)).has('reset')) return <LoginScreen onLogin={setPayload} />
  return <AdminWorkspace payload={payload} onPayload={setPayload} />
}

const operations = [
  ['Ringkasan layanan', LayoutDashboard], ['Permintaan konsultasi', ClipboardList],
  ['Verifikasi duplikasi', CopyCheck], ['Organisasi', Building2], ['Kelola akun', Users],
  ['Program & FAQ', BookOpen], ['Pertanyaan peserta', MessagesSquare],
  ['Katalog layanan', Layers], ['Laporan', ChartColumn], ['Log audit', History],
] as const

function AdminWorkspace({ payload, onPayload }: { payload: AdminPayload; onPayload: (payload: AdminPayload) => void }) {
  const [section, setSection] = useState('Ringkasan layanan')
  const [opsCounts, setOpsCounts] = useState<Record<string, number>>({})
  const [expanded, toggleMenu] = useState(false)
  const [tab, setTab] = useState<AdminTab>('overview')
  const [view, setView] = useState<ContentView>('content')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all')
  const [productForm, setProductForm] = useState<ProductRecord | null>(null)
  const [productImage, setProductImage] = useState<File | null>(null)
  const [awardForm, setAwardForm] = useState<RecognitionRecord | null>(null)
  const [journeyForm, setJourneyForm] = useState<JourneyRecord | null>(null)
  const [sectionForm, setSectionForm] = useState<PageSectionRecord | null>(null)
  const [awardImage, setAwardImage] = useState<File | null>(null)
  const [sectionImage, setSectionImage] = useState<File | null>(null)
  const [sectionMobileImage, setSectionMobileImage] = useState<File | null>(null)
  const [journeyImages, setJourneyImages] = useState<Array<File | null>>([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const csrf = payload.csrf || ''
  const products = payload.products || []
  const awards = payload.recognition || []
  const journeys = payload.journeys || []
  const sections = (payload.sections || []).filter((section) =>
    section.section_key !== 'contact_hero' && ['global', 'home', 'individual', 'group', 'career', 'contact'].includes(section.page_key),
  )
  const counts = payload.dashboard || { publishedProducts: 0, draftProducts: 0, recognitionCount: 0, editableSections: 0, journeyCount: 0, newContacts: 0, totalContacts: 0 }
  const heading = pageMeta[tab]

  const matches = (values: Array<string | number | undefined>) => {
    const search = query.trim().toLocaleLowerCase('id')
    return !search || values.some((value) => String(value || '').toLocaleLowerCase('id').includes(search))
  }
  const statusMatches = (status: ContentStatus) => statusFilter === 'all' || status === statusFilter

  const visibleSections = sections
    .filter((section) => {
      const belongsToTab = tab === 'journey'
        ? section.section_key === 'home_journey'
        : section.page_key === tab && section.section_key !== 'home_journey'
      return belongsToTab && statusMatches(section.status) && matches([section.admin_label, section.title, section.body, section.eyebrow])
    })
    .sort((a, b) => a.sort_order - b.sort_order)
  const pageProducts = products.filter((product) => product.audience === (tab === 'group' ? 'group' : 'individual'))
  const visibleProducts = pageProducts
    .filter((product) => statusMatches(product.status) && matches([product.category, product.name, product.summary]))
    .sort((a, b) => a.sort_order - b.sort_order)
  const visibleAwards = awards
    .filter((award) => statusMatches(award.status) && matches([award.year, award.label, award.title, award.caption]))
    .sort((a, b) => a.sort_order - b.sort_order)
  const visibleJourneys = journeys
    .filter((journey) => statusMatches(journey.status) && matches([journey.category, journey.title, journey.description, journey.year]))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.sort_order - b.sort_order)

  const availableViews = useMemo(() => {
    if (tab === 'journey') return [{ key: 'journeys' as const, label: 'Daftar koleksi' }, { key: 'settings' as const, label: 'Pengaturan halaman' }]
    if (tab === 'home') return [{ key: 'content' as const, label: 'Konten halaman' }, { key: 'media' as const, label: 'Penghargaan & galeri' }]
    if (tab === 'individual') return [
      { key: 'products' as const, label: `Daftar produk (${pageProducts.length})` },
      { key: 'content' as const, label: `Kategori & Section (${visibleSections.length})` },
    ]
    if (tab === 'group') return [
      { key: 'products' as const, label: `Daftar produk (${pageProducts.length})` },
      { key: 'content' as const, label: `Konten halaman (${visibleSections.length})` },
    ]
    return [{ key: 'content' as const, label: 'Konten halaman' }]
  }, [tab, pageProducts.length, visibleSections.length])

  const selectTab = (next: AdminTab, nextView?: ContentView) => {
    setSection('')
    toggleMenu(false)
    window.scrollTo(0,0)
    setTab(next)
    setView(nextView ?? (next === 'journey' ? 'journeys' : next === 'individual' || next === 'group' ? 'products' : 'content'))
    setQuery('')
    setStatusFilter('all')
  }

  const mutate = async (action: string, data: Record<string, unknown>, success: string) => {
    setBusy(true)
    setError('')
    try {
      const next = await adminMutation(action, csrf, data)
      onPayload(next)
      signalPublicContentUpdate()
      setNotice(success)
      window.setTimeout(() => setNotice(''), 3000)
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Perubahan gagal disimpan.')
      return false
    } finally {
      setBusy(false)
    }
  }

  const saveProduct = async (event: FormEvent) => {
    event.preventDefault()
    if (!productForm) return
    setBusy(true)
    setError('')
    try {
      let record = productForm
      if (productImage) {
        const uploaded = await uploadAdminImage(productImage, csrf)
        record = { ...record, image_url: uploaded.url }
      }
      const creating = !record.id
      if (await mutate('save', { resource: 'products', record }, creating ? 'Produk berhasil ditambahkan.' : 'Produk berhasil diperbarui.')) {
        setProductForm(null)
        setProductImage(null)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Produk gagal disimpan.')
    } finally {
      setBusy(false)
    }
  }

  const saveAward = async (event: FormEvent) => {
    event.preventDefault()
    if (!awardForm) return
    setBusy(true)
    setError('')
    try {
      let record = awardForm
      if (awardImage) {
        const uploaded = await uploadAdminImage(awardImage, csrf)
        record = { ...record, image_url: uploaded.url }
      }
      const next = await adminMutation('save', csrf, { resource: 'recognition', record })
      onPayload(next)
      signalPublicContentUpdate()
      setAwardForm(null)
      setAwardImage(null)
      setNotice(awardForm.id ? 'Penghargaan berhasil diperbarui.' : 'Penghargaan berhasil ditambahkan.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Penghargaan gagal disimpan.')
    } finally {
      setBusy(false)
    }
  }

  const saveJourney = async (event: FormEvent) => {
    event.preventDefault()
    if (!journeyForm) return
    setBusy(true)
    setError('')
    try {
      const photos = await Promise.all(journeyForm.photos.map(async (photo, index) => {
        const file = journeyImages[index]
        if (!file) return photo
        const uploaded = await uploadAdminImage(file, csrf)
        return { ...photo, src: uploaded.url }
      }))
      const record = { ...journeyForm, photos }
      const next = await adminMutation('save', csrf, { resource: 'journeys', record })
      onPayload(next)
      signalPublicContentUpdate()
      setJourneyForm(null)
      setJourneyImages([])
      setNotice(journeyForm.id ? 'Koleksi berhasil diperbarui.' : 'Koleksi berhasil ditambahkan.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Koleksi gagal disimpan.')
    } finally {
      setBusy(false)
    }
  }

  const saveSection = async (event: FormEvent) => {
    event.preventDefault()
    if (!sectionForm) return
    setBusy(true)
    setError('')
    try {
      let record = sectionForm
      if (sectionImage) {
        const uploaded = await uploadAdminImage(sectionImage, csrf)
        record = { ...record, image_url: uploaded.url }
      }
      if (sectionMobileImage) {
        const uploaded = await uploadAdminImage(sectionMobileImage, csrf)
        record = { ...record, mobile_image_url: uploaded.url }
      }
      const next = await adminMutation('save', csrf, { resource: 'page_sections', record })
      onPayload(next)
      signalPublicContentUpdate()
      setSectionForm(null)
      setSectionImage(null)
      setSectionMobileImage(null)
      setNotice('Konten halaman berhasil diperbarui.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Konten halaman gagal disimpan.')
    } finally {
      setBusy(false)
    }
  }

  const removeAward = async (id?: number) => {
    if (!id || !window.confirm('Hapus penghargaan ini?')) return
    await mutate('delete', { resource: 'recognition', id }, 'Penghargaan berhasil dihapus.')
  }

  const removeProduct = async (id?: number) => {
    if (!id || !window.confirm('Hapus produk ini?')) return
    await mutate('delete', { resource: 'products', id }, 'Produk berhasil dihapus.')
  }

  const removeJourney = async (id?: number) => {
    if (!id || !window.confirm('Hapus koleksi perjalanan ini? Halaman detailnya juga tidak akan tampil lagi.')) return
    await mutate('delete', { resource: 'journeys', id }, 'Koleksi perjalanan berhasil dihapus.')
  }

  const logout = async () => {
    try { await adminMutation('logout', csrf, {}) } finally { onPayload({ ok: true, authenticated: false }) }
  }

  const openSection = (section: PageSectionRecord) => {
    setError('')
    setSectionImage(null)
    setSectionMobileImage(null)
    setSectionForm({ ...section })
  }

  const closeProductForm = () => {
    setProductForm(null)
    setProductImage(null)
  }

  const closeAwardForm = () => {
    setAwardForm(null)
    setAwardImage(null)
  }

  const closeJourneyForm = () => {
    setJourneyForm(null)
    setJourneyImages([])
  }

  const activeCount = view === 'products'
    ? visibleProducts.length
    : view === 'media'
      ? visibleAwards.length
      : view === 'journeys'
        ? visibleJourneys.length
        : visibleSections.length
  const workspaceKicker = view === 'products' ? 'Katalog produk' : view === 'media' ? 'Aset website' : view === 'journeys' ? 'Arsip terbitan' : 'Struktur halaman'
  const workspaceTitle = view === 'products' ? (tab === 'individual' ? 'Katalog Produk Individu' : 'Katalog Produk Kumpulan') : view === 'media' ? 'Penghargaan dan dokumentasi' : view === 'journeys' ? 'Daftar perjalanan dan koleksi' : view === 'settings' ? 'Pengaturan halaman perjalanan' : `Section ${heading.title}`
  const workspaceDescription = view === 'products'
    ? `${pageProducts.length} kartu produk · edit foto kartu, ringkasan, dan tautan "Informasi selengkapnya"`
    : view === 'media'
      ? `${awards.length} penghargaan tersedia`
      : view === 'journeys'
        ? `${journeys.length} koleksi tersedia`
        : view === 'settings'
          ? '1 bagian pengantar dapat diedit'
          : `${sections.filter((section) => section.page_key === tab && section.section_key !== 'home_journey').length} bagian dapat diedit`

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" data-expanded={expanded}>
        <div className="admin-brand"><img src="/assets/neo-logo-black.png" alt="Neo Agency" /><span>Administrasi</span></div>
        <button className="ops-menu" aria-expanded={expanded} aria-controls="admin-menu" onClick={() => toggleMenu(!expanded)}>{expanded ? 'Tutup menu' : 'Menu admin'} <ChevronRight /></button>
        <nav id="admin-menu" aria-label="Navigasi admin">
          <SidebarGroup label="Layanan">
            {operations.map(([name, Icon]) => <SidebarButton key={name} active={section === name} badge={opsCounts[name]} icon={<Icon />} onClick={() => {
              setSection(name); toggleMenu(false); window.scrollTo(0,0)
            }}>{name}</SidebarButton>)}
          </SidebarGroup>
          <SidebarGroup label="Pintasan portal">
            <a className="admin-sidebar-link" href="/portal" target="_blank" rel="noreferrer"><ExternalLink /><span>Portal HR &amp; Peserta</span></a>
          </SidebarGroup>
          <SidebarGroup label="Website">
            <SidebarButton active={!section && tab === 'overview'} icon={<LayoutDashboard />} onClick={() => selectTab('overview')}>Ringkasan konten</SidebarButton>
          </SidebarGroup>
          <SidebarGroup label="Operasional">
            <SidebarButton active={!section && tab === 'inbox'} icon={<Mail />} onClick={() => selectTab('inbox')}>Pesan masuk{counts.newContacts > 0 ? ` (${counts.newContacts})` : ''}</SidebarButton>
            <SidebarButton active={!section && tab === 'site'} icon={<Monitor />} onClick={() => selectTab('site')}>Status website</SidebarButton>
          </SidebarGroup>
          <SidebarGroup label="Halaman website">
            <SidebarButton active={!section && tab === 'global'} icon={<FileText />} onClick={() => selectTab('global')}>Header & footer</SidebarButton>
            <SidebarButton active={!section && tab === 'home' && view !== 'media'} icon={<Home />} onClick={() => selectTab('home')}>Beranda</SidebarButton>
            <SidebarButton active={!section && tab === 'individual'} icon={<HeartPulse />} onClick={() => selectTab('individual')}>Produk Individu</SidebarButton>
            <SidebarButton active={!section && tab === 'group'} icon={<Building2 />} onClick={() => selectTab('group')}>Produk Kumpulan</SidebarButton>
            <SidebarButton active={!section && tab === 'career'} icon={<BriefcaseBusiness />} onClick={() => selectTab('career')}>Karier & NBO</SidebarButton>
            <SidebarButton active={!section && tab === 'contact'} icon={<ContactRound />} onClick={() => selectTab('contact')}>Kontak</SidebarButton>
          </SidebarGroup>
          <SidebarGroup label="Aset">
            <SidebarButton active={!section && tab === 'home' && view === 'media'} icon={<Award />} onClick={() => selectTab('home', 'media')}>Penghargaan</SidebarButton>
          </SidebarGroup>
          <SidebarGroup label="Arsip & publikasi">
            <SidebarButton active={!section && tab === 'journey'} icon={<Images />} onClick={() => selectTab('journey')}>Perjalanan & Koleksi</SidebarButton>
          </SidebarGroup>
        </nav>
        <div className="admin-sidebar-promo">
          <div className="admin-sidebar-promo-head"><FileSpreadsheet /><strong>Laporan Konsultasi</strong></div>
          <small>Unduh rekapitulasi agregat status pengajuan &amp; konversi.</small>
          <button type="button" onClick={() => { setSection('Laporan'); toggleMenu(false); window.scrollTo(0, 0) }}>Buka Laporan</button>
        </div>
        <div className="admin-account"><span>Masuk sebagai</span><strong>{payload.username}</strong><button onClick={logout}><LogOut /> Keluar</button></div>
      </aside>

      <main className="admin-main">
        <header className="admin-appbar">
          <div className="admin-breadcrumb"><span>Neo Agency</span><ChevronRight /><strong>{section || heading.title}</strong></div>
          <div className="admin-appbar-actions"><span className="admin-save-state">{section ? 'Pusat layanan' : 'Pengelolaan konten'}</span><a href="/" target="_blank" rel="noreferrer">Lihat website <ExternalLink /></a><button className="admin-mobile-logout" type="button" onClick={logout}><LogOut /> Keluar</button></div>
        </header>

        {section ? <Workspace section={section} onCounts={setOpsCounts} onOpenCatalog={() => selectTab('group', 'products')} /> : <>
        <section className="admin-page-intro">
          <div><span className="admin-kicker">Pengelolaan konten</span><h1>{heading.title}</h1><p>{heading.description}</p></div>
        </section>

        {notice && <div className="admin-notice">{notice}</div>}
        {error && <div className="admin-alert">{error}</div>}

        {tab === 'overview' ? <Overview counts={counts} sections={sections} products={products} awards={awards} journeys={journeys} onNavigate={selectTab} /> : tab === 'inbox' ? <AdminInbox contacts={payload.contacts || []} busy={busy} onUpdate={(id, status, admin_note) => mutate('contact_update', { id, status, admin_note }, 'Pesan diperbarui.')} onDelete={(id) => mutate('contact_delete', { id }, 'Pesan dihapus.')} /> : tab === 'site' ? <AdminSiteStatus enabled={payload.websiteEnabled !== false} busy={busy} onToggle={(enabled) => mutate('site_toggle', { enabled }, enabled ? 'Website aktif kembali.' : 'Mode pemeliharaan aktif.')} /> : <>
          <div className="admin-tabs" role="tablist" aria-label={`Bagian ${heading.title}`}>
            {availableViews.map((item) => <button key={item.key} className={view === item.key ? 'active' : ''} onClick={() => { setView(item.key); setQuery(''); setStatusFilter('all') }}>{item.label}</button>)}
          </div>

          <section className="admin-workspace-card">
            <div className="admin-table-heading">
              <div><span>{workspaceKicker}</span><h2>{workspaceTitle}</h2><p>{workspaceDescription}</p></div>
              {view === 'products' && <button className="admin-primary" onClick={() => { setError(''); setProductImage(null); setProductForm(blankProduct(tab === 'group' ? 'group' : 'individual', pageProducts.length + 1)) }}><Plus /> Tambah produk</button>}
              {view === 'media' && <button className="admin-primary" onClick={() => { setAwardImage(null); setAwardForm({ ...blankAward, sort_order: awards.length + 1 }) }}><Plus /> Tambah penghargaan</button>}
              {view === 'journeys' && <button className="admin-primary" onClick={() => { setError(''); setJourneyImages([]); setJourneyForm(blankJourney(journeys.length + 1)) }}><Plus /> Tambah koleksi</button>}
            </div>

            <div className="admin-toolbar">
              <label className="admin-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari judul, kategori, atau isi…" /></label>
              <label className="admin-filter"><Filter /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | ContentStatus)}><option value="all">Semua status</option><option value="published">Tayang</option><option value="draft">Draft</option><option value="hidden">Disembunyikan</option></select></label>
              <span className="admin-result-count">{activeCount} hasil</span>
            </div>

            {view === 'content' && <SectionTable sections={visibleSections} onEdit={openSection} />}
            {view === 'settings' && <SectionTable sections={visibleSections} onEdit={openSection} />}
            {view === 'products' && <ProductTable products={visibleProducts} onEdit={(product) => { setProductImage(null); setProductForm({ ...product }) }} onDelete={removeProduct} />}
            {view === 'media' && <AwardTable awards={visibleAwards} onEdit={(award) => { setAwardImage(null); setAwardForm({ ...award }) }} onDelete={removeAward} />}
            {view === 'journeys' && <JourneyTable journeys={visibleJourneys} onEdit={(journey) => { setJourneyImages(journey.photos.map(() => null)); setJourneyForm({ ...journey, photos: journey.photos.map((photo) => ({ ...photo })), body: [...journey.body] }) }} onDelete={removeJourney} />}
          </section>
        </>}
        </>}
      </main>

      {productForm && <Drawer title={productForm.id ? 'Edit produk' : 'Tambah produk'} subtitle="Produk" close={closeProductForm}><form onSubmit={saveProduct}><FormSection title="Informasi utama"><label>Nama produk<input value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} required /></label><div className="admin-form-grid"><label>Kategori<input value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} required /></label><label>Jenis<select value={productForm.audience} onChange={(event) => setProductForm({ ...productForm, audience: event.target.value as ProductRecord['audience'] })}><option value="individual">Individu</option><option value="group">Kumpulan</option></select></label></div><label>Ringkasan<textarea rows={4} value={productForm.summary} onChange={(event) => setProductForm({ ...productForm, summary: event.target.value })} required /></label></FormSection><ProductMediaEditor product={productForm} file={productImage} onFile={setProductImage} onChange={setProductForm} />{productForm.audience === 'group' && <FormSection title="Manfaat produk"><BenefitsEditor value={productForm.benefits_text || ''} onChange={(benefits_text) => setProductForm({ ...productForm, benefits_text })} /></FormSection>}<FormSection title="Tautan dan publikasi"><label>Direct link ("Informasi selengkapnya")<input type="url" value={productForm.official_url} onChange={(event) => setProductForm({ ...productForm, official_url: event.target.value })} placeholder="https://www.prudential.co.id/..." required /><small className="admin-form-note" style={{ display: 'block', marginTop: '4px' }}>Tautan resmi yang dibuka saat pengunjung mengklik tombol <strong>"Informasi selengkapnya ↗"</strong> pada kartu produk.</small></label><div className="admin-form-grid"><label>Minimum peserta<input value={productForm.minimum_participants} onChange={(event) => setProductForm({ ...productForm, minimum_participants: event.target.value })} placeholder="Opsional" /></label><label>Urutan<input type="number" min="1" value={productForm.sort_order} onChange={(event) => setProductForm({ ...productForm, sort_order: Number(event.target.value) })} /></label></div><StatusSelect value={productForm.status} onChange={(status) => setProductForm({ ...productForm, status })} /></FormSection><DrawerFooter busy={busy} close={closeProductForm} /></form></Drawer>}

      {awardForm && <Drawer title={awardForm.id ? 'Edit penghargaan' : 'Tambah penghargaan'} subtitle="Penghargaan" close={closeAwardForm}><form onSubmit={saveAward}><FormSection title="Informasi utama"><div className="admin-form-grid"><label>Tahun<input inputMode="numeric" value={awardForm.year} onChange={(event) => setAwardForm({ ...awardForm, year: event.target.value.replace(/\D/g, '').slice(0, 4) })} required /></label><label>Kategori<input value={awardForm.label} onChange={(event) => setAwardForm({ ...awardForm, label: event.target.value })} required /></label></div><label>Nama penghargaan<input value={awardForm.title} onChange={(event) => setAwardForm({ ...awardForm, title: event.target.value })} required /></label><label>Caption<textarea rows={3} value={awardForm.caption} onChange={(event) => setAwardForm({ ...awardForm, caption: event.target.value })} /></label></FormSection><AwardMediaEditor award={awardForm} file={awardImage} onFile={setAwardImage} onChange={setAwardForm} /><FormSection title="Tautan dan publikasi"><label>Direct link (opsional)<input type="url" value={awardForm.direct_url} onChange={(event) => setAwardForm({ ...awardForm, direct_url: event.target.value })} /></label><div className="admin-form-grid"><label>Urutan<input type="number" min="1" value={awardForm.sort_order} onChange={(event) => setAwardForm({ ...awardForm, sort_order: Number(event.target.value) })} /></label><StatusSelect value={awardForm.status} onChange={(status) => setAwardForm({ ...awardForm, status })} /></div></FormSection><DrawerFooter busy={busy} close={closeAwardForm} /></form></Drawer>}

      {journeyForm && <Drawer title={journeyForm.id ? 'Edit koleksi' : 'Tambah koleksi'} subtitle="Perjalanan & koleksi" close={closeJourneyForm}><form onSubmit={saveJourney}>
        <FormSection title="Informasi utama">
          <label>Judul koleksi<input value={journeyForm.title} onChange={(event) => { const title = event.target.value; setJourneyForm({ ...journeyForm, title, slug: journeyForm.id ? journeyForm.slug : slugifyJourney(title) }) }} required /></label>
          <div className="admin-form-grid"><label>Kategori<input value={journeyForm.category} onChange={(event) => setJourneyForm({ ...journeyForm, category: event.target.value })} placeholder="Contoh: Star Club" required /></label><label>Label tahun<input value={journeyForm.year} onChange={(event) => setJourneyForm({ ...journeyForm, year: event.target.value })} placeholder="2025 atau 2015–2025" required /></label></div>
          <label>Slug URL<input value={journeyForm.slug} onChange={(event) => setJourneyForm({ ...journeyForm, slug: slugifyJourney(event.target.value) })} placeholder="dibuat-otomatis-dari-judul" required /></label>
          <label>Ringkasan kartu<textarea rows={3} value={journeyForm.description} onChange={(event) => setJourneyForm({ ...journeyForm, description: event.target.value })} required /></label>
        </FormSection>
        <FormSection title="Isi halaman detail"><JourneyBodyEditor value={journeyForm.body} onChange={(body) => setJourneyForm({ ...journeyForm, body })} /></FormSection>
        <JourneyMediaEditor journey={journeyForm} files={journeyImages} onFiles={setJourneyImages} onChange={setJourneyForm} />
        <FormSection title="Tautan dan publikasi">
          <label>Tautan eksternal <span className="admin-optional">Opsional</span><input type="url" value={journeyForm.externalUrl || ''} onChange={(event) => setJourneyForm({ ...journeyForm, externalUrl: event.target.value })} /></label>
          <div className="admin-form-grid"><label>Tanggal publikasi<input type="date" value={journeyForm.publishedAt} onChange={(event) => setJourneyForm({ ...journeyForm, publishedAt: event.target.value })} required /></label><label>Urutan<input type="number" min="1" value={journeyForm.sort_order} onChange={(event) => setJourneyForm({ ...journeyForm, sort_order: Number(event.target.value) })} /></label></div>
          <StatusSelect value={journeyForm.status} onChange={(status) => setJourneyForm({ ...journeyForm, status })} />
        </FormSection>
        <DrawerFooter busy={busy} close={closeJourneyForm} />
      </form></Drawer>}

      {sectionForm && <Drawer title={sectionForm.admin_label} subtitle={`${isOpeningSection(sectionForm.section_key) ? 'Bagian pembuka' : 'Isi halaman'} · ${pageMeta[sectionForm.page_key as AdminTab]?.title || 'Website'}`} close={() => setSectionForm(null)}><form onSubmit={saveSection}><SectionIdentity section={sectionForm} /><FormSection title="Isi konten · opsional"><p className="admin-form-note">Kosongkan label, judul, dan deskripsi bila section ingin ditampilkan sebagai foto tanpa teks.</p><label>Label kecil / eyebrow <span className="admin-optional">Opsional</span><input value={sectionForm.eyebrow} onChange={(event) => setSectionForm({ ...sectionForm, eyebrow: event.target.value })} /></label><label>Judul <span className="admin-optional">Opsional</span><input value={sectionForm.title} onChange={(event) => setSectionForm({ ...sectionForm, title: event.target.value })} /></label><label>Deskripsi <span className="admin-optional">Opsional</span><textarea rows={5} value={sectionForm.body} onChange={(event) => setSectionForm({ ...sectionForm, body: event.target.value })} /></label></FormSection>{imageEnabledSections.has(sectionForm.section_key) && <SectionMediaEditor section={sectionForm} desktopFile={sectionImage} mobileFile={sectionMobileImage} onDesktopFile={setSectionImage} onMobileFile={setSectionMobileImage} onChange={setSectionForm} />}{buttonEnabledSections.has(sectionForm.section_key) && <FormSection title="Tombol dan tautan"><div className="admin-form-grid"><label>Teks tombol<input value={sectionForm.button_label} onChange={(event) => setSectionForm({ ...sectionForm, button_label: event.target.value })} /></label><label>Direct link tombol<input value={sectionForm.button_url} onChange={(event) => setSectionForm({ ...sectionForm, button_url: event.target.value })} /></label></div></FormSection>}<FormSection title="Publikasi"><div className="admin-form-grid">{isOpeningSection(sectionForm.section_key) ? <div className="admin-fixed-position"><span>Posisi</span><strong>Paling awal · tetap</strong><small>Section pembuka selalu tampil tepat di bawah navigasi.</small></div> : <label>Urutan admin<input type="number" min="0" value={sectionForm.sort_order} onChange={(event) => setSectionForm({ ...sectionForm, sort_order: Number(event.target.value) })} /></label>}<StatusSelect value={sectionForm.status} onChange={(status) => setSectionForm({ ...sectionForm, status })} /></div></FormSection><DrawerFooter busy={busy} close={() => setSectionForm(null)} /></form></Drawer>}
    </div>
  )
}

function SidebarGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className="admin-nav-group"><span>{label}</span>{children}</div>
}

function SidebarButton({ active, icon, badge, onClick, children }: { active: boolean; icon: ReactNode; badge?: number; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} aria-label={typeof children === 'string' ? children : undefined} onClick={onClick}>{icon}<span>{children}</span>{badge !== undefined && badge > 0 && <em className="admin-nav-badge">{badge}</em>}</button>
}

function Overview({ counts, sections, products, awards, journeys, onNavigate }: { counts: NonNullable<AdminPayload['dashboard']>; sections: PageSectionRecord[]; products: ProductRecord[]; awards: RecognitionRecord[]; journeys: JourneyRecord[]; onNavigate: (tab: AdminTab, view?: ContentView) => void }) {
  const drafts = products.filter((item) => item.status === 'draft').length + sections.filter((item) => item.status === 'draft').length + awards.filter((item) => item.status === 'draft').length + journeys.filter((item) => item.status === 'draft').length
  return <>
    <section className="admin-metrics">
      <article><div className="admin-metric-icon"><FileText /></div><div><span>Konten halaman</span><strong>{sections.length}</strong><small>Section terhubung</small></div></article>
      <article><div className="admin-metric-icon"><HeartPulse /></div><div><span>Produk tayang</span><strong>{counts.publishedProducts}</strong><small>Terlihat oleh pengunjung</small></div></article>
      <article><div className="admin-metric-icon"><Award /></div><div><span>Penghargaan</span><strong>{counts.recognitionCount}</strong><small>Aset dapat dikelola</small></div></article>
      <article><div className="admin-metric-icon"><Images /></div><div><span>Koleksi perjalanan</span><strong>{counts.journeyCount}</strong><small>Koleksi yang sedang tayang</small></div></article>
      <article><div className="admin-metric-icon"><Mail /></div><div><span>Pesan baru</span><strong>{counts.newContacts}</strong><small>{counts.totalContacts} pesan tersimpan</small></div></article>
      <article><div className="admin-metric-icon warning"><FileImage /></div><div><span>Perlu diperiksa</span><strong>{drafts}</strong><small>Konten berstatus draft</small></div></article>
    </section>
    <section className="admin-overview-grid">
      <article className="admin-quick-pages"><div className="admin-panel-title"><div><span>Akses cepat</span><h2>Kelola halaman</h2></div></div>{(['home', 'individual', 'group', 'career', 'contact', 'journey'] as AdminTab[]).map((key) => { const meta = pageMeta[key]; const Icon = meta.icon; const count = key === 'journey' ? journeys.length : sections.filter((section) => section.page_key === key && section.section_key !== 'home_journey').length; return <button key={key} onClick={() => onNavigate(key)}><span className="admin-quick-icon"><Icon /></span><span><strong>{meta.title}</strong><small>{count} {key === 'journey' ? 'koleksi dapat dikelola' : 'section dapat diedit'}</small></span><ChevronRight /></button> })}</article>
      <div className="admin-overview-side">
        <article className="admin-security-note"><ShieldCheck /><div><span>Keamanan admin</span><strong>Fondasi perlindungan aktif</strong><p>Sesi admin, perlindungan CSRF, pembatasan login, dan validasi unggahan membantu menjaga akses ke website.</p></div></article>
        <article className="admin-quick-pages admin-ops-shortcuts">
          <div className="admin-panel-title"><div><span>Operasional</span><h2>Pintasan pengelolaan</h2></div></div>
          <button type="button" onClick={() => onNavigate('inbox')}>
            <span className="admin-quick-icon"><Mail /></span>
            <span><strong>Pesan masuk</strong><small>{counts.newContacts > 0 ? `${counts.newContacts} pesan baru menunggu tindak lanjut` : `${counts.totalContacts} pesan tersimpan dari formulir Kontak`}</small></span>
            <ChevronRight />
          </button>
          <button type="button" onClick={() => onNavigate('site')}>
            <span className="admin-quick-icon"><Monitor /></span>
            <span><strong>Status website</strong><small>Atur ketersediaan halaman publik atau mode pemeliharaan</small></span>
            <ChevronRight />
          </button>
          <button type="button" onClick={() => onNavigate('home', 'media')}>
            <span className="admin-quick-icon"><Award /></span>
            <span><strong>Galeri penghargaan</strong><small>{counts.recognitionCount} aset penghargaan dapat dikelola</small></span>
            <ChevronRight />
          </button>
        </article>
      </div>
    </section>
  </>
}


function AdminInbox({ contacts, busy, onUpdate, onDelete }: {
  contacts: ContactSubmission[]
  busy: boolean
  onUpdate: (id: number, status: ContactSubmission['status'], note: string) => Promise<boolean>
  onDelete: (id: number) => Promise<boolean>
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ContactSubmission['status']>('all')
  const [status, setStatus] = useState<ContactSubmission['status']>('new')
  const [note, setNote] = useState('')
  const filtered = contacts
    .filter((item) => statusFilter === 'all' || item.status === statusFilter)
    .filter((item) => [item.name, item.phone, item.email, item.interest, item.message].join(' ').toLowerCase().includes(query.toLowerCase()))
  const selected = filtered.find((item) => item.id === selectedId) || filtered[0]
  useEffect(() => {
    if (selected) {
      setStatus(selected.status)
      setNote(selected.admin_note || '')
    }
  }, [selected?.id, selected?.status, selected?.admin_note])
  const choose = (item: ContactSubmission) => {
    setSelectedId(item.id)
    setStatus(item.status)
    setNote(item.admin_note || '')
  }
  const newCount = contacts.filter((item) => item.status === 'new').length
  const progressCount = contacts.filter((item) => item.status === 'in_progress').length
  const doneCount = contacts.filter((item) => item.status === 'done').length

  return <section className="admin-inbox">
    <div className="admin-inbox-list">
      <div className="admin-panel-title">
        <div><span>Formulir kontak</span><h2>{contacts.length} pesan tersimpan</h2></div>
        <span className="admin-inbox-badge">{newCount} baru</span>
      </div>
      <div className="admin-inbox-toolbar">
        <label className="admin-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama, kontak, atau topik…" /></label>
        <div className="admin-inbox-filters" role="tablist" aria-label="Filter status pesan">
          <button type="button" className={statusFilter === 'all' ? 'active' : ''} onClick={() => setStatusFilter('all')}>Semua ({contacts.length})</button>
          <button type="button" className={statusFilter === 'new' ? 'active' : ''} onClick={() => setStatusFilter('new')}>Baru ({newCount})</button>
          <button type="button" className={statusFilter === 'in_progress' ? 'active' : ''} onClick={() => setStatusFilter('in_progress')}>Diproses ({progressCount})</button>
          <button type="button" className={statusFilter === 'done' ? 'active' : ''} onClick={() => setStatusFilter('done')}>Selesai ({doneCount})</button>
        </div>
      </div>
      {filtered.length > 0 ? (
        <div className="admin-inbox-rows">{filtered.map((item) => <button key={item.id} className={selected?.id === item.id ? 'active' : ''} onClick={() => choose(item)}>
          <span><strong>{item.name}</strong><small>{item.interest}</small></span>
          <span><time>{new Date(item.created_at).toLocaleDateString('id-ID')}</time><small className={'admin-inbox-status ' + item.status}>{item.status === 'new' ? 'Baru' : item.status === 'in_progress' ? 'Diproses' : 'Selesai'}</small></span>
        </button>)}</div>
      ) : (
        <div className="admin-inbox-empty">
          <span className="admin-inbox-empty-icon"><Mail /></span>
          <strong>Belum ada pesan yang sesuai</strong>
          <p>{contacts.length === 0 ? 'Setiap pesan yang dikirim pengunjung melalui formulir Kontak akan langsung muncul di daftar ini.' : 'Coba ubah kata pencarian atau pilih filter status lainnya.'}</p>
        </div>
      )}
    </div>
    <div className="admin-inbox-detail">
      {selected ? <>
        <div className="admin-panel-title"><div><span>Rincian permintaan</span><h2>{selected.name}</h2></div><small>{new Date(selected.created_at).toLocaleString('id-ID')}</small></div>
        <div className="admin-inbox-body">
          <dl className="admin-inbox-fields"><div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${selected.phone.replace(/\D/g, '').replace(/^0/, '62')}`} target="_blank" rel="noreferrer">{selected.phone}</a></dd></div><div><dt>Email</dt><dd>{selected.email || 'Tidak diisi'}</dd></div><div><dt>Ketertarikan</dt><dd>{selected.interest}</dd></div></dl>
          {Object.keys(selected.details || {}).length > 0 && <div className="admin-inbox-message"><strong>Informasi tambahan</strong>{Object.entries(selected.details).map(([key, value]) => <p key={key}>{key}: {value}</p>)}</div>}
          <div className="admin-inbox-message"><strong>Pesan</strong><p>{selected.message}</p></div>
          <div className="admin-inbox-edit"><label>Status tindak lanjut<select value={status} onChange={(event) => setStatus(event.target.value as ContactSubmission['status'])}><option value="new">Baru</option><option value="in_progress">Diproses</option><option value="done">Selesai</option></select></label><label>Catatan internal<textarea value={note} onChange={(event) => setNote(event.target.value)} rows={4} placeholder="Catatan untuk tim admin…" /></label><div className="admin-inbox-actions"><button className="admin-primary" disabled={busy} onClick={() => onUpdate(selected.id, status, note)}><Save /> Simpan perubahan</button><button className="admin-danger" disabled={busy} onClick={() => { if (window.confirm('Hapus pesan ini secara permanen?')) { void onDelete(selected.id).then((ok) => { if (ok) setSelectedId(null) }) } }}><Trash2 /> Hapus</button></div></div>
        </div>
      </> : (
        <div className="admin-inbox-empty detail-empty">
          <span className="admin-inbox-empty-icon"><FileText /></span>
          <strong>Pilih pesan untuk melihat rinciannya</strong>
          <p>Rincian nomor WhatsApp, alamat email, topik ketertarikan, serta catatan tindak lanjut tim admin akan ditampilkan di panel ini.</p>
        </div>
      )}
    </div>
  </section>
}

function AdminSiteStatus({ enabled, busy, onToggle }: { enabled: boolean; busy: boolean; onToggle: (enabled: boolean) => Promise<boolean> }) {
  return <div className="admin-site-grid">
    <section className="admin-site-control">
      <div className="admin-panel-title admin-site-panel-head">
        <div>
          <span>Website publik</span>
          <h2>Kendali akses pengunjung</h2>
        </div>
        <span className={enabled ? 'admin-site-indicator enabled' : 'admin-site-indicator'}>{enabled ? 'Online' : 'Pemeliharaan'}</span>
      </div>
      <div className="admin-site-body">
        <div className="admin-site-status-card">
          <div className="admin-site-status-main">
            <span className="admin-metric-icon"><Monitor /></span>
            <div>
              <strong>{enabled ? 'Website publik sedang aktif' : 'Mode pemeliharaan sedang aktif'}</strong>
              <p>{enabled ? 'Pengunjung dapat mengakses seluruh halaman publik, melihat produk, dan mengirim formulir Kontak.' : 'Pengunjung dialihkan ke halaman pemeliharaan sementara. Admin tetap dapat masuk dan mengelola konten melalui /admin.'}</p>
            </div>
          </div>
          <div className="admin-site-control-action">
            <div className="admin-site-action-meta">
              <span>Status tampilan saat ini</span>
              <strong>{enabled ? 'Terbuka untuk pengunjung umum' : 'Menampilkan halaman pemeliharaan'}</strong>
            </div>
            <div className="admin-site-action-buttons">
              <a className="admin-edit-button" href="/" target="_blank" rel="noreferrer">Pratinjau publik <ExternalLink /></a>
              <button className={enabled ? 'admin-danger' : 'admin-primary'} disabled={busy} onClick={() => { if (enabled && !window.confirm('Aktifkan mode pemeliharaan? Seluruh pengunjung akan melihat halaman pemeliharaan sampai situs diaktifkan kembali.')) return; void onToggle(!enabled) }}>{enabled ? 'Nonaktifkan website' : 'Aktifkan website'}</button>
            </div>
          </div>
        </div>
        <p className="admin-site-control-note"><Info /> Perubahan berlaku seketika setelah status baru disimpan. Pengunjung yang sedang membuka halaman akan melihat pembaruan saat status diperiksa ulang.</p>
      </div>
    </section>

    <aside className="admin-site-side">
      <article className="admin-security-note">
        <ShieldCheck />
        <div>
          <span>Akses pengelola</span>
          <strong>Portal admin tetap aktif</strong>
          <p>Mengaktifkan mode pemeliharaan hanya menutup tampilan halaman publik. Anda tetap dapat mengakses halaman <code>/admin</code> untuk memperbarui section, foto, atau produk.</p>
        </div>
      </article>
      <article className="admin-quick-pages admin-site-checklist">
        <div className="admin-panel-title">
          <div>
            <span>Ringkasan mode</span>
            <h2>Dampak perubahan status</h2>
          </div>
        </div>
        <div className="admin-site-checklist-items">
          <div>
            <span className="admin-quick-icon"><Check /></span>
            <div>
              <strong>Saat status Online</strong>
              <small>Beranda, Produk Individu, Produk Kumpulan, Karier & NBO, serta formulir Kontak tampil penuh.</small>
            </div>
          </div>
          <div>
            <span className="admin-quick-icon"><Monitor /></span>
            <div>
              <strong>Saat mode Pemeliharaan</strong>
              <small>Pengunjung melihat halaman pemberitahuan pemeliharaan resmi Neo Agency.</small>
            </div>
          </div>
        </div>
      </article>
    </aside>
  </div>
}

function SectionTable({ sections, onEdit }: { sections: PageSectionRecord[]; onEdit: (section: PageSectionRecord) => void }) {
  if (!sections.length) return <EmptyState />
  const openingSections = sections.filter((section) => isOpeningSection(section.section_key))
  const contentSections = sections.filter((section) => !isOpeningSection(section.section_key))
  const imageSections = contentSections.filter((section) => imageEnabledSections.has(section.section_key) && Boolean(section.image_url))
  const textSections = contentSections.filter((section) => !imageEnabledSections.has(section.section_key) || !section.image_url)
  return <div className="admin-section-groups">
    <div className="admin-content-legend" aria-label="Keterangan jenis konten">
      <span><Image /> Foto tampil di website</span>
      <span className="text-legend">Teks dan tautan</span>
    </div>
    {!!openingSections.length && <SectionGroup title="Bagian pembuka" description="Tampil paling atas, tepat di bawah navigasi." sections={openingSections} onEdit={onEdit} kind="opening" />}
    {!!imageSections.length && <SectionGroup title="Konten bergambar" description="Thumbnail berikut adalah foto yang sedang tampil pada website publik." sections={imageSections} onEdit={onEdit} kind="image" />}
    {!!textSections.length && <SectionGroup title="Konten teks" description="Section ini memang ditampilkan sebagai tulisan, tombol, atau tautan tanpa area foto." sections={textSections} onEdit={onEdit} kind="text" />}
  </div>
}

function SectionGroup({ title, description, sections, onEdit, kind }: { title: string; description: string; sections: PageSectionRecord[]; onEdit: (section: PageSectionRecord) => void; kind: 'opening' | 'image' | 'text' }) {
  const opening = kind === 'opening'
  const GroupIcon = kind === 'image' ? Image : kind === 'opening' ? Home : null
  return <section className={`admin-section-group ${kind}`}>
    <header className="admin-section-group-heading">{GroupIcon && <span className="admin-section-group-icon"><GroupIcon /></span>}<div><strong>{title}</strong><p>{description}</p></div><b>{sections.length} section</b></header>
    <div className="admin-data-table"><div className="admin-table-labels"><span>Section</span><span>Status</span><span>Posisi</span><span>Aksi</span></div>{sections.map((section, index) => {
      const supportsImage = imageEnabledSections.has(section.section_key)
      const publicImage = supportsImage ? section.image_url : ''
      const photoOnly = Boolean(publicImage) && !section.eyebrow.trim() && !section.title.trim() && !section.body.trim() && !section.button_label.trim()
      return <article className={`${opening ? 'opening-section ' : ''}${publicImage ? 'has-public-media' : 'text-public-content'}`} key={section.id}><div className={`admin-row-main${publicImage ? '' : ' text-only'}`}>{publicImage && <AdminThumbnail src={publicImage} imageEnabled />}<div><div className="admin-row-meta"><span className={`admin-section-kind${opening ? ' opening' : ''}`}>{opening ? 'Hero' : publicImage ? 'Foto' : 'Teks'}</span><small>{opening ? openingSectionName(section.section_key) : section.admin_label}</small></div><h3>{section.title || (photoOnly ? 'Foto tanpa teks' : 'Tanpa judul')}</h3><p>{section.body || (photoOnly ? 'Section ditampilkan hanya menggunakan media.' : 'Belum ada deskripsi.')}</p>{publicImage && <em className="admin-visible-media-label"><Image /> {photoOnly ? 'Mode foto tanpa teks' : 'Tampil di website'}</em>}</div></div><span className={`admin-status ${section.status}`}>{statusLabels[section.status]}</span><span className="admin-order">{opening ? 'Tetap' : String(index + 1).padStart(2, '0')}</span><button className="admin-edit-button" onClick={() => onEdit(section)}><Pencil /> Edit</button></article>
    })}</div>
  </section>
}

function AdminThumbnail({ src, imageEnabled }: { src: string; imageEnabled: boolean }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (imageEnabled && src && !failed) return <img src={src} alt="" onError={() => setFailed(true)} />
  return <span className={`admin-row-placeholder${failed ? ' failed' : ''}`} title={failed ? 'Gambar tidak dapat dimuat' : imageEnabled ? 'Belum ada gambar' : 'Konten teks tanpa foto'}>{imageEnabled ? <ImageOff /> : <FileText />}</span>
}

function ProductTable({ products, onEdit, onDelete }: { products: ProductRecord[]; onEdit: (product: ProductRecord) => void; onDelete: (id?: number) => void }) {
  if (!products.length) return <EmptyState />
  return <div className="admin-data-table"><div className="admin-table-labels"><span>Produk</span><span>Status</span><span>Urutan</span><span>Aksi</span></div>{products.map((product) => <article className={product.image_url ? 'has-public-media' : 'text-public-content'} key={product.id}><div className="admin-row-main">{product.image_url ? <AdminThumbnail src={product.image_url} imageEnabled /> : <span className="admin-row-placeholder"><HeartPulse /></span>}<div><div className="admin-row-meta"><span className="admin-section-kind">Produk</span><small>{product.category}</small></div><h3>{product.name}</h3><p>{product.summary}</p>{product.official_url && <a className="admin-visible-media-label" href={product.official_url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}><ExternalLink /> Link Informasi selengkapnya ↗</a>}</div></div><span className={`admin-status ${product.status}`}>{statusLabels[product.status]}</span><span className="admin-order">{String(product.sort_order).padStart(2, '0')}</span><span className="admin-row-actions"><button className="admin-edit-button" onClick={() => onEdit(product)}><Pencil /> Edit</button><button className="admin-delete-button" onClick={() => onDelete(product.id)} aria-label={`Hapus ${product.name}`}><Trash2 /></button></span></article>)}</div>
}

function AwardTable({ awards, onEdit, onDelete }: { awards: RecognitionRecord[]; onEdit: (award: RecognitionRecord) => void; onDelete: (id?: number) => void }) {
  if (!awards.length) return <EmptyState />
  return <div className="admin-data-table"><div className="admin-table-labels"><span>Penghargaan</span><span>Status</span><span>Urutan</span><span>Aksi</span></div>{awards.map((award) => <AwardRow award={award} onEdit={onEdit} onDelete={onDelete} key={award.id} />)}</div>
}

function AwardRow({ award, onEdit, onDelete }: { award: RecognitionRecord; onEdit: (award: RecognitionRecord) => void; onDelete: (id?: number) => void }) {
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => setImageFailed(false), [award.image_url])
  const hasPhoto = Boolean(award.image_url) && !imageFailed

  return <article className={hasPhoto ? 'has-public-media' : 'text-public-content'}><div className={`admin-row-main${hasPhoto ? '' : ' text-only'}`}>{hasPhoto && <img src={award.image_url} alt="" loading="lazy" decoding="async" onError={() => setImageFailed(true)} />}<div><div className="admin-row-meta"><span className={`admin-section-kind${imageFailed ? ' warning' : ''}`}>{imageFailed ? 'Periksa foto' : hasPhoto ? 'Foto' : 'Teks'}</span><small>{award.label} · {award.year}</small></div><h3>{award.title}</h3><p>{award.caption || 'Belum ada caption.'}</p>{imageFailed && <em className="admin-media-warning">File foto tidak dapat dimuat. Buka Edit untuk mengganti atau menghapus alamat gambar.</em>}</div></div><span className={`admin-status ${award.status}`}>{statusLabels[award.status]}</span><span className="admin-order">{String(award.sort_order).padStart(2, '0')}</span><span className="admin-row-actions"><button className="admin-edit-button" onClick={() => onEdit(award)}><Pencil /> Edit</button><button className="admin-delete-button" onClick={() => onDelete(award.id)} aria-label={`Hapus ${award.title}`}><Trash2 /></button></span></article>
}

function JourneyTable({ journeys, onEdit, onDelete }: { journeys: JourneyRecord[]; onEdit: (journey: JourneyRecord) => void; onDelete: (id?: number) => void }) {
  if (!journeys.length) return <EmptyState />
  return <div className="admin-data-table admin-journey-table"><div className="admin-table-labels"><span>Koleksi</span><span>Status</span><span>Urutan</span><span>Aksi</span></div>{journeys.map((journey) => <article className={journey.photos[0]?.src ? 'has-public-media' : 'text-public-content'} key={journey.id}><div className="admin-row-main">{journey.photos[0]?.src ? <AdminThumbnail src={journey.photos[0].src} imageEnabled /> : <span className="admin-row-placeholder"><Images /></span>}<div><div className="admin-row-meta"><span className="admin-section-kind">{journey.photos.length} foto</span><small>{journey.category} · {journey.year}</small></div><h3>{journey.title}</h3><p>{journey.description}</p><em className="admin-visible-media-label"><CalendarDays /> {journey.publishedAt}</em></div></div><span className={`admin-status ${journey.status}`}>{statusLabels[journey.status]}</span><span className="admin-order">{String(journey.sort_order).padStart(2, '0')}</span><span className="admin-row-actions"><button className="admin-edit-button" onClick={() => onEdit(journey)}><Pencil /> Edit</button><button className="admin-delete-button" onClick={() => onDelete(journey.id)} aria-label={`Hapus ${journey.title}`}><Trash2 /></button></span></article>)}</div>
}

function EmptyState() {
  return <div className="admin-empty"><Search /><strong>Tidak ada data yang cocok</strong><p>Ubah kata pencarian atau pilihan status untuk melihat data lainnya.</p></div>
}

function Drawer({ title, subtitle, close, children }: { title: string; subtitle: string; close: () => void; children: ReactNode }) {
  return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}><section className="admin-modal" role="dialog" aria-modal="true" aria-label={title}><header><div><span>{subtitle}</span><h2>{title}</h2></div><button onClick={close} aria-label="Tutup"><X /></button></header>{children}</section></div>
}

function SectionIdentity({ section }: { section: PageSectionRecord }) {
  const opening = isOpeningSection(section.section_key)
  const page = section.section_key === 'home_journey' ? 'Perjalanan & Koleksi' : pageMeta[section.page_key as AdminTab]?.title || 'Website'
  return <div className={`admin-section-identity${opening ? ' opening' : ''}`}>
    <span className="admin-section-identity-icon">{opening ? <Home /> : <FileText />}</span>
    <div><span>{opening ? 'Section awal · Hero' : 'Isi halaman'}</span><strong>{page} · {opening ? openingSectionName(section.section_key) : section.admin_label}</strong><p>{opening ? 'Tampil paling atas, tepat di bawah navigasi.' : 'Tampil sebagai konten lanjutan di dalam halaman.'}</p></div>
  </div>
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return <fieldset className="admin-form-section"><legend>{title}</legend>{children}</fieldset>
}

type MediaGuide = {
  desktop: { width: number; height: number; minWidth: number; minHeight: number }
  mobile: { width: number; height: number; minWidth: number; minHeight: number }
  label: string
}

const heroKeys = new Set(['home_hero', 'home_hero_2', 'home_hero_3'])
const innerHeroKeys = new Set(['individual_hero', 'group_hero', 'career_hero'])
const bannerKeys = new Set(['group_portals', 'career_closing', 'contact_intro'])
const overlayEnabledSections = new Set([
  ...heroKeys,
  ...innerHeroKeys,
  'career_closing',
  'contact_intro',

])

const imageFocusOptions = [
  { value: 'left center', label: 'Kiri' },
  { value: 'center center', label: 'Tengah' },
  { value: 'right center', label: 'Kanan' },
  { value: 'center top', label: 'Atas' },
  { value: 'center bottom', label: 'Bawah' },
]

function mediaGuideFor(sectionKey: string): MediaGuide {
  if (heroKeys.has(sectionKey)) return {
    label: 'Hero Beranda',
    desktop: { width: 1920, height: 1080, minWidth: 1600, minHeight: 900 },
    mobile: { width: 1080, height: 1350, minWidth: 900, minHeight: 1125 },
  }
  if (innerHeroKeys.has(sectionKey)) return {
    label: 'Hero halaman',
    desktop: { width: 1920, height: 960, minWidth: 1600, minHeight: 800 },
    mobile: { width: 1080, height: 1350, minWidth: 900, minHeight: 1125 },
  }
  if (bannerKeys.has(sectionKey)) return {
    label: 'Banner lebar',
    desktop: { width: 1920, height: 800, minWidth: 1600, minHeight: 667 },
    mobile: { width: 1080, height: 1350, minWidth: 900, minHeight: 1125 },
  }
  if (sectionKey.startsWith('individual_category_')) return {
    label: 'Foto kategori produk',
    desktop: { width: 1200, height: 900, minWidth: 600, minHeight: 450 },
    mobile: { width: 1080, height: 1350, minWidth: 600, minHeight: 750 },
  }
  return {
    label: 'Section dua kolom',
    desktop: { width: 1200, height: 900, minWidth: 900, minHeight: 675 },
    mobile: { width: 1080, height: 1350, minWidth: 900, minHeight: 1125 },
  }
}

function useImagePreview(file: File | null, currentUrl: string) {
  const [preview, setPreview] = useState({ url: currentUrl, width: 0, height: 0 })
  useEffect(() => {
    const url = file ? URL.createObjectURL(file) : currentUrl
    if (!url) {
      setPreview({ url: '', width: 0, height: 0 })
      return
    }
    const image = new window.Image()
    image.onload = () => setPreview({ url, width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => setPreview({ url, width: 0, height: 0 })
    image.src = url
    return () => { if (file) URL.revokeObjectURL(url) }
  }, [file, currentUrl])
  return preview
}

function ResolutionState({ width, height, guide }: { width: number; height: number; guide: MediaGuide['desktop'] }) {
  if (!width || !height) return <span className="admin-media-status neutral"><Info /> Resolusi akan diperiksa setelah gambar dipilih</span>
  const enough = width >= guide.minWidth && height >= guide.minHeight
  const targetRatio = guide.width / guide.height
  const actualRatio = width / height
  const ratioClose = Math.abs(actualRatio - targetRatio) / targetRatio <= .14
  if (enough && ratioClose) return <span className="admin-media-status success"><Check /> {width} × {height} px · resolusi sesuai</span>
  if (!enough) return <span className="admin-media-status warning"><Info /> {width} × {height} px · terlalu kecil, gambar dapat terlihat buram</span>
  return <span className="admin-media-status warning"><Info /> {width} × {height} px · resolusi cukup, tetapi rasio akan dipotong</span>
}

function SectionMediaEditor({ section, desktopFile, mobileFile, onDesktopFile, onMobileFile, onChange }: {
  section: PageSectionRecord
  desktopFile: File | null
  mobileFile: File | null
  onDesktopFile: (file: File | null) => void
  onMobileFile: (file: File | null) => void
  onChange: (section: PageSectionRecord) => void
}) {
  const guide = mediaGuideFor(section.section_key)
  const desktop = useImagePreview(desktopFile, section.image_url || '')
  const mobile = useImagePreview(mobileFile, section.mobile_image_url || '')
  const gcd = (left: number, right: number): number => right ? gcd(right, left % right) : left
  const ratioDivider = gcd(guide.desktop.width, guide.desktop.height)
  const desktopRatio = `${guide.desktop.width / ratioDivider}:${guide.desktop.height / ratioDivider}`

  return <FormSection title="Media">
    <div className="admin-media-guide"><Info /><div><strong>Panduan {guide.label}</strong><p>Gunakan JPG atau WebP maksimal 5 MB. Area penting sebaiknya tidak terlalu dekat dengan tepi karena gambar mengikuti ukuran layar.</p></div></div>

    <div className="admin-media-grid">
      <article className="admin-media-card">
        <header><Monitor /><div><strong>Gambar desktop</strong><span>Wajib untuk section bergambar</span></div></header>
        <div className="admin-media-spec"><b>{guide.desktop.width} × {guide.desktop.height} px</b><span>Minimum {guide.desktop.minWidth} × {guide.desktop.minHeight} px · rasio {desktopRatio}</span></div>
        {desktop.url ? <img src={desktop.url} alt="Preview desktop" style={{ objectPosition: section.image_position || 'center center' }} /> : <div className="admin-media-empty"><ImageOff /><span>Tanpa gambar</span></div>}
        {desktop.url ? <ResolutionState width={desktop.width} height={desktop.height} guide={guide.desktop} /> : <span className="admin-media-status neutral"><ImageOff /> Tanpa gambar — media tidak ditampilkan di public view</span>}
        <div className="admin-media-actions"><label className="admin-upload"><Upload /> {desktopFile ? 'Ganti pilihan' : section.image_url ? 'Ganti gambar' : 'Pilih gambar'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onDesktopFile(event.target.files?.[0] || null)} /></label>{!section.image_url && !desktopFile && defaultSectionImages[section.section_key] && <button type="button" onClick={() => onChange({ ...section, image_url: defaultSectionImages[section.section_key] })}><Image /> Gunakan gambar bawaan</button>}{(section.image_url || desktopFile) && <button type="button" onClick={() => { onDesktopFile(null); onChange({ ...section, image_url: '' }) }}><Trash2 /> Hapus</button>}</div>
      </article>

      <article className="admin-media-card">
        <header><Smartphone /><div><strong>Gambar mobile</strong><span>Opsional, desktop dipakai jika kosong</span></div></header>
        <div className="admin-media-spec"><b>{guide.mobile.width} × {guide.mobile.height} px</b><span>Minimum {guide.mobile.minWidth} × {guide.mobile.minHeight} px · rasio 4:5</span></div>
        {mobile.url ? <img src={mobile.url} alt="Preview mobile" style={{ objectPosition: section.image_position || 'center center' }} /> : <div className="admin-media-empty"><Smartphone /><span>{desktop.url ? 'Menggunakan gambar desktop' : 'Tanpa gambar mobile'}</span></div>}
        {mobile.url ? <ResolutionState width={mobile.width} height={mobile.height} guide={guide.mobile} /> : <span className="admin-media-status neutral"><Info /> {desktop.url ? 'Gambar desktop digunakan pada perangkat mobile' : 'Tidak ada gambar yang ditampilkan'}</span>}
        <div className="admin-media-actions"><label className="admin-upload"><Upload /> {mobileFile ? 'Ganti pilihan' : section.mobile_image_url ? 'Ganti gambar' : 'Pilih gambar'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onMobileFile(event.target.files?.[0] || null)} /></label>{(section.mobile_image_url || mobileFile) && <button type="button" onClick={() => { onMobileFile(null); onChange({ ...section, mobile_image_url: '' }) }}><Trash2 /> Hapus</button>}</div>
      </article>
    </div>

    <label>Alt text gambar<input value={section.image_alt || ''} onChange={(event) => onChange({ ...section, image_alt: event.target.value })} placeholder="Jelaskan isi gambar secara singkat" /></label>
    <div className={`admin-media-settings${overlayEnabledSections.has(section.section_key) ? '' : ' focus-only'}`}>
      <fieldset className="admin-focus-control">
        <legend>Posisi fokus gambar</legend>
        <div role="group" aria-label="Posisi fokus gambar">
          {imageFocusOptions.map((option) => <button type="button" className={(section.image_position || 'center center') === option.value ? 'active' : ''} aria-pressed={(section.image_position || 'center center') === option.value} onClick={() => onChange({ ...section, image_position: option.value })} key={option.value}>{option.label}</button>)}
        </div>
        <small>Perubahan terlihat langsung pada pratinjau di atas.</small>
      </fieldset>
      {overlayEnabledSections.has(section.section_key) && <label className="admin-overlay-control">Kegelapan overlay <span>{section.overlay_strength ?? 58}%</span><input type="range" min="0" max="85" step="1" value={section.overlay_strength ?? 58} onChange={(event) => onChange({ ...section, overlay_strength: Number(event.target.value) })} /><small>Atur lapisan hitam agar foto tetap terlihat dan tulisan mudah dibaca.</small></label>}
    </div>
  </FormSection>
}

function AwardMediaEditor({ award, file, onFile, onChange }: { award: RecognitionRecord; file: File | null; onFile: (file: File | null) => void; onChange: (award: RecognitionRecord) => void }) {
  const preview = useImagePreview(file, award.image_url || '')
  return <FormSection title="Media">
    <label className="admin-upload"><Upload /> {file ? file.name : award.image_url ? 'Ganti gambar' : 'Pilih gambar'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onFile(event.target.files?.[0] || null)} /></label>
    {preview.url ? <img className="admin-image-preview" src={preview.url} alt="Preview penghargaan" /> : <div className="admin-media-empty admin-award-empty"><ImageOff /><span>Belum ada gambar penghargaan</span></div>}
    {(award.image_url || file) && <button className="admin-remove-media" type="button" onClick={() => { onFile(null); onChange({ ...award, image_url: '' }) }}><Trash2 /> Hapus gambar</button>}
  </FormSection>
}

function ProductMediaEditor({ product, file, onFile, onChange }: { product: ProductRecord; file: File | null; onFile: (file: File | null) => void; onChange: (product: ProductRecord) => void }) {
  const preview = useImagePreview(file, product.image_url || '')
  return <FormSection title="Foto produk">
    <label className="admin-upload"><Upload /> {file ? file.name : product.image_url ? 'Ganti foto' : 'Pilih foto'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onFile(event.target.files?.[0] || null)} /></label>
    {preview.url ? <img className="admin-image-preview" src={preview.url} alt="Preview produk" /> : <div className="admin-media-empty admin-award-empty"><ImageOff /><span>Belum ada foto produk (menggunakan ikon bawaan)</span></div>}
    {(product.image_url || file) && <button className="admin-remove-media" type="button" onClick={() => { onFile(null); onChange({ ...product, image_url: '' }) }}><Trash2 /> Hapus foto</button>}
  </FormSection>
}

function JourneyBodyEditor({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const rows = value.length ? value : ['']
  return <div className="admin-journey-body-editor">
    <p className="admin-form-note">Setiap kolom menjadi satu paragraf pada halaman detail.</p>
    {rows.map((paragraph, index) => <div key={index}><textarea rows={4} aria-label={`Paragraf ${index + 1}`} value={paragraph} onChange={(event) => onChange(rows.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} placeholder={`Paragraf ${index + 1}`} required={index === 0} />{rows.length > 1 && <button type="button" onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Hapus paragraf ${index + 1}`}><Trash2 /></button>}</div>)}
    <button type="button" className="admin-add-row" onClick={() => onChange([...rows, ''])}><Plus /> Tambah paragraf</button>
  </div>
}

function JourneyMediaEditor({ journey, files, onFiles, onChange }: { journey: JourneyRecord; files: Array<File | null>; onFiles: (files: Array<File | null>) => void; onChange: (journey: JourneyRecord) => void }) {
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= journey.photos.length) return
    const photos = [...journey.photos]
    const nextFiles = [...files]
    ;[photos[index], photos[target]] = [photos[target], photos[index]]
    ;[nextFiles[index], nextFiles[target]] = [nextFiles[target] || null, nextFiles[index] || null]
    onChange({ ...journey, photos })
    onFiles(nextFiles)
  }
  const remove = (index: number) => {
    onChange({ ...journey, photos: journey.photos.filter((_, itemIndex) => itemIndex !== index) })
    onFiles(files.filter((_, itemIndex) => itemIndex !== index))
  }
  return <FormSection title="Sampul dan galeri">
    <div className="admin-media-guide"><Info /><div><strong>Foto pertama menjadi sampul</strong><p>Tambahkan hingga 20 foto. Gunakan JPG, PNG, atau WebP maksimal 5 MB per gambar.</p></div></div>
    <div className="admin-journey-media-list">
      {journey.photos.map((photo, index) => <JourneyPhotoEditor key={`${index}-${photo.src}`} photo={photo} file={files[index] || null} index={index} total={journey.photos.length} onPhoto={(nextPhoto) => onChange({ ...journey, photos: journey.photos.map((item, itemIndex) => itemIndex === index ? nextPhoto : item) })} onFile={(file) => onFiles(journey.photos.map((_, itemIndex) => itemIndex === index ? file : files[itemIndex] || null))} onRemove={() => remove(index)} onMove={(direction) => move(index, direction)} />)}
      {!journey.photos.length && <div className="admin-media-empty admin-award-empty"><Images /><span>Belum ada foto. Tambahkan foto sebelum koleksi ditayangkan.</span></div>}
    </div>
    {journey.photos.length < 20 && <button type="button" className="admin-add-row" onClick={() => { onChange({ ...journey, photos: [...journey.photos, { src: '', alt: journey.title }] }); onFiles([...files, null]) }}><Plus /> Tambah foto</button>}
  </FormSection>
}

function JourneyPhotoEditor({ photo, file, index, total, onPhoto, onFile, onRemove, onMove }: { photo: JourneyRecord['photos'][number]; file: File | null; index: number; total: number; onPhoto: (photo: JourneyRecord['photos'][number]) => void; onFile: (file: File | null) => void; onRemove: () => void; onMove: (direction: -1 | 1) => void }) {
  const preview = useImagePreview(file, photo.src)
  return <article className="admin-journey-photo-editor">
    <div className="admin-journey-photo-preview">{preview.url ? <img src={preview.url} alt="" /> : <ImageOff />}{index === 0 && <span>Sampul</span>}</div>
    <div className="admin-journey-photo-fields"><label>Alt text<input value={photo.alt} onChange={(event) => onPhoto({ ...photo, alt: event.target.value })} placeholder="Jelaskan isi foto" /></label><label className="admin-upload"><Upload /> {file ? file.name : photo.src ? 'Ganti gambar' : 'Pilih gambar'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onFile(event.target.files?.[0] || null)} /></label></div>
    <div className="admin-journey-photo-actions"><button type="button" disabled={index === 0} onClick={() => onMove(-1)}>Naik</button><button type="button" disabled={index === total - 1} onClick={() => onMove(1)}>Turun</button><button type="button" className="danger" onClick={onRemove}><Trash2 /> Hapus</button></div>
  </article>
}

function BenefitsEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const rows = value ? value.split('\n').map((line) => { const [title, ...rest] = line.split('|'); return { title: title || '', description: rest.join('|') } }) : [{ title: '', description: '' }]
  const update = (index: number, key: 'title' | 'description', nextValue: string) => {
    const next = rows.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: nextValue } : row)
    onChange(next.map((row) => `${row.title}|${row.description}`).join('\n'))
  }
  const remove = (index: number) => onChange(rows.filter((_, rowIndex) => rowIndex !== index).map((row) => `${row.title}|${row.description}`).join('\n'))
  return <div className="admin-benefits-editor">{rows.map((row, index) => <div key={index}><input aria-label={`Nama manfaat ${index + 1}`} placeholder="Nama manfaat" value={row.title} onChange={(event) => update(index, 'title', event.target.value)} /><textarea aria-label={`Penjelasan manfaat ${index + 1}`} rows={2} placeholder="Penjelasan singkat" value={row.description} onChange={(event) => update(index, 'description', event.target.value)} /><button type="button" onClick={() => remove(index)} aria-label={`Hapus manfaat ${index + 1}`}><Trash2 /></button></div>)}<button type="button" className="admin-add-row" onClick={() => onChange(`${value}${value ? '\n' : ''}|`)}><Plus /> Tambah manfaat</button></div>
}

function DrawerFooter({ busy, close }: { busy: boolean; close: () => void }) {
  return <footer><button type="button" onClick={close}>Batal</button><button className="admin-primary" type="submit" disabled={busy}><Save /> {busy ? 'Menyimpan…' : 'Simpan perubahan'}</button></footer>
}

function StatusSelect({ value, onChange }: { value: ContentStatus; onChange: (status: ContentStatus) => void }) {
  return <label>Status<select value={value} onChange={(event) => onChange(event.target.value as ContentStatus)}><option value="published">Tayang</option><option value="draft">Draft</option><option value="hidden">Disembunyikan</option></select></label>
}