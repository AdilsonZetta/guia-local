import { ChevronRight } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { LoadError } from '@/components/PageContent'
import { cityBusinessOrder } from '@/lib/home-feed'
import { loadHomePins } from '@/lib/home-pins'
import { searchBusinesses } from '@/lib/business-search'

export function HomeBusinessList() {
  const pins = useQuery({
    queryKey: ['home-pins'],
    queryFn: loadHomePins,
    staleTime: 2 * 60_000,
  })
  const featured = useQuery({
    queryKey: ['home-city-list'],
    queryFn: () => searchBusinesses({ sort: 'rating', limit: 8, offset: 0 }),
    staleTime: 2 * 60_000,
  })
  const rows = cityBusinessOrder(pins.data ?? [], featured.data?.rows ?? []).slice(0, 4)
  const pending = pins.isPending || featured.isPending
  const failed = pins.isError || featured.isError
  if (!pending && !failed && rows.length === 0) return null

  return (
    <section aria-labelledby="home-business-title">
      <div className="app-section-head">
        <h2 id="home-business-title">Negócios da cidade</h2>
        <Link to="/busca" className="app-section-link">
          Ver todos
        </Link>
      </div>
      {pending ? <p className="home-status">Carregando negócios…</p> : null}
      {failed ? (
        <LoadError
          message="Não foi possível carregar os negócios."
          retry={() => {
            void pins.refetch()
            void featured.refetch()
          }}
        />
      ) : null}
      <ul className="city-rows">
        {rows.map((business) => (
          <li key={business.id}>
            <Link to={`/empresa/${business.slug}`} className="city-row">
              {business.cover_url ? (
                <img src={business.cover_url} alt="" />
              ) : (
                <span className="city-row-fallback" aria-hidden="true">
                  {business.name.slice(0, 1)}
                </span>
              )}
              <span className="city-row-copy">
                <strong>{business.name}</strong>
                <span>{business.categories?.name || 'Negócio'}</span>
              </span>
              <ChevronRight aria-hidden="true" size={18} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
