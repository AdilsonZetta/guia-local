/** How many extra categories each tap of "Ver mais categorias" reveals. */
export const HOME_CATEGORY_STEP = 4

const HOME_CATEGORY_FALLBACK = 6

export function orderHomeCategories<T extends { show_on_home: boolean }>(categories: T[]) {
  const home: T[] = []
  const rest: T[] = []
  for (const category of categories) {
    if (category.show_on_home) home.push(category)
    else rest.push(category)
  }
  return home.concat(rest)
}

export function initialHomeCategoryCount(categories: { show_on_home: boolean }[]) {
  const marked = categories.filter((category) => category.show_on_home).length
  if (marked > 0 && marked < categories.length) return marked
  if (marked === categories.length) return categories.length
  return Math.min(HOME_CATEGORY_FALLBACK, categories.length)
}

export function homeCategoryWindow<T extends { show_on_home: boolean }>(
  categories: T[],
  extra: number,
) {
  const ordered = orderHomeCategories(categories)
  const initial = initialHomeCategoryCount(ordered)
  const added = Number.isFinite(extra) && extra > 0 ? extra : 0
  const shown = Math.min(ordered.length, initial + added)
  return {
    ordered,
    initial,
    shown,
    visible: ordered.slice(0, shown),
    total: ordered.length,
    canExpand: shown < ordered.length,
    canCollapse: shown > initial,
  }
}
