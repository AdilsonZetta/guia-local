/** How many categories each swipe-ahead fetch asks the categories table for. */
export const HOME_CATEGORY_PAGE = 8

/** How many businesses each swipe-ahead fetch asks for, besides the pinned ones. */
export const HOME_RAIL_PAGE = 8

export function nextPageOffset(
  offset: number,
  fetched: number,
  pageSize: number,
  total: number,
) {
  const next = offset + fetched
  if (fetched < pageSize || next >= total) return null
  return next
}

export function appendById<T extends { id: string }>(current: T[], incoming: T[]) {
  const seen = new Set(current.map((item) => item.id))
  const added = incoming.filter((item) => !seen.has(item.id))
  return current.concat(added)
}

export function splitHomePins<T extends { id: string; home_pin: number | null }>(rows: T[]) {
  const pinned = rows
    .filter((row) => row.home_pin != null)
    .slice()
    .sort((a, b) => (a.home_pin ?? 0) - (b.home_pin ?? 0))
  return {
    hero: pinned.find((row) => row.home_pin === 1) ?? null,
    rail: pinned.filter((row) => (row.home_pin ?? 0) > 1),
  }
}

export function railWithPins<T extends { id: string }>(pins: T[], pages: T[][], heroId?: string | null) {
  return appendById(pins, pages.flat()).filter((item) => item.id !== heroId)
}

/**
 * List order from `home_pin`: the rail pins (2, 3, …) first, then pin 1,
 * then the other businesses. That is the order the home already used,
 * with the former hero kept in the same list.
 */
export function cityBusinessOrder<T extends { id: string; home_pin: number | null }>(
  pins: T[],
  others: T[],
) {
  const pinned = pins.filter((item) => item.home_pin != null)
  const rail = pinned
    .filter((item) => (item.home_pin ?? 0) > 1)
    .slice()
    .sort((a, b) => (a.home_pin ?? 0) - (b.home_pin ?? 0))
  const lead = pinned.filter((item) => item.home_pin === 1)
  return appendById([...rail, ...lead], others)
}
