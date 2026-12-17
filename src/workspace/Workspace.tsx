import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Eye, EyeOff, Mail, LockKeyhole, FileText, Search, LogOut, RefreshCw, ShieldCheck } from 'lucide-react'
import { Dashboard } from './Dashboard'
import { request, roles, SessionExpired, type Data, type Save, type Session } from './api'
import './workspace.css'

export function Login({ login }: { login: (credentials: object) => void }) {
  const [visible, setVisible] = useState(false)
  return <div className="ws-login">
    <div className="ws-intro">
      <span className="ws-label">Neo Agency · Ruang Kolaborasi B2B2E</span>
      <h1>Portal konsultasi</h1>
      <p>Pantau progres konsultasi manfaat perusahaan, ringkasan kesepakatan bersama, serta panduan resmi program kesehatan karyawan dalam satu ruang kerja terintegrasi.</p>
      <div className="ws-roles-guide" aria-label="Panduan peran portal">
        <div>
          <small>01 · TIM LAYANAN</small>
          <strong>Konsultan Internal</strong>
          <span>Tinjau antrean penugasan, perbarui tahapan progres, dan susun ringkasan konsultasi.</span>
        </div>
        <div>
          <small>02 · PERUSAHAAN</small>
          <strong>HR / PIC Perusahaan</strong>
          <span>Ajukan konsultasi baru, pantau tahapan, lihat direktori akun, dan unduh ringkasan rapat.</span>
        </div>
        <div>
          <small>03 · PESERTA</small>
          <strong>Karyawan Peserta</strong>
          <span>Pelajari cakupan manfaat, prosedur cashless, dan ajukan pertanyaan privat ke tim layanan.</span>
        </div>
      </div>
    </div>
    <article className="ws-login-card">
      <div className="ws-login-head">
        <span className="ws-login-kicker"><ShieldCheck size={15} /> Akses Terautentikasi</span>
        <h2>Masuk ke portal</h2>
        <p>Gunakan alamat email dan kata sandi akun Neo Agency Anda.</p>
      </div>
      <form method="post" onSubmit={e => {
        e.preventDefault()
        const fields = new FormData(e.currentTarget)
        e.currentTarget.querySelector<HTMLInputElement>('input[name=password]')!.value = ''
        setVisible(false)
        login({ email: fields.get('email'), password: fields.get('password') })
      }}>
        <div className="ws-field">
          <label htmlFor="portal-email">Email</label>
          <div><Mail aria-hidden="true" /><input id="portal-email" name="email" type="email" autoComplete="username" placeholder="nama@perusahaan.co.id" required /></div>
        </div>
        <div className="ws-field">
          <label htmlFor="portal-password">Kata sandi</label>
          <div><LockKeyhole aria-hidden="true" />
            <input id="portal-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Masukkan kata sandi Anda" required />
            <button type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </div>
        <button className="ws-primary">Masuk ke Portal <ArrowRight /></button>
        <small className="ws-lock-note">Demi keamanan, 5 kali percobaan gagal mengunci sementara akses masuk selama 15 menit.</small>
      </form>
      <div className="ws-login-points">
        <span><CheckCircle2 size={14} /> Isolasi data ketat per organisasi klien</span>
        <span><CheckCircle2 size={14} /> Tanpa nomor polis maupun data medis sensitif</span>
      </div>
    </article>
    <nav className="ws-quick" aria-label="Akses tanpa akun">
      <span className="ws-label">Tanpa akun</span>
      <a href="/konsultasi"><FileText />Ajukan konsultasi <ArrowRight /></a>
      <a href="/lacak"><Search />Lacak pengajuan <ArrowRight /></a>
    </nav>
  </div>
}

function message(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError || error instanceof SyntaxError)
    ? error.message : 'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'
}

const sectionNotes: Record<string, string> = {
  'Ringkasan layanan': 'Ringkasan perkembangan permintaan konsultasi, tren penyelesaian, dan antrean aktif hari ini.',
  'Permintaan konsultasi': 'Tinjau pengajuan masuk, tetapkan konsultan PIC, dan perbarui status tindak lanjut.',
  'Verifikasi duplikasi': 'Periksa pengajuan serupa sebelum ditangani agar tidak terjadi duplikasi pekerjaan.',
  'Organisasi': 'Kelola profil perusahaan klien, manfaat dasar, dan status verifikasi akses HR.',
  'Kelola akun': 'Kelola akun konsultan internal Neo Agency, perwakilan HR klien, dan karyawan peserta.',
  'Program & FAQ': 'Kelola panduan prosedur manfaat untuk HR/karyawan serta FAQ halaman kontak.',
  'Pertanyaan peserta': 'Jawab pertanyaan karyawan terkait manfaat program sesuai organisasi masing-masing.',
  'Katalog layanan': 'Daftar skema asuransi kesehatan korporat, cakupan pembahasan, dan statistik permintaan per layanan.',
  'Laporan': 'Unduh rekapitulasi agregat pengajuan konsultasi per status berdasarkan tanggal WIB.',
  'Log audit': 'Pantau riwayat aktivitas tata kelola organisasi, akun, tindak lanjut, dan perubahan konten CMS.',
}

export function Workspace({ section, onCounts, onOpenCatalog }: { section?: string; onCounts?: (counts: Record<string, number>) => void; onOpenCatalog?: () => void }) {
  const [session, setSession] = useState<Session>()
  const [data, setData] = useState<Data>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const user = session?.user

  useEffect(() => {
    let active = true
    request<Session>('session').then(result => {
      if (active) setSession(result)
    }).catch(err => {
      if (active) setError(message(err))
    }).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [])

  async function perform(action: () => Promise<void>) {
    setBusy(true)
    setNotice('')
    setError('')
    try {
      await action()
    } catch (err) {
      if (err instanceof SessionExpired) {
        setData(undefined)
        setSession({ user: null, csrf: '' })
      }
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  const refresh = async () => {
    const next = await request<Data>('data')
    setData(next)
    if (onCounts && next) {
      onCounts({
        'Permintaan konsultasi': next.cases.filter(c => !['done', 'closed'].includes(c.status)).length,
        'Verifikasi duplikasi': next.cases.filter(c => c.review_flag === 'possible').length,
        'Organisasi': next.organizations.length,
        'Kelola akun': next.users.filter(u => u.role !== 'admin').length,
      })
    }
  }
  useEffect(() => {
    if (user) void perform(refresh)
  }, [user, section])

  const save: Save = async (action, payload) => {
    let saved = false
    await perform(async () => {
      await request(action, payload, session?.csrf)
      saved = true
      try {
        await refresh()
        setNotice('Perubahan tersimpan.')
      } catch (err) {
        if (err instanceof SessionExpired) throw err
        setData(undefined)
        throw new Error('Perubahan tersimpan, tetapi data terbaru belum dimuat. Coba muat ulang.')
      }
    })
    return saved
  }

  const logout = () => perform(async () => {
    await request('logout', {}, session?.csrf)
    setData(undefined)
    setSession({ user: null, csrf: '' })
  })

  if (section) return <div className="ws ops" aria-busy={busy}>
    <div className={'ops-heading compact'}>
      <div><span className="ws-label">Neo Agency · Operasional</span><h1>{({'Ringkasan layanan':'Ringkasan konsultasi','Kelola akun':'Tim konsultan & akun pengguna','Organisasi':'Organisasi klien','Program & FAQ':'Program kesehatan & FAQ'} as Record<string,string>)[section] || section}</h1>{sectionNotes[section] && <p>{sectionNotes[section]}</p>}</div>
      {user?.role === 'admin' && section !== 'Pertanyaan peserta' && section !== 'Program & FAQ' && <button disabled={busy} onClick={() => perform(refresh)}><RefreshCw /> Muat ulang</button>}
    </div>
    {busy && <div role="status" className="ws-message">Memuat data…</div>}
    {!busy && (error || notice) && <div className="ws-message ws-row" role={error ? 'alert' : 'status'}>{error || notice}
      <button onClick={() => { setError(''); setNotice('') }}>Tutup</button></div>}
    {!busy && user?.role !== 'admin' && <a href="/admin">Periksa kembali sesi admin</a>}
    {data && user?.role === 'admin' && <div inert={busy}><Dashboard key={section} section={section} csrf={session?.csrf} data={data} user={user} save={save} reload={refresh} onOpenCatalog={onOpenCatalog} /></div>}
  </div>

  return <main className={user ? 'ws' : 'ws ws-entry'} lang="id" aria-busy={busy}>
    <div className="ws-shell">
      <header className="ws-row">
        <a href="/" aria-label="Neo Agency — Beranda"><img src={user ? '/assets/neo-logo-black.png' : '/assets/neo-logo-white.png'} alt="Neo Agency" /></a>
        {!user && <a href="/" className="ws-home">Kembali ke beranda <ArrowRight /></a>}
        {user && <div className="ws-links">
          <div className="ws-user-chip">
            <strong>{user.name}</strong>
            <small>{user.position || roles[user.role]}{user.email ? ` · ${user.email}` : ''}</small>
          </div>
          <button disabled={busy} onClick={() => perform(refresh)}><RefreshCw /> Muat ulang</button>
          <button disabled={busy} onClick={logout}><LogOut /> Keluar</button>
        </div>}
      </header>
      {(error || notice || busy) && <div className="ws-row ws-message" role={error ? 'alert' : 'status'}>
        {busy ? session ? 'Memproses…' : 'Memeriksa sesi…' : error || notice}
        {!busy && <button onClick={() => { setNotice(''); setError('') }}>Tutup</button>}
      </div>}
      <div inert={busy}>
        {!session && !busy && <button onClick={() => window.location.reload()}>Coba lagi</button>}
        {session && !user && <Login login={credentials => perform(async () => {
          setSession(await request<Session>('login', credentials))
        })} />}
        {user && <div className="ws-stack ws-content">
          <div className="ws-portal-hero">
            <div>
              <span className="ws-label">Portal · {roles[user.role]}</span>
              <h1>Halo, {user.name}</h1>
              <p>{user.position ? `${user.position} — ` : ''}Kelola informasi dan progres layanan korporat Anda secara terpusat.</p>
            </div>
          </div>
          {data && <Dashboard csrf={session?.csrf} data={data} user={user} save={save} reload={refresh} />}
          {!busy && !data && <button onClick={() => perform(refresh)}>Coba muat data lagi</button>}
        </div>}
      </div>
    </div>
  </main>
}