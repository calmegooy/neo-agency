export const roles = { admin: 'Admin', consultant: 'Konsultan', hr: 'HR', employee: 'Karyawan' }
export const statuses = { new: 'Baru', review: 'Ditinjau', waiting: 'Menunggu', consulting: 'Konsultasi', summary: 'Penyusunan ringkasan', done: 'Selesai' }
export type User = { id: number; name: string; role: keyof typeof roles; organization_id: number | null }
export type Session = { user: User | null; csrf: string }
export type Organization = { id: number; name: string; benefits: string; guide: string }
export type Consultation = {
  id: number; ref: string; company: string; name: string; email: string; phone: string
  product: string; size: string; dependents: string; timing: string; benefits: string[]; message: string
  status: keyof typeof statuses; summary: string; assigned_to: number | null; organization_id: number | null
  created_at: string; updated_at: string; history: { status: keyof typeof statuses; at: string; note?: string }[]
}
export type Data = {
  users: (User & { email: string; active: number })[]; organizations: Organization[]
  cases: Consultation[]; reports: { total: number; open: number; done: number }
}
export type Mutation = 'user' | 'organization' | 'access' | 'assign' | 'update'
export type Save = (action: Mutation, payload: object) => Promise<boolean>
export class SessionExpired extends Error {}

export async function request<T>(action: Mutation | 'session' | 'login' | 'data' | 'logout', payload?: object, csrf?: string): Promise<T> {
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
