import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { CategoryIcon } from '@/components/CategoryIcon'
import { LoadError } from '@/components/PageContent'
import { supabase } from '@/lib/supabase'
import { HOME_CATEGORY_PAGE, appendById, nextPageOffset } from '@/lib/home-feed'
import type { Tables } from '@/lib/database.types'
import { HomeSwipe } from './HomeSwipe'

type Category = Pick<Tables<'categories'>, 'id' | 'name' | 'slug' | 'icon' | 'show_on_home'>

async function loadCategoryPage(offset: number) {
  const { data, error, count } = await supabase
    .from('categories')
    .select('id,name,slug,icon,show_on_home', { count: 'exact' })
    .eq('active', true)
    .order('show_on_home', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
    .range(offset, offset + HOME_CATEGORY_PAGE - 1)
  if (error) throw error
  return { rows: (data ?? []) as Category[], total: count ?? 0 }
}

export function HomeCategories() {
  const categories = useInfiniteQuery({
    queryKey: ['home-categories'],
    initialPageParam: 0,
    staleTime: 10 * 60_000,
    queryFn: ({ pageParam }) => loadCategoryPage(pageParam),
    getNextPageParam: (last, _pages, offset) =>
      nextPageOffset(offset, last.rows.length, HOME_CATEGORY_PAGE, last.total),
  })
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = categories
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  const rows = categories.data
    ? categories.data.pages.reduce<Category[]>(
        (all, page) => appendById(all, page.rows),
        [],
      )
    : []

  if (categories.isError) {
    return (
      <LoadError
        message="Não foi possível carregar as categorias. Tente novamente."
        retry={() => void categories.refetch()}
      />
    )
  }
  if (rows.length === 0) return null

  return (
    <nav aria-label="Categorias">
      <HomeSwipe
        label="Ver mais categorias"
        canLoadMore={Boolean(hasNextPage)}
        onNearEnd={loadMore}
        itemCount={rows.length}
      >
        {rows.map((category) => (
          <li key={category.id} className="home-cat-tile">
            <Link to={`/busca?categoria=${category.slug}`} className="app-cat">
              <span className="app-cat-icon" aria-hidden="true">
                <CategoryIcon name={category.icon} className="h-5 w-5" />
              </span>
              <span>{category.name}</span>
            </Link>
          </li>
        ))}
      </HomeSwipe>
    </nav>
  )
}
