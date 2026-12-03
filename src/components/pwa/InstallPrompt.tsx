import { useEffect, useId, useRef, useState } from 'react'
import { appBaseHref } from '@/lib/app-base'

const DISMISS_KEY = 'uixi-install-dismiss:v1'
const VISITS_KEY = 'uixi-visits:v1'
const SESSION_KEY = 'uixi-visit-counted:v1'
const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Surface = 'standalone' | 'ios-safari' | 'in-app' | 'browser'

function storageGet(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode or quota */
  }
}

function dismissedUntilLater() {
  const until = Number(storageGet(DISMISS_KEY) || '0')
  return Number.isFinite(until) && until > Date.now()
}

function countVisit() {
  try {
    const current = Number(storageGet(VISITS_KEY) || '0')
    const safe = Number.isFinite(current) && current > 0 ? current : 0
    if (sessionStorage.getItem(SESSION_KEY) === '1') return safe || 1
    sessionStorage.setItem(SESSION_KEY, '1')
    const next = safe + 1
    storageSet(VISITS_KEY, String(next))
    return next
  } catch {
    return 1
  }
}

function detectSurface(): Surface {
  const ua = navigator.userAgent
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (standalone) return 'standalone'

  const inApp =
    /FBAN|FBAV|Instagram|Line\/|TikTok|Musical_ly|Snapchat|Twitter|WhatsApp|MicroMessenger|GSA\/|LinkedInApp|Pinterest/i.test(
      ua,
    )
  if (inApp) return 'in-app'

  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const iosSafari =
    ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua)
  if (iosSafari) return 'ios-safari'
  return 'browser'
}

function previewMode() {
  return new URLSearchParams(window.location.search).get('pwa-preview')
}

export function InstallPrompt() {
  const titleId = useId()
  const cardRef = useRef<HTMLDivElement>(null)
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  const [surface] = useState(detectSurface)
  const [preview] = useState(previewMode)
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(surface === 'standalone')
  const [engaged, setEngaged] = useState(() => {
    if (preview === 'install' || preview === 'ios' || preview === 'inapp') return true
    return countVisit() >= 2
  })
  const [dismissed, setDismissed] = useState(() => {
    if (preview === 'install' || preview === 'ios' || preview === 'inapp') return false
    return dismissedUntilLater()
  })

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const sync = () => setMobile(mq.matches)
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  useEffect(() => {
    if (engaged || dismissed) return
    const timer = window.setTimeout(() => setEngaged(true), 30_000)
    return () => window.clearTimeout(timer)
  }, [engaged, dismissed])

  const mode: 'android' | 'ios' | 'in-app' | null = (() => {
    if (!mobile || installed || dismissed) return null
    if (preview === 'install') return 'android'
    if (preview === 'ios') return 'ios'
    if (preview === 'inapp') return 'in-app'
    if (!engaged) return null
    if (deferred) return 'android'
    if (surface === 'ios-safari') return 'ios'
    if (surface === 'in-app') return 'in-app'
    return null
  })()

  useEffect(() => {
    const node = cardRef.current
    if (!node || !mode) {
      document.documentElement.style.setProperty('--pwa-install-offset', '0px')
      return
    }
    const sync = () => {
      const height = node.getBoundingClientRect().height
      document.documentElement.style.setProperty('--pwa-install-offset', `${Math.ceil(height + 8)}px`)
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(node)
    return () => {
      observer.disconnect()
      document.documentElement.style.setProperty('--pwa-install-offset', '0px')
    }
  }, [mode])

  if (!mode) return null

  function postpone() {
    storageSet(DISMISS_KEY, String(Date.now() + TWO_WEEKS))
    setDismissed(true)
  }

  async function install() {
    if (!deferred) return
    try {
      await deferred.prompt()
      const choice = await deferred.userChoice
      setDeferred(null)
      if (choice.outcome === 'accepted') setInstalled(true)
      else setDismissed(true)
    } catch {
      setDeferred(null)
    }
  }

  const body =
    mode === 'ios'
      ? 'No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.'
      : mode === 'in-app'
        ? 'Abra esta página no Safari ou no Chrome para instalar o Uixi.'
        : 'Abra o guia direto da tela inicial.'

  return (
    <div
      ref={cardRef}
      className="pwa-install"
      role="region"
      aria-labelledby={titleId}
    >
      <p className="pwa-install-title" id={titleId} role="status">
        <img
          src={`${appBaseHref(window.location.hostname, window.location.pathname)}favicon.svg`}
          alt=""
          width={28}
          height={28}
        />
        Instalar o <span translate="no">Uixi</span>
      </p>
      <p className="pwa-install-copy">{body}</p>
      <div className="pwa-install-actions">
        {mode === 'android' ? (
          <button type="button" className="pwa-btn pwa-btn-primary" onClick={() => void install()}>
            Instalar
          </button>
        ) : null}
        <button type="button" className="pwa-btn pwa-btn-quiet" onClick={postpone}>
          Agora não
        </button>
      </div>
    </div>
  )
}
