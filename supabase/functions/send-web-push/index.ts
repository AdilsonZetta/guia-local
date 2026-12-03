// Delivers one public.notifications row to that user's Web Push subscriptions.
//
// Deploy later, do not run this from CI:
//   supabase functions deploy send-web-push --project-ref fraudueurdkqjzcqagkv
//
// Secrets, set in the dashboard or CLI, never committed:
//   PUSH_WEBHOOK_SECRET   same random value stored in Vault as push_webhook_secret
//   VAPID_KEYS            JSON from exportVapidKeys() — contains the private JWK
//   VAPID_SUBJECT         mailto: address for the push service
//
// The site build also needs the public application server key:
//   VITE_VAPID_PUBLIC_KEY  URL-safe base64 from exportApplicationServerKey()
//
// Generate the pair locally with jsr:@negrel/webpush (extractable keys),
// then keep the private JWK only in the function secret.

import { createClient } from 'npm:@supabase/supabase-js@2.119.0'
import * as webpush from 'jsr:@negrel/webpush@0.5.0'

const FUNCTION_URL_ORIGIN = 'https://fraudueurdkqjzcqagkv.supabase.co'
const APP_BASE = '/guia-local'

type NotificationRecord = {
  id?: string
  user_id?: string
  title?: string
  body?: string | null
  link?: string | null
}

type WebhookPayload = {
  type?: string
  table?: string
  record?: NotificationRecord
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return json({ error: 'method' }, 405)
  }

  const expected = Deno.env.get('PUSH_WEBHOOK_SECRET') ?? ''
  const provided = bearer(request)
  if (!expected || !(await sameSecret(provided, expected))) {
    return json({ error: 'unauthorized' }, 401)
  }

  let payload: WebhookPayload
  try {
    payload = await request.json()
  } catch {
    return json({ error: 'invalid json' }, 400)
  }

  if (payload.type !== 'INSERT' || payload.table !== 'notifications' || !payload.record) {
    return json({ error: 'ignored' }, 200)
  }

  const record = payload.record
  const userId = record.user_id ?? ''
  if (!UUID.test(userId)) return json({ error: 'invalid user' }, 400)

  const vapidRaw = Deno.env.get('VAPID_KEYS')
  const subject = Deno.env.get('VAPID_SUBJECT')
  if (!vapidRaw || !subject) return json({ error: 'push not configured' }, 503)

  const serviceKey = serviceRoleKey()
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? FUNCTION_URL_ORIGIN
  if (!serviceKey) return json({ error: 'push not configured' }, 503)

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth_key')
    .eq('user_id', userId)
    .limit(20)

  if (error) return json({ error: 'subscriptions' }, 500)
  const rows = data ?? []
  if (!rows.length) return json({ sent: 0, removed: 0 }, 200)

  let server: Awaited<ReturnType<typeof webpush.ApplicationServer.new>>
  try {
    const vapidKeys = await webpush.importVapidKeys(JSON.parse(vapidRaw))
    server = await webpush.ApplicationServer.new({
      contactInformation: subject,
      vapidKeys,
    })
  } catch {
    return json({ error: 'vapid' }, 503)
  }

  const message = JSON.stringify({
    title: text(record.title, 'Uixi'),
    body: text(record.body, ''),
    link: appLink(record.link),
  })

  let sent = 0
  let removed = 0
  await Promise.all(
    rows.map(async (row) => {
      try {
        const subscriber = server.subscribe({
          endpoint: row.endpoint,
          keys: { p256dh: row.p256dh, auth: row.auth_key },
        })
        await subscriber.pushTextMessage(message, { ttl: 12 * 60 * 60 })
        sent += 1
      } catch (pushError) {
        if (pushError instanceof webpush.PushMessageError && pushError.isGone()) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', row.endpoint)
          removed += 1
        }
      }
    }),
  )

  return json({ sent, removed }, 200)
})

function bearer(request: Request) {
  const header = request.headers.get('Authorization') ?? ''
  const match = header.match(/^Bearer\s+(\S+)$/i)
  return match?.[1] ?? ''
}

async function sameSecret(provided: string, expected: string) {
  const encoder = new TextEncoder()
  const [left, right] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ])
  const a = new Uint8Array(left)
  const b = new Uint8Array(right)
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i]
  return diff === 0
}

function serviceRoleKey() {
  const direct = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (direct) return direct
  const bundled = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (!bundled) return ''
  try {
    const parsed = JSON.parse(bundled) as { default?: string }
    return parsed.default ?? ''
  } catch {
    return ''
  }
}

function text(value: string | null | undefined, fallback: string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed.slice(0, 180) : fallback
}

function appLink(link: string | null | undefined) {
  if (!link || !link.startsWith('/') || link.startsWith('//') || link.includes('\\')) {
    return `${APP_BASE}/`
  }
  if (link === APP_BASE || link.startsWith(`${APP_BASE}/`)) return link
  return `${APP_BASE}${link}`
}

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
