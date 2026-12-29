import type { Kiriman } from './types'

const KUNCI_THREAD = 'tongkrongan:thread:v1'

export function muatKiriman(): Kiriman[] | null {
  try {
    const raw = window.localStorage.getItem(KUNCI_THREAD)
    if (!raw) return null
    const data = JSON.parse(raw)
    return Array.isArray(data) ? (data as Kiriman[]) : null
  } catch {
    return null
  }
}

export function simpanKiriman(posts: Kiriman[]): boolean {
  try {
    window.localStorage.setItem(KUNCI_THREAD, JSON.stringify(posts))
    return true
  } catch {
    return false
  }
}
