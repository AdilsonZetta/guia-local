import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CategoryIcon } from '@/components/CategoryIcon'
import { Photo } from '@/components/Photo'
import { ratingView } from '@/components/business/BusinessIdentity'
import { formatKm } from './nearby'

export function RatingLine({
  business,
}: {
  business: Parameters<typeof ratingView>[0]
}) {
  const view = ratingView(business)
  if (view.rating == null) return null
  const value = view.rating.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const source = view.source === 'google' ? 'Google' : 'Uixi'
  return (
    <p className="fx-rating">
      <Star aria-hidden="true" size={14} />
      <span>{value}</span>
      <span className="fx-rating-src">
        {view.count > 0
          ? `${view.count.toLocaleString('pt-BR')} no ${source}`
          : source}
      </span>
    </p>
  )
}

export function VerifiedMark({
  verified,
}: {
  verified: boolean
}) {
  if (!verified) return null
  return (
    <span className="fx-verified" title="Contato conferido">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="8" />
        <path d="M4.5 8.2 6.8 10.4 11.5 5.6" />
      </svg>
      <span className="fx-sr">Contato conferido</span>
    </span>
  )
}

export function Cover({
  src,
  name,
  icon,
  className,
}: {
  src?: string | null
  name: string
  icon?: string | null
  className?: string
}) {
  if (src) {
    return <Photo src={src} alt="" className={className} width={160} height={160} />
  }
  return (
    <span className={`fx-fallback ${className ?? ''}`} aria-hidden="true">
      <CategoryIcon name={icon} className="h-7 w-7" />
      <span className="fx-sr">{name}</span>
    </span>
  )
}

export function BusinessRow({
  href,
  name,
  cover,
  icon,
  category,
  place,
  distance,
  verified,
}: {
  href: string
  name: string
  cover?: string | null
  icon?: string | null
  category?: string | null
  place?: string | null
  distance?: number | null
  verified?: boolean
}) {
  const meta = [category, place].filter(Boolean).join(' · ')
  return (
    <Link to={href} className="fx-row">
      <Cover src={cover} name={name} icon={icon} className="fx-row-photo" />
      <span className="fx-row-copy">
        <span className="fx-row-name">
          {name}
          <VerifiedMark verified={Boolean(verified)} />
        </span>
        {meta ? <span className="fx-row-meta">{meta}</span> : null}
      </span>
      {distance != null ? <span className="fx-distance">{formatKm(distance)}</span> : null}
    </Link>
  )
}

export function StatusBlock({
  title,
  body,
  onRetry,
}: {
  title: string
  body?: string
  onRetry?: () => void
}) {
  return (
    <div className="fx-status" role="status">
      <p className="fx-status-title">{title}</p>
      {body ? <p>{body}</p> : null}
      {onRetry ? (
        <button type="button" className="fx-btn fx-btn-ghost" onClick={onRetry}>
          Tentar de novo
        </button>
      ) : null}
    </div>
  )
}
