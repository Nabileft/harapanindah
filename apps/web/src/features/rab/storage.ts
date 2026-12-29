import type { AcaraRab } from './types'

const KUNCI_RAB = 'tongkrongan:rab:v1'

export function muatRab(): AcaraRab[] | null {
  try {
    const raw = window.localStorage.getItem(KUNCI_RAB)
    if (!raw) return null
    const data = JSON.parse(raw)
    return Array.isArray(data) ? (data as AcaraRab[]) : null
  } catch {
    return null
  }
}

export function simpanRab(acara: AcaraRab[]): boolean {
  try {
    window.localStorage.setItem(KUNCI_RAB, JSON.stringify(acara))
    return true
  } catch {
    return false
  }
}
