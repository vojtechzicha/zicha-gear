// Pure warranty helpers (unit-tested).

/** End of warranty: start date + months, as an ISO date string; null when either is missing or invalid. */
export function warrantyEnd(start: string | Date | null | undefined, months: number | null | undefined): string | null {
  if (!start || !months || months <= 0) return null
  const d = new Date(start)
  if (Number.isNaN(d.getTime())) return null
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d.toISOString()
}

export type WarrantyState = 'none' | 'active' | 'ending' | 'expired'

/** "ending" = less than `soonDays` left. */
export function warrantyState(until: string | Date | null | undefined, now = new Date(), soonDays = 60): WarrantyState {
  if (!until) return 'none'
  const end = new Date(until).getTime()
  if (Number.isNaN(end)) return 'none'
  const left = end - now.getTime()
  if (left < 0) return 'expired'
  return left < soonDays * 86400000 ? 'ending' : 'active'
}

export function daysLeft(until: string | Date, now = new Date()): number {
  return Math.ceil((new Date(until).getTime() - now.getTime()) / 86400000)
}
