import catalog from './catalog.json'
import type { JourneyRecord } from '../lib/cms'
import { publicCopy } from '../lib/publicCopy'

export type JourneyPhoto = {
  src: string
  alt: string
}

export type JourneyEntry = {
  id?: number
  slug: string
  category: string
  title: string
  description: string
  year: string
  publishedAt: string
  photos: JourneyPhoto[]
  body: string[]
  externalUrl?: string
  sort_order?: number
  status?: JourneyRecord['status']
  updated_at?: string
}

export function slugifyJourney(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export const journeyEntries = catalog.journeys as JourneyRecord[]
export const defaultJourneyRecords: JourneyRecord[] = journeyEntries

export function normalizeJourneyEntries(records: JourneyRecord[] | JourneyEntry[]) {
  return records.map((entry) => ({
    ...entry,
    title: publicCopy(entry.title),
    description: publicCopy(entry.description),
    body: entry.body.map(publicCopy),
    photos: entry.photos.map((photo) => ({ ...photo, alt: publicCopy(photo.alt) })),
  })).sort((first, second) => {
    const byDate = second.publishedAt.localeCompare(first.publishedAt)
    if (byDate !== 0) return byDate
    return (first.sort_order || 0) - (second.sort_order || 0)
  })
}
