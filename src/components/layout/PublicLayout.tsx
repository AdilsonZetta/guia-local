import {
  ChevronDown,
  Heart,
  Home,
  MapPin,
  Menu,
  Plus,
  Search,
  Star,
  UserRound,
  X,
} from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { InstallPrompt } from '@/components/pwa/InstallPrompt'
import { useOnScreenKeyboard } from '@/hooks/useOnScreenKeyboard'
import { useAuth } from '@/context/AuthProvider'
import { supabase } from '@/lib/supabase'
import { NotificationBell } from './ManagementTools'
import { MeshBackground } from './MeshBackground'
import { applySeo } from '@/lib/seo'
import { SITE_NAME } from '@/lib/brand'
import { BrandMark } from '@/components/BrandMark'
import { RouteFallback } from '@/components/ui/Skeleton'
const links = [
  { to: '/busca', label: 'Explorar', icon: Search },
  { to: '/morador/favoritos', label: 'Favoritos', icon: Heart },
  { to: '/morador/avaliacoes', label: 'Minhas avaliações', icon: Star },
]
const mobileTabs = [
  { label: 'Início', icon: Home, to: '/', requiresAuth: false },
  { label: 'Buscar', icon: Search, to: '/busca', requiresAuth: false },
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
  const { user, profile, isAdmin, isBusiness, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [account, setAccount] = useState(false)
  const [city, setCity] = useState('Uberaba')
  const [identity, setIdentity] = useState({
    site_description: '',
    state_code: 'MG',
  })
  const location = useLocation()
  const keyboard = useOnScreenKeyboard()
  const [year] = useState(() => new Date().getFullYear())
  useEffect(() => {
    setOpen(false)
    setAccount(false)
  }, [location.pathname])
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
          applySeo({
            title: SITE_NAME,
            description:
              data.site_description ||
              'Encontre empresas e prestadores de confiança em Uberaba, MG.',
            url: window.location.origin + window.location.pathname,
          })
        }
      })
  }, [])
  const name =
    profile?.full_name || user?.user_metadata.full_name || 'Minha conta'
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n: string) => n[0])
    .join('')
  return (
    <div className={`mesh-shell public-shell flex min-h-svh flex-col${keyboard ? ' keyboard-open' : ''}`}>
      <MeshBackground />
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="public-header">
        <div className="site-container flex h-14 items-center gap-3 sm:h-16 sm:gap-6">
          <Link to="/" className="flex h-full shrink-0 items-center">
            <BrandMark priority />
          </Link>
          <span className="app-city">{city}</span>
          <span className="city-pill hidden sm:inline-flex">
            <MapPin size={17} className="text-brand" />
            {city}, {identity.state_code}
            <ChevronDown size={16} className="ml-4" />
          </span>
          <nav className="ml-auto hidden items-center gap-7 text-sm text-muted lg:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className="flex items-center gap-2 hover:text-brand"
              >
                <l.icon size={21} />
                {l.label}
              </NavLink>
            ))}
          </nav>
          <Link
            to="/entrar?tipo=empresa"
            className="header-signup btn-outline ml-auto hidden shrink-0 text-sm md:inline-flex lg:ml-1"
          >
            <Plus size={19} />
            Cadastrar negócio
          </Link>
          {user && <NotificationBell/>}
          <div className="relative hidden md:block">
            {user ? (
              <>
                <button
                  onClick={() => setAccount(!account)}
                  aria-expanded={account}
                  className="flex items-center gap-2 text-sm"
                >
                  <span className="avatar">{initials}</span>
                  {name.split(' ')[0]}
                  <ChevronDown size={16} />
                </button>
                {account && (
                  <div className="absolute right-0 top-12 z-50 grid w-52 gap-3 rounded-xl border border-line bg-white p-4 shadow-lg">
                    <Link to="/morador/conta">Minha conta</Link>
                    {isBusiness && (
                      <Link to="/empresa-area/painel">Área da empresa</Link>
                    )}
                    {isAdmin && <Link to="/admin">Admin</Link>}
                    <button
                      className="text-left text-brand"
                      onClick={() => void signOut()}
                    >
                      Sair
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link className="btn-primary text-sm" to="/entrar">
                <UserRound size={18} />
                Entrar
              </Link>
            )}
          </div>
          <button
            className="inline-flex h-11 w-11 items-center justify-center md:hidden"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        {open && (
          <nav className="grid gap-4 border-t border-line bg-white p-5 md:hidden">
            {links.map((l) => (
              <Link key={l.to} to={l.to}>
                {l.label}
              </Link>
            ))}
            <Link to="/entrar?tipo=empresa">Cadastrar negócio</Link>
            <Link to="/morador/conta">Minha conta</Link>
            {isBusiness && (
              <Link to="/empresa-area/painel">Área da empresa</Link>
            )}
            {isAdmin && <Link to="/admin">Admin</Link>}
            {user ? (
              <button className="text-left" onClick={() => void signOut()}>
                Sair
              </button>
            ) : (
              <Link to="/entrar">Entrar</Link>
            )}
          </nav>
        )}
      </header>
      <main id="conteudo" className="min-w-0 flex-1 pb-4 md:pb-0">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="site-container flex flex-wrap justify-between gap-3 py-5 text-xs text-muted">
        <span>
          © {year} {SITE_NAME} · {city}, {identity.state_code}
        </span>
        {identity.site_description && <span>{identity.site_description}</span>}
        <Link to="/indicar">Ajude a conectar sua cidade · Indicar empresa</Link>
      </footer>
      <InstallPrompt />
      <nav
        className="mobile-bottom-nav grid md:hidden"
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
              <tab.icon aria-hidden="true" size={22} />
              <span>{tab.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
