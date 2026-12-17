import { Metrics, Filters, matches } from './Directory'
import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Pencil } from 'lucide-react'
import { verificationLabels, type Data, type User } from './api'
import './resources.css'

type Props = { data: Data; user: User; csrf: string }
type Content = { category: string; title: string; summary: string }
type Item = Content & {
  id: number; kind: 'program' | 'faq'; status: 'draft' | 'published' | 'archived'
  highlights: string; audience: 'hr' | 'both'; organization_ids?: number[]
}
const statusLabels: Record<Item['status'], string> = { draft: 'Draf', published: 'Terbit', archived: 'Diarsipkan' }
type Draft = Partial<Item> & Pick<Item, 'kind'>
const audience = { hr: 'Khusus HR', both: 'HR dan karyawan' }
const message = (e: unknown) => e instanceof Error ? e.message : 'Permintaan gagal. Coba lagi.'

async function request<T>(action: 'faq' | 'list' | 'save', payload?: Draft, csrf?: string): Promise<T> {
  const response = await fetch('/api/index.php?action=resource_' + action, {
    cache: 'no-store', credentials: 'same-origin', redirect: 'error', method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf || '' } : {},
    body: JSON.stringify(payload),
  })
  const result = await response.json()
  if (!response.ok || !result.ok) throw new Error(result.message || 'Materi tidak dapat dimuat.')
  return result
}

function useItems<T>(action: 'faq' | 'list') {
  const [items, setItems] = useState<T[]>()
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    request<{items: T[]}>(action).then(result => {
      if (active) setItems(result.items)
    }).catch(e => { if (active) setError(message(e)) })
    return () => { active = false }
  }, [action, revision])
  function reload() { setItems(undefined); setError(''); setRevision(n => n + 1) }
  const feedback = error ? <p role="alert">{error} <button onClick={reload}>Coba lagi</button></p>
    : !items ? <p role="status">Memuat informasi…</p> : null
  return { items, feedback, reload }
}

export function PublicFaq() {
  const { items, feedback } = useItems<Content>('faq')
  if (items?.length === 0) return null
  return <section className="neo-faq" aria-label="FAQ">
    <h2>Pertanyaan yang sering diajukan</h2>
    {feedback}
    {items?.map(({ title, category, summary }, index) => <details key={index}>
      <summary><small>{category}</small>{title}</summary><p>{summary}</p>
    </details>)}
  </section>
}

function Editor({ draft, data, busy, cancel, save }: {
  draft: Draft; data: Data; busy: boolean; cancel: () => void; save: (value: Draft) => void
}) {
  const program = draft.kind === 'program'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (key: string) => String(form.get(key) ?? '').trim()
    const rawStatus = text('status')
    const resolvedStatus: Item['status'] = rawStatus === 'published' || rawStatus === 'archived' ? rawStatus : 'draft'
    save({ ...draft, category: text('category'), title: text('title'), summary: text('summary'),
      status: resolvedStatus,
      ...(program ? { highlights: text('highlights'), audience: text('audience') === 'hr' ? 'hr' : 'both',
        organization_ids: form.getAll('organization_ids').map(Number) } : {}) })
  }
  return <article><h3>{draft.id ? 'Ubah' : 'Tambah'} {program ? 'program kesehatan' : 'FAQ'}</h3>
    <form method="post" onSubmit={submit}>
      <label>Kategori<input autoFocus name="category" defaultValue={draft.category} placeholder="Contoh: Panduan Rawat Inap & Cashless" required maxLength={120} /></label>
      <label>{program ? 'Judul program' : 'Pertanyaan'}<input name="title" defaultValue={draft.title} placeholder={program ? 'Contoh: Panduan Alur Berobat Cashless & Jaringan RS' : 'Tulis pertanyaan yang sering diajukan'} required maxLength={300} /></label>
      <label>{program ? 'Ringkasan' : 'Jawaban'}<textarea name="summary" rows={4} defaultValue={draft.summary} placeholder="Tuliskan penjelasan ringkas mengenai isi panduan dan manfaatnya" required maxLength={8000} /></label>
      {program ? <>
        <label>Poin penting (satu per baris)<textarea name="highlights" rows={3} defaultValue={draft.highlights} placeholder="Tunjukkan kartu kepesertaan digital di meja registrasi RS" maxLength={4000} /></label>
        <label>Audiens<select name="audience" defaultValue={draft.audience ?? 'both'}>
          <option value="both">{audience.both}</option><option value="hr">{audience.hr}</option>
        </select></label>
        <fieldset><legend>Organisasi penerima</legend>
          <small>Pilih minimal satu organisasi untuk menerbitkan program.</small>
          {data.organizations.length === 0 && <p>Belum ada organisasi. Simpan sebagai draf terlebih dahulu.</p>}
          <div className="org-check-grid">
            {data.organizations.map(org => <label className="org-check-card" key={org.id}>
              <span><input type="checkbox" name="organization_ids" value={org.id} defaultChecked={draft.organization_ids?.includes(org.id)} />{org.name}</span>
              <span className="dir-tag" data-state={org.verification}>{verificationLabels[org.verification ?? 'unverified']}</span>
            </label>)}
          </div>
        </fieldset>
      </> : <p>FAQ yang diterbitkan dapat dibaca semua pengunjung halaman kontak.</p>}
      <label>Status publikasi<select name="status" defaultValue={draft.status ?? 'draft'}>
        <option value="draft">Draf</option><option value="published">Terbit</option><option value="archived">Diarsipkan</option>
      </select></label>
      <div className="ws-links"><button disabled={busy} className="ws-primary">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" disabled={busy} onClick={cancel}>Batal</button></div>
    </form>
  </article>
}

export function Resources(props: Props) {
  const { user } = props
  if (!['admin','hr','employee'].includes(user.role)) return null
  return <Library key={`${user.role}:${user.id}:${user.organization_id}`} {...props} />
}

export function resourceView(items:Item[], query:string, company:string, scope:string, kind:string) {
  const programs = items.filter(item=>item.kind==='program')
  const list = items.filter(item=>(!kind || item.kind===kind) &&
    (!company || (item.kind==='program' && item.organization_ids?.includes(Number(company)))) &&
    (!scope || (item.kind==='program' && item.audience===scope)) &&
    matches(query,item.category,item.title,item.summary,item.highlights))
  return {programs,list}
}

function Library({ data, user, csrf }: Props) {
  const admin = user.role === 'admin'
  const { items, feedback, reload } = useItems<Item>('list')
  const [draft, edit] = useState<Draft>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, search] = useState('')
  const [status, filter] = useState('')
  const [scope, setScope] = useState('')
  const [company, setCompany] = useState('')
  const [kind, setKind] = useState('')
  function open(value?: Draft) { edit(value); setError(''); setNotice('') }
  async function save(value: Draft) {
    setBusy(true); setError(''); setNotice('')
    try {
      await request('save', value, csrf)
      edit(undefined); setNotice(value.status === 'published' ? 'Materi diterbitkan.' : value.status === 'archived' ? 'Materi diarsipkan.' : 'Draf tersimpan.')
      filter(''); search(''); setScope(''); setCompany(''); setKind(''); reload()
    } catch (e) { setError(message(e)) } finally { setBusy(false) }
  }
  const {programs,list}=resourceView(items || [],query,company,scope,kind)
  const visible = items && list.filter(item=>!status || item.status===status)
  const published = programs.filter(i=>i.status==='published')
  const shared = published.filter(i=>i.audience==='both').length
  return <div className="ws-stack directory">
    {admin && items && <Metrics cards={[
      ['Total materi program',programs.length,`${published.length} terbit · ${programs.length-published.length} draf`,'modul'],
      ['Untuk HR & karyawan',shared,'Program terbit untuk kedua peran','panduan'],
      ['Khusus HR',published.length-shared,'Program terbit dengan akses terbatas','panduan'],
    ]}/>}
    <section className="ws-stack neo-resources">
    <div className="ws-row"><h2>Program kesehatan{admin && ' & FAQ'}</h2>
      {admin && !draft && <div className="ws-links">
        <button className="ws-primary" disabled={busy} onClick={() => open({kind:'program'})}><Plus />Tambah program</button>
        <button disabled={busy} onClick={() => open({kind:'faq'})}><Plus />Tambah FAQ</button>
      </div>}
    </div>
    {admin && draft && <Editor draft={draft} data={data} busy={busy} cancel={() => open()} save={save} />}
    {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
    {feedback}
    {!draft && !!items?.length && <div className="resource-tools">
      <input type="search" aria-label="Cari materi" placeholder="Cari materi…" value={query} onChange={e => search(e.target.value)} />
      {admin && <><select aria-label="Jenis materi" value={kind} onChange={e=>{setKind(e.target.value);setCompany('');setScope('')}}>
        <option value="">Program &amp; FAQ</option><option value="program">Program kesehatan</option><option value="faq">FAQ publik</option>
      </select>
      <select aria-label="Organisasi penerima" disabled={kind==='faq'} value={company} onChange={e=>setCompany(e.target.value)}>
        <option value="">Semua organisasi</option>{data.organizations.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
      </select><select disabled={kind==='faq'} aria-label="Filter audiens" value={scope} onChange={e => setScope(e.target.value)}>
        <option value="">Semua audiens</option><option value="hr">{audience.hr}</option><option value="both">{audience.both}</option>
      </select></>}
    </div>}
    {admin && !draft && !!items?.length && <div className="ws-row">
      <Filters label="Status publikasi" current={status} choose={filter} values={Object.entries({'':'Semua status',published:'Terbit',draft:'Draf',archived:'Diarsipkan'}).map(([id,label])=>[id,label,list.filter(item=>!id || item.status===id).length])}/>
      {(query||kind||company||scope||status) && <button onClick={()=>{search('');setKind('');setCompany('');setScope('');filter('')}}>Hapus filter</button>}
    </div>}
    {!draft && visible?.length === 0 && <p>{items?.length ? 'Tidak ada materi yang cocok.' : 'Belum ada materi yang tersedia.'}</p>}
    {!draft && admin && !!visible?.length && <table className="dir-table program-table"><thead><tr>
      <th>Judul &amp; ringkasan materi</th><th>Cakupan akses</th><th>Organisasi penerima</th><th>Status</th><th>Tindakan</th>
    </tr></thead><tbody>{visible.map(item=>{
      const points = item.highlights ? item.highlights.split('\n').filter(l=>l.trim()) : []
      const recipients = data.organizations.filter(org=>item.organization_ids?.includes(org.id))
      return <tr key={item.id}>
      <td data-label="Materi"><small>{item.kind==='faq'?'FAQ':'Program'} · {item.category}</small><strong>{item.title}</strong>
        <p>{item.summary}</p>{points.length > 0 && <div className="program-points"><strong>Poin utama panduan ({points.length})</strong><ul>{points.map((line,i)=><li key={i}>{line}</li>)}</ul></div>}</td>
      <td data-label="Akses"><span className="dir-tag" data-state={item.kind==='faq'?'faq':item.audience}>{item.kind==='faq'?'Publik':audience[item.audience]}</span><span className="dir-subnote">{item.kind==='faq'?'Tampil di halaman kontak':item.audience==='both'?'Terbuka bagi HR & peserta':'Terbatas untuk HR'}</span></td>
      <td data-label="Penerima">{item.kind==='faq'?<span className="dir-subnote">Halaman kontak</span>:recipients.length?<div className="org-chips">{recipients.map(org=><span key={org.id}>{org.name}</span>)}</div>:<span className="dir-subnote">Belum dipilih</span>}</td>
      <td data-label="Status"><span className="dir-tag" data-state={item.status==='published'?'verified':'disabled'}>{statusLabels[item.status] || item.status}</span></td>
      <td data-label="Tindakan"><div className="dir-actions"><button disabled={busy} onClick={()=>open(item)}><Pencil/>Ubah</button>
        {item.status !== 'archived' && <button disabled={busy} className={item.status==='draft'?'dir-btn-activate':undefined} onClick={()=>save({...item,status:item.status==='draft'?'published':'draft'})}>{item.status==='draft'?'Terbitkan':'Tarik ke draf'}</button>}
        <button disabled={busy} onClick={()=>save({...item,status:item.status==='archived'?'draft':'archived'})}>{item.status==='archived'?'Pulihkan ke draf':'Arsipkan'}</button></div></td>
    </tr>})}</tbody></table>}
    {!draft && !admin && visible?.map(item => {
      const points = item.highlights ? item.highlights.split('\n').filter(line => line.trim()) : []
      return <article key={item.id}>
        <div><span className="resource-tag">{item.category}</span><h3>{item.title}</h3><p>{item.summary}</p></div>
        {points.length > 0 && <div className="program-callout"><strong>Langkah &amp; ketentuan penting</strong><ul>{points.map((line,i) => <li key={i}>{line}</li>)}</ul></div>}
      </article>
    })}
    </section>
  </div>
}
