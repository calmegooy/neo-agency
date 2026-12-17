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
  consulting: 'Konsultasi berlangsung', summary: 'Ringkasan tersedia', done: 'Selesai', closed: 'Ditutup',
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

export const trackStages = ['Diterima', 'Ditinjau', 'Konsultasi', 'Ringkasan', 'Selesai'] as const

export function stageIndex(status: Status): number {
  switch (status) {
    case 'new': return 0
    case 'review': return 1
    case 'waiting':
    case 'consulting': return 2
    case 'summary': return 3
    case 'done':
    case 'closed': return 4
  }
}

export type SchemeAdvice = {
  tone: 'fit' | 'switch' | 'minimum' | 'neutral'
  title: string
  detail: string
  suggestedProduct?: ProductId
}

export function adviseScheme(product: ProductId, size: string, selected: Benefit['id'][]): SchemeAdvice {
  const match = size.match(/\d+/)
  const headcount = match ? Number(match[0]) : 0
  if (!headcount) {
    return {
      tone: 'neutral',
      title: 'Isi perkiraan jumlah karyawan untuk rekomendasi skema',
      detail: 'PRUCorporate Medical mulai 5 karyawan (paket praktis), sedangkan PRUWorks Medical mulai 20 karyawan (fleksibilitas kustom lintas jabatan).',
    }
  }
  if (headcount < 5) {
    return {
      tone: 'minimum',
      title: `Skala ${headcount} karyawan di bawah minimum kepesertaan grup (5 karyawan)`,
      detail: 'Konsultan dapat membantu memetakan rencana bertahap saat ekspansi tim atau mengarahkan opsi perlindungan individu sementara.',
    }
  }
  if (headcount < 20 && product === 'pruworks') {
    return {
      tone: 'switch',
      title: `Skala ${headcount} karyawan lebih efisien dengan PRUCorporate Medical`,
      detail: 'PRUWorks Medical umumnya mensyaratkan minimal 20 karyawan untuk skema kustom. Untuk 5–19 karyawan, PRUCorporate Medical menawarkan paket yang lebih cepat diimplementasikan.',
      suggestedProduct: 'prucorporate',
    }
  }
  if (product === 'pruworks') {
    return {
      tone: 'fit',
      title: `Skala ${headcount} karyawan sesuai untuk PRUWorks Medical`,
      detail: 'Anda dapat menyusun perbedaan kelas plan per level jabatan serta meninjau opsi rawat jalan, gigi, persalinan, atau kacamata secara terstruktur.',
    }
  }
  const customHint = headcount >= 20
    ? ' Jika perusahaan membutuhkan kustomisasi plan berbeda tiap level jabatan, Anda juga dapat membandingkannya dengan PRUWorks Medical.'
    : selected.includes('gigi') || selected.includes('kacamata')
      ? ' Ingat bahwa gigi dan kacamata pada paket ini mengikuti kombinasi rawat inap & rawat jalan as-charged.'
      : ''
  return {
    tone: 'fit',
    title: `Skala ${headcount} karyawan sesuai untuk PRUCorporate Medical`,
    detail: `Paket korporasi ini mendukung implementasi efisien mulai 5 karyawan.${customHint}`,
  }
}

export function readinessProgress(data: Pick<Details, 'size' | 'dependents' | 'timing'>, selected: Benefit['id'][]) {
  const missing = readiness({ ...data, company: '', name: '', email: '', phone: '', message: '' }, selected)
  const completed = 4 - missing.length
  return {
    completed,
    total: 4,
    score: Math.round((completed / 4) * 100),
    checklist: [
      'Daftar perkiraan jumlah karyawan per kelompok usia / jenis kelamin (agregat, tanpa data medis atau NIK).',
      'Preferensi kelas kamar rawat inap atau pemisahan level staf & manajemen.',
      'Target bulan efektif program atau tanggal berakhir polis eksisting bila perpanjangan.',
    ],
  }
}
