import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthProvider'
import { NotificationBell } from '@/components/layout/ManagementTools'
import { supabase } from '@/lib/supabase'
import { PageContent, Notice } from '@/components/PageContent'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Spinner } from '@/components/ui/Spinner'
export function AccountPage() {
  const { user, profile, loading, refreshProfile, signOut, isAdmin, isBusiness } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [review, setReview] = useState(true)
  const [suggestion, setSuggestion] = useState(true)
  const [availability, setAvailability] = useState(true)
  const [weekly, setWeekly] = useState(false)
  const [city, setCity] = useState('')
  const [marketing, setMarketing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (profile) {
      setName(profile.full_name ?? '')
      setPhone(profile.phone ?? '')
      setReview(profile.notify_review_email)
      setSuggestion(profile.notify_suggestion_email)
      setMarketing(profile.notify_marketing_email)
      setAvailability(profile.notify_availability)
      setWeekly(profile.notify_weekly_summary)
      setCity(profile.city_name || 'Uberaba')
    }
  }, [profile])
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!user || !name.trim()) {
      setError('Informe seu nome.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: name.trim(),
          phone: phone.trim() || null,
          notify_review_email: review,
          notify_suggestion_email: suggestion,
          notify_marketing_email: marketing,
          notify_availability: availability,
          notify_weekly_summary: weekly,
          city_name: city.trim() || null,
        })
        .eq('id', user.id)
        .select('id')
        .single()
      if (error || !data) throw error
      await refreshProfile()
      setMessage('Seus dados foram atualizados.')
    } catch {
      setError('Não foi possível atualizar seus dados. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }
  async function requestDeletion() {
    if (!user) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ deletion_requested_at: new Date().toISOString() })
        .eq('id', user.id)
        .select('id')
        .single()
      if (error || !data) throw error
      await refreshProfile()
      setConfirmDelete(false)
      setMessage(
        'Pedido de exclusão registrado. Nossa equipe irá analisar a solicitação.',
      )
    } catch {
      setError('Não foi possível registrar seu pedido. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }
  if (loading) return <Spinner />
  return (
    <PageContent
      className="app-screen"
      title="Conta"
      description="Seus dados e como você recebe novidades."
    >
      {error && <Notice error>{error}</Notice>}
      {message && <Notice>{message}</Notice>}
      {!profile ? (
        <Notice error>
          Seu perfil não pôde ser carregado.{' '}
          <button
            className="underline"
            onClick={() => {
              void refreshProfile()
            }}
          >
            Tentar novamente
          </button>
        </Notice>
      ) : (
        <>
          <Card className="max-w-2xl p-6">
            <div className="mb-6 flex items-center gap-4">
              <span className="avatar !h-16 !w-16 text-xl">
                {name
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join('')}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold">{name}</h2>
                <p className="text-muted">{user?.email}</p>
              </div>
              <NotificationBell />
            </div>
            <div className="mb-6 flex flex-wrap gap-3">
              <Link className="btn-outline" to="/morador/avaliacoes">
                Minhas avaliações
              </Link>
              {isAdmin ? (
                <Link className="btn-outline" to="/admin">
                  Admin
                </Link>
              ) : null}
              {isBusiness ? (
                <Link className="btn-outline" to="/empresa-area/painel">
                  Área da empresa
                </Link>
              ) : (
                <Link className="btn-outline" to="/entrar?tipo=empresa">
                  Cadastrar negócio
                </Link>
              )}
            </div>
            <form onSubmit={save} className="space-y-5">
              <Field label="Nome completo *">
                <Input
                  aria-label="Nome completo"
                  required
                  autoComplete="name"
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Telefone">
                <Input
                  aria-label="Telefone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={25}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </Field>
              <Field
                label="E-mail"
                hint="O e-mail de acesso é somente leitura."
              >
                <Input
                  aria-label="E-mail"
                  type="email"
                  readOnly
                  value={user?.email ?? profile.email}
                  className="bg-canvas"
                />
              </Field>
              <Field label="Cidade">
                <Input
                  aria-label="Cidade"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  maxLength={100}
                />
              </Field>
              <fieldset className="space-y-3 border-t border-line pt-5">
                <legend className="font-bold">Notificações por e-mail</legend>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={review}
                    onChange={(e) => setReview(e.target.checked)}
                  />
                  Atualizações das minhas avaliações
                </label>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={suggestion}
                    onChange={(e) => setSuggestion(e.target.checked)}
                  />
                  Atualizações das minhas indicações
                </label>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={marketing}
                    onChange={(e) => setMarketing(e.target.checked)}
                  />
                  Novidades e dicas do Uixi
                </label>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={availability}
                    onChange={(e) => setAvailability(e.target.checked)}
                  />
                  Disponibilidade dos meus negócios favoritos
                </label>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={weekly}
                    onChange={(e) => setWeekly(e.target.checked)}
                  />
                  Resumo semanal da minha cidade
                </label>
              </fieldset>
              <Button type="submit" disabled={busy}>
                {busy ? 'Salvando…' : 'Salvar alterações'}
              </Button>
            </form>
          </Card>
          <Card className="max-w-2xl space-y-4 p-6">
            <h2 className="text-lg font-bold">Privacidade e acesso</h2>
            <p className="text-sm text-muted">
              Seu nome aparece nas avaliações. Seu e-mail e telefone de cadastro
              ficam privados.
            </p>
            <Button variant="outline" onClick={() => void signOut()}>
              Sair da conta
            </Button>
            <h3 className="font-bold">Exclusão da conta</h3>
            {profile.deletion_requested_at ? (
              <Notice>
                Solicitação registrada em{' '}
                {new Date(profile.deletion_requested_at).toLocaleDateString(
                  'pt-BR',
                )}
                . Nossa equipe irá analisar o pedido.
              </Notice>
            ) : (
              <>
                <p className="text-sm text-muted">
                  Você pode solicitar a exclusão da sua conta e dos dados
                  associados. Nossa equipe analisará o pedido.
                </p>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setError('')
                    setConfirmDelete(true)
                  }}
                >
                  Solicitar exclusão da conta
                </Button>
              </>
            )}
          </Card>
        </>
      )}
      {confirmDelete && (
        <Modal
          title="Solicitar exclusão da conta?"
          onClose={() => {
            if (!busy) setConfirmDelete(false)
          }}
        >
          <p className="text-muted">
            Ao confirmar, seu pedido será registrado para análise pela equipe do
            Uixi.
          </p>
          {error && (
            <div className="mt-4">
              <Notice error>{error}</Notice>
            </div>
          )}
          <div className="mt-5 flex gap-3">
            <Button variant="danger" disabled={busy} onClick={requestDeletion}>
              {busy ? 'Enviando…' : 'Confirmar solicitação'}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirmDelete(false)}
            >
              Cancelar
            </Button>
          </div>
        </Modal>
      )}
    </PageContent>
  )
}
