import { useState } from 'react'
import { roles, type Data, type Consultation, type Save } from './api'

type Props = { data: Data; save: Save }

function OrganizationSelect({ data, current, required }: { data: Data; current?: number | null; required?: boolean }) {
  return <label>Organisasi<select name="organization_id" defaultValue={current ?? ''} required={required}>
    <option value="">{required ? 'Pilih organisasi' : 'Tanpa organisasi'}</option>
    {data.organizations.map(o => <option value={o.id} key={o.id}>{o.name}</option>)}
  </select></label>
}

export function Assignment({ item, data, save }: Props & { item: Consultation }) {
  const consultants = data.users.filter(u => u.role === 'consultant' && (u.active || u.id === item.assigned_to))
  return <form method="post" onSubmit={e => {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const organization_id = Number(fields.get('organization_id')) || null
    if (organization_id && organization_id !== item.organization_id && !window.confirm('Bagikan konsultasi ini dengan HR organisasi yang dipilih?')) return
    void save('assign', { id: item.id, assigned_to: Number(fields.get('assigned_to')) || null, organization_id })
  }}>
    <h3>Penugasan</h3>
    <label>Konsultan<select name="assigned_to" defaultValue={item.assigned_to ?? ''}>
      <option value="">Belum ditugaskan</option>
      {consultants.map(u => <option value={u.id} key={u.id}>{u.name}{!u.active && ' (nonaktif)'}</option>)}
    </select></label>
    <OrganizationSelect data={data} current={item.organization_id} />
    <small>HR organisasi yang dipilih dapat melihat konsultasi dan ringkasan bersama.</small>
    <button>Simpan penugasan</button>
  </form>
}

export function Organizations({ data, save }: Props) {
  const [id, select] = useState(0)
  const org = data.organizations.find(o => o.id === id)
  return <article>
    <h2>Organisasi</h2>
    {!data.organizations.length && <p>Belum ada organisasi. Tambahkan organisasi sebelum membuat akun HR atau karyawan.</p>}
    <label>Pilih untuk mengubah<select value={id} onChange={e => select(Number(e.target.value))}>
      <option value={0}>Organisasi baru</option>
      {data.organizations.map(o => <option value={o.id} key={o.id}>{o.name}</option>)}
    </select></label>
    <form method="post" key={id} onSubmit={async e => {
      e.preventDefault()
      const form = e.currentTarget
      const fields = new FormData(form)
      if (await save('organization', { id: org?.id, name: fields.get('name'), benefits: fields.get('benefits'), guide: fields.get('guide') })) {
        form.reset()
        select(0)
      }
    }}>
      <label>Nama organisasi<input name="name" required defaultValue={org?.name} /></label>
      <label>Manfaat karyawan<textarea name="benefits" rows={5} defaultValue={org?.benefits} /></label>
      <label>Panduan<textarea name="guide" rows={5} defaultValue={org?.guide} /></label>
      <button className="ws-primary">{org ? 'Simpan perubahan' : 'Tambah organisasi'}</button>
    </form>
  </article>
}

export function Accounts({ data, save }: Props) {
  const [role, change] = useState('consultant')
  const accounts = data.users.filter(u => u.role !== 'admin')
  return <div className="ws-grid">
    <article><h2>Buat akun</h2>
      <form method="post" onSubmit={async e => {
        e.preventDefault()
        const form = e.currentTarget
        const fields = new FormData(form)
        form.querySelector<HTMLInputElement>('input[type=password]')!.value = ''
        if (await save('user', { name: fields.get('name'), email: fields.get('email'), password: fields.get('password'), role,
          organization_id: role === 'consultant' ? null : Number(fields.get('organization_id')) })) {
          form.reset()
          change('consultant')
        }
      }}>
        <label>Nama lengkap<input name="name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Kata sandi (minimal 12 karakter)<input type="password" name="password" minLength={12} required autoComplete="new-password" /></label>
        <label>Peran<select value={role} onChange={e => change(e.target.value)}>
          <option value="consultant">Konsultan</option><option value="hr">HR</option><option value="employee">Karyawan</option>
        </select></label>
        {role !== 'consultant' && <OrganizationSelect data={data} required />}
        {role !== 'consultant' && !data.organizations.length && <p>Tambahkan organisasi terlebih dahulu.</p>}
        <button className="ws-primary">Buat akun</button>
      </form>
    </article>
    <article><h2>Akses pengguna</h2>
      {!accounts.length && <p>Belum ada akun selain admin.</p>}
      {accounts.map(u => <div className="ws-row ws-entry" key={u.id}>
        <div><strong>{u.name}</strong> · {roles[u.role]}<small>{u.email}</small>
          {data.organizations.find(o => o.id === u.organization_id)?.name} · {u.active ? 'Aktif' : 'Nonaktif'}</div>
        <button onClick={() => {
          if (!u.active || window.confirm(`Nonaktifkan akses ${u.name}?`)) void save('access', { id: u.id, active: !u.active })
        }}>{u.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
      </div>)}
    </article>
  </div>
}
