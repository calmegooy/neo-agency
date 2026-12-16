import { useEffect, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole, FileText, Search, LogOut, RefreshCw } from 'lucide-react'
import { Dashboard } from './Dashboard'
import { request, roles, SessionExpired, type Data, type Save, type Session } from './api'
import './workspace.css'

export function Login({ login }: { login: (credentials: object) => void }) {
  const [visible, setVisible] = useState(false)
  return <div className="ws-login">
    <div className="ws-intro">
      <span className="ws-label">Neo Agency</span>
      <h1>Portal konsultasi</h1>
      <p>Pantau konsultasi perusahaan dan temukan panduan manfaat karyawan.</p>
    </div>
    <article>
      <div><h2>Masuk ke portal</h2><p>Gunakan email yang terdaftar di Neo Agency.</p></div>
      <form method="post" onSubmit={e => {
        e.preventDefault()
        const fields = new FormData(e.currentTarget)
        e.currentTarget.querySelector<HTMLInputElement>('input[name=password]')!.value = ''
        setVisible(false)
        login({ email: fields.get('email'), password: fields.get('password') })
      }}>
        <div className="ws-field">
          <label htmlFor="portal-email">Email</label>
          <div><Mail aria-hidden="true" /><input id="portal-email" name="email" type="email" autoComplete="username" required /></div>
        </div>
        <div className="ws-field">
          <label htmlFor="portal-password">Kata sandi</label>
          <div><LockKeyhole aria-hidden="true" />
            <input id="portal-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required />
            <button type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </div>
        <button className="ws-primary">Masuk <ArrowRight /></button>
      </form>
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

export function Workspace() {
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

  const refresh = async () => setData(await request<Data>('data'))
  useEffect(() => {
    if (user) void perform(refresh)
  }, [user])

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

  return <main className={user ? 'ws' : 'ws ws-entry'} lang="id" aria-busy={busy}>
    <div className="ws-shell">
      <header className="ws-row">
        <a href="/" aria-label="Neo Agency — Beranda"><img src={user ? '/assets/neo-logo-black.png' : '/assets/neo-logo-white.png'} alt="Neo Agency" /></a>
        {!user && <a href="/" className="ws-home">Kembali ke beranda <ArrowRight /></a>}
        {user && <div className="ws-links">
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
          <div><span className="ws-label">Portal · {roles[user.role]}</span><h1>Halo, {user.name}</h1></div>
          {data && <Dashboard data={data} user={user} save={save} />}
          {!busy && !data && <button onClick={() => perform(refresh)}>Coba muat data lagi</button>}
        </div>}
      </div>
    </div>
  </main>
}