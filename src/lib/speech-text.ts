export function speechSentences(title: string, summary: string, body: string) {
  const plain = [title, summary, body]
    .join('\n')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^- /gm, '')
  const chunks = plain
    .split(/(?<=[.!?])\s+|\n+/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length > 0)
  return chunks.length > 0 ? chunks : [title.trim() || 'Notícia']
}
