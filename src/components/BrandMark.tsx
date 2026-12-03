import logoUrl from '@/assets/uixi-logo.svg'
import { cn } from '@/lib/utils'

export function BrandMark({
  className,
  priority = false,
}: {
  className?: string
  priority?: boolean
}) {
  return (
    <img
      src={logoUrl}
      alt="Uixi"
      width={283}
      height={169}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      translate="no"
      className={cn('brand-mark', className)}
    />
  )
}
