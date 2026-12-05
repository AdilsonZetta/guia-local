import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CategoryIcon } from '@/components/CategoryIcon'
import { HOME_CATEGORY_STEP, homeCategoryWindow } from '@/lib/home-categories'
import type { Tables } from '@/lib/database.types'

type Category = Pick<
  Tables<'categories'>,
  'id' | 'name' | 'slug' | 'icon' | 'show_on_home'
>

export function HomeCategories({ categories }: { categories: Category[] }) {
  const [extra, setExtra] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const windowed = homeCategoryWindow(categories, extra)

  if (windowed.total === 0) return null

  const progress = `${windowed.shown.toLocaleString('pt-BR')} de ${windowed.total.toLocaleString('pt-BR')}`

  function showMore() {
    const next = Math.min(windowed.total, windowed.shown + HOME_CATEGORY_STEP)
    setExtra((current) => current + HOME_CATEGORY_STEP)
    setAnnouncement(
      `Mostrando ${next.toLocaleString('pt-BR')} de ${windowed.total.toLocaleString('pt-BR')} categorias.`,
    )
  }

  function showLess() {
    setExtra(0)
    setAnnouncement(
      `Mostrando ${windowed.initial.toLocaleString('pt-BR')} de ${windowed.total.toLocaleString('pt-BR')} categorias.`,
    )
  }

  return (
    <nav className="home-categories" aria-label="Categorias">
      <ul id="home-categories" className="app-cats app-cats-grid">
        {windowed.visible.map((category) => (
          <li key={category.id}>
            <Link to={`/busca?categoria=${category.slug}`} className="app-cat">
              <span className="app-cat-icon" aria-hidden="true">
                <CategoryIcon name={category.icon} className="h-6 w-6" />
              </span>
              <span>{category.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {windowed.canExpand || windowed.canCollapse ? (
        <div className="app-cat-more">
          <button
            type="button"
            className="app-more"
            aria-expanded={windowed.canCollapse}
            aria-controls="home-categories"
            onClick={windowed.canExpand ? showMore : showLess}
          >
            {windowed.canExpand ? 'Ver mais categorias' : 'Ver menos'}
          </button>
          <p className="app-more-count">{progress}</p>
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </nav>
  )
}
