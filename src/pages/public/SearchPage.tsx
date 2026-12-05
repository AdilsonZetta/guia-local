import { Link, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { BUSINESS_PAGE_SIZE, searchBusinesses } from '@/lib/business-search'
import { useCatalog } from '@/lib/queries'
import { logSearch } from '@/lib/analytics'
import { useAuth } from '@/context/AuthProvider'
import { EmptyState, LoadError } from '@/components/PageContent'
import { Select } from '@/components/ui/Input'
import { NeighborhoodSelect } from '@/components/ui/NeighborhoodSelect'
import { BusinessCard } from '@/components/business/BusinessCard'
import { CategoryMark } from '@/components/CategoryMark'
import { SearchBar } from '@/components/SearchBar'
import { categoryMark, shortcutIcons } from '@/lib/category-marks'
import { supabase } from '@/lib/supabase'
import { useInfiniteSentinel } from '@/hooks/useInfiniteSentinel'

function sortParam(value: string | null): 'relevance' | 'rating' | 'recent' {
  if (value === 'nota') return 'rating'
  if (value === 'recentes') return 'recent'
  return 'relevance'
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const key = params.toString()
  const { user, loading: authLoading } = useAuth()
  const logged = useRef('')
  const [sheet, setSheet] = useState<'filtros' | 'ordem' | null>(null)
  const catalog = useCatalog()
  const city = useQuery({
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
  const listParams = {
    query: params.get('q') || '',
    category: params.get('categoria'),
    neighborhood: params.get('bairro'),
    homeService: params.get('casa') === '1',
    receiving: params.get('pedidos') === '1',
    minRating: Number(params.get('nota')) || 0,
    sort: sortParam(params.get('ordem')),
  }
  const results = useInfiniteQuery({
    queryKey: ['business-search', listParams],
    initialPageParam: 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: ({ pageParam }) =>
      searchBusinesses({
        ...listParams,
        limit: BUSINESS_PAGE_SIZE,
        offset: pageParam,
      }),
    getNextPageParam: (last, _pages, lastOffset) => {
      const next = lastOffset + last.rows.length
      if (!last.rows.length || last.rows.length < BUSINESS_PAGE_SIZE || next >= last.total) {
        return undefined
      }
      return next
    },
  })
  const category = catalog.data?.categories.find((item) => item.slug === params.get('categoria'))
  const neighborhood = catalog.data?.neighborhoods.find((item) => item.slug === params.get('bairro'))
  const rows = results.data?.pages.flatMap((page) => page.rows) ?? []
  const total = results.data?.pages[0]?.total ?? 0
  const cityName = city.data || 'Uberaba'
  useEffect(() => {
    if (!results.data || results.isLoading || results.isError || authLoading) return
    const identity = `${key}:${user?.id ?? ''}`
    if (logged.current === identity) return
    logged.current = identity
    void logSearch({
      query: params.get('q') ?? '',
      resultsCount: total,
      categoryId: category?.id,
      neighborhoodId: neighborhood?.id,
      userId: user?.id,
    })
  }, [
    key,
    results.data,
    results.isLoading,
    results.isError,
    authLoading,
    user?.id,
    total,
    category?.id,
    neighborhood?.id,
    params,
  ])
  const applySearch = useCallback(
    (next: { q: string; bairro: string }) => {
      const url = new URLSearchParams(params)
      if (next.q) url.set('q', next.q)
      else url.delete('q')
      if (next.bairro) url.set('bairro', next.bairro)
      else url.delete('bairro')
      setParams(url)
    },
    [params, setParams],
  )
  const sentinel = useInfiniteSentinel(
    Boolean(results.hasNextPage && !results.isFetchingNextPage),
    () => {
      void results.fetchNextPage()
    },
  )
  function setParam(name: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next)
  }
  const activeFilters = [params.get('bairro'), params.get('nota'), params.get('casa')].filter(Boolean).length
  const sort = params.get('ordem') || ''
  const sortLabel = sort === 'nota' ? 'Melhor avaliados' : sort === 'recentes' ? 'Mais recentes' : 'Relevância'

  return (
    <div className="app-page home-screen search-screen">
      <SearchBar
        variant="app"
        live
        neighborhoods={catalog.data?.neighborhoods || []}
        query={params.get('q') || ''}
        neighborhood={params.get('bairro') || ''}
        onSearch={applySearch}
        placeholder="Busque empresas e serviços"
      />
      <nav className="search-cats" aria-label="Categorias">
        <CategoryMark
          icon={shortcutIcons.todas}
          label="Todas"
          active={!params.get('categoria')}
          onClick={() => setParam('categoria', '')}
        />
        {catalog.data?.categories.map((item) => {
          const mark = categoryMark(item.slug, item.name, item.icon)
          return (
            <CategoryMark
              key={item.id}
              icon={mark.Icon}
              label={mark.label}
              active={params.get('categoria') === item.slug}
              onClick={() => setParam('categoria', item.slug)}
            />
          )
        })}
      </nav>
      <div className="search-tools" role="toolbar" aria-label="Filtros e ordenação">
        <button
          type="button"
          className="search-chip"
          aria-expanded={sheet === 'filtros'}
          aria-pressed={activeFilters > 0}
          onClick={() => setSheet('filtros')}
        >
          <SlidersHorizontal aria-hidden="true" size={16} />
          Filtros{activeFilters ? ` ${activeFilters}` : ''}
        </button>
        <button
          type="button"
          className="search-chip"
          aria-expanded={sheet === 'ordem'}
          aria-pressed={sort !== ''}
          onClick={() => setSheet('ordem')}
        >
          {sortLabel}
          <ChevronDown aria-hidden="true" size={16} />
        </button>
      </div>
      <div className="search-results">
        {results.isLoading ? <p className="home-status">Carregando empresas…</p> : null}
        {results.isError ? (
          <LoadError
            message="Não foi possível carregar os dados. Tente novamente."
            retry={() => void results.refetch()}
          />
        ) : null}
        {results.data ? (
          <>
            <h1>
              {params.get('q') || category?.name || 'Empresas e serviços'} em {cityName}
            </h1>
            <p className="search-count">
              {total.toLocaleString('pt-BR')} {total === 1 ? 'empresa' : 'empresas'}
            </p>
            <ul className="city-rows">
              {rows.map((business) => (
                <li key={business.id}>
                  <BusinessCard business={business} city={cityName} presentation="row" />
                </li>
              ))}
            </ul>
            {!rows.length ? (
              <EmptyState title="Nenhuma empresa encontrada">
                Tente outro termo ou amplie os filtros.{' '}
                <Link to="/indicar">Indicar empresa</Link>
              </EmptyState>
            ) : null}
          </>
        ) : null}
        <div ref={sentinel} />
      </div>
      {sheet ? (
        <div className="filter-layer">
          <button type="button" className="filter-backdrop" aria-label="Fechar" onClick={() => setSheet(null)} />
          <div className="filter-sheet" role="dialog" aria-labelledby="filtros-titulo">
            <div className="filter-sheet-head">
              <h2 id="filtros-titulo">{sheet === 'ordem' ? 'Ordenar' : 'Filtros'}</h2>
              <button type="button" onClick={() => setSheet(null)}>
                Fechar
              </button>
            </div>
            {sheet === 'ordem' ? (
              <div className="sort-options">
                {[
                  ['', 'Relevância'],
                  ['nota', 'Melhor avaliados'],
                  ['recentes', 'Mais recentes'],
                ].map(([value, label]) => (
                  <button
                    key={label}
                    type="button"
                    className="search-chip"
                    aria-pressed={sort === value}
                    onClick={() => {
                      setParam('ordem', value)
                      setSheet(null)
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
            {sheet === 'filtros' ? (
              <>
            <label className="filter-field">
              Bairro
              <NeighborhoodSelect
                ariaLabel="Bairro"
                neighborhoods={catalog.data?.neighborhoods || []}
                value={params.get('bairro') || ''}
                onChange={(slug) => setParam('bairro', slug)}
              />
            </label>
            <label className="filter-field">
              Avaliação mínima
              <Select
                aria-label="Avaliação mínima"
                value={params.get('nota') || ''}
                onChange={(event) => setParam('nota', event.target.value)}
              >
                <option value="">Todas as notas</option>
                <option value="3">3 ou mais</option>
                <option value="4">4 ou mais</option>
                <option value="5">5</option>
              </Select>
            </label>
            <label className="filter-check">
              <input
                type="checkbox"
                checked={params.get('casa') === '1'}
                onChange={(event) => setParam('casa', event.target.checked ? '1' : '')}
              />
              Atende em domicílio
            </label>
            <button
              type="button"
              className="home-indicar"
              onClick={() => {
                const next = new URLSearchParams(params)
                next.delete('bairro')
                next.delete('nota')
                next.delete('casa')
                setParams(next)
                setSheet(null)
              }}
            >
              Limpar filtros
            </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
