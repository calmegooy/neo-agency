import { CopyCheck, ShieldCheck } from 'lucide-react'
import { statuses, type Consultation, type Data, type Save } from './api'
import './review.css'

type Props = { data: Data; save: Save }
type CaseProps = Props & { item: Consultation }

const shareTimeFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })
function formatAuditTime(value?: string | null) {
  if (!value) return '—'
  return shareTimeFormat.format(new Date(value.replace(' ', 'T') + 'Z')) + ' WIB'
}

function Sharing({ item, data, save }: CaseProps) {
  const org = data.organizations.find(o => o.id === item.organization_id)
  const target = { id: item.id, organization_id: item.organization_id }
  return <section className="ws-review">
    <h3><ShieldCheck /> Akses Organisasi (HR)</h3>
    {item.origin === 'hr' ? <p>Pengajuan HR · {org?.name}. Akses organisasi asal tetap berlaku.</p> : item.shared ? <>
      <div className="ws-access-box">
        <strong>Status Akses Saat Ini · Aktif</strong>
        <dl>
          <div><dt>Organisasi</dt><dd>{org?.name || '—'}</dd></div>
          <div><dt>Disetujui oleh</dt><dd>{item.share_approved_by || 'Admin'}</dd></div>
          <div><dt>Tanggal disetujui</dt><dd>{formatAuditTime(item.share_approved_at)}</dd></div>
          <div><dt>Catatan verifikasi</dt><dd>{item.share_note || '—'}</dd></div>
        </dl>
      </div>
      <button type="button" onClick={() => {
        if (window.confirm(`Cabut akses HR ${org?.name} untuk ${item.ref}?`)) void save('share', { ...target, shared: false })
      }}>Cabut akses HR</button>
    </> : <>
      <div className="ws-access-box">
        <strong>Status Akses Saat Ini · Privat (Belum dibagikan)</strong>
        {item.share_revoked_at && <small>Akses dicabut oleh {item.share_revoked_by || 'Admin'} pada {formatAuditTime(item.share_revoked_at)}.</small>}
      </div>
      {!org ? <small>Pilih organisasi dan simpan penugasan terlebih dahulu.</small> : org.verification !== 'verified' ?
        <small>Verifikasi {org.name} di menu Organisasi sebelum berbagi.</small> :
        <form method="post" key={`${item.id}-${org.id}`} onSubmit={e => {
          e.preventDefault()
          const note = new FormData(e.currentTarget).get('note')
          if (window.confirm(`Bagikan detail ${item.ref} kepada HR ${org.name}?`)) void save('share', { ...target, shared: true, note })
        }}>
          <small>HR {org.name} hanya melihat data organisasi terkait, progres status, dan tindak lanjut berstatus dibagikan. Catatan internal tetap privat.</small>
          <label>Catatan verifikasi persetujuan akses<textarea name="note" required maxLength={1000} rows={2} placeholder="Misal: Email pengajuan telah dikonfirmasi ke HR PIC perusahaan" /></label>
          <button>Bagikan ke HR {org.name}</button>
        </form>}
    </>}
  </section>
}

function Duplicate({ item, data, save }: CaseProps) {
  const earlier = data.cases.filter(c => c.id < item.id)
  const original = earlier.find(c => c.id === item.duplicate_of)
  const pending = item.review_flag === 'possible'
  if (!earlier.length) return null
  return <section className="ws-review">
    <h3><CopyCheck /> {pending ? 'Kemungkinan duplikat' : item.review_flag === 'closed' ? 'Ditutup sebagai duplikat' : item.review_flag === 'reviewed' ? 'Ditinjau · Bukan duplikat' : 'Pemeriksaan duplikat'}</h3>
    {original && <div className="ws-compare">{[item, original].map(c => <div key={c.id}>
      <small>{c.id === item.id ? 'Sedang ditinjau' : 'Pengajuan sebelumnya'}</small>
      <strong>{c.ref}</strong><p>{c.company} · {c.name}</p><small>{c.email} · {c.product} · {statuses[c.status]}</small>
      <small>{c.created_at} UTC</small>{c.message && <p>{c.message}</p>}
    </div>)}</div>}
    {item.review_note && <small>Catatan admin: {item.review_note}</small>}
    <form key={`${item.id}-${item.review_flag}-${item.duplicate_of}`} method="post" onSubmit={e => {
      e.preventDefault()
      const fields = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter)
      const review_flag = fields.get('review_flag')
      if (!review_flag || (review_flag === 'closed' && !window.confirm(`Tutup ${item.ref} dan ganti ringkasan publik dengan pemberitahuan duplikat?`))) return
      void save('review', { id: item.id, duplicate_of: pending ? item.duplicate_of : Number(fields.get('duplicate_of')), review_flag, note: fields.get('note') })
    }}>
      {!pending && <label>Bandingkan dengan<select name="duplicate_of" required defaultValue={original?.id ?? ''}>
        <option value="">Pilih pengajuan sebelumnya</option>
        {earlier.map(c => <option key={c.id} value={c.id}>{c.ref} · {c.company} · {c.name}</option>)}
      </select></label>}
      <label>Alasan peninjauan (khusus admin)<textarea name="note" required maxLength={1000} rows={2} /></label>
      {pending ? <div className="ws-links">
        <button name="review_flag" value="reviewed">Bukan duplikat</button>
        <button name="review_flag" value="closed">Tutup sebagai duplikat</button>
      </div> : <button name="review_flag" value="possible">Tandai kemungkinan duplikat</button>}
    </form>
  </section>
}

export function CaseReview(props: CaseProps) {
  return <><Sharing {...props} /><Duplicate {...props} /></>
}

export function Review({ data, save }: Props) {
  const pending = data.cases.filter(c => c.review_flag === 'possible')
  return <article>
    <h2>Antrean duplikat · {pending.length}</h2>
    <p>Pengajuan dengan email, perusahaan dan program yang sama ditandai otomatis. Anda juga dapat menandai pengajuan dari detail konsultasi.</p>
    {!pending.length && <p role="status">Tidak ada duplikat yang perlu ditinjau.</p>}
    {pending.map(item => <Duplicate key={item.id} item={item} data={data} save={save} />)}
  </article>
}
