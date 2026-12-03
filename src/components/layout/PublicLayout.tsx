import { Heart, Home, Newspaper, Search, Star, UserRound } from 'lucide-react'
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

const mobileTabs = [
  { label: 'Início', icon: Home, to: '/', requiresAuth: false },
  { label: 'Buscar', icon: Search, to: '/busca', requiresAuth: false },
  { label: 'Notícia', icon: Newspaper, to: '/noticia', requiresAuth: false },
  { label: 'Favoritos', icon: Heart, to: '/morador/favoritos', requiresAuth: true },
  { label: 'Avaliações', icon: Star, to: '/morador/avaliacoes', requiresAuth: true },
  { label: 'Conta', icon: UserRound, to: '/morador/conta', requiresAuth: true },
]

function tabHref(to: string, requiresAuth: boolean | undefined, loggedIn: boolean) {
  if (!requiresAuth || loggedIn) return to
  return `/entrar?next=${encodeURIComponent(to)}`
}

function tabActive(pathname: string, search: string, to: string) {
  if (to === '/') return pathname === '/'
  if (pathname === to || pathname.startsWith(`${to}/`)) return true
  if (pathname !== '/entrar') return false
  return new URLSearchParams(search).get('next') === to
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
        </div>
      </header>
      <main id="conteudo" className="min-w-0 flex-1 pb-4">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="site-container flex flex-wrap justify-between gap-3 py-5 text-xs text-muted">
        <span>
          © {year} {SITE_NAME} · {city}, {identity.state_code}
        </span>
        {identity.site_description ? <span>{identity.site_description}</span> : null}
        <span className="flex flex-wrap gap-x-4 gap-y-2">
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
        {mobileTabs.map((tab) => {
          const active = tabActive(location.pathname, location.search, tab.to)
          return (
            <Link
              key={tab.to}
              to={tabHref(tab.to, tab.requiresAuth, Boolean(user))}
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
