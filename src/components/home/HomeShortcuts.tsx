import { useState } from 'react'
import { CategoryMark } from '@/components/CategoryMark'
import { categoryMark, shortcutIcons } from '@/lib/category-marks'
import { featuredCategories, TAXONOMY, type TaxonomyCategory } from '@/lib/taxonomy'
import { useTaxonomyIndex } from '@/lib/taxonomy-index'

function visibleCategories(counts: { count(slug: string): number } | undefined) {
  const featured = new Set(featuredCategories().map((item) => item.slug))
  const rest = TAXONOMY.filter((category) => {
    if (featured.has(category.slug)) return false
    if (!counts) return false
    return counts.count(category.slug) > 0
  })
  return [...featuredCategories(), ...rest]
}

export function HomeShortcuts() {
  const index = useTaxonomyIndex()
  const [open, setOpen] = useState(false)
  const featured = featuredCategories()
  const all = visibleCategories(index.data)

  return (
    <div className="home-shortcuts-wrap">
      <nav className="home-shortcuts" aria-label="Categorias em destaque">
        {featured.map((category) => {
          const mark = categoryMark(category.slug, category.name)
          return (
            <CategoryMark
              key={category.slug}
              icon={mark.Icon}
              label={mark.label}
              to={`/buscar?categoria=${category.slug}`}
            />
          )
        })}
      </nav>
      <button
        type="button"
        className="see-all-cats"
        aria-expanded={open}
        aria-controls="todas-categorias"
        onClick={() => setOpen((current) => !current)}
      >
        <shortcutIcons.todas aria-hidden="true" size={18} strokeWidth={1.75} />
        Ver todas as categorias
      </button>
      {open ? (
        <CategoryBoard
          items={all}
          pending={index.isPending}
          failed={index.isError}
        />
      ) : null}
    </div>
  )
}

function CategoryBoard({
  items,
  pending,
  failed,
}: {
  items: TaxonomyCategory[]
  pending: boolean
  failed: boolean
}) {
  return (
    <div id="todas-categorias" className="shortcut-menu" role="region" aria-label="Todas as categorias">
      {pending ? <p>Carregando categorias com empresas…</p> : null}
      {failed ? <p>Não foi possível carregar as categorias.</p> : null}
      <ul className="category-board">
        {items.map((category) => {
          const mark = categoryMark(category.slug, category.name)
          return (
            <li key={category.slug}>
              <CategoryMark
                icon={mark.Icon}
                label={mark.label}
                to={`/buscar?categoria=${category.slug}`}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
