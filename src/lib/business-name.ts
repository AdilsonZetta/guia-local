/** A public listing needs a real name. Placeholders such as "." are hidden, not deleted. */
export function hasRealBusinessName(name: string | null | undefined) {
  const trimmed = name?.trim() ?? ''
  if (trimmed.length < 2) return false
  return !/^[.\s·•\-–—]+$/.test(trimmed)
}
