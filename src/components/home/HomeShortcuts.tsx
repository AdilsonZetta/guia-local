import { Briefcase, LayoutGrid, PawPrint, Scissors, Utensils } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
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
          <Briefcase aria-hidden="true" size={24} strokeWidth={1.75} />
          <span>Serviços</span>
        </button>
        <Link to="/busca?categoria=alimentacao" className="home-shortcut">
          <Utensils aria-hidden="true" size={24} strokeWidth={1.75} />
          <span>Comer</span>
        </Link>
        <Link to="/busca?categoria=beleza-e-estetica" className="home-shortcut">
          <Scissors aria-hidden="true" size={24} strokeWidth={1.75} />
          <span>Beleza</span>
        </Link>
        <Link to="/busca?categoria=pet" className="home-shortcut">
          <PawPrint aria-hidden="true" size={24} strokeWidth={1.75} />
          <span>Pets</span>
        </Link>
        <button
          type="button"
          className="home-shortcut"
          aria-expanded={open === 'mais'}
          aria-controls="atalho-mais"
          onClick={() => toggle('mais')}
        >
          <LayoutGrid aria-hidden="true" size={24} strokeWidth={1.75} />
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
