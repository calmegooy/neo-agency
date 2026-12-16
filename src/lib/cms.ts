import { useEffect, useMemo, useState } from 'react'
import catalog from '../data/catalog.json'
import { publicCopy } from './publicCopy'

export type ContentStatus = 'draft' | 'published' | 'hidden'
export type PageKey = 'home' | 'individual' | 'group' | 'career' | 'contact' | 'global'

export type ProductRecord = {
  id?: number
  audience: 'individual' | 'group'
  category: string
  name: string
  slug: string
  summary: string
  image_url?: string
  official_url: string
  pdf_url: string
  minimum_participants: string
  benefits_text: string
  sort_order: number
  status: ContentStatus
  updated_at?: string
}

export type RecognitionRecord = {
  id?: number
  year: string
  title: string
  label: string
  caption: string
  image_url: string
  direct_url: string
  sort_order: number
  status: ContentStatus
  updated_at?: string
}

export type JourneyPhotoRecord = {
  src: string
  alt: string
}

export type JourneyRecord = {
  id?: number
  slug: string
  category: string
  title: string
  description: string
  year: string
  publishedAt: string
  photos: JourneyPhotoRecord[]
  body: string[]
  externalUrl?: string
  sort_order: number
  status: ContentStatus
  updated_at?: string
}

export type PageSectionRecord = {
  id: number
  section_key: string
  page_key: PageKey
  admin_label: string
  eyebrow: string
  title: string
  body: string
  image_url: string
  mobile_image_url: string
  image_alt: string
  image_position: string
  overlay_strength: number
  button_label: string
  button_url: string
  sort_order: number
  status: ContentStatus
  updated_at?: string
}

export type ContactSubmission = {
  id: number
  name: string
  phone: string
  email: string
  interest: string
  details: Record<string, string>
  message: string
  status: 'new' | 'in_progress' | 'done'
  admin_note: string
  created_at: string
  updated_at: string
}

export type AdminPayload = {
  ok: boolean
  authenticated: boolean
  username?: string
  csrf?: string
  dashboard?: {
    publishedProducts: number
    draftProducts: number
    recognitionCount: number
    editableSections: number
    journeyCount: number
    newContacts: number
    totalContacts: number
  }
  products?: ProductRecord[]
  recognition?: RecognitionRecord[]
  journeys?: JourneyRecord[]
  sections?: PageSectionRecord[]
  contacts?: ContactSubmission[]
  websiteEnabled?: boolean
  message?: string
}

const CMS_REFRESH_KEY = 'neo-agency-cms-refresh'
type PublicResource = 'products' | 'recognition' | 'journeys' | 'page_sections'

const publicResourceCache = new Map<PublicResource, unknown[]>([
  ['page_sections', catalog.page_sections],
  ['products', catalog.products],
  ['recognition', catalog.recognition],
  ['journeys', catalog.journeys],
])
const publicResourceRequests = new Map<PublicResource, Promise<unknown[]>>()

export function signalPublicContentUpdate() {
  window.localStorage.setItem(CMS_REFRESH_KEY, String(Date.now()))
  window.dispatchEvent(new CustomEvent(CMS_REFRESH_KEY))
}

async function parseResponse<T>(response: Response): Promise<T> {
  const raw = await response.text()
  let data: { ok?: boolean; message?: string } | null = null
  try {
    data = JSON.parse(raw)
  } catch {
    const jsonStart = raw.lastIndexOf('{"ok"')
    if (jsonStart >= 0) {
      try { data = JSON.parse(raw.slice(jsonStart)) } catch { data = null }
    }
  }
  if (!data) throw new Error('Respons server tidak dapat dibaca.')
  if (!response.ok || data.ok === false) throw new Error(data.message || 'Permintaan gagal diproses.')
  return data as T
}

export async function getSiteStatus() {
  return parseResponse<{ ok: boolean; enabled: boolean }>(await fetch('/api/index.php?action=site_status', { cache: 'no-store' }))
}

export async function submitContact(payload: Record<string, unknown>) {
  return parseResponse<{ ok: boolean; message: string }>(await fetch('/api/index.php?action=contact_submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }))
}

export async function getAdminSession() {
  return parseResponse<AdminPayload>(await fetch('/api/index.php?action=session', { credentials: 'same-origin', cache: 'no-store' }))
}

export async function getTurnstileConfig() {
  return parseResponse<{ ok: boolean; siteKey: string; testMode: boolean }>(await fetch('/api/index.php?action=turnstile_config', { cache: 'no-store' }))
}

export async function loginAdmin(username: string, password: string, turnstileToken: string) {
  return parseResponse<AdminPayload>(await fetch('/api/index.php?action=login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, turnstileToken }),
  }))
}

export async function requestPasswordReset(identifier: string, turnstileToken: string) {
  return parseResponse<{ ok: boolean; message: string }>(await fetch('/api/index.php?action=forgot_password', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, turnstileToken }),
  }))
}

export async function resetAdminPassword(token: string, password: string) {
  return parseResponse<{ ok: boolean; message: string }>(await fetch('/api/index.php?action=reset_password', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password }),
  }))
}

export async function adminMutation(action: string, csrf: string, payload: Record<string, unknown>) {
  return parseResponse<AdminPayload>(await fetch(`/api/index.php?action=${action}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify(payload),
  }))
}

export async function uploadAdminImage(file: File, csrf: string) {
  const form = new FormData()
  form.append('image', file)
  return parseResponse<{ ok: boolean; url: string; width: number; height: number }>(await fetch('/api/index.php?action=upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-CSRF-Token': csrf },
    body: form,
  }))
}

function requestPublicResource<T>(resource: PublicResource) {
  const pending = publicResourceRequests.get(resource)
  if (pending) return pending as Promise<T[]>

  const request = fetch(`/api/index.php?action=public&resource=${resource}`, { cache: 'no-store' })
    .then((response) => response.ok ? response.json() : Promise.reject(new Error('Permintaan konten publik gagal.')))
    .then((data) => {
      if (!Array.isArray(data.items)) throw new Error('Format konten publik tidak valid.')
      publicResourceCache.set(resource, data.items)
      return data.items as T[]
    })
    .finally(() => publicResourceRequests.delete(resource))

  publicResourceRequests.set(resource, request)
  return request
}

export function usePublicResourceState<T>(resource: PublicResource, fallback: T[]) {
  const cached = publicResourceCache.get(resource) as T[] | undefined
  const [items, setItems] = useState<T[]>(cached || fallback)
  const [loading, setLoading] = useState(!cached)
  const [ready, setReady] = useState(Boolean(cached))
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    const load = () => {
      if (!publicResourceCache.has(resource)) setLoading(true)
      setError(false)
      return requestPublicResource<T>(resource)
        .then((nextItems) => {
          if (!active) return
          setItems(nextItems)
          setReady(true)
          setLoading(false)
        })
        .catch(() => {
          if (!active) return
          setError(true)
          setReady(true)
          setLoading(false)
        })
    }
    const refreshFromStorage = (event: StorageEvent) => {
      if (event.key === CMS_REFRESH_KEY) void load()
    }
    const refreshFromCurrentTab = () => { void load() }
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }

    void load()
    window.addEventListener('storage', refreshFromStorage)
    window.addEventListener(CMS_REFRESH_KEY, refreshFromCurrentTab)
    window.addEventListener('focus', refreshFromCurrentTab)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      active = false
      window.removeEventListener('storage', refreshFromStorage)
      window.removeEventListener(CMS_REFRESH_KEY, refreshFromCurrentTab)
      window.removeEventListener('focus', refreshFromCurrentTab)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [resource])

  return { items, loading, ready, error }
}

export function usePublicResource<T>(resource: PublicResource, fallback: T[]) {
  return usePublicResourceState(resource, fallback).items
}

export function usePageSectionsState(pageKey: PageKey) {
  const resource = usePublicResourceState<PageSectionRecord>('page_sections', [])
  const sections = useMemo(() => resource.items
    .filter((section) => section.page_key === pageKey)
    .reduce<Record<string, PageSectionRecord>>((result, section) => {
      const { eyebrow, title, body, button_label, image_alt } = section
      result[section.section_key] = {
        ...section,
        eyebrow: publicCopy(eyebrow),
        title: publicCopy(title),
        body: publicCopy(body),
        button_label: publicCopy(button_label),
        image_alt: publicCopy(image_alt),
      }
      return result
    }, {}), [pageKey, resource.items])

  return { ...resource, sections }
}

export function usePageSections(pageKey: PageKey) {
  return usePageSectionsState(pageKey).sections
}
