import { useState } from 'react'
import './review.css'
import { Metrics, Filters, matches } from './Directory'
import { Eye, EyeOff, Plus, X } from 'lucide-react'
import { roles, verificationLabels, type Data, type Consultation, type Save } from './api'

type Props = { data: Data; save: Save }

function OrganizationSelect({ data, current, required }: { data: Data; current?: number | null; required?: boolean }) {
  return <label>Organisasi<select name="organization_id" defaultValue={current ?? ''} required={required}>
    <option value="">{required ? 'Pilih organisasi' : 'Tanpa organisasi'}</option>
    {data.organizations.map(o => <option value={o.id} key={o.id}>{o.name}</option>)}
  </select></label>
}

export function Assignment({ item, data, save }: Props & { item: Consultation }) {
  const locked = item.origin === 'hr' || !!item.shared
  const closed = item.status === 'closed'
  const consultants = data.users.filter(u => u.role === 'consultant' && (u.active || u.id === item.assigned_to))
  const activeLoads = new Map<number, number>()
  for (const u of consultants) {
    activeLoads.set(u.id, data.cases.filter(c => c.assigned_to === u.id && !['done', 'closed'].includes(c.status)).length)
  }
  const recommended = [...consultants].filter(u => u.active).sort((a, b) => (activeLoads.get(a.id) ?? 0) - (activeLoads.get(b.id) ?? 0))[0]
  if (closed) return <div><h3>Penugasan</h3><p role="status">Pengajuan sudah ditutup final sehingga penugasan dan organisasi terkunci.</p></div>
  return <form key={`${item.id}-${item.organization_id}-${item.assigned_to}-${item.version ?? 1}`} method="post" onSubmit={e => {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const organization_id = locked ? item.organization_id : Number(fields.get('organization_id')) || null
    void save('assign', { id: item.id, assigned_to: Number(fields.get('assigned_to')) || null, organization_id, version: item.version })
  }}>
    <h3>Penugasan</h3>
    <label>Konsultan<select name="assigned_to" defaultValue={item.assigned_to ?? ''}>
      <option value="">Belum ditugaskan</option>
      {consultants.map(u => <option value={u.id} key={u.id}>{u.name} · {activeLoads.get(u.id) ?? 0} aktif{!u.active && ' (nonaktif)'}</option>)}
    </select></label>
    {recommended && !item.assigned_to && <small>Rekomendasi beban terendah: {recommended.name} ({activeLoads.get(recommended.id) ?? 0} aktif)</small>}
    {locked ? <small>Organisasi tetap: {data.organizations.find(o => o.id === item.organization_id)?.name}</small> : <>
      <OrganizationSelect data={data} current={item.organization_id} />
      <small>Penugasan tidak otomatis memberi akses kepada HR.</small>
    </>}
    <button>Simpan penugasan</button>
  </form>
}

export function Organizations({ data, save }: Props) {
  const [id, select] = useState<number | null>(null)
  const [query,search] = useState('')
  const [status,filter] = useState('')
  const org = data.organizations.find(o => o.id === id)
  const all = data.organizations
  const list = all.filter(o=>matches(query,o.name,o.org_code,o.contact_name,o.employee_estimate,o.business_email,o.contact_phone))
  const shown = list.filter(o=>!status || (o.verification || 'unverified')===status)
  const count = (state:string)=>all.filter(o=>(o.verification || 'unverified')===state).length
  return <div className="ws-stack directory">
    <Metrics cards={[
      ['Organisasi klien',all.length,'Seluruh perusahaan terdaftar','perusahaan'],
      ['Menunggu verifikasi',count('unverified'),'Periksa identitas dan kewenangan HR','menunggu'],
      ['Terverifikasi',count('verified'),`${count('suspended')} organisasi ditangguhkan`,'terverifikasi'],
    ]}/>
    <article>
      <div className="ws-row"><h2>Verifikasi organisasi</h2><button className="dir-action" aria-expanded={id!==null} onClick={()=>select(id===null?0:null)}>{id===null?<><Plus/>Tambah organisasi</>:<><X/>Tutup formulir</>}</button></div>
      <small>Verifikasi tidak otomatis membagikan konsultasi. Penangguhan atau pembatalan verifikasi mencabut akses HR ke pengajuan publik.</small>
      <div hidden={id===null} className="dir-form" id="org-editor">
      <h3>{org ? 'Ubah organisasi' : 'Organisasi baru'}</h3>
    <form method="post" key={id ?? 'closed'} className="dir-fields" onSubmit={async e => {
      e.preventDefault()
      const form = e.currentTarget
      const fields = new FormData(form)
      if (org && org.name !== String(fields.get('name')).trim() && !window.confirm('Perubahan nama membatalkan verifikasi dan mencabut semua akses berbagi publik. Lanjutkan?')) return
      if (await save('organization', {
        id: org?.id,
        name: fields.get('name'),
        org_code: fields.get('org_code'),
        contact_name: fields.get('contact_name'),
        employee_estimate: fields.get('employee_estimate'),
        business_email: fields.get('business_email'),
        contact_phone: fields.get('contact_phone'),
        benefits: fields.get('benefits'),
        guide: fields.get('guide'),
      })) {
        form.reset()
        select(null); search(''); filter('')
      }
    }}>
      <label>Nama organisasi<input maxLength={150} name="name" placeholder="Contoh: PT Karya Sejahtera Utama" required defaultValue={org?.name} /></label>
      <label>Kode singkat organisasi (opsional)<input maxLength={12} name="org_code" placeholder="Contoh: KSU" defaultValue={org?.org_code} /></label>
      <label>Nama &amp; jabatan PIC HR (opsional)<input maxLength={150} name="contact_name" placeholder="Contoh: Nadia Putri (HR Manager)" defaultValue={org?.contact_name} /></label>
      <label>Estimasi jumlah karyawan (opsional)<input maxLength={60} name="employee_estimate" placeholder="Contoh: 65 karyawan" defaultValue={org?.employee_estimate} /></label>
      <label>Email bisnis (opsional)<input maxLength={150} name="business_email" type="email" placeholder="hr@perusahaan.co.id" defaultValue={org?.business_email} /></label>
      <label>Telepon kontak (opsional)<input maxLength={25} name="contact_phone" type="tel" placeholder="024-xxxxxxx atau 08xx" defaultValue={org?.contact_phone} /></label>
      <label>Manfaat karyawan<textarea name="benefits" rows={3} placeholder="Ringkasan manfaat kesehatan perusahaan" defaultValue={org?.benefits} /></label>
      <label>Panduan<textarea name="guide" rows={3} placeholder="Panduan layanan untuk karyawan dan HR" defaultValue={org?.guide} /></label>
      <div className="ws-links dir-wide"><button className="ws-primary">{org ? 'Simpan perubahan' : 'Simpan organisasi'}</button><button type="button" onClick={() => select(null)}>Batal</button></div>
    </form>
      </div>
      <label>Cari organisasi<input type="search" placeholder="Nama perusahaan, kode, atau PIC HR" value={query} onChange={e=>search(e.target.value)}/></label>
      <Filters label="Verifikasi" current={status} choose={filter} values={Object.entries({'':'Semua organisasi',...verificationLabels}).map(([key,label])=>[key,label,list.filter(o=>!key || (o.verification || 'unverified')===key).length])}/>
      {!shown.length && <p role="status">{all.length?'Tidak ada organisasi yang sesuai.':'Tambahkan organisasi sebelum membuat akun HR atau karyawan.'}</p>}
      {shown.length>0 && <table className="dir-table"><thead><tr><th>Organisasi &amp; PIC</th><th>Skala &amp; akun</th><th>Status verifikasi</th><th>Tindakan</th></tr></thead>
      <tbody>{shown.map(o=>{
        const members=data.users.filter(u=>u.organization_id===o.id && u.active)
        const orgCases=data.cases.filter(c=>c.organization_id===o.id).length
        return <tr key={o.id}><td data-label="Organisasi"><div className="ws-row">{o.org_code && <span className="org-code-pill">{o.org_code}</span>}<strong>{o.name}</strong></div>{(o.contact_name || o.business_email || o.contact_phone) && <span className="dir-subnote">{[o.contact_name, o.business_email, o.contact_phone].filter(Boolean).join(' · ')}</span>}</td>
          <td data-label="Akun & skala">{members.filter(u=>u.role==='hr').length} HR · {members.filter(u=>u.role==='employee').length} karyawan<span className="dir-subnote">{[o.employee_estimate, `${orgCases} konsultasi terkait`].filter(Boolean).join(' · ')}</span></td>
          <td data-label="Verifikasi"><span className="dir-tag" data-state={o.verification}>{verificationLabels[o.verification ?? 'unverified']}</span></td>
          <td data-label="Tindakan"><div className="dir-actions"><button onClick={()=>{select(o.id);requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('#org-editor input')?.focus())}}>Ubah</button>
{(['verified','unverified','suspended'] as const).filter(state => state !== (o.verification ?? 'unverified')).map(state =>
          <button type="button" className={state === 'verified' ? 'dir-btn-activate' : undefined} key={state} onClick={() => {
            const warning = state === 'verified' ? 'Identitas dan kewenangan HR sudah diperiksa?' : state === 'suspended' ? 'Semua akses berbagi publik akan dicabut dan anggota organisasi ditolak masuk.' : 'Semua akses berbagi publik akan dicabut.'
            if (window.confirm(`${o.name}: ${verificationLabels[state]}. ${warning}`)) void save('verify', { id:o.id, verification:state })
          }}>{state === 'verified' ? 'Verifikasi' : state === 'suspended' ? 'Tangguhkan' : 'Batalkan verifikasi'}</button>)}</div></td></tr>
      })}</tbody></table>}
    </article>
  </div>
}

export function Accounts({ data, save }: Props) {
  const [role, change] = useState('consultant')
  const [open,toggle] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [query,search] = useState('')
  const [status,filter] = useState('')
  const [scope,setScope] = useState('')
  const [company,setCompany] = useState('')
  const accounts = data.users.filter(u=>u.role!=='admin')
  const names = new Map(data.organizations.map(o=>[o.id,o.name]))
  const organization = (u:Data['users'][number])=>u.role==='consultant'?'Internal Neo Agency':names.get(u.organization_id ?? -1) || 'Belum terhubung'
  const list=accounts.filter(u=>matches(query,u.name,u.email,u.position,organization(u)) && (!status || String(u.active)===status) && (!company || String(u.organization_id)===company))
  const shown=list.filter(u=>!scope || scope===u.role)
  const staff=accounts.filter(u=>u.role==='consultant')
  const reset=()=>{search('');filter('');setScope('');setCompany('')}
  return <div className="ws-stack directory">
    <Metrics cards={[
      ['Total akun portal',accounts.length,`${accounts.filter(u=>u.active).length} aktif · ${accounts.filter(u=>!u.active).length} nonaktif`,'akun'],
      ['Tim konsultan internal',staff.length,`${staff.filter(u=>u.active).length} aktif di Neo Agency`,'konsultan'],
      ['HR & peserta klien',accounts.length-staff.length,`${accounts.filter(u=>u.role==='hr').length} HR · ${accounts.filter(u=>u.role==='employee').length} karyawan`,'pengguna'],
    ]}/>
    <article>
      <div className="ws-row"><h2>Daftar akun &amp; hak akses</h2><button className="dir-action" aria-expanded={open} onClick={()=>{toggle(!open);change('consultant');setShowPassword(false)}}>{open?<><X/>Tutup formulir</>:<><Plus/>Tambah akun</>}</button></div>
      <small>Akun HR dan karyawan terikat pada organisasi masing-masing. Akun admin dikelola terpisah.</small>
      <div hidden={!open} className="dir-form"><h3>Pembuatan akun pengguna</h3>
      <form method="post" key={String(open)} className="dir-fields" onSubmit={async e => {
        e.preventDefault()
        const form = e.currentTarget
        const fields = new FormData(form)
        form.querySelector<HTMLInputElement>('input[type=password],input[name=password]')!.value = ''
        setShowPassword(false)
        if (await save('user', { name: fields.get('name'), position:fields.get('position'), email: fields.get('email'), password: fields.get('password'), role,
          organization_id: role === 'consultant' ? null : Number(fields.get('organization_id')) })) {
          form.reset()
          change('consultant');toggle(false);reset()
        }
      }}>
        <label>Nama lengkap<input name="name" maxLength={150} placeholder="Contoh: Dewi Kartika" required /></label>
        <label>Email<input name="email" type="email" placeholder="dewi.kartika@perusahaan.co.id" required /></label>
        <label>Jabatan (opsional)<input name="position" maxLength={120} placeholder="Contoh: HR Manager" /></label>
        <label>Kata sandi (minimal 12 karakter)<div className="dir-pass-wrap"><input type={showPassword ? 'text' : 'password'} name="password" minLength={12} required autoComplete="new-password" placeholder="Masukkan kata sandi unik" /><button type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
        <label>Peran<select value={role} onChange={e => change(e.target.value)}>
          <option value="consultant">Konsultan</option><option value="hr">HR</option><option value="employee">Karyawan</option>
        </select></label>
        {role !== 'consultant' && <OrganizationSelect data={data} required />}
        {role !== 'consultant' && !data.organizations.length && <p>Tambahkan organisasi terlebih dahulu.</p>}
        <div className="ws-links dir-wide"><button disabled={role!=='consultant' && !data.organizations.length} className="ws-primary">Buat akun</button><button type="button" onClick={()=>{toggle(false);setShowPassword(false)}}>Batal</button></div>
      </form>
      </div>
      <div className="dir-search">
        <label>Cari akun<input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Nama, email, jabatan, perusahaan"/></label>
        <label>Organisasi<select value={company} onChange={e=>setCompany(e.target.value)}><option value="">Semua organisasi</option>{data.organizations.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <label>Status akses<select value={status} onChange={e=>filter(e.target.value)}><option value="">Semua status</option><option value="1">Aktif</option><option value="0">Nonaktif</option></select></label>
      </div>
      <div className="ws-row"><Filters label="Peran portal" current={scope} choose={setScope} values={['','consultant','hr','employee'].map(key=>[key,key?roles[key as keyof typeof roles]:'Semua peran',list.filter(u=>!key || u.role===key).length])}/>
      {(query||scope||company||status) && <button onClick={reset}>Hapus filter</button>}</div>
      <small role="status">{shown.length} dari {accounts.length} akun</small>
      {!shown.length ? <p>{accounts.length?'Tidak ada akun yang sesuai.':'Belum ada akun selain admin.'}</p> :
      <table className="dir-table"><thead><tr><th>Nama &amp; jabatan</th><th>Email masuk</th><th>Peran portal</th><th>Organisasi</th><th>Akses</th><th>Tindakan</th></tr></thead>
        <tbody>{shown.map(u=>{
          const load=data.cases.filter(c=>c.assigned_to===u.id && !['done','closed'].includes(c.status)).length
          return <tr key={u.id}>
            <td data-label="Pengguna"><strong>{u.name}</strong><small>{u.position || '—'}</small>{u.role==='consultant' && <small>{load} konsultasi aktif</small>}</td>
            <td data-label="Email">{u.email}</td><td data-label="Peran"><span className="dir-tag" data-state={u.role}>{roles[u.role]}</span></td>
            <td data-label="Organisasi">{organization(u)}</td><td data-label="Akses"><span className="dir-tag" data-state={u.active?'verified':'disabled'}>{u.active?'Aktif':'Nonaktif'}</span></td>
            <td data-label="Tindakan"><button className={u.active ? undefined : 'dir-btn-activate'} onClick={()=>{
              const release = !!u.active && load > 0
              const warning = release ? ` ${load} konsultasi aktif akan kembali ke antrean tanpa konsultan. Riwayat yang selesai tetap tersimpan.` : ''
              if(window.confirm(`${u.active?'Nonaktifkan':'Aktifkan'} akses ${u.name} (${u.email})?${warning}`)) void save('access',{id:u.id,active:!u.active,release_open:release})
            }}>{u.active?'Nonaktifkan':'Aktifkan'}</button></td>
          </tr>
        })}</tbody>
      </table>}
    </article>
  </div>
}
