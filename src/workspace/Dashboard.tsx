import { products, benefits } from '../consultation/products'
import { Accounts, Organizations, Assignment } from './Management'
import { useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { statuses, type Consultation } from './api'
import { BookOpen, ShieldCheck } from 'lucide-react'
import type { Data, User, Save } from './api'

type Props = { user: User; data: Data; save: Save }

function Benefits({ user, data }: Pick<Props, 'user' | 'data'>) {
  const org = data.organizations.find(item => item.id === user.organization_id)
  if (!org) return <p>Organisasi belum terhubung. Hubungi admin untuk memeriksa akun Anda.</p>
  return <section className="ws-stack">
    <h2>{org.name}</h2>
    <div className="ws-grid">
      <article><h3><ShieldCheck /> Manfaat karyawan</h3><p>{org.benefits || 'Informasi manfaat belum tersedia. Hubungi HR.'}</p></article>
      <article><h3><BookOpen /> Panduan</h3><p>{org.guide || 'Panduan belum tersedia. Hubungi HR.'}</p></article>
    </div>
  </section>
}

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })
function date(value: string) {
  return dateFormat.format(new Date(value.replace(' ', 'T') + 'Z')) + ' WIB'
}

function productName(id: string) {
  return products.find(product => product.id === id)?.name ?? id
}

export function filterCases(items: Consultation[], query: string, status: string) {
  const term = query.trim().toLowerCase()
  return items.filter(c => (!status || status === c.status) &&
    [c.ref, c.name, c.company, productName(c.product)].some(value => value?.toLowerCase().includes(term)))
}

function Update({ item, save }: { item: Consultation; save: Save }) {
  const [status, setStatus] = useState<string>(item.status)
  return <form method="post" onSubmit={async e => {
    e.preventDefault()
    const form = e.currentTarget
    const fields = new FormData(form)
    const summary = String(fields.get('summary')).trim()
    if (status === 'done' && !summary) {
      const field = form.elements.namedItem('summary') as HTMLTextAreaElement
      field.value = ''
      field.reportValidity()
      return
    }
    if (await save('update', { id: item.id, status, note: fields.get('note'), summary })) {
      (form.elements.namedItem('note') as HTMLTextAreaElement).value = ''
    }
  }}>
    <h3>Perbarui konsultasi</h3>
    <label>Status konsultasi<select value={status} onChange={e => setStatus(e.target.value)}>
      {Object.entries(statuses).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select></label>
    <label>Catatan internal (tidak dibagikan ke HR)<textarea name="note" rows={3} /></label>
    <label>Ringkasan bersama {status === 'done' && '(wajib)'}<textarea name="summary" required={status === 'done'} rows={4} defaultValue={item.summary} /></label>
    <button className="ws-primary">Simpan perubahan</button>
  </form>
}

function CaseList({ user, data, save }: Props) {
  const [query, search] = useState('')
  const [status, filter] = useState('')
  const items = data.cases
  const results = filterCases(items, query, status)
  return <article>
    <div className="ws-row"><h2>Daftar konsultasi</h2>
      {user.role === 'hr' && <a className="ws-primary" href="/konsultasi"><Plus /> Ajukan konsultasi</a>}
    </div>
    <div className="ws-filter">
      <label>Cari konsultasi<input type="search" placeholder="Referensi, nama, perusahaan, produk" value={query} onChange={e => search(e.target.value)} /></label>
      <label>Status<select value={status} onChange={e => filter(e.target.value)}><option value="">Semua status</option>
        {Object.entries(statuses).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select></label>
    </div>
    {!results.length && <p role="status">{items.length ? 'Tidak ada hasil. Coba kata kunci atau status lain.' : user.role === 'hr' ? 'Belum ada konsultasi yang terhubung ke organisasi Anda.' : 'Belum ada konsultasi untuk Anda.'}</p>}
    {results.map(c => <details key={c.id}>
      <summary><span><small>{c.ref}</small><strong>{c.company || c.name}</strong>{productName(c.product)}</span>
        <span className="ws-time">Diperbarui<small>{date(c.updated_at)}</small></span>
        <span className="ws-badge" data-status={c.status}>{statuses[c.status]}</span><ChevronDown /></summary>
      <div className="ws-stack ws-detail">
        <dl>{Object.entries({ Pemohon: c.name, Email: c.email, Telepon: c.phone, 'Jumlah karyawan': c.size,
          Tanggungan: c.dependents, 'Target waktu': c.timing, Manfaat: c.benefits.map(id => benefits.find(b => b.id === id)?.title ?? id).join(', '), Diajukan: date(c.created_at) }).map(([title, text]) =>
          <div key={title}><dt>{title}</dt><dd>{text || '—'}</dd></div>)}</dl>
        {c.message && <div><h3>Pesan</h3><p>{c.message}</p></div>}
        <div><h3>Ringkasan bersama</h3><p>{c.summary || 'Ringkasan belum tersedia.'}</p></div>
        <div><h3>Riwayat konsultasi</h3>
          {!c.history.length && <p>Belum ada perubahan status.</p>}
          {c.history.map((entry, index) => <div className="ws-entry" key={index}>
            <strong>{statuses[entry.status]}</strong> · {date(entry.at)}
            {user.role !== 'hr' && entry.note && <p>Internal: {entry.note}</p>}
          </div>)}
        </div>
        {user.role === 'admin' && <Assignment item={c} data={data} save={save} />}
        {user.role !== 'hr' && <Update key={c.updated_at} item={c} save={save} />}
      </div>
    </details>)}
  </article>
}

export function Dashboard(props: Props) {
  const { user, data } = props
  const [tab, choose] = useState('Ikhtisar')
  if (user.role === 'employee') return <Benefits {...props} />
  const cases = data.cases.filter(c => user.role === 'admin' || (user.role === 'hr' ? user.organization_id != null && user.organization_id === c.organization_id : c.assigned_to === user.id))
  const tabs = ['Ikhtisar', 'Laporan']
  if (user.role === 'admin') tabs.push('Organisasi', 'Kelola akun')
  if (user.role === 'hr') tabs.push('Manfaat & panduan')
  const { total, open, done } = data.reports
  return <div className="ws-stack">
    <nav aria-label="Menu portal">{tabs.map(name => <button key={name} aria-current={name === tab ? 'page' : undefined} onClick={() => choose(name)}>{name}</button>)}
      {user.role === 'admin' && <a href="/admin">CMS Admin ↗</a>}
    </nav>
    {user.role === 'admin' && tab === 'Organisasi' && <Organizations {...props} />}
    {user.role === 'admin' && tab === 'Kelola akun' && <Accounts {...props} />}
    {tab === 'Manfaat & panduan' && <Benefits {...props} />}
    {(tab === 'Ikhtisar' || tab === 'Laporan') && <>
      <div className="ws-stats">{Object.entries({ 'Total konsultasi': total, 'Berjalan': open, 'Selesai': done }).map(([label, count]) =>
        <div key={label}>{label}<strong>{count}</strong></div>)}</div>
      {tab === 'Ikhtisar' ? <CaseList {...props} data={{...data, cases}} /> : <article><h2>Konsultasi per status</h2>
        {!total ? <p>Belum ada data laporan.</p> : Object.entries(statuses).map(([id, label]) => {
          const count = cases.filter(c => c.status === id).length
          return <div key={id}><div className="ws-row">{label}<strong>{count}</strong></div><progress aria-label={label} max={total} value={count} /></div>
        })}
      </article>}
    </>}
  </div>
}
