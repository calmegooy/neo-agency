import { Insights, Performance, slaState } from './Insights'
export { trend } from './Insights'
import { Resources } from './Resources'
import { Review, CaseReview } from './Review'
import { Questions } from './Questions'
import { ServiceCatalogPanel, AuditLogPanel, HrCompanyDirectory, HrQuickBriefForm } from './OperationalPanels'
import { products, benefits } from '../consultation/products'
import { stageIndex, trackStages } from '../consultation/brief'
import { Accounts, Organizations, Assignment } from './Management'
import { useRef, useState } from 'react'
import { ChevronDown, Plus, MessageCircle, Mail, AlertTriangle, Clock3, Copy, Sparkles, Building2, ClipboardList, ShieldCheck, BookOpen, HelpCircle, CheckCircle2, Layers } from 'lucide-react'
import { statuses, verificationLabels, type Consultation } from './api'
import type { Data, User, Save } from './api'

type Props = { user: User; data: Data; save: Save; csrf?: string; section?: string; onOpenCatalog?: () => void; reload?: () => Promise<void> }

function Benefits({ user, data }: Pick<Props, 'user' | 'data'>) {
  const org = data.organizations.find(item => item.id === user.organization_id)
  if (!org) return <p>Organisasi belum terhubung. Hubungi tim layanan untuk memeriksa akun Anda.</p>
  return <section className="ws-stack">
    <div className="ws-row">
      <div>
        <h2>{org.name}</h2>
        {(org.org_code || org.contact_name) && <small>{[org.org_code ? `Kode ${org.org_code}` : '', org.contact_name ? `Kontak HR: ${org.contact_name}` : ''].filter(Boolean).join(' · ')}</small>}
      </div>
      {org.verification && <span className="dir-tag" data-state={org.verification}>{verificationLabels[org.verification]}</span>}
    </div>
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

const followupTemplates = [
  { label: 'Jadwalkan discovery call', visibility: 'shared' as const, note: 'Tim Neo Agency telah menjadwalkan sesi pemaparan awal bersama HR untuk memverifikasi kebutuhan kelas kamar dan anggaran.' },
  { label: 'Minta demografi agregat', visibility: 'shared' as const, note: 'Mohon bantu siapkan daftar perkiraan jumlah karyawan per kelompok usia (tanpa data medis) agar perbandingan paket lebih akurat.' },
  { label: 'Analisis perbandingan skema', visibility: 'internal' as const, note: 'Perlu telaah kesesuaian PRUCorporate paket vs PRUWorks kustom sebelum pemaparan ke HR klien.' },
]

function Update({ item, save }: { item: Consultation; save: Save }) {
  const [status, setStatus] = useState<string>(item.status)
  const [visibility, setVisibility] = useState<'internal' | 'shared'>('internal')
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const closing = status === 'closed'
  const resolvedVisibility = closing ? 'internal' : visibility
  return <form method="post" onSubmit={async e => {
    e.preventDefault()
    const form = e.currentTarget
    const fields = new FormData(form)
    const note = String(fields.get('note') ?? '').trim()
    const summary = String(fields.get('summary')).trim()
    if (closing && !note) {
      const noteField = form.elements.namedItem('note') as HTMLTextAreaElement
      noteField.value = ''
      noteField.reportValidity()
      return
    }
    if (status === 'done' && !summary) {
      const field = form.elements.namedItem('summary') as HTMLTextAreaElement
      field.value = ''
      field.reportValidity()
      return
    }
    if (await save('update', { id: item.id, status, note, summary, visibility: resolvedVisibility, version: item.version })) {
      (form.elements.namedItem('note') as HTMLTextAreaElement).value = ''
      setVisibility('internal')
    }
  }}>
    <h3>Perbarui konsultasi</h3>
    <label>Status konsultasi<select value={status} onChange={e => setStatus(e.target.value)}>
      {Object.entries(statuses).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select></label>
    {!closing && <div className="ws-templates" aria-label="Template tindak lanjut cepat">
      <small>Isi cepat catatan tindak lanjut</small>
      <div>{followupTemplates.map(tpl => <button key={tpl.label} type="button" onClick={() => {
        if (noteRef.current) noteRef.current.value = tpl.note
        setVisibility(tpl.visibility)
      }}>{tpl.label}</button>)}</div>
    </div>}
    <label>Visibilitas catatan tindak lanjut<select disabled={closing} value={resolvedVisibility} onChange={e => setVisibility(e.target.value === 'shared' ? 'shared' : 'internal')}>
      <option value="internal">Internal · hanya untuk tim layanan</option>
      <option value="shared">Dibagikan · tampil di portal HR (bila akses aktif)</option>
    </select></label>
    <label>{closing ? 'Alasan penutupan (wajib · internal)' : 'Catatan tindak lanjut'}<textarea ref={noteRef} name="note" maxLength={4000} required={closing} rows={3} placeholder={closing ? 'Jelaskan alasan penutupan final pengajuan ini' : undefined} /></label>
    <label>Ringkasan untuk pemohon {status === 'done' && '(wajib)'}<textarea name="summary" maxLength={4000} required={status === 'done'} rows={4} defaultValue={item.summary} /></label>
    <button className="ws-primary">Simpan perubahan</button>
  </form>
}

function HrProgressCard({ item }: { item: Consultation }) {
  const [copied, setCopied] = useState('')
  const idx = stageIndex(item.status)
  async function copyDigest() {
    const text = [
      `Ringkasan Konsultasi Perusahaan · ${item.ref}`,
      `Perusahaan: ${item.company}`,
      `Program: ${productName(item.product)}`,
      `Status Saat Ini: ${statuses[item.status]}`,
      `Ringkasan Bersama: ${item.summary || 'Sedang disusun oleh konsultan.'}`,
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied('Ringkasan disalin untuk rapat manajemen.')
    } catch {
      setCopied('Salin teks ringkasan secara manual.')
    }
  }
  return <div className="ws-hr-progress">
    <div className="ws-row">
      <strong>Tahapan progres konsultasi</strong>
      <button type="button" onClick={copyDigest}><Copy size={14} /> Salin ringkasan manajemen</button>
    </div>
    <ol className="ws-stepper" aria-label="Tahapan progres konsultasi">
      {trackStages.map((stage, i) => {
        const state = i < idx ? 'done' : i === idx ? 'current' : 'upcoming'
        return <li key={stage} data-state={state}><span>0{i + 1}</span><b>{i === 4 && item.status === 'closed' ? 'Ditutup' : stage}</b></li>
      })}
    </ol>
    {copied && <small role="status">{copied}</small>}
  </div>
}

function DemoSeedPanel({ save }: { save: Save }) {
  const [password, setPassword] = useState('')
  return <details className="ops-seed-card">
    <summary><Sparkles size={16} /> Instalasi baru · Muat data simulasi B2B2E (akademik / evaluasi)</summary>
    <form method="post" onSubmit={e => {
      e.preventDefault()
      if (window.confirm('Muat data simulasi perusahaan, konsultasi 3 bulan, program kesehatan, FAQ, dan 3 akun portal (.test)?')) {
        void save('seed_demo', { password })
      }
    }}>
      <small>Membuat 2 organisasi terverifikasi, 3 akun demo (<code>konsultan@neoagency.test</code>, <code>hr@neoagency.test</code>, <code>karyawan@neoagency.test</code>), 4 konsultasi historis untuk grafik &amp; SLA, 2 program, 2 FAQ, dan 2 pertanyaan peserta. Hanya tersedia saat data masih kosong.</small>
      <label>Kata sandi akun demo (minimal 12 karakter)<input type="password" minLength={12} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} placeholder="Buat kata sandi uji yang aman (min. 12 karakter)" /></label>
      <button type="submit" className="ws-primary">Muat data simulasi</button>
    </form>
  </details>
}

function ContactActions({ item }: { item: Consultation }) {
  const number = (item.phone || '').replace(/[ ()+-]/g, '').replace(/^0/, '62')
  return <div className="ws-links">
    {/^628\d{8,11}$/.test(number) && <a className="ws-primary" href={`https://wa.me/${number}`} target="_blank" rel="noreferrer"><MessageCircle /> Hubungi via WhatsApp</a>}
    {item.email && <a href={`mailto:${encodeURIComponent(item.email).replace('%40', '@')}`}><Mail /> Kirim email</a>}
  </div>
}

function AdminCaseCard({ item, data, save }: { item: Consultation; data: Data; save: Save }) {
  const [focusTab, setFocusTab] = useState<'all' | 'detail' | 'assign' | 'followup' | 'access'>('all')
  const showDetail = focusTab === 'all' || focusTab === 'detail'
  const showAssign = focusTab === 'all' || focusTab === 'assign'
  const showFollowUp = focusTab === 'all' || focusTab === 'followup'
  const showAccess = focusTab === 'all' || focusTab === 'access'

  return <div className="ws-detail">
    <div className="ops-detail-tabs" role="tablist" aria-label="Panel rincian konsultasi">
      {([
        ['all', 'Semua panel'],
        ['detail', 'Rincian & riwayat'],
        ['assign', 'Penugasan & hasil'],
        ['followup', 'Tindak lanjut'],
        ['access', 'Akses HR & duplikat'],
      ] as const).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={focusTab === key} className={focusTab === key ? 'is-active' : undefined} onClick={() => setFocusTab(key)}>{label}</button>)}
    </div>
    <div className={focusTab === 'all' ? 'ops-detail-grid' : 'ops-detail-grid is-single'}>
      {showDetail && <div className="ops-detail-col">
        <div className="ops-detail-card">
          <dl>{Object.entries({ Pemohon: item.name, Email: item.email, Telepon: item.phone, 'Jumlah karyawan': item.size,
            Tanggungan: item.dependents, 'Target waktu': item.timing, Manfaat: item.benefits.map(id => benefits.find(b => b.id === id)?.title ?? id).join(', '), Diajukan: date(item.created_at) }).map(([title, text]) =>
            <div key={title}><dt>{title}</dt><dd>{text || '—'}</dd></div>)}</dl>
          <ContactActions item={item} />
          {item.message && <div><h3>Pesan</h3><p>{item.message}</p></div>}
          <div><h3>Ringkasan bersama</h3><p>{item.summary || 'Ringkasan belum tersedia.'}</p></div>
        </div>
        <div className="ops-detail-card">
          <h3>Riwayat konsultasi</h3>
          {!item.history.length && <p>Belum ada perubahan status.</p>}
          {item.history.map((entry, index) => <div className="ops-event" key={index}>
            <strong>{statuses[entry.status]}</strong> · {date(entry.at)}
            {entry.note && <p>{entry.visibility === 'shared' ? 'Dibagikan ke HR' : 'Internal'}: {entry.note}</p>}
          </div>)}
        </div>
      </div>}
      {(showAssign || showFollowUp || showAccess) && <div className="ops-detail-col">
        {showAssign && <>
          <div className="ops-detail-card"><Assignment item={item} data={data} save={save} /></div>
          {['done','closed'].includes(item.status) && item.review_flag !== 'closed' &&
            <form key={`${item.id}-${item.version}`} className="ops-detail-card ws-stack" onSubmit={e=>{
              e.preventDefault()
              void save('outcome',{id:item.id,version:item.version,outcome:new FormData(e.currentTarget).get('outcome')})
            }}>
              <label>Hasil bisnis · Khusus admin<select name="outcome" defaultValue={item.outcome || ''}>
                <option value="">Belum diputuskan</option><option value="won">WON · Sepakat</option><option value="lost">LOST · Tidak dilanjutkan</option>
              </select></label>
              <small>Keputusan ini tidak mengubah status konsultasi. Jika dibuka kembali, hasil akan direset.</small>
              <button className="ws-primary" type="submit">Simpan hasil bisnis</button>
            </form>}
        </>}
        {showAccess && <CaseReview item={item} data={data} save={save} />}
        {showFollowUp && (item.status === 'closed' ? <div className="ops-detail-card"><p role="status">Pengajuan ini telah ditutup secara final dan tidak dapat diubah lagi.</p></div> :
          item.review_flag !== 'closed' && <div className="ops-detail-card"><Update key={`${item.updated_at}-${item.version ?? 1}`} item={item} save={save} /></div>)}
      </div>}
    </div>
  </div>
}

function CaseList({ user, data, save }: Props) {
  const [query, search] = useState('')
  const [status, filter] = useState('')
  const items = data.cases
  const admin = user.role === 'admin'
  const consultant = user.role === 'consultant'
  const [owner, setOwner] = useState('')
  const consultants = data.users.filter(u => u.role === 'consultant')
  const [service, setService] = useState('')
  const [similarOnly, setSimilarOnly] = useState(false)
  const [slaOnly, setSlaOnly] = useState(false)
  const subset = filterCases(items, query, '').filter(c => (!service || c.product === service) && (!owner || (owner === 'free' ? !c.assigned_to : String(c.assigned_to) === owner)))
  const similarCount = subset.filter(c => c.review_flag === 'possible').length
  const slaCount = subset.filter(c => ['overdue_review', 'stagnant'].includes(slaState(c))).length
  const results = subset.filter(c => (!status || c.status === status) && (!similarOnly || c.review_flag === 'possible') && (!slaOnly || ['overdue_review', 'stagnant'].includes(slaState(c))))
  if (admin) results.sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id-a.id)
  return <article className={admin ? 'ops-list' : 'ops-list portal-list'}>
    <div className="ws-row"><h2>{admin ? 'Permintaan konsultasi terbaru' : 'Daftar konsultasi'}</h2>
      <div className="ws-links">
        {(admin || consultant) && slaCount > 0 && <button type="button" className="queue-sla-btn" aria-pressed={slaOnly} onClick={() => setSlaOnly(!slaOnly)}><Clock3 size={14} /> Prioritas SLA ({slaCount})</button>}
        {admin && similarCount > 0 && <button type="button" className="queue-similar-btn" aria-pressed={similarOnly} onClick={() => setSimilarOnly(!similarOnly)}>Filter serupa ({similarCount})</button>}
        {admin && results.length > 0 && <a title="Jumlah per status sesuai filter, tanpa data pribadi" download="rekap-konsultasi.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(reportCsv(reportRows(results,'','')))}>Ekspor CSV</a>}
        {user.role === 'hr' && <a className="ws-primary" href="/konsultasi"><Plus /> Ajukan konsultasi</a>}
      </div>
    </div>
    <div className={admin ? "ws-filter ops-filter" : "ws-filter"}>
      <label>Cari konsultasi<input type="search" placeholder="Nama, perusahaan, atau kode" value={query} onChange={e => search(e.target.value)} /></label>
      {admin ? <label>Layanan<select value={service} onChange={e=>setService(e.target.value)}><option value="">Semua layanan</option>
        {products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label> : <label>Status<select value={status} onChange={e => filter(e.target.value)}><option value="">Semua status</option>
        {Object.entries(statuses).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select></label>}
      {admin && <label>Konsultan<select value={owner} onChange={e => setOwner(e.target.value)}>
        <option value="">Semua konsultan</option><option value="free">Belum ditugaskan</option>
        {consultants.map(u => <option value={u.id} key={u.id}>{u.name}{!u.active && ' · Nonaktif'}</option>)}
      </select></label>}
    </div>
    {admin && <div className="queue-tabs" role="group" aria-label="Filter status">
      {Object.entries({'':'Semua',...statuses}).map(([id,label])=><button type="button" key={id} aria-pressed={status===id} onClick={()=>filter(id)}>{label} ({id ? subset.filter(c=>c.status===id).length : subset.length})</button>)}
    </div>}
    <div className="ws-row"><small aria-live="polite">{results.length} dari {items.length} pengajuan</small>
      {(query || status || owner || service || similarOnly || slaOnly) && <button onClick={() => { search(''); filter(''); setOwner(''); setService(''); setSimilarOnly(false); setSlaOnly(false) }}>Hapus filter</button>}
    </div>
    {!results.length && <p role="status">{items.length ? 'Tidak ada hasil. Coba kata kunci atau status lain.' : user.role === 'hr' ? 'Belum ada konsultasi yang terhubung ke organisasi Anda.' : 'Belum ada pengajuan. Konsultasi baru akan muncul di sini.'}</p>}
    {admin && !!results.length && <div className="queue-labels" aria-hidden="true"><span>Referensi</span><span>Perusahaan &amp; pemohon</span><span>Layanan &amp; kebutuhan</span><span>Tanggal masuk</span><span>Konsultan PIC</span><span>Status</span></div>}
    {results.map(c => <details key={c.id}>
      <summary>{admin ? <>
        <small>{c.ref}</small><span><strong>{c.company || c.name}</strong>{c.company && <small>{c.name}</small>}</span>
        <span>{productName(c.product)}
          {c.message && <small className="ops-snippet">{c.message}</small>}
          {slaState(c) === 'overdue_review' && <small className="ops-sla-flag"><Clock3 size={12}/> Melewati SLA tinjauan &gt;24j</small>}
          {slaState(c) === 'stagnant' && <small className="ops-sla-flag"><Clock3 size={12}/> Perlu tindak lanjut (&gt;3 hari)</small>}
          {c.review_flag === 'possible' && <small className="ops-flag"><AlertTriangle size={12}/> Periksa kemungkinan duplikat</small>}
          {c.review_flag === 'closed' && <small>Ditutup sebagai duplikat</small>}
        </span>
        <small>{date(c.created_at)}</small><small><span className="queue-pic">PIC: </span>{consultants.find(u=>u.id===c.assigned_to)?.name || 'Belum ditugaskan'}</small>
      </> : <><span><small>{c.ref}</small><strong>{c.company || c.name}</strong>{productName(c.product)}{user.role === 'hr' && <small>Konsultan pendamping: {c.assigned_name || 'Menunggu konfirmasi konsultan'}</small>}</span>
        <span className="ws-time">Diperbarui<small>{date(c.updated_at)}</small></span></>}
        <span className="ws-badge" data-status={c.status}>{statuses[c.status]}</span><ChevronDown /></summary>
      {admin ? <AdminCaseCard item={c} data={data} save={save} /> : <div className="ws-stack ws-detail">
        {user.role === 'hr' && <HrProgressCard item={c} />}
        <dl>{Object.entries({ Pemohon: c.name, Email: c.email, Telepon: c.phone, 'Jumlah karyawan': c.size,
          Tanggungan: c.dependents, 'Target waktu': c.timing, Manfaat: c.benefits.map(id => benefits.find(b => b.id === id)?.title ?? id).join(', '), Diajukan: date(c.created_at) }).map(([title, text]) =>
          <div key={title}><dt>{title}</dt><dd>{text || '—'}</dd></div>)}</dl>
        {user.role !== 'hr' && <ContactActions item={c} />}
        {c.message && <div><h3>Pesan</h3><p>{c.message}</p></div>}
        <div><h3>Ringkasan bersama</h3><p>{c.summary || 'Ringkasan belum tersedia.'}</p></div>
        <div><h3>Riwayat konsultasi</h3>
          {!c.history.length && <p>Belum ada perubahan status.</p>}
          {c.history.map((entry, index) => <div className="ops-event" key={index}>
            <strong>{statuses[entry.status]}</strong> · {date(entry.at)}
            {user.role === 'hr' ? (entry.visibility === 'shared' && entry.note && <p>{entry.note}</p>) :
              (entry.note && <p>{entry.visibility === 'shared' ? 'Dibagikan ke HR' : 'Internal'}: {entry.note}</p>)}
          </div>)}
        </div>
        {user.role !== 'hr' && c.status !== 'closed' && c.review_flag !== 'closed' && <Update key={`${c.updated_at}-${c.version ?? 1}`} item={c} save={save} />}
        {user.role !== 'hr' && c.status === 'closed' && <p role="status">Pengajuan ini telah ditutup secara final dan tidak dapat diubah lagi.</p>}
      </div>}
    </details>)}
  </article>
}

const wib = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', year:'numeric', month:'2-digit', day:'2-digit' })
function reportPeriod(cases: Consultation[], from: string, to: string) {
  return cases.filter(item => {
    const day = wib.format(new Date(item.created_at.replace(' ', 'T') + 'Z'))
    return (!from || day >= from) && (!to || day <= to)
  })
}
export function reportRows(cases: Consultation[], from: string, to: string) {
  const period = reportPeriod(cases,from,to)
  return Object.entries(statuses).map(([id, label]) => ({ id, label, count: period.filter(item => item.status === id).length }))
}

export function reportCsv(rows: ReturnType<typeof reportRows>) {
  return ['Status,Jumlah', ...rows.map(row => `${row.label},${row.count}`)].join('\r\n')
}

function Report({ cases, admin }: { cases: Consultation[]; admin:boolean }) {
  const [from, start] = useState('')
  const [to, end] = useState('')
  const rows = reportRows(cases, from, to)
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  return <article>
    <h2>Konsultasi per status</h2>
    <p>Status terkini berdasarkan tanggal pengajuan (WIB). Unduhan hanya berisi jumlah per status, tanpa identitas pemohon.</p>
    <div className="ws-grid">
      <label>Dari tanggal<input type="date" value={from} max={to} onChange={e => start(e.target.value)} /></label>
      <label>Sampai tanggal<input type="date" value={to} min={from} onChange={e => end(e.target.value)} /></label>
    </div>
    {admin && <Performance cases={reportPeriod(cases,from,to)} period={from || to ? 'sesuai filter' : 'semua tanggal'} />}
    <div className="ws-row"><strong aria-live="polite">{total} pengajuan</strong>
      {(from || to) && <button onClick={() => { start(''); end('') }}>Semua tanggal</button>}
      {total > 0 && <a className="ws-primary" download={`konsultasi-${from || 'awal'}-${to || 'terkini'}.csv`} href={'data:text/csv;charset=utf-8,' + encodeURIComponent(reportCsv(rows))}>Unduh CSV</a>}
    </div>
    {from && to && from > to ? <p role="alert">Tanggal akhir harus sama atau setelah tanggal awal.</p> : !total ? <p>Belum ada pengajuan pada periode ini.</p> : rows.map(({id,label,count}) =>
      <div key={id}><div className="ws-row">{label}<strong>{count}</strong></div><progress aria-label={label} max={total} value={count} /></div>)}
  </article>
}

export function Dashboard(props: Props) {
  const { user, data } = props
  const [selected, choose] = useState('Ikhtisar')
  const [empTab, setEmpTab] = useState<'all' | 'benefits' | 'questions'>('all')
  const admin = user.role === 'admin'
  const tab = admin && props.section ? props.section : selected
  const csrf = props.csrf || ''
  const employeeOrg = data.organizations.find(item => item.id === user.organization_id)
  if (user.role === 'employee') return <div className="ws-stack">
    <nav aria-label="Menu peserta">
      {([
        ['all', 'Semua informasi'],
        ['benefits', 'Manfaat & panduan'],
        ['questions', 'Pertanyaan saya'],
      ] as const).map(([key, label]) => <button key={key} type="button" aria-current={empTab === key ? 'page' : undefined} onClick={() => setEmpTab(key)}>{label}</button>)}
    </nav>
    <div className="ins-cards" aria-label="Ringkasan peserta">
      <article>
        <div>Organisasi naungan<span className="ins-icon"><Building2 size={17} /></span></div>
        <strong>{employeeOrg?.org_code || 'Peserta'}</strong>
        <small>{employeeOrg?.name || 'Organisasi belum terhubung'}</small>
      </article>
      <article>
        <div>Status akses program<span className="ins-icon"><ShieldCheck size={17} /></span></div>
        <strong>{verificationLabels[employeeOrg?.verification || 'unverified']}</strong>
        <small>{employeeOrg?.contact_name || 'Terhubung ke portal manfaat karyawan'}</small>
      </article>
      <article>
        <div>Ruang tanya manfaat<span className="ins-icon"><HelpCircle size={17} /></span></div>
        <strong>Privat</strong>
        <small>Pertanyaan dijawab langsung oleh tim layanan</small>
      </article>
    </div>
    {(empTab === 'all' || empTab === 'benefits') && <><Benefits {...props} /><Resources data={data} user={user} csrf={csrf} /></>}
    {(empTab === 'all' || empTab === 'questions') && <Questions admin={false} csrf={csrf} organizationName={employeeOrg?.name} />}
  </div>
  const cases = data.cases.filter(c => admin || (user.role === 'hr' ? user.organization_id != null && user.organization_id === c.organization_id : c.assigned_to === user.id))
  const hrOrg = user.role === 'hr' ? data.organizations.find(item => item.id === user.organization_id) : undefined
  const tabs = ['Ikhtisar', 'Laporan']
  if (admin) tabs.push('Verifikasi duplikasi','Organisasi', 'Kelola akun', 'Program & FAQ','Pertanyaan peserta','Katalog layanan','Log audit')
  if (user.role === 'hr') tabs.push('Manfaat & panduan', 'Akun perusahaan')
  const flagged = cases.filter(c => c.review_flag === 'possible').length
  const pending = cases.filter(c => !c.assigned_to && !['done','closed'].includes(c.status))
  const active = cases.filter(c => !['done','closed'].includes(c.status))
  const finishedCount = cases.length - active.length
  const slaUrgent = cases.filter(c => ['overdue_review', 'stagnant'].includes(slaState(c))).length
  return <div className="ws-stack">
    {!props.section && <nav aria-label="Menu portal">{tabs.map(name => <button key={name} aria-current={name === tab ? 'page' : undefined} onClick={() => choose(name)}>{name}</button>)}
      {admin && <a href="/admin">CMS Admin ↗</a>}
    </nav>}
    {hrOrg && <div className="ws-row ws-org-banner">
      <div><strong>{hrOrg.org_code ? `[${hrOrg.org_code}] ` : ''}{hrOrg.name}</strong><small>Status verifikasi organisasi menentukan hak akses portal perusahaan</small></div>
      <span className="dir-tag" data-state={hrOrg.verification || 'unverified'}>{verificationLabels[hrOrg.verification || 'unverified']}</span>
    </div>}
    {admin && tab === 'Organisasi' && <Organizations {...props} />}
    {admin && tab === 'Kelola akun' && <Accounts {...props} />}
    {admin && tab === 'Pertanyaan peserta' && <Questions admin csrf={csrf} />}
    {admin && tab === 'Verifikasi duplikasi' && <Review data={data} save={props.save} />}
    {admin && tab === 'Katalog layanan' && <ServiceCatalogPanel data={data} onOpenCatalog={props.onOpenCatalog} />}
    {admin && tab === 'Log audit' && <AuditLogPanel />}
    {user.role === 'hr' && tab === 'Akun perusahaan' && <HrCompanyDirectory user={user} data={data} />}
    {tab === 'Manfaat & panduan' && <Benefits {...props} />}
    {((admin && tab === 'Program & FAQ') || (user.role === 'hr' && tab === 'Manfaat & panduan')) && <Resources data={data} user={user} csrf={csrf} />}
    {tab === 'Laporan' && <Report cases={cases} admin={admin} />}
    {admin && ['Ikhtisar','Ringkasan layanan','Permintaan konsultasi'].includes(tab) && <Insights data={data} overview={tab !== 'Permintaan konsultasi'} onOpenCatalog={props.onOpenCatalog} />}
    {admin && tab !== 'Permintaan konsultasi' && data.organizations.length === 0 && data.users.filter(u => u.role !== 'admin').length === 0 && data.cases.length === 0 && <DemoSeedPanel save={props.save} />}
    {!admin && tab === 'Ikhtisar' && <div className="ins-cards" aria-label="Ringkasan metrik portal">
      <article>
        <div>{user.role === 'hr' ? 'Status kemitraan organisasi' : 'Konsultasi ditugaskan'}<span className="ins-icon">{user.role === 'hr' ? <Building2 size={17} /> : <ClipboardList size={17} />}</span></div>
        <strong>{user.role === 'hr' ? (hrOrg?.org_code || verificationLabels[hrOrg?.verification || 'unverified']) : cases.length}{user.role !== 'hr' && <> <span>pengajuan</span></>}</strong>
        <small>{user.role === 'hr' ? (hrOrg?.name || 'Organisasi HR') : `${slaUrgent} perlu perhatian SLA`}</small>
      </article>
      <article>
        <div>{user.role === 'hr' ? 'Pengajuan perusahaan' : 'Sedang berjalan'}<span className="ins-icon"><Layers size={17} /></span></div>
        <strong>{user.role === 'hr' ? cases.length : active.length} <span>{user.role === 'hr' ? 'pengajuan' : 'aktif'}</span></strong>
        <small>{user.role === 'hr' ? `${active.length} sedang dalam proses` : 'Aktif ditangani saat ini'}</small>
      </article>
      <article>
        <div>Selesai ditangani<span className="ins-icon"><CheckCircle2 size={17} /></span></div>
        <strong>{finishedCount} <span>selesai</span></strong>
        <small>{user.role === 'hr' ? 'Ringkasan konsultasi tersedia untuk HR' : 'Selesai & ditutup final'}</small>
      </article>
    </div>}
    {user.role === 'hr' && tab === 'Ikhtisar' && hrOrg && <HrQuickBriefForm user={user} orgName={hrOrg.name} orgEmail={hrOrg.business_email || ''} onSubmitted={props.reload || (async () => {})} />}
    {admin && tab !== 'Permintaan konsultasi' && ['Ringkasan layanan','Ikhtisar'].includes(tab) && (pending.length > 0 || flagged > 0) && <div className="queue-alert"><strong>Perlu tindak lanjut</strong> · {pending.length} tanpa konsultan · {flagged} kemungkinan duplikat</div>}
    {['Ikhtisar','Ringkasan layanan','Permintaan konsultasi'].includes(tab) && <CaseList {...props} data={{...data, cases}} />}
  </div>
}