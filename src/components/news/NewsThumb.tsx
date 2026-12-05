export function NewsThumb({ category }: { category?: string }) {
  const kind = (category || 'Cidade')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  return (
    <span className={`news-thumb news-thumb-${thumbKind(kind)}`} aria-hidden="true">
      <ThumbIcon kind={thumbKind(kind)} />
    </span>
  )
}

function thumbKind(category: string) {
  if (category.includes('cultura')) return 'cultura'
  if (category.includes('saude')) return 'saude'
  if (category.includes('clima')) return 'clima'
  return 'cidade'
}

function ThumbIcon({ kind }: { kind: string }) {
  if (kind === 'cultura') {
    return (
      <svg viewBox="0 0 48 48" width="28" height="28">
        <rect x="8" y="14" width="22" height="22" rx="3" fill="#e95f0c" />
        <rect x="16" y="10" width="22" height="22" rx="3" fill="#f6d7b8" />
        <path d="M20 16h12M20 21h12M20 26h8" stroke="#b84308" strokeWidth="1.6" />
      </svg>
    )
  }
  if (kind === 'saude') {
    return (
      <svg viewBox="0 0 48 48" width="28" height="28">
        <path d="M24 38s-12-7.4-12-15a7 7 0 0 1 12-4 7 7 0 0 1 12 4c0 7.6-12 15-12 15z" fill="#e95f0c" />
      </svg>
    )
  }
  if (kind === 'clima') {
    return (
      <svg viewBox="0 0 48 48" width="28" height="28">
        <path d="M16 30h16a6 6 0 0 0 0-12 8 8 0 0 0-15.2-2A5.5 5.5 0 0 0 16 30z" fill="#7aa0b8" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 48 48" width="28" height="28">
      <path d="M10 34V20l14-9 14 9v14H10z" fill="#a2bd2b" />
      <rect x="20" y="24" width="8" height="10" rx="1" fill="#fffffb" />
    </svg>
  )
}
