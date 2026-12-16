import { useState, useRef, useEffect, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { createSender, readiness, type Receipt, type Details, track, statuses, formatTime, type Progress } from './brief'
import { benefits, products, type Benefit, type ProductId } from './products'

import './public.css'

type Id = Benefit['id']
const stages = ['Produk & manfaat', 'Profil perusahaan', 'Periksa & kirim']
const fields = [
  ['company', 'Nama perusahaan', 150, 'text', true],
  ['name', 'Nama kontak HR', 150, 'text', true],
  ['email', 'Email kerja', 150, 'email', true],
  ['phone', 'Nomor telepon', 25, 'tel', false],
  ['size', 'Jumlah karyawan', 80, 'text', false],
  ['dependents', 'Tanggungan keluarga', 80, 'text', false],
  ['timing', 'Target mulai perlindungan', 80, 'text', false],
] as const

function Confirmation({ receipt }: { receipt: Receipt }) {
  const [notice, setNotice] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(receipt.token)
      setNotice('Kode rahasia disalin.')
    } catch {
      setNotice('Pilih dan salin kode secara manual.')
    }
  }
  return <div className="hb-narrow">
    <span className="eyebrow">Konfirmasi</span>
    <h1>Permintaan konsultasi diterima</h1>
    <section className="hb-sheet">
      <h2>Simpan kedua kode ini</h2>
      <p>Anda memerlukan keduanya untuk melihat status dan ringkasan. Simpan di tempat aman sebelum meninggalkan halaman ini. Jangan bagikan kode rahasia.</p>
      <dl><dt>Nomor referensi</dt><dd><code>{receipt.ref}</code></dd>
        <dt>Kode rahasia</dt><dd><code>{receipt.token}</code></dd></dl>
      <button className="hb-link" onClick={copy}>Salin kode rahasia</button>
      <p role="status">{notice}</p>
      <div className="hb-actions"><Link to="/lacak">Lacak konsultasi →</Link><Link to="/portal">Portal HR</Link></div>
    </section>
  </div>
}

export function ConsultationPage() {
  const [params] = useSearchParams()
  const [product, setProduct] = useState<ProductId>(params.get('product') === 'pruworks' ? 'pruworks' : 'prucorporate')
  const [selected, setSelected] = useState<Id[]>(['rawat-inap'])
  const [step, setStep] = useState(0)
  const [data, setData] = useState<Details>({ company: '', name: '', email: '', phone: '', size: '', dependents: '', timing: '', message: '' })
  const [consent, setConsent] = useState(false)
  const [send] = useState(createSender)
  const [receipt, setReceipt] = useState<Receipt>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const top = useRef<HTMLDivElement>(null)
  const missing = readiness(data, selected)
  const chosen = products.find(p => p.id === product)!
  const dependency = product === 'prucorporate' && (selected.includes('gigi') || selected.includes('kacamata'))
  const reminder = dependency && <p className="hb-note">Gigi dan kacamata hanya untuk skema as-charged dengan rawat inap dan rawat jalan. Diskusikan ketiganya saat konsultasi.</p>

  useEffect(() => {
    if (!top.current) return
    if (top.current.getBoundingClientRect().top < 100) window.scrollTo({ top: 0, behavior: 'instant' })
    top.current.focus({ preventScroll: true })
  }, [step, receipt])

  function go(next: number) {
    setError('')
    setConsent(false)
    setStep(next)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (step < 2) return go(step + 1)
    if (!consent) return
    setBusy(true)
    setError('')
    try {
      const details = { ...data }
      for (const [key] of fields) details[key] = data[key].trim()
      setReceipt(await send({ ...details, product, benefits: selected, consent }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pengiriman gagal. Silakan coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="hr-brief"><div className="hb-wrap" tabIndex={-1} ref={top}>
    {receipt ? <Confirmation receipt={receipt} /> : <>
      <div className="hb-head"><span className="eyebrow">Konsultasi perusahaan</span><Link to="/lacak">Lacak konsultasi →</Link></div>
      <h1>Asuransi kesehatan karyawan</h1>
      <ol className="hb-steps">{stages.map((title, index) => <li key={title} aria-current={step === index ? 'step' : undefined}>
        <span>0{index + 1}</span>{title}</li>)}</ol>
      <form className="hb-sheet" method="post" onSubmit={submit}>
        {step === 0 && <>
          <fieldset>
            <legend>Pilih produk untuk dibahas</legend>
            <div className="hb-products">
              {products.map(p => <div key={p.id}>
                <label><input type="radio" name="product" value={p.id} checked={product === p.id}
                  onChange={() => setProduct(p.id)} />{p.name}</label>
                <a href={p.riplay} target="_blank" rel="noreferrer">Baca RIPLAY {p.name} ↗</a>
              </div>)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Manfaat yang ingin dibahas</legend>
            <p>Pilih satu atau beberapa topik, atau lewati jika belum yakin. Ketentuan akhir mengikuti polis.</p>
            {benefits.map(b => <div className="hb-row" key={b.id}>
              <label><input type="checkbox" value={b.id} checked={selected.includes(b.id)}
                onChange={e => setSelected(e.target.checked ? [...selected, b.id] : selected.filter(id => id !== b.id))} />
                <span>{b.title}<small>{b.kind}</small></span></label>
              {products.map(p => <p key={p.id} data-active={product === p.id}><strong>{p.name}</strong>{p.notes[b.id]}</p>)}
            </div>)}
          </fieldset>
          {reminder}
        </>}
        {step === 1 && <>
          <h2>Profil perusahaan dan kontak HR</h2>
          <p>Kolom bertanda * wajib diisi. Gunakan perkiraan untuk jumlah karyawan. Jangan cantumkan data pribadi atau riwayat medis karyawan.</p>
          <div className="hb-fields">
            {fields.map(([key, label, max, type, required]) => <label key={key}>{label}{required && ' *'}
              <input name={key} required={required} maxLength={max} type={type} pattern={required ? '.*\\S.*' : undefined}
                value={data[key]} onChange={e => setData({ ...data, [key]: e.target.value })} /></label>)}
          </div>
          <label>Catatan atau pertanyaan ({data.message.length}/1500)
            <textarea name="message" maxLength={1500} rows={4} value={data.message} onChange={e => setData({ ...data, message: e.target.value })} />
          </label>
        </>}
        {step === 2 && <>
          <h2>Periksa permintaan konsultasi</h2>
          <div className="hb-review">
            <section><button type="button" className="hb-link" disabled={busy} onClick={() => go(0)}>Ubah pilihan</button>
              <h3>{chosen.name}</h3>
              <p>{benefits.filter(b => selected.includes(b.id)).map(b => b.title).join(', ') || 'Manfaat belum dipilih'}</p>
              {reminder}
            </section>
            <section><button type="button" className="hb-link" disabled={busy} onClick={() => go(1)}>Ubah profil</button>
              <dl>{fields.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{data[key].trim() || '—'}</dd></div>)}
                <dt>Catatan</dt><dd>{data.message || '—'}</dd></dl>
            </section>
          </div>
          <label className="hb-consent"><input type="checkbox" required disabled={busy} checked={consent} onChange={e => setConsent(e.target.checked)} />
            Saya setuju Neo Agency memproses informasi ini dan menghubungi saya untuk konsultasi asuransi perusahaan. Ini bukan pengajuan polis.</label>
        </>}
        <div className="hb-ready"><b>Kesiapan brief HR</b>
          {missing.length ? `Bisa dilengkapi nanti: ${missing.join(', ')}.` : 'Informasi awal lengkap.'}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="hb-actions">
          {step > 0 && <button type="button" className="hb-link" disabled={busy} onClick={() => go(step - 1)}>← Kembali</button>}
          <button type="submit" disabled={busy} className="button button-gold">{busy ? 'Mengirim…' : step === 2 ? 'Kirim permintaan' : `Lanjut: ${stages[step + 1]} →`}</button>
        </div>
      </form>
    </>}
  </div></div>
}

export function TrackingPage() {
  const [ref, setRef] = useState('')
  const [token, setToken] = useState('')
  const [result, setResult] = useState<Progress>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function lookup(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    setResult(undefined)
    try {
      setResult(await track({ ref, token }))
      setToken('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pelacakan gagal. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="hr-brief"><div className="hb-narrow">
    <span className="eyebrow">Konsultasi perusahaan</span>
    <h1>Lacak konsultasi</h1>
    <div aria-live="polite">
      {result ? <section className="hb-sheet">
        <p>Referensi {result.ref}</p>
        <h2>{statuses[result.status]}</h2>
        {result.summary && <><h3>Ringkasan konsultasi</h3><p className="hb-note">{result.summary}</p></>}
        <h3>Riwayat</h3>
        <ol className="hb-history">{result.history.map(({ status, at }, i) => <li key={i}>
          <b>{statuses[status]}</b><time dateTime={at.replace(' ', 'T') + 'Z'}>{formatTime(at)}</time>
        </li>)}</ol>
        <button className="hb-link" onClick={() => { setRef(''); setResult(undefined) }}>Tutup hasil</button>
      </section> : <form className="hb-sheet" autoComplete="off" onSubmit={lookup} method="post">
        <p>Masukkan kedua kode dari halaman konfirmasi.</p>
        <fieldset disabled={busy}>
          <label>Nomor referensi<input required value={ref} onChange={e => setRef(e.target.value)} /></label>
          <label>Kode rahasia<input type="password" required autoComplete="off" value={token} onChange={e => setToken(e.target.value)} /></label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <button className="button button-gold" disabled={busy}>{busy ? 'Memeriksa…' : 'Lacak status'}</button>
      </form>}
    </div>
    <div className="hb-actions"><Link to="/konsultasi">Buat konsultasi</Link><Link to="/portal">Portal HR →</Link></div>
  </div></div>
}
