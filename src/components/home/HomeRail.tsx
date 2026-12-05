import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { BusinessCard } from '@/components/business/BusinessCard'
import { searchBusinesses } from '@/lib/business-search'
import { HOME_RAIL_PAGE, nextPageOffset, railWithPins, splitHomePins } from '@/lib/home-feed'
import { loadHomePins } from '@/lib/home-pins'
import { HomeSwipe } from './HomeSwipe'

export function HomeRail({ city }: { city: string }) {
  const pins = useQuery({
    queryKey: ['home-pins'],
    queryFn: loadHomePins,
    staleTime: 2 * 60_000,
  })
  const placed = splitHomePins(pins.data ?? [])
  const list = useInfiniteQuery({
    queryKey: ['home-rail'],
    initialPageParam: 0,
    staleTime: 2 * 60_000,
    queryFn: ({ pageParam }) =>
      searchBusinesses({ sort: 'rating', limit: HOME_RAIL_PAGE, offset: pageParam }),
    getNextPageParam: (last, _pages, offset) =>
      nextPageOffset(offset, last.rows.length, HOME_RAIL_PAGE, last.total),
  })
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = list
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  const rows = railWithPins(
    placed.rail,
    list.data?.pages.map((page) => page.rows) ?? [],
    placed.hero?.id,
  )
  if (pins.isLoading) return null
  if (rows.length === 0) return null

  return (
    <section aria-label="Negócios em destaque">
      <div className="app-section-head">
        <h2>Em destaque</h2>
        <Link to="/busca" className="app-section-link">
          Ver tudo
        </Link>
      </div>
      <HomeSwipe
        label="Ver mais negócios"
        canLoadMore={Boolean(hasNextPage)}
        onNearEnd={loadMore}
        itemCount={rows.length}
      >
        {rows.map((business) => (
          <li key={business.id} className="home-rail-card">
            <BusinessCard business={business} source="home" city={city} presentation="rail" />
          </li>
        ))}
      </HomeSwipe>
    </section>
  )
}
