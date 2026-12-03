import { supabase } from '@/lib/supabase'

const PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY ?? ''

export type PushAvailability =
  | 'unsupported'
  | 'ios-install'
  | 'unconfigured'
  | 'denied'
  | 'enabled'
  | 'idle'

export function installedOnHomeScreen() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function isIos() {
  const ua = navigator.userAgent
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export function urlBase64ToUint8Array(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4 === 0 ? padded : padded + '='.repeat(4 - (padded.length % 4))
  const raw = atob(pad)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function pushCapable() {
  return (
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    window.isSecureContext
  )
}

/** Reads the current permission. Does not call requestPermission. */
export async function readPushAvailability(): Promise<PushAvailability> {
  if (isIos() && !installedOnHomeScreen()) return 'ios-install'
  if (!PUBLIC_KEY) return 'unconfigured'
  if (!pushCapable()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  if (Notification.permission !== 'granted') return 'idle'
  const registration = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)
  const subscription = await registration?.pushManager.getSubscription()
  return subscription ? 'enabled' : 'idle'
}

export async function enablePushAlerts() {
  if (isIos() && !installedOnHomeScreen()) return 'ios-install' as const
  if (!PUBLIC_KEY || !pushCapable()) return 'unconfigured' as const

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? ('denied' as const) : ('idle' as const)

  const worker = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)
  if (!worker) throw new Error('no worker')
  const registration = await navigator.serviceWorker.ready
  const current = await registration.pushManager.getSubscription()
  const subscription =
    current ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(PUBLIC_KEY),
    }))
  const json = subscription.toJSON()
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!p256dh || !auth) throw new Error('incomplete subscription')

  const { error } = await supabase.rpc('register_push_subscription', {
    p_endpoint: subscription.endpoint,
    p_p256dh: p256dh,
    p_auth_key: auth,
    p_user_agent: navigator.userAgent.slice(0, 300),
  })
  if (error) throw error
  return 'enabled' as const
}

export async function disablePushAlerts() {
  if (!('serviceWorker' in navigator)) return
  const registration = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)
  const subscription = await registration?.pushManager.getSubscription()
  if (!subscription) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
  await subscription.unsubscribe()
}

/** Drops this browser's row while the session is still valid. */
export async function releasePushSubscription() {
  try {
    await disablePushAlerts()
  } catch {
    /* Sign-out still proceeds. A dead endpoint is removed on the next send. */
  }
}
