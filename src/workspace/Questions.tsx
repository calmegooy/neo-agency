import { useEffect, useState, type FormEvent } from 'react'

type Entry = { id: number; organization: string; topic?: string; subject?: string; question: string; answer: string | null; created_at: string; answered_at: string | null }
const TOPICS = [
  'Prosedur Cashless & RS Rekanan',
  'Cakupan Manfaat Rawat Inap / Jalan',
  'Prosedur Reimbursement',
  'Kepesertaan & Tanggungan Keluarga',
  'Lainnya',
]
async function call(action: string, csrf: string, payload?: object) {
  const response = await fetch('/api/index.php?action=benefit_' + action, {
    method: payload ? 'POST' : 'GET', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(payload),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.message || 'Permintaan gagal.')
  return result.items as Entry[]
}
function time(value: string) {
  return new Date(value.replace(' ', 'T') + 'Z').toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }) + ' WIB'
}
export function Questions({admin, csrf, organizationName}: {admin: boolean; csrf: string; organizationName?: string}) {
  const [items, setItems] = useState<Entry[]>([])
  const [pending, setPending] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [openOnly, filter] = useState(false)
  const [revision, reload] = useState(0)
  const [promoted, setPromoted] = useState<Record<number, boolean>>({})
  useEffect(() => {
    let active = true
    setPending(true)
    setError('')
    call('questions', csrf).then(rows => { if (active) setItems(rows) })
      .catch(() => { if (active) setError('Daftar tidak dapat dimuat. Periksa koneksi dan sesi Anda.') })
      .finally(() => { if (active) setPending(false) })
    return () => { active = false }
  }, [csrf, revision])
  async function send(e: FormEvent<HTMLFormElement>, id?: number) {
    e.preventDefault()
    const form = e.currentTarget
    const fields = new FormData(form)
    const value = String(fields.get('text')).trim()
    if (!value) { setError('Isi pesan terlebih dahulu.'); return }
    setPending(true); setNotice(''); setError('')
    try {
      const payload = admin
        ? { id, answer: value }
        : { topic: String(fields.get('topic') || '').trim(), subject: String(fields.get('subject') || '').trim(), question: value }
      await call(admin ? 'answer' : 'ask', csrf, payload)
      form.reset()
      setNotice(admin ? 'Jawaban telah dikirim kepada peserta.' : 'Pertanyaan terkirim. Jawaban akan muncul di sini.')
      reload(n => n+1)
    } catch (err) {
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : 'Pesan belum terkirim. Coba lagi.')
      setPending(false)
    }
  }
  async function promoteToFaq(item: Entry) {
    if (!item.answer) return
    setPending(true); setNotice(''); setError('')
    try {
      const response = await fetch('/api/index.php?action=resource_save', {
        method: 'POST', cache: 'no-store', credentials: 'same-origin', redirect: 'error',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          kind: 'faq',
          category: item.topic || 'Manfaat Karyawan',
          title: item.subject || item.question.slice(0, 140),
          summary: item.answer,
          status: 'draft',
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.ok) throw new Error(result.message || 'Gagal menyimpan draf FAQ.')
      setPromoted(prev => ({ ...prev, [item.id]: true }))
      setNotice('Draf FAQ berhasil dibuat di menu Program & FAQ (tanpa identitas penanya).')
    } catch (err) {
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : 'Draf FAQ belum tersimpan.')
    } finally {
      setPending(false)
    }
  }
  const visible = items.filter(item => !openOnly || !item.answer)
  return <article aria-busy={pending}>
    <div className="ws-row"><h2>{admin ? 'Pertanyaan peserta' : 'Tanya tentang manfaat'}</h2>
      <button disabled={pending} onClick={() => reload(n=>n+1)}>Perbarui daftar</button></div>
    {admin ? <button aria-pressed={openOnly} onClick={() => filter(!openOnly)}>{openOnly ? 'Tampilkan semua' : `Belum dijawab (${items.filter(q => !q.answer).length})`}</button> :
      <form method="post" onSubmit={e => send(e)}>
        <p>Pesan diterima tim layanan. Jangan sertakan nomor identitas, nomor polis, atau informasi medis pribadi.</p>
        {organizationName && <label>Perusahaan naungan<input value={organizationName} readOnly aria-readonly="true" /></label>}
        <div className="ws-grid">
          <label>Topik pertanyaan<select name="topic" defaultValue={TOPICS[0]}>
            {TOPICS.map(topic => <option key={topic} value={topic}>{topic}</option>)}
          </select></label>
          <label>Subjek singkat (opsional)<input name="subject" maxLength={160} placeholder="Contoh: Alur rawat inap keluarga" /></label>
        </div>
        <label>Rincian pertanyaan<textarea name="text" rows={3} maxLength={800} placeholder="Tuliskan pertanyaan Anda tanpa data medis atau nomor polis" required /></label>
        <div className="ws-links">
          <button className="ws-primary" disabled={pending}>Kirim pertanyaan</button>
          <button type="reset" disabled={pending}>Batal</button>
        </div>
      </form>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {pending ? <small role="status">Memproses…</small> : !error && !visible.length && <p>{openOnly ? 'Semua pertanyaan sudah dijawab.' : 'Belum ada pertanyaan.'}</p>}
    {visible.map(q => <section className="ops-event" key={q.id}>
      <small>{q.organization}{q.topic ? ` · ${q.topic}` : ''} · {time(q.created_at)}</small>
      {q.subject && <div className="q-subject">{q.subject}</div>}
      <strong>{q.question}</strong>
      {q.answer && q.answered_at ? <>
        <p>{q.answer}</p>
        <div className="ws-row">
          <small>Dijawab · {time(q.answered_at)}</small>
          {admin && <button type="button" disabled={pending || promoted[q.id]} onClick={() => promoteToFaq(q)}>
            {promoted[q.id] ? 'Sudah dijadikan draf FAQ' : 'Jadikan draf FAQ'}
          </button>}
        </div>
      </> : admin ?
        <form method="post" onSubmit={e => send(e,q.id)}><label>Jawaban untuk peserta<textarea name="text" rows={3} maxLength={2000} required /></label>
          <button disabled={pending} className="ws-primary">Kirim jawaban</button></form> : <small>Menunggu jawaban</small>}
    </section>)}
  </article>
}
