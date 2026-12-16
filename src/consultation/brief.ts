import type { ProductId, Benefit } from './products'

export type Receipt = { ref: string; token: string }
export type Details = Record<'company' | 'name' | 'email' | 'phone' | 'size' | 'dependents' | 'timing' | 'message', string>
type Brief = Details & { product: ProductId; benefits: Benefit['id'][]; consent: true }

async function post<T>(action: 'brief_create' | 'brief_track', body: object): Promise<T> {
  const response = await fetch(`/api/index.php?action=${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), cache: 'no-store', redirect: 'error',
    signal: AbortSignal.timeout(30000),
  }).catch(() => null)
  const data = await response?.json().catch(() => null)
  if (!response?.ok || data?.ok !== true || !data.ref) {
    throw new Error(data?.message || 'Belum ada konfirmasi dari server. Silakan coba lagi.')
  }
  return data
}

export function createSender() {
  let previous = ''
  let key = ''
  return async (brief: Brief) => {
    const payload = JSON.stringify(brief)
    if (previous !== payload) {
      key = crypto.randomUUID()
      previous = payload
    }
    const receipt = await post<Receipt>('brief_create', { ...brief, key })
    if (!receipt.token) throw new Error('Kode pelacakan belum diterima. Silakan coba lagi.')
    return receipt
  }
}
export const statuses = {
  new: 'Permintaan diterima', review: 'Sedang ditinjau', waiting: 'Menunggu informasi',
  consulting: 'Konsultasi berlangsung', summary: 'Ringkasan tersedia', done: 'Selesai',
}
type Status = keyof typeof statuses
export type Progress = { ref: string; status: Status; history: { status: Status; at: string }[]; summary: string }

export function track({ ref, token }: Receipt) {
  return post<Progress>('brief_track', { ref: ref.trim(), token: token.trim() })
}

const jakarta = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
export function formatTime(at: string) {
  return jakarta.format(new Date(at.replace(' ', 'T') + 'Z')) + ' WIB'
}
export function readiness(data: Details, selected: Benefit['id'][]) {
  return [
    !selected.length && 'Manfaat', !data.size.trim() && 'Jumlah karyawan',
    !data.dependents.trim() && 'Tanggungan', !data.timing.trim() && 'Target mulai',
  ].filter(Boolean)
}
