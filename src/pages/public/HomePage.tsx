import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { loadHomeSnapshot } from '@/lib/business-search'
import { useCatalog } from '@/lib/queries'
import { supabase } from '@/lib/supabase'
import { BusinessCard } from '@/components/business/BusinessCard'
import { Photo } from '@/components/Photo'
import { Rating, ratingView } from '@/components/business/BusinessIdentity'
import { SearchBar } from '@/components/SearchBar'
import { EmptyState, LoadError } from '@/components/PageContent'
import { HomeCategories } from '@/components/home/HomeCategories'
import { HomeNeighborhoods } from '@/components/home/HomeNeighborhoods'
import { HomeNews } from '@/components/home/HomeNews'
import { HomeComingSoon } from '@/components/home/HomeComingSoon'

export function HomePage() {
  const catalog = useCatalog()
  const settings = useQuery({
    queryKey: ['site-city'],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('city_name')
        .eq('id', 1)
        .maybeSingle()
      if (error) throw error
      return data?.city_name || 'Uberaba'
    },
  })
  const home = useQuery({
    queryKey: ['home-snapshot'],
    queryFn: loadHomeSnapshot,
    staleTime: 2 * 60_000,
  })
  const city = settings.data || 'Uberaba'
  const highlighted = home.data?.highlighted ?? []
  const featured = highlighted.find((business) => business.cover_url) ?? highlighted[0]
  const row = highlighted.filter((business) => business.id !== featured?.id)
  const businessCount = home.data?.business_count ?? 0
  const viewed = featured ? ratingView(featured) : null

  return (
    <div className="app-page">
      <SearchBar variant="app" neighborhoods={catalog.data?.neighborhoods || []} />
      {home.data ? (
        <p className="app-count">
          {businessCount.toLocaleString('pt-BR')}{' '}
          {businessCount === 1 ? 'negócio' : 'negócios'} em {city}
        </p>
      ) : null}
      {catalog.isError ? (
        <LoadError
          message="Não foi possível carregar as categorias. Tente novamente."
          retry={() => void catalog.refetch()}
        />
      ) : (
        <HomeCategories categories={catalog.data?.categories ?? []} />
      )}
      {home.isError ? (
        <LoadError
          message="Não foi possível carregar os dados. Tente novamente."
          retry={() => void home.refetch()}
        />
      ) : featured ? (
        <Link
          to={`/empresa/${featured.slug}`}
          className={featured.cover_url ? 'app-hero-card' : 'app-hero-card app-hero-plain'}
        >
          {featured.cover_url ? (
            <Photo
              src={featured.cover_url}
              alt=""
              width={1200}
              height={720}
              fetchPriority="high"
              decoding="async"
              className="app-hero-photo"
            />
          ) : null}
          <span className={featured.cover_url ? 'app-hero-copy' : 'app-hero-fallback'}>
            {featured.categories?.name ? (
              <span className="app-hero-kicker">{featured.categories.name}</span>
            ) : null}
            <h2>{featured.name}</h2>
            {viewed ? (
              <Rating
                className="spot-rating"
                rating={viewed.rating}
                count={viewed.count}
                source={viewed.source}
                compact
              />
            ) : null}
          </span>
        </Link>
      ) : home.isLoading ? (
        <div className="app-hero-fallback" aria-hidden="true">
          <h2>Negócios de {city}</h2>
        </div>
      ) : (
        <EmptyState title="Novos negócios estão chegando">
          <Link to="/indicar" className="text-brand">
            Indique uma empresa da sua região.
          </Link>
        </EmptyState>
      )}
      {row.length > 0 && (
        <section aria-label="Negócios em destaque">
          <div className="app-section-head">
            <h2>Em destaque</h2>
            <Link to="/busca" className="app-section-link">
              Ver tudo
            </Link>
          </div>
          <ul className="app-rail">
            {row.map((business) => (
              <li key={business.id}>
                <BusinessCard
                  business={business}
                  source="home"
                  city={city}
                  presentation="rail"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {!home.isLoading && !home.isError && highlighted.length > 0 && row.length === 0 ? (
        <div className="app-section-head">
          <h2>Em destaque</h2>
          <Link to="/busca" className="app-section-link">
            Ver tudo
          </Link>
        </div>
      ) : null}
      <HomeNeighborhoods />
      <HomeNews />
      <HomeComingSoon />
      <div className="app-actions">
        <Link to="/indicar" className="app-promo">
          <span>
            <h2>Indicar empresa</h2>
            <p>Conhece um negócio de {city} que ainda não está aqui?</p>
          </span>
          <span className="app-promo-action">Indicar</span>
        </Link>
        <Link to="/entrar?tipo=empresa" className="app-promo app-promo-owner">
          <span>
            <h2>Cadastrar negócio</h2>
            <p>Tem uma empresa em {city}? Envie o cadastro para análise antes de publicar.</p>
          </span>
          <span className="app-promo-action">Cadastrar</span>
        </Link>
      </div>
    </div>
  )
}
