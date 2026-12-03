import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthProvider'
import { Button } from '@/components/ui/Button'
import {
  disablePushAlerts,
  enablePushAlerts,
  readPushAvailability,
  type PushAvailability,
} from '@/lib/web-push'

const COPY: Record<Exclude<PushAvailability, 'idle' | 'enabled'>, string> = {
  unsupported: 'Este navegador não recebe avisos com o app fechado.',
  'ios-install':
    'No iPhone, instale o Uixi na Tela de Início para receber avisos. Isso funciona a partir do iOS 16.4.',
  unconfigured: 'Avisos no celular ainda não estão configurados.',
  denied: 'O navegador bloqueou os avisos. Ative as notificações nas configurações do aparelho.',
}

export function PushAlerts({
  compact = false,
  title = 'h2',
}: {
  compact?: boolean
  title?: 'h2' | 'h3'
}) {
  const { user } = useAuth()
  const [availability, setAvailability] = useState<PushAvailability | 'loading'>('loading')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!user) return
    let cancel = false
    void readPushAvailability().then((next) => {
      if (!cancel) setAvailability(next)
    })
    return () => {
      cancel = true
    }
  }, [user])

  if (!user) return null

  const canEnable = availability === 'idle'
  const canDisable = availability === 'enabled'
  const explanation =
    availability === 'enabled'
      ? 'Avisos neste aparelho estão ativos.'
      : availability === 'idle' || availability === 'loading'
        ? 'Receba um aviso quando chegar uma notificação, mesmo com o Uixi fechado.'
        : COPY[availability]

  async function onEnable() {
    setBusy(true)
    setNotice('')
    try {
      const next = await enablePushAlerts()
      setAvailability(next)
    } catch {
      setNotice('Não foi possível ativar os avisos neste aparelho.')
    } finally {
      setBusy(false)
    }
  }

  async function onDisable() {
    setBusy(true)
    setNotice('')
    try {
      await disablePushAlerts()
      setAvailability('idle')
      setNotice('Avisos neste aparelho foram desativados.')
    } catch {
      setNotice('Não foi possível desativar os avisos neste aparelho.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={compact ? 'border-b border-line px-4 py-3' : 'space-y-3'}>
      {!compact && title === 'h2' && <h2 className="text-lg font-bold">Avisos neste aparelho</h2>}
      {!compact && title === 'h3' && <h3 className="text-base font-bold">Avisos neste aparelho</h3>}
      <p className="text-sm text-muted">{explanation}</p>
      {notice ? (
        <p className="text-sm" role="status">
          {notice}
        </p>
      ) : null}
      {canEnable && (
        <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={() => void onEnable()}>
          {busy ? 'Ativando…' : 'Ativar avisos neste aparelho'}
        </Button>
      )}
      {canDisable && (
        <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={() => void onDisable()}>
          {busy ? 'Desativando…' : 'Desativar avisos neste aparelho'}
        </Button>
      )}
    </div>
  )
}
