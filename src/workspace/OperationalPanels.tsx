import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, ClipboardCheck, Copy, ExternalLink, FileSpreadsheet, Layers, Plus, RefreshCw, X } from 'lucide-react'
import { adviseScheme, createSender, type Receipt } from '../consultation/brief'
import { benefits, products, type Benefit, type ProductId } from '../consultation/products'
import { Metrics, Filters, matches } from './Directory'
import { request, roles, type AuditEntry, type Data, type User } from './api'

const wibStamp = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })
function formatWib(value?: string | null) {
  if (!value) return '—'
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`
  const parsed = new Date(normalized)
  return Number.isNaN(parsed.getTime()) ? value : `${wibStamp.format(parsed)} WIB`
}

const schemeSpecs: Record<ProductId, { segment: string; badge: string; scope: string }> = {
  prucorporate: {
    segment: 'Minimal 5 karyawan · Paket korporasi terstruktur',
    badge: 'Skema Paket Efisien',
    scope: 'Cocok untuk UKM, cabang baru, atau perusahaan yang mengutamakan implementasi cepat dengan pilihan kamar & as-charged standar.',
  },
  pruworks: {
    segment: 'Minimal 20 karyawan · Fleksibel lintas jenjang jabatan',
    badge: 'Skema Kustom Korporat',
    scope: 'Ideal untuk perusahaan menengah-besar yang memerlukan kelas manfaat berbeda per jenjang jabatan serta kombinasi rider lengkap.',
  },
}

export function ServiceCatalogPanel({ data, onOpenCatalog }: { data: Data; onOpenCatalog?: () => void }) {
  const validCases = data.cases.filter(c => c.review_flag !== 'closed')
  const totalRequests = validCases.length
  const activeRequests = validCases.filter(c => !['done', 'closed'].includes(c.status)).length

  return <div className="ws-stack directory">
    <Metrics cards={[
      ['Skema konsultasi aktif', products.length, 'Standar acuan konsultasi grup & RIPLAY resmi', 'skema'],
      ['Total permintaan tercatat', totalRequests, 'Tanpa pengajuan duplikat yang ditutup', 'pengajuan'],
      ['Permintaan sedang berjalan', activeRequests, 'Dalam peninjauan atau konsultasi aktif', 'aktif'],
    ]} />

    <article>
      <div className="ws-row">
        <div>
          <h2>Katalog skema konsultasi korporat</h2>
          <small>Daftar skema asuransi kesehatan karyawan yang ditawarkan untuk konsultasi awal HR perusahaan (tanpa penerbitan polis online).</small>
        </div>
        {onOpenCatalog && <button type="button" className="dir-action" onClick={onOpenCatalog}>
          <FileSpreadsheet size={16} /> Kelola Produk Kumpulan di CMS
        </button>}
      </div>

      <div className="catalog-grid">
        {products.map(product => {
          const spec = schemeSpecs[product.id]
          const related = validCases.filter(c => c.product === product.id)
          const activeCount = related.filter(c => !['done', 'closed'].includes(c.status)).length
          const wonCount = related.filter(c => c.outcome === 'won').length
          return <section key={product.id} className="catalog-card">
            <div className="ws-row catalog-card-head">
              <div>
                <span className="dir-tag" data-state="consultant">{spec.badge}</span>
                <h3><Layers size={18} /> {product.name}</h3>
                <small>{spec.segment}</small>
              </div>
              <a href={product.riplay} target="_blank" rel="noreferrer">Dokumen RIPLAY <ExternalLink size={14} /></a>
            </div>
            <p>{spec.scope}</p>
            <div className="catalog-kpi-row">
              <div><small>Permintaan masuk</small><strong>{related.length}</strong></div>
              <div><small>Sedang diproses</small><strong>{activeCount}</strong></div>
              <div><small>Keputusan WON</small><strong>{wonCount}</strong></div>
            </div>
            <div className="program-points">
              <strong>Poin cakupan manfaat pembahasan ({benefits.length})</strong>
              <ul>
                {benefits.map(b => <li key={b.id}><b>{b.title}:</b> {product.notes[b.id]}</li>)}
              </ul>
            </div>
          </section>
        })}
      </div>
    </article>
  </div>
}

const auditActionLabels: Record<string, string> = {
  workspace_seed_demo: 'Memuat data simulasi B2B2E',
  workspace_organization: 'Simpan / perbarui organisasi klien',
  workspace_verify: 'Ubah status verifikasi organisasi',
  workspace_user: 'Terbitkan akun portal pengguna',
  workspace_access: 'Ubah status aktif akun portal',
  workspace_assign: 'Perbarui konsultan PIC / organisasi',
  workspace_share: 'Setujui akses berbagi ke HR',
  workspace_revoke: 'Cabut akses berbagi HR',
  workspace_review_reviewed: 'Tandai bukan duplikat',
  workspace_review_possible: 'Tandai kemungkinan duplikat',
  workspace_review_closed: 'Tutup pengajuan duplikat',
  workspace_outcome_won: 'Tetapkan hasil bisnis WON',
  workspace_outcome_lost: 'Tetapkan hasil bisnis LOST',
  workspace_outcome_clear: 'Reset keputusan hasil bisnis',
  save: 'Simpan pembaruan konten CMS',
  create: 'Tambah entitas konten CMS',
  delete: 'Hapus entitas konten CMS',
  upload: 'Unggah aset media CMS',
  site_toggle: 'Ubah status pemeliharaan situs',
  contact_update: 'Perbarui pesan kontak masuk',
  contact_delete: 'Hapus pesan kontak masuk',
  resource_save: 'Simpan program kesehatan / FAQ',
}

function auditLabel(action: string) {
  if (auditActionLabels[action]) return auditActionLabels[action]
  if (action.startsWith('workspace_update_')) {
    return `Perbarui status konsultasi (${action.replace('workspace_update_', '')})`
  }
  return action.replace(/_/g, ' ')
}

function classifyAudit(entry: AuditEntry): 'workspace' | 'content' | 'security' {
  if (entry.action.startsWith('workspace_') || entry.resource === 'consultation' || entry.resource === 'portal_resources') return 'workspace'
  if (['site_toggle', 'admins', 'password_resets'].includes(entry.action) || entry.action.includes('access')) return 'security'
  return 'content'
}

export function AuditLogPanel() {
  const [logs, setLogs] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    request<{ ok: boolean; logs: AuditEntry[] }>('audit')
      .then(res => { if (active) setLogs(res.logs || []) })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : 'Log audit tidak dapat dimuat.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [revision])

  const filteredByCategory = logs.filter(item => !category || classifyAudit(item) === category)
  const visible = filteredByCategory.filter(item =>
    matches(query, item.admin_username, item.action, auditLabel(item.action), item.resource, String(item.resource_id ?? '')))

  const workspaceCount = logs.filter(item => classifyAudit(item) === 'workspace').length
  const contentCount = logs.filter(item => classifyAudit(item) === 'content').length

  return <div className="ws-stack directory" aria-busy={loading}>
    <Metrics cards={[
      ['Total aktivitas tercatat', logs.length, 'Maksimal 120 jejak perubahan terbaru', 'log'],
      ['Operasional konsultasi', workspaceCount, 'Penugasan, verifikasi, tindak lanjut, dan keputusan', 'aksi'],
      ['Pembaruan konten & situs', contentCount, 'Pengaturan halaman, produk, dan arsip CMS', 'aksi'],
    ]} />

    <article>
      <div className="ws-row">
        <div>
          <h2>Log audit aktivitas sistem</h2>
          <small>Jejak kronologis perubahan tata kelola organisasi, akun, tindak lanjut konsultasi, dan konten CMS.</small>
        </div>
        <button type="button" onClick={() => setRevision(n => n + 1)} disabled={loading}>
          <RefreshCw size={15} /> Perbarui log
        </button>
      </div>

      <div className="resource-tools">
        <input type="search" aria-label="Cari aktivitas audit" placeholder="Cari aktor, aksi, atau entitas…" value={query} onChange={e => setQuery(e.target.value)} />
      </div>

      <div className="ws-row">
        <Filters label="Kategori aktivitas" current={category} choose={setCategory} values={[
          ['', 'Semua aktivitas', logs.length],
          ['workspace', 'Operasional portal', workspaceCount],
          ['content', 'Konten & pesan CMS', contentCount],
          ['security', 'Keamanan & status situs', logs.filter(item => classifyAudit(item) === 'security').length],
        ]} />
        {(query || category) && <button type="button" onClick={() => { setQuery(''); setCategory('') }}>Hapus filter</button>}
      </div>

      {error && <p role="alert">{error}</p>}
      {loading && <small role="status">Memuat catatan audit…</small>}

      {!loading && !error && !visible.length && <p role="status">
        {logs.length ? 'Tidak ada catatan audit yang cocok dengan pencarian.' : 'Belum ada aktivitas operasional yang tercatat.'}
      </p>}

      {!loading && visible.length > 0 && <table className="dir-table audit-table">
        <thead>
          <tr><th>Waktu (WIB)</th><th>Aktor</th><th>Aktivitas</th><th>Sumber data</th><th>ID Entitas</th></tr>
        </thead>
        <tbody>
          {visible.map(entry => <tr key={entry.id}>
            <td data-label="Waktu">{formatWib(entry.created_at)}</td>
            <td data-label="Aktor"><strong>{entry.admin_username || 'sistem'}</strong></td>
            <td data-label="Aktivitas">
              <strong>{auditLabel(entry.action)}</strong>
              <span className="dir-subnote">{entry.action}</span>
            </td>
            <td data-label="Sumber"><span className="dir-tag">{entry.resource}</span></td>
            <td data-label="ID"><code>{entry.resource_id ?? '—'}</code></td>
          </tr>)}
        </tbody>
      </table>}
    </article>
  </div>
}

export function HrCompanyDirectory({ user, data }: { user: User; data: Data }) {
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const org = data.organizations.find(item => item.id === user.organization_id)
  const verified = (org?.verification || 'unverified') === 'verified'
  const members = data.org_members || []
  const filtered = members.filter(m =>
    (!roleFilter || m.role === roleFilter) && matches(query, m.name, m.email, m.position || ''))

  return <div className="ws-stack directory">
    <Metrics cards={[
      ['Akun perusahaan terdaftar', members.length, org?.name || 'Organisasi klien', 'akun'],
      ['Perwakilan HR / PIC', members.filter(m => m.role === 'hr').length, 'Memiliki akses pantau & ajukan di Ruang HR', 'HR'],
      ['Karyawan peserta', members.filter(m => m.role === 'employee').length, 'Memiliki akses panduan program & tanya manfaat', 'peserta'],
    ]} />

    <article>
      <div className="ws-row">
        <div>
          <h2>Direktori akun perusahaan</h2>
          <small>Daftar akun yang terhubung khusus pada organisasi {org?.name || 'Anda'}. Perubahan status akun dilakukan oleh Admin Neo Agency.</small>
        </div>
        {org?.org_code && <span className="org-code-pill">Kode: {org.org_code}</span>}
      </div>

      {!verified ? <div className="queue-alert" role="note">
        <strong>Organisasi menunggu verifikasi Neo Agency.</strong> Direktori akun perusahaan akan ditampilkan setelah status organisasi menjadi Terverifikasi.
      </div> : <>
        <div className="resource-tools">
          <input type="search" aria-label="Cari anggota perusahaan" placeholder="Cari nama, email, atau jabatan…" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="ws-row">
          <Filters label="Peran akun" current={roleFilter} choose={setRoleFilter} values={[
            ['', 'Semua peran', members.length],
            ['hr', roles.hr, members.filter(m => m.role === 'hr').length],
            ['employee', roles.employee, members.filter(m => m.role === 'employee').length],
          ]} />
          {(query || roleFilter) && <button type="button" onClick={() => { setQuery(''); setRoleFilter('') }}>Hapus filter</button>}
        </div>

        {!filtered.length ? <p role="status">
          {members.length ? 'Tidak ada akun yang cocok dengan filter.' : 'Belum ada akun lain yang terhubung ke organisasi ini.'}
        </p> : <table className="dir-table">
          <thead><tr><th>Nama &amp; jabatan</th><th>Email korporat</th><th>Peran portal</th><th>Status akses</th></tr></thead>
          <tbody>
            {filtered.map(member => <tr key={member.id}>
              <td data-label="Nama"><strong>{member.name}{member.id === user.id ? ' (Anda)' : ''}</strong><small>{member.position || 'Anggota organisasi'}</small></td>
              <td data-label="Email">{member.email}</td>
              <td data-label="Peran"><span className="dir-tag" data-state={member.role}>{roles[member.role]}</span></td>
              <td data-label="Status"><span className="dir-tag" data-state={member.active ? 'verified' : 'disabled'}>{member.active ? 'Aktif' : 'Nonaktif'}</span></td>
            </tr>)}
          </tbody>
        </table>}
      </>}
    </article>
  </div>
}

const hrSizePresets = ['5–19 karyawan', '20–49 karyawan', '50–150 karyawan', '150+ karyawan'] as const
const hrTimingPresets = ['Dalam 30 hari', '1–3 bulan (perpanjangan)', 'Kuartal berikutnya'] as const

export function HrQuickBriefForm({ user, orgName, orgEmail, onSubmitted }: {
  user: User; orgName: string; orgEmail?: string; onSubmitted: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [product, setProduct] = useState<ProductId>('prucorporate')
  const [selected, setSelected] = useState<Benefit['id'][]>(['rawat-inap', 'rawat-jalan'])
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email || orgEmail || '')
  const [phone, setPhone] = useState('')
  const [size, setSize] = useState('')
  const [dependents, setDependents] = useState('Karyawan & keluarga inti')
  const [timing, setTiming] = useState('Dalam 30 hari')
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [send] = useState(createSender)

  const advice = adviseScheme(product, size, selected)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy || !consent) return
    setBusy(true)
    setError('')
    try {
      const result = await send({
        company: orgName,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        size: size.trim(),
        dependents: dependents.trim(),
        timing: timing.trim(),
        message: message.trim(),
        product,
        benefits: selected,
        consent: true,
      })
      setReceipt(result)
      setMessage('')
      setConsent(false)
      await onSubmitted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pengajuan belum dapat dikirim.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="hr-quick-wrap">
    <div className="ws-row">
      <button type="button" className={open ? '' : 'dir-action'} aria-expanded={open} onClick={() => { setOpen(!open); setError(''); setReceipt(null) }}>
        {open ? <><X size={15} /> Tutup formulir portal</> : <><Plus size={15} /> Ajukan langsung di portal</>}
      </button>
    </div>

    {open && <div className="dir-form hr-quick-card">
      {receipt ? <div className="ws-stack" role="status">
        <h3><CheckCircle2 size={18} /> Pengajuan konsultasi tercatat ke {orgName}</h3>
        <p>Nomor referensi dan kode rahasia berhasil diterbitkan. Konsultasi langsung tampil di daftar perusahaan Anda.</p>
        <div className="hr-receipt-grid">
          <div><small>Nomor referensi</small><code>{receipt.ref}</code></div>
          <div><small>Kode rahasia pelacakan</small><code>{receipt.token}</code></div>
        </div>
        <div className="ws-links">
          <button type="button" onClick={() => navigator.clipboard?.writeText(`${receipt.ref} · ${receipt.token}`)}>
            <Copy size={14} /> Salin kode
          </button>
          <button type="button" onClick={() => { setReceipt(null); setOpen(false) }}>Selesai</button>
        </div>
      </div> : <form method="post" className="dir-fields" onSubmit={submit}>
        <div className="dir-wide">
          <h3><ClipboardCheck size={18} /> Pengajuan konsultasi manfaat perusahaan</h3>
          <small>Otomatis terhubung ke organisasi <strong>{orgName}</strong> tanpa perlu mengisi ulang profil perusahaan.</small>
        </div>

        <div className="dir-wide">
          <span className="hr-field-label">Skema program asuransi karyawan</span>
          <div className="hr-product-switch">
            {products.map(p => <label key={p.id} className="hr-radio-card" data-checked={product === p.id}>
              <input type="radio" name="product" value={p.id} checked={product === p.id} onChange={() => setProduct(p.id)} />
              <span><strong>{p.name}</strong><small>{p.id === 'prucorporate' ? 'Mulai 5 karyawan · Paket standar' : 'Mulai 20 karyawan · Fleksibel kustom'}</small></span>
            </label>)}
          </div>
        </div>

        <label>Nama kontak HR<input required maxLength={150} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Email kerja<input type="email" required maxLength={150} value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Nomor telepon / WhatsApp<input type="tel" maxLength={25} placeholder="08xx / 021-xxxx" value={phone} onChange={e => setPhone(e.target.value)} /></label>
        <label>Perkiraan jumlah karyawan<input maxLength={80} placeholder="Misal: 35 karyawan" value={size} onChange={e => setSize(e.target.value)} />
          <div className="hr-preset-chips">
            {hrSizePresets.map(preset => <button key={preset} type="button" aria-pressed={size === preset} onClick={() => setSize(preset)}>{preset}</button>)}
          </div>
        </label>

        <label>Cakupan tanggungan<input maxLength={80} value={dependents} onChange={e => setDependents(e.target.value)} /></label>
        <label>Target waktu mulai<input maxLength={80} value={timing} onChange={e => setTiming(e.target.value)} />
          <div className="hr-preset-chips">
            {hrTimingPresets.map(preset => <button key={preset} type="button" aria-pressed={timing === preset} onClick={() => setTiming(preset)}>{preset}</button>)}
          </div>
        </label>

        <div className="dir-wide">
          <div className={`hr-advice-box is-${advice.tone}`} role="status">
            <div><strong>{advice.title}</strong><small>{advice.detail}</small></div>
            {advice.suggestedProduct && <button type="button" onClick={() => setProduct(advice.suggestedProduct!)}>
              Pilih {products.find(p => p.id === advice.suggestedProduct)?.name}
            </button>}
          </div>
        </div>

        <div className="dir-wide">
          <span className="hr-field-label">Topik manfaat yang dibutuhkan</span>
          <div className="hr-benefit-checks">
            {benefits.map(b => <label key={b.id}>
              <input type="checkbox" checked={selected.includes(b.id)} onChange={e => setSelected(e.target.checked ? [...selected, b.id] : selected.filter(x => x !== b.id))} />
              <span>{b.title}</span>
            </label>)}
          </div>
        </div>

        <label className="dir-wide">Catatan kebutuhan perusahaan (tanpa data rekam medis / NIK)
          <textarea name="message" rows={3} maxLength={1500} value={message} onChange={e => setMessage(e.target.value)} placeholder="Contoh: Kebutuhan kelas kamar rawat inap staf dan manajemen untuk cabang baru." />
        </label>

        <label className="dir-wide hr-consent-line">
          <input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} />
          <span>Saya menyetujui Neo Agency meninjau kebutuhan konsultasi perusahaan ini (bukan penerbitan polis atau perhitungan premi final).</span>
        </label>

        {error && <p className="dir-wide" role="alert">{error}</p>}
        <div className="ws-links dir-wide">
          <button type="submit" className="ws-primary" disabled={busy}>{busy ? 'Mengirim…' : 'Kirim pengajuan perusahaan'}</button>
          <button type="button" onClick={() => setOpen(false)} disabled={busy}>Batal</button>
        </div>
      </form>}
    </div>}
  </section>
}
