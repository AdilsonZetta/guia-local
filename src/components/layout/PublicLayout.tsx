import { CalendarDays, Heart, Home, LogIn, MapPin, Newspaper, Search, UserRound } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { InstallPrompt } from '@/components/pwa/InstallPrompt'
import { useOnScreenKeyboard } from '@/hooks/useOnScreenKeyboard'
import { useAuth } from '@/context/AuthProvider'
import { supabase } from '@/lib/supabase'
import { MeshBackground } from './MeshBackground'
import { stripAppBase } from '@/lib/app-base'
import { applySeo } from '@/lib/seo'
import { SITE_NAME } from '@/lib/brand'
import { BrandMark } from '@/components/BrandMark'
import { RouteFallback } from '@/components/ui/Skeleton'

const guestTabs = [
  { label: 'Início', icon: Home, to: '/' },
  { label: 'Buscar', icon: Search, to: '/busca' },
  { label: 'Eventos', icon: CalendarDays, to: '/eventos' },
  { label: 'Notícias', icon: Newspaper, to: '/noticia' },
  { label: 'Entrar', icon: LogIn, to: '/entrar' },
]

const memberTabs = [
  { label: 'Início', icon: Home, to: '/' },
  { label: 'Buscar', icon: Search, to: '/busca' },
  { label: 'Eventos', icon: CalendarDays, to: '/eventos' },
  { label: 'Notícias', icon: Newspaper, to: '/noticia' },
  { label: 'Favoritos', icon: Heart, to: '/morador/favoritos' },
  { label: 'Conta', icon: UserRound, to: '/morador/conta' },
]

function tabActive(pathname: string, to: string) {
  if (to === '/') return pathname === '/'
  if (to === '/entrar') return pathname === '/entrar'
  if (to === '/morador/conta') {
    return pathname.startsWith('/morador') && !pathname.startsWith('/morador/favoritos')
  }
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function PublicLayout() {
  const { user } = useAuth()
  const [city, setCity] = useState('Uberaba')
  const [identity, setIdentity] = useState({
    site_description: '',
    state_code: 'MG',
  })
  const location = useLocation()
  const keyboard = useOnScreenKeyboard()
  const [year] = useState(() => new Date().getFullYear())
  useEffect(() => {
    void supabase
      .from('site_settings')
      .select('city_name,site_description,state_code')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.city_name) setCity(data.city_name)
        if (data) {
          setIdentity({
            site_description: data.site_description ?? '',
            state_code: data.state_code || 'MG',
          })
          if (stripAppBase(window.location.pathname) === '/') {
            applySeo({
              title: SITE_NAME,
              description:
                data.site_description ||
                'Encontre empresas e prestadores de confiança em Uberaba, MG.',
              url: window.location.origin + window.location.pathname,
            })
          }
        }
      })
  }, [])
  return (
    <div className={`mesh-shell public-shell flex min-h-svh flex-col${keyboard ? ' keyboard-open' : ''}`}>
      <MeshBackground />
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="public-header">
        <div className="site-container public-brandbar">
          <Link to="/" className="public-brandlink" aria-label="Uixi, página inicial">
            <BrandMark priority />
          </Link>
          <nav className="desktop-nav" aria-label="Navegação principal">
            {(user ? memberTabs : guestTabs).map((tab) => {
              const active = tabActive(stripAppBase(location.pathname), tab.to)
              return (
                <Link key={tab.to} to={tab.to} aria-current={active ? 'page' : undefined}>
                  <tab.icon aria-hidden="true" size={18} />
                  <span>{tab.label}</span>
                </Link>
              )
            })}
          </nav>
          <p className="loc-pill">
            <MapPin aria-hidden="true" size={16} />
            <span>
              {city}, {identity.state_code}
            </span>
          </p>
        </div>
      </header>
      <main id="conteudo" className="min-w-0 flex-1 pb-4">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="site-foot">
        <span>
          © {year} {SITE_NAME} · {city}, {identity.state_code}
        </span>
        {identity.site_description ? <span>{identity.site_description}</span> : null}
        <span className="site-foot-links">
          <Link to="/indicar">Indicar empresa</Link>
          <Link to="/entrar?tipo=empresa">Cadastrar negócio</Link>
        </span>
      </footer>
      <InstallPrompt />
      <nav
        className="mobile-bottom-nav"
        aria-label="Navegação principal"
        aria-hidden={keyboard || undefined}
        {...(keyboard ? { inert: true } : {})}
      >
        {(user ? memberTabs : guestTabs).map((tab) => {
          const active = tabActive(stripAppBase(location.pathname), tab.to)
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className="mobile-tab"
              aria-current={active ? 'page' : undefined}
            >
              <tab.icon aria-hidden="true" size={20} />
              <span>{tab.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
