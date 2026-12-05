import { ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export function HomeSwipe({
  label,
  children,
  canLoadMore,
  onNearEnd,
  itemCount,
}: {
  label: string
  children: ReactNode
  canLoadMore: boolean
  onNearEnd: () => void
  itemCount: number
}) {
  const scrollerRef = useRef<HTMLUListElement>(null)
  const sentinelRef = useRef<HTMLLIElement>(null)
  const onNearEndRef = useRef(onNearEnd)
  const [showHint, setShowHint] = useState(false)

  useEffect(() => {
    onNearEndRef.current = onNearEnd
  }, [onNearEnd])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const sync = () => {
      const atEnd = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 8
      setShowHint(!atEnd)
    }
    sync()
    scroller.addEventListener('scroll', sync, { passive: true })
    const observer = new ResizeObserver(sync)
    observer.observe(scroller)
    return () => {
      scroller.removeEventListener('scroll', sync)
      observer.disconnect()
    }
  }, [itemCount, canLoadMore])

  useEffect(() => {
    const scroller = scrollerRef.current
    const sentinel = sentinelRef.current
    if (!scroller || !sentinel || !canLoadMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onNearEndRef.current()
      },
      { root: scroller, rootMargin: '0px 96px 0px 0px', threshold: 0 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [canLoadMore, itemCount])

  function advance() {
    const scroller = scrollerRef.current
    if (!scroller) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.scrollBy({
      left: Math.max(120, Math.round(scroller.clientWidth * 0.72)),
      behavior: reduce ? 'auto' : 'smooth',
    })
  }

  return (
    <div className="home-swipe">
      <ul ref={scrollerRef} className="home-swipe-row">
        {children}
        <li ref={sentinelRef} className="home-swipe-sentinel" aria-hidden="true" />
      </ul>
      {showHint ? (
        <div className="home-swipe-fade">
          <button type="button" className="home-swipe-next" aria-label={label} onClick={advance}>
            <ChevronRight aria-hidden="true" size={18} />
          </button>
        </div>
      ) : null}
    </div>
  )
}
