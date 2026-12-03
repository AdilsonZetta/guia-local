import { useEffect, useRef, useState, type ReactNode } from 'react'
import { appBaseHref } from '@/lib/app-base'

const ACCEPTED_KEY = 'uixi-update-accepted'
const RELOAD_KEY = 'uixi-sw-reload'

let listening = false
let booted = false
let notifyWaiting: (worker: ServiceWorker) => void = () => {}

function workerScope() {
  return new URL(
    appBaseHref(window.location.hostname, window.location.pathname),
    window.location.origin,
  ).href
}

function acceptUpdate(worker: ServiceWorker | null) {
  if (!worker) return
  try {
    sessionStorage.setItem(ACCEPTED_KEY, '1')
  } catch {
    /* session storage unavailable */
  }
  worker.postMessage({ type: 'SKIP_WAITING' })
}

function watchRegistration(registration: ServiceWorkerRegistration) {
  const report = (worker: ServiceWorker | null) => {
    if (!worker || !navigator.serviceWorker.controller) return
    notifyWaiting(worker)
  }

  report(registration.waiting)

  const onFound = () => {
    const installing = registration.installing
    if (!installing) return
    const onState = () => {
      if (installing.state === 'installed') report(installing)
    }
    installing.addEventListener('statechange', onState)
  }
  registration.addEventListener('updatefound', onFound)
}

function bootServiceWorker() {
  if (booted || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
  booted = true

  if (!listening) {
    listening = true
    let reloading = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return
      try {
        if (sessionStorage.getItem(ACCEPTED_KEY) !== '1') return
        if (sessionStorage.getItem(RELOAD_KEY) === '1') return
        sessionStorage.setItem(RELOAD_KEY, '1')
      } catch {
        return
      }
      reloading = true
      window.location.reload()
    })
  }

  const register = () => {
    const scope = workerScope()
    void navigator.serviceWorker
      .register(new URL('sw.js', scope).href, { scope, updateViaCache: 'none' })
      .then((registration) => {
        watchRegistration(registration)
        void registration.update()
      })
      .catch(() => {
        /* registration can fail on unsupported origins; the site still works */
      })
  }

  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    void navigator.serviceWorker.getRegistration(workerScope()).then((registration) => {
      void registration?.update()
    })
  })

  try {
    if (sessionStorage.getItem(RELOAD_KEY) === '1') {
      window.setTimeout(() => {
        sessionStorage.removeItem(RELOAD_KEY)
        sessionStorage.removeItem(ACCEPTED_KEY)
      }, 4000)
    }
  } catch {
    /* ignore */
  }
}

export function PwaRoot({ children }: { children: ReactNode }) {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null)
  const [previewUpdate] = useState(
    () => new URLSearchParams(window.location.search).get('pwa-preview') === 'update',
  )
  const workerRef = useRef<ServiceWorker | null>(null)

  useEffect(() => {
    notifyWaiting = (worker) => {
      workerRef.current = worker
      setWaiting(worker)
    }
    bootServiceWorker()
  }, [])

  const visible = previewUpdate || waiting !== null

  return (
    <>
      {children}
      {visible ? (
        <div className="pwa-update" role="status">
          <p>
            Nova versão do <span translate="no">Uixi</span> disponível
          </p>
          <button
            type="button"
            className="pwa-btn pwa-btn-primary"
            onClick={() => acceptUpdate(workerRef.current)}
          >
            Atualizar
          </button>
        </div>
      ) : null}
    </>
  )
}
