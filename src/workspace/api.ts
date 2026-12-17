export const roles = { admin: 'Admin', consultant: 'Konsultan', hr: 'HR', employee: 'Karyawan' }
export const statuses = { new: 'Baru', review: 'Ditinjau', waiting: 'Menunggu', consulting: 'Konsultasi', summary: 'Penyusunan ringkasan', done: 'Selesai', closed: 'Ditutup' }
export type User = { id: number; name: string; role: keyof typeof roles; organization_id: number | null; email?: string; position?: string }
export type Session = { user: User | null; csrf: string }
export const verificationLabels = { unverified: 'Belum diverifikasi', verified: 'Terverifikasi', suspended: 'Ditangguhkan' }
export type Organization = {
  verification: keyof typeof verificationLabels; id: number; name: string; benefits: string; guide: string
  org_code?: string; contact_name?: string; employee_estimate?: string; business_email?: string; contact_phone?: string
}
export type OrgMember = { id: number; name: string; email: string; role: 'hr' | 'employee'; active: number; position?: string }
export type AuditEntry = { id: number; admin_username: string; action: string; resource: string; resource_id: number | null; created_at: string }
export type Consultation = {
  origin?: 'public' | 'hr'; shared?: number; share_note?: string | null
  share_approved_by?: string | null; share_approved_at?: string | null; share_revoked_by?: string | null; share_revoked_at?: string | null
  review_flag?: 'none' | 'possible' | 'reviewed' | 'closed'; duplicate_of?: number | null; review_note?: string | null
  outcome?: 'won' | 'lost' | ''
  version?: number
  id: number; ref: string; company: string; name: string; email: string; phone: string
  product: string; size: string; dependents: string; timing: string; benefits: string[]; message: string
  status: keyof typeof statuses; summary: string; assigned_to: number | null; assigned_name?: string | null; organization_id: number | null
  created_at: string; updated_at: string; history: { status: keyof typeof statuses; at: string; note?: string; visibility?: 'internal' | 'shared' }[]
}
export type Data = {
  users: (User & { email: string; active: number; position?: string | null })[]; organizations: Organization[]
  org_members?: OrgMember[]
  cases: Consultation[]; reports: { total: number; open: number; done: number }
}
export type Mutation = 'seed_demo' | 'outcome' | 'user' | 'organization' | 'access' | 'assign' | 'update' | 'verify' | 'share' | 'review'
export type Save = (action: Mutation, payload: object) => Promise<boolean>
export class SessionExpired extends Error {}

export async function request<T>(action: Mutation | 'session' | 'login' | 'data' | 'logout' | 'audit', payload?: object, csrf?: string): Promise<T> {
  const response = await fetch('/api/index.php?action=workspace_' + action, {
    method: payload ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin', redirect: 'error',
    headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
    body: JSON.stringify(payload),
  })
  if (response.status === 401 && action !== 'login') throw new SessionExpired('Sesi berakhir. Silakan masuk kembali.')
  const result = await response.json()
  if (!response.ok || !result.ok) throw new Error(result.message || 'Permintaan gagal. Coba lagi.')
  return result
}