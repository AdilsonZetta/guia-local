import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { LocateFixed, Search, X } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { CategoryIcon } from '@/components/CategoryIcon'
import { Photo } from '@/components/Photo'
import { useAuth } from '@/context/AuthProvider'
import { searchBusinesses, type ListedBusiness } from '@/lib/business-search'
import { formatBadge, loadUpcomingEvents, priceLabel } from '@/lib/events'
import { useCatalog } from '@/lib/queries'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  BusinessRow,
  Cover,
  RatingLine,
  StatusBlock,
  VerifiedMark,
} from './cards'
import { tileTone } from './tones'
import {
  CENTER_UBERABA,
  dayPart,
  loadNearbyBusinesses,
  useCityName,
  type NearbyBusiness,
} from './nearby'

function firstName(value: string | null | undefined) {
  const part = value?.trim().split(/\s+/)[0]
  return part || null
}

function popularCategories(
  categories: {
    id: string
    name: string
    slug: string
    icon: string
    show_on_home: boolean
    sort_order: number
  }[],
) {
  return categories
    .slice()
    .sort(
      (a, b) =>
        Number(b.show_on_home) - Number(a.show_on_home) ||
        a.sort_order - b.sort_order ||
        a.name.localeCompare(b.name, 'pt-BR'),
    )
    .slice(0, 8)
}

function profileHref(slug: string) {
  return `/preview/fixmate/empresa/${slug}`
}

export function FixmateHome() {
  const { profile } = useAuth()
  const city = useCityName()
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const categoria = params.get('categoria')
  const [draft, setDraft] = useState(params.get('q') ?? '')
  const debounced = useDebouncedValue(draft, 300)
  const query = debounced.trim()
  const searching = query.length >= 2
  const [origin, setOrigin] = useState(CENTER_UBERABA)
  const [where, setWhere] = useState<'center' | 'device' | 'denied'>('center')
  const [now] = useState(() => new Date())
  const name = firstName(profile?.full_name)
  const cityName = city.data || 'Uberaba'

  const recommended = useQuery({
    queryKey: ['fixmate-recommended'],
    queryFn: () => searchBusinesses({ sort: 'rating', minRating: 4, limit: 8 }),
    enabled: !searching && !categoria,
    staleTime: 2 * 60_000,
  })
  const nearby = useQuery({
    queryKey: ['fixmate-nearby', origin.lat.toFixed(3), origin.lng.toFixed(3)],
    queryFn: () => loadNearbyBusinesses(origin),
    enabled: !searching && !categoria,
    staleTime: 2 * 60_000,
  })
  const agenda = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: () => loadUpcomingEvents(),
    enabled: !searching && !categoria,
    staleTime: 2 * 60_000,
  })
  const found = useQuery({
    queryKey: ['fixmate-search', searching ? query : '', categoria ?? ''],
    queryFn: () =>
      searchBusinesses({
        query: searching ? query : undefined,
        category: categoria,
        sort: categoria && !searching ? 'rating' : 'relevance',
        limit: 24,
      }),
    enabled: searching || Boolean(categoria),
  })

  const categories = popularCategories(catalog.data?.categories ?? [])
  const activeCategory = catalog.data?.categories.find((item) => item.slug === categoria)
  const spotlight = agenda.data?.[0]

  function askLocation() {
    if (!navigator.geolocation) {
      setWhere('denied')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({ lat: position.coords.latitude, lng: position.coords.longitude })
        setWhere('device')
      },
      () => setWhere('denied'),
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 8000 },
    )
  }

  function clearSearch() {
    setDraft('')
    const next = new URLSearchParams(params)
    next.delete('q')
    next.delete('categoria')
    setParams(next, { replace: true })
  }

  return (
    <div className="fx-screen">
      <header className="fx-hello">
        <span className="fx-avatar">
          {profile?.avatar_url ? (
            <Photo src={profile.avatar_url} alt="" />
          ) : name ? (
            name.charAt(0).toUpperCase()
          ) : (
            <BrandMark />
          )}
        </span>
        <div>
          <h1>{name ? `${dayPart(now)}, ${name}` : dayPart(now)}</h1>
          <p>{cityName}</p>
        </div>
      </header>

      <form
        className="fx-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const next = new URLSearchParams(params)
          if (query.length >= 2) next.set('q', query)
          else next.delete('q')
          setParams(next, { replace: true })
        }}
      >
        <label className="fx-sr" htmlFor="fx-q">
          Buscar um serviço
        </label>
        <input
          id="fx-q"
          value={draft}
          placeholder="Buscar um serviço…"
          enterKeyHint="search"
          onChange={(event) => setDraft(event.target.value)}
        />
        {draft || categoria ? (
          <button type="button" className="fx-icon-btn" onClick={clearSearch} aria-label="Limpar busca">
            <X size={18} />
          </button>
        ) : (
          <button type="submit" className="fx-icon-btn" aria-label="Buscar">
            <Search size={18} />
          </button>
        )}
      </form>

      {categoria || searching ? (
        <section className="fx-section" aria-live="polite">
          <div className="fx-section-head">
            <h2>{activeCategory?.name || (searching ? `Resultados para “${query}”` : 'Busca')}</h2>
            <button type="button" className="fx-back-link" onClick={clearSearch}>
              Início
            </button>
          </div>
          {found.isPending ? <div className="fx-skel" /> : null}
          {found.isError ? (
            <StatusBlock
              title="Não foi possível buscar."
              body={found.error instanceof Error ? found.error.message : undefined}
              onRetry={() => void found.refetch()}
            />
          ) : null}
          {found.data && found.data.rows.length === 0 ? (
            <StatusBlock title="Nenhum negócio com esse termo." body="Tente o nome da empresa ou outro serviço." />
          ) : null}
          <div className="fx-stack">
            {found.data?.rows.map((business) => (
              <ResultRow key={business.id} business={business} />
            ))}
          </div>
        </section>
      ) : (
        <>
          {spotlight ? <Promo eventTitle={spotlight.title} venue={spotlight.venue_name} when={spotlight.starts_at} price={priceLabel(spotlight)} category={spotlight.category} /> : null}

          <section className="fx-section" aria-labelledby="fx-servicos">
            <div className="fx-section-head">
              <h2 id="fx-servicos">Serviços populares</h2>
            </div>
            {catalog.isError ? (
              <StatusBlock title="Não foi possível carregar as categorias." onRetry={() => void catalog.refetch()} />
            ) : (
              <ul className="fx-grid">
                {categories.map((category, index) => {
                  const tone = tileTone(index)
                  return (
                    <li key={category.id}>
                      <Link
                        to={`/preview/fixmate/inicio?categoria=${category.slug}`}
                        className="fx-cat"
                      >
                        <span
                          className="fx-cat-tile"
                          style={{ background: tone.bg, color: tone.ink, ['--lip' as string]: tone.lip }}
                        >
                          <CategoryIcon name={category.icon} className="h-7 w-7" />
                        </span>
                        <span>{category.name}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="fx-section" aria-labelledby="fx-recomendados">
            <div className="fx-section-head">
              <h2 id="fx-recomendados">Recomendados</h2>
            </div>
            {recommended.isPending ? <div className="fx-skel" /> : null}
            {recommended.isError ? (
              <StatusBlock
                title="Não foi possível carregar os recomendados."
                onRetry={() => void recommended.refetch()}
              />
            ) : null}
            {recommended.data && recommended.data.rows.length === 0 ? (
              <StatusBlock title="Ainda não há notas suficientes para recomendar." />
            ) : null}
            {recommended.data && recommended.data.rows.length > 0 ? (
              <ul className="fx-rail">
                {recommended.data.rows.map((business) => (
                  <li key={business.id}>
                    <RecommendCard business={business} />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="fx-section" aria-labelledby="fx-perto">
            <div className="fx-section-head">
              <h2 id="fx-perto">Perto de você</h2>
              <button type="button" className="fx-back-link" onClick={askLocation}>
                <LocateFixed size={14} aria-hidden="true" /> Localização
              </button>
            </div>
            <p className="fx-note">
              {where === 'device'
                ? 'Distâncias pela localização deste aparelho.'
                : where === 'denied'
                  ? 'A localização não foi autorizada. Distâncias a partir da Praça Rui Barbosa.'
                  : 'Distâncias a partir da Praça Rui Barbosa, no centro.'}
            </p>
            {nearby.isPending ? <div className="fx-skel" /> : null}
            {nearby.isError ? (
              <StatusBlock
                title="Não foi possível carregar os negócios próximos."
                onRetry={() => void nearby.refetch()}
              />
            ) : null}
            {nearby.data && nearby.data.length === 0 ? (
              <StatusBlock title="Nenhum negócio com coordenadas nessa área." />
            ) : null}
            <div className="fx-stack">
              {nearby.data?.map((business) => (
                <NearbyRow key={business.id} business={business} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

function Promo({
  eventTitle,
  venue,
  when,
  price,
  category,
}: {
  eventTitle: string
  venue: string
  when: string
  price: string
  category: string
}) {
  const badge = formatBadge(when)
  return (
    <Link to="/preview/fixmate/eventos" className="fx-promo">
      <span>
        <p className="fx-kicker">{category}</p>
        <h2>{eventTitle}</h2>
        <p>
          {badge.day} {badge.month} · {venue} · {price}
        </p>
        <span className="fx-btn fx-btn-primary">Ver agenda</span>
      </span>
      <svg className="fx-promo-art" viewBox="0 0 108 108" aria-hidden="true">
        <rect x="22" y="28" width="64" height="58" rx="16" fill="#FFFFFB" />
        <rect x="22" y="28" width="64" height="16" rx="8" fill="#B84308" />
        <circle cx="40" cy="36" r="3" fill="#FFFFFB" />
        <circle cx="68" cy="36" r="3" fill="#FFFFFB" />
        <circle cx="78" cy="78" r="16" fill="#A2BD2B" />
      </svg>
    </Link>
  )
}

function RecommendCard({ business }: { business: ListedBusiness }) {
  return (
    <Link to={profileHref(business.slug)} className="fx-rec">
      <Cover
        src={business.cover_url || business.logo_url}
        name={business.name}
        icon={business.categories?.icon}
        className="fx-rec-photo"
      />
      <div className="fx-rec-copy">
        <span className="fx-rec-name">
          {business.name}
          <VerifiedMark verified={business.owner_verified || business.contact_verified} />
        </span>
        {business.categories?.name ? <span className="fx-pill">{business.categories.name}</span> : null}
        <RatingLine business={business} />
        {business.neighborhoods?.name ? (
          <span className="fx-row-meta">{business.neighborhoods.name}</span>
        ) : null}
      </div>
    </Link>
  )
}

function ResultRow({ business }: { business: ListedBusiness }) {
  return (
    <BusinessRow
      href={profileHref(business.slug)}
      name={business.name}
      cover={business.cover_url || business.logo_url}
      icon={business.categories?.icon}
      category={business.categories?.name}
      place={business.neighborhoods?.name}
      verified={business.owner_verified || business.contact_verified}
    />
  )
}

function NearbyRow({ business }: { business: NearbyBusiness }) {
  return (
    <BusinessRow
      href={profileHref(business.slug)}
      name={business.name}
      cover={business.cover_url || business.logo_url}
      icon={business.categories?.icon}
      category={business.categories?.name}
      place={business.neighborhoods?.name}
      distance={business.km}
      verified={business.owner_verified || business.contact_verified}
    />
  )
}
