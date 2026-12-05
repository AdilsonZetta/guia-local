import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

export function CategoryMark({
  icon: Icon,
  label,
  active = false,
  onClick,
  to,
}: {
  icon: LucideIcon
  label: string
  active?: boolean
  onClick?: () => void
  to?: string
}) {
  const className = `home-shortcut${active ? ' is-active' : ''}`
  const inner = (
    <>
      <Icon aria-hidden="true" size={24} strokeWidth={1.75} />
      <span>{label}</span>
    </>
  )
  if (to) {
    return (
      <Link to={to} className={className} aria-current={active ? 'page' : undefined}>
        {inner}
      </Link>
    )
  }
  return (
    <button type="button" className={className} aria-pressed={active} onClick={onClick}>
      {inner}
    </button>
  )
}
