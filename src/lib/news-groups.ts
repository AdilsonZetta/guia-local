export function newsCategory(category: string | null | undefined) {
  const name = category?.trim()
  return name || 'Cidade'
}

export function newsCategories<T extends { category?: string | null }>(articles: T[]) {
  const names: string[] = []
  for (const article of articles) {
    const name = newsCategory(article.category)
    if (!names.includes(name)) names.push(name)
  }
  return names
}

export function groupNewsByCategory<T extends { category?: string | null }>(articles: T[]) {
  const groups: { category: string; articles: T[] }[] = []
  for (const article of articles) {
    const category = newsCategory(article.category)
    const current = groups.find((group) => group.category === category)
    if (current) current.articles.push(article)
    else groups.push({ category, articles: [article] })
  }
  return groups
}
