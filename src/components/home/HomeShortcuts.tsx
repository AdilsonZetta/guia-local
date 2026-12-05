import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CategoryMark } from '@/components/CategoryMark'
import { categoryMark, shortcutIcons } from '@/lib/category-marks'
import { useCatalog } from '@/lib/queries'

const SERVICE_SLUGS = [
  'limpeza',
  'eletricista',
  'encanador',
  'ar-condicionado',
  'casa-e-reforma',
  'servicos-domesticos',
  'servicos-automotivos',
  'servicos-profissionais',
]

export function HomeShortcuts() {
  const catalog = useCatalog()
  const categories = catalog.data?.categories ?? []
  const services = SERVICE_SLUGS.flatMap((slug) => {
    const match = categories.find((item) => item.slug === slug)
    return match ? [match] : []
  })
  const [open, setOpen] = useState<'servicos' | 'mais' | null>(null)

  function toggle(panel: 'servicos' | 'mais') {
    setOpen((current) => (current === panel ? null : panel))
  }

  return (
    <div className="home-shortcuts-wrap">
      <nav className="home-shortcuts" aria-label="Atalhos de categoria">
        <button
          type="button"
          className="home-shortcut"
          aria-expanded={open === 'servicos'}
          aria-controls="atalho-servicos"
          onClick={() => toggle('servicos')}
        >
          <shortcutIcons.servicos aria-hidden="true" size={24} strokeWidth={1.75} />
          <span>Serviços</span>
        </button>
        <CategoryMark
          icon={categoryMark('alimentacao').Icon}
          label={categoryMark('alimentacao', 'Comer').label}
          to="/busca?categoria=alimentacao"
        />
        <CategoryMark
          icon={categoryMark('beleza-e-estetica').Icon}
          label={categoryMark('beleza-e-estetica', 'Beleza').label}
          to="/busca?categoria=beleza-e-estetica"
        />
        <CategoryMark
          icon={categoryMark('pet').Icon}
          label={categoryMark('pet', 'Pets').label}
          to="/busca?categoria=pet"
        />
        <button
          type="button"
          className="home-shortcut"
          aria-expanded={open === 'mais'}
          aria-controls="atalho-mais"
          onClick={() => toggle('mais')}
        >
          <shortcutIcons.mais aria-hidden="true" size={24} strokeWidth={1.75} />
          <span>Mais</span>
        </button>
      </nav>
      {open === 'servicos' ? (
        <CategoryMenu
          id="atalho-servicos"
          label="Serviços"
          items={services}
          pending={catalog.isPending}
          failed={catalog.isError}
        />
      ) : null}
      {open === 'mais' ? (
        <CategoryMenu
          id="atalho-mais"
          label="Todas as categorias"
          items={categories}
          pending={catalog.isPending}
          failed={catalog.isError}
        />
      ) : null}
    </div>
  )
}

function CategoryMenu({
  id,
  label,
  items,
  pending,
  failed,
}: {
  id: string
  label: string
  items: { id: string; name: string; slug: string }[]
  pending: boolean
  failed: boolean
}) {
  return (
    <div id={id} className="shortcut-menu" role="region" aria-label={label}>
      {pending ? <p>Carregando categorias…</p> : null}
      {failed ? <p>Não foi possível carregar as categorias.</p> : null}
      {items.length > 0 ? (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/busca?categoria=${item.slug}`}>{item.name}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
