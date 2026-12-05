import { useEffect } from 'react'
import { Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, Home, Newspaper, UserRound } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { useAuth } from '@/context/AuthProvider'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { FixmateEvent, FixmateEvents } from './FixmateEvents'
import { FixmateHome } from './FixmateHome'
import { FixmateArticle, FixmateNews } from './FixmateNews'
import { FixmateProfile } from './FixmateProfile'
import { PlazaArt } from './PlazaArt'
import './fixmate.css'

const TABS = [
  { to: '/preview/fixmate/inicio', label: 'Início', icon: Home, end: true },
  { to: '/preview/fixmate/eventos', label: 'Eventos', icon: CalendarDays, end: false },
  { to: '/preview/fixmate/noticias', label: 'Notícias', icon: Newspaper, end: false },
] as const

export function FixmateApp() {
  useEffect(() => {
    const id = 'fx-font'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href =
      'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap'
    document.head.appendChild(link)
  }, [])

  return (
    <Routes>
      <Route element={<FixmateShell />}>
        <Route path="/" element={<FixmateSplash />} />
        <Route path="comecar" element={<FixmateOnboarding />} />
        <Route path="inicio" element={<FixmateHome />} />
        <Route path="empresa/:slug" element={<FixmateProfile />} />
        <Route path="eventos" element={<FixmateEvents />} />
        <Route path="eventos/:slug" element={<FixmateEvent />} />
        <Route path="noticias" element={<FixmateNews />} />
        <Route path="noticias/:slug" element={<FixmateArticle />} />
      </Route>
    </Routes>
  )
}

function FixmateShell() {
  const { pathname } = useLocation()
  const bare =
    pathname === '/preview/fixmate' ||
    pathname.endsWith('/comecar') ||
    pathname.includes('/empresa/')
  return (
    <div className="fx">
      <div className="fx-stage">
        <div className="fx-scroll">
          <Outlet />
        </div>
        {bare ? null : <FixmateTabs />}
      </div>
    </div>
  )
}

function FixmateTabs() {
  const { user } = useAuth()
  const account = user ? '/morador/conta' : '/entrar?next=%2Fpreview%2Ffixmate%2Finicio'
  return (
    <nav className="fx-tabs" aria-label="Prévia FixMate">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className="fx-tab"
        >
          <tab.icon aria-hidden="true" size={20} />
          {tab.label}
        </NavLink>
      ))}
      <Link to={account} className="fx-tab">
        <UserRound aria-hidden="true" size={20} />
        Conta
      </Link>
    </nav>
  )
}

function FixmateSplash() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  useEffect(() => {
    const timer = window.setTimeout(
      () => navigate('/preview/fixmate/comecar', { replace: true }),
      reduced ? 900 : 3200,
    )
    return () => window.clearTimeout(timer)
  }, [navigate, reduced])
  return (
    <div className="fx-screen-bare fx-splash">
      <div className="fx-splash-mark">
        <BrandMark priority />
      </div>
      <p>Uberaba</p>
      <button type="button" className="fx-text-btn" onClick={() => navigate('/preview/fixmate/comecar', { replace: true })}>
        Continuar
      </button>
    </div>
  )
}

function FixmateOnboarding() {
  return (
    <div className="fx-screen-bare fx-onboard">
      <PlazaArt />
      <div>
        <h1>Negócios de confiança, perto de você.</h1>
        <p className="fx-lead">
          Encontre empresas de Uberaba e fale com elas direto, pelo telefone, WhatsApp ou mapa.
        </p>
      </div>
      <Link to="/preview/fixmate/inicio" className="fx-btn fx-btn-primary fx-btn-block">
        Começar
      </Link>
      <p className="fx-trust">Consulta livre. Sem reserva e sem pagamento por aqui.</p>
    </div>
  )
}
