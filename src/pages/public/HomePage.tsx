import { Plus, Store } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SearchBar } from '@/components/SearchBar'
import { HomeShortcuts } from '@/components/home/HomeShortcuts'
import { HomeIntent } from '@/components/home/HomeIntent'
import { HomeBusinessList } from '@/components/home/HomeBusinessList'
import { HomeNeighborhoods } from '@/components/home/HomeNeighborhoods'
import { HomeEvents } from '@/components/home/HomeEvents'
import { HomeNews } from '@/components/home/HomeNews'
import { useCatalog } from '@/lib/queries'

export function HomePage() {
  const catalog = useCatalog()

  return (
    <div className="app-page home-screen">
      <SearchBar
        variant="app"
        neighborhoods={catalog.data?.neighborhoods || []}
        placeholder="Busque empresas e serviços"
      />
      <HomeShortcuts />
      <HomeIntent />
      <HomeBusinessList />
      <HomeNeighborhoods />
      <div className="home-split">
        <HomeEvents />
        <HomeNews />
      </div>
      <section className="home-cta" aria-label="Cadastrar um negócio">
        <Store aria-hidden="true" size={32} strokeWidth={1.6} />
        <div>
          <h2>Seu negócio no UIXI</h2>
          <p>Cadastre sua empresa ou serviço</p>
          <Link to="/entrar?tipo=empresa" className="home-cta-btn">
            Cadastrar meu negócio
          </Link>
        </div>
      </section>
      <Link to="/indicar" className="home-indicar">
        <Plus aria-hidden="true" size={18} />
        Indicar um negócio
      </Link>
    </div>
  )
}
