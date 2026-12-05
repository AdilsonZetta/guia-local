import { Photo } from '@/components/Photo'
import { CallPill, WhatsAppPill } from '@/components/business/ContactPills'
import { Heart, MapPin } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { logWhatsAppClick } from '@/lib/analytics'
import type { PublicBusiness } from '@/lib/public-data'
import { stripAppBase } from '@/lib/app-base'
import { businessLocation, businessTelHref, businessWhatsappHref, cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthProvider'
import { supabase } from '@/lib/supabase'
import { categoryMark } from '@/lib/category-marks'
import { BrandTile, Rating, ReceivingChip, ratingView } from './BusinessIdentity'

type CardBusiness = Omit<
  PublicBusiness,
  'categories' | 'neighborhoods' | 'business_stats'
> & {
  categories?: { name: string; slug?: string | null; icon?: string | null } | null
  neighborhoods?: { name: string } | null
  business_stats?: { avg_rating?: number | null; review_count?: number | null } | null
}

function FavoriteButton({
  saved,
  busy,
  className,
  onToggle,
}: {
  saved: boolean
  busy: boolean
  className?: string
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-label={saved ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
      aria-pressed={saved}
      disabled={busy}
      onClick={onToggle}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink shadow-sm',
        className,
      )}
    >
      <Heart aria-hidden="true" size={18} className={saved ? 'fill-brand text-brand' : ''} />
    </button>
  )
}

export function BusinessCard({
  business,
  source = 'search',
  wide = false,
  city = 'Uberaba',
  presentation = 'directory',
}: {
  business: CardBusiness
  source?: string
  city?: string
  wide?: boolean
  presentation?: 'directory' | 'rail' | 'tile' | 'row'
}) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const favorites = useQuery({
    queryKey: ['favorite-ids', user?.id],
    enabled: Boolean(user),
    staleTime: 60_000,
    queryFn: async () => {
      const ids: string[] = []
      for (let offset = 0; offset < 5000; offset += 200) {
        const { data, error: favoriteError } = await supabase
          .from('favorites')
          .select('business_id')
          .eq('user_id', user!.id)
          .order('business_id')
          .range(offset, offset + 199)
        if (favoriteError) throw favoriteError
        ids.push(...data.map((row) => row.business_id))
        if (data.length < 200) break
      }
      return ids
    },
  })
  const saved = favorites.data?.includes(business.id) ?? false
  const viewed = ratingView(business)
  const wa = businessWhatsappHref(business)
  const tel = businessTelHref(business)
  const href = `/empresa/${business.slug}?src=${encodeURIComponent(source)}`
  const place = businessLocation(business, city)
  async function toggle() {
    if (!user) {
      navigate('/entrar', {
        state: {
          from:
            stripAppBase(window.location.pathname) + window.location.search,
        },
      })
      return
    }
    if (profile?.status === 'suspended') {
      setError('Conta suspensa. Entre em contato com a equipe do Uixi.')
      return
    }
    setBusy(true)
    setError('')
    const result = saved
      ? await supabase
          .from('favorites')
          .delete()
          .eq('business_id', business.id)
          .eq('user_id', user.id)
      : await supabase
          .from('favorites')
          .insert({ business_id: business.id, user_id: user.id })
    if (result.error) setError('Não foi possível atualizar o favorito.')
    else {
      queryClient.setQueryData<string[]>(['favorite-ids', user.id], (current = []) =>
        saved ? current.filter((id) => id !== business.id) : [...current, business.id],
      )
      void queryClient.invalidateQueries({ queryKey: ['favorites', user.id] })
    }
    setBusy(false)
  }
  const favoriteBusy = busy || favorites.isLoading
  function trackWhatsApp() {
    void logWhatsAppClick({
      businessId: business.id,
      source: new URLSearchParams(window.location.search).get('src') || source,
      userId: user?.id,
    })
  }
  if (presentation === 'row') {
    const mark = categoryMark(
      business.categories?.slug,
      business.categories?.name || 'Negócio',
      business.categories?.icon,
    )
    const score =
      viewed.rating && viewed.rating > 0
        ? viewed.rating.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
        : ''
    return (
      <article className="search-result">
        <Link to={href} className="search-result-main">
          {business.cover_url || business.logo_url ? (
            <img src={business.cover_url || business.logo_url || ''} alt="" />
          ) : (
            <span className="search-placeholder" aria-hidden="true">
              <mark.Icon size={22} strokeWidth={1.75} />
            </span>
          )}
          <span className="city-row-copy">
            <strong>{business.name}</strong>
            <span>{business.categories?.name || 'Negócio'}</span>
            <span className="search-meta">
              {score ? <span className="search-score">{score}</span> : <span className="search-none">Sem nota</span>}
              {business.neighborhoods?.name ? <span>{business.neighborhoods.name}</span> : null}
            </span>
          </span>
        </Link>
        <FavoriteButton
          saved={saved}
          busy={favoriteBusy}
          onToggle={() => void toggle()}
          className="search-save"
        />
        {error ? (
          <p role="alert" className="search-error">
            {error}
          </p>
        ) : null}
      </article>
    )
  }
  if (presentation !== 'directory') {
    const media = (
      <Link to={href} className={`spot-photo${business.cover_url ? '' : ' spot-photo-empty'}`}>
        {business.cover_url ? (
          <Photo
            src={business.cover_url}
            alt=""
            width={presentation === 'rail' ? 640 : 320}
            height={presentation === 'rail' ? 640 : 180}
            loading="lazy"
            decoding="async"
            className="spot-fill"
          />
        ) : (
          <span className="spot-fallback">
            {business.logo_url ? (
              <img src={business.logo_url} alt="" width={40} height={40} className="spot-logo" />
            ) : (
              <BrandTile business={business} className="spot-mark" />
            )}
          </span>
        )}
      </Link>
    )
    const copy = (
      <div className="spot-copy">
        <Link to={href} className="spot-name">
          {business.name}
        </Link>
        <p className="spot-meta">{business.categories?.name || place}</p>
        <Rating
          className="spot-rating"
          rating={viewed.rating}
          count={viewed.count}
          source={viewed.source}
          compact
        />
        {presentation === 'tile' && wa ? (
          <div className="spot-actions">
            <WhatsAppPill href={wa} label="WhatsApp" className="text-sm" onClick={trackWhatsApp} />
          </div>
        ) : presentation === 'tile' && tel ? (
          <div className="spot-actions">
            <CallPill href={tel} className="text-sm" />
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
    )
    if (presentation === 'tile') {
      return (
        <article className={`spot-card spot-card-tile${business.cover_url ? ' spot-card-photo' : ''}`}>
          {media}
          {copy}
          <FavoriteButton
            saved={saved}
            busy={favoriteBusy}
            onToggle={() => void toggle()}
            className="spot-save"
          />
        </article>
      )
    }
    return (
      <article className="spot-card spot-card-rail">
        <div className="relative">
          {media}
          <FavoriteButton
            saved={saved}
            busy={favoriteBusy}
            onToggle={() => void toggle()}
            className="spot-save"
          />
        </div>
        {copy}
      </article>
    )
  }
  return (
    <article className={`business-card ${wide ? 'business-card-wide' : ''} ${business.cover_url ? 'business-card-photo' : 'business-card-plain'}`}>
      <MobileCard
        business={business}
        href={href}
        place={place}
        viewed={viewed}
        wa={wa}
        tel={tel}
        saved={saved}
        favoriteBusy={favoriteBusy}
        onToggle={() => void toggle()}
        onWhatsApp={trackWhatsApp}
        error={error}
      />
      <div className="desktop-card-layout">
        <div className="relative business-cover">
          <Link to={href} className="block h-full">
            {business.cover_url ? (
              <Photo
                src={business.cover_url}
                alt={business.name}
                width={640}
                height={360}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-brand-soft text-brand">
                <BrandTile business={business} />
              </div>
            )}
          </Link>
          <FavoriteButton
            saved={saved}
            busy={favoriteBusy}
            onToggle={() => void toggle()}
            className="absolute right-3 top-3"
          />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start gap-4">
            <BrandTile business={business} className="card-brand" />
            <div className="min-w-0">
              <Link to={href} className="text-lg font-extrabold leading-tight">
                {business.name}
              </Link>
              <p className="mb-1 text-sm text-muted">{business.categories?.name}</p>
              <Rating rating={viewed.rating} count={viewed.count} source={viewed.source} />
            </div>
          </div>
          <p className="mb-2 mt-3 flex items-center gap-2 text-sm text-muted">
            <MapPin aria-hidden="true" size={17} />
            {source === 'home' ? `Atende em ${city}` : place}
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              <ReceivingChip business={business} />
              {business.home_service && source === 'home' && (
                <span className="status-chip receiving">Em domicílio</span>
              )}
            </div>
            <div className="flex gap-2">
              <Link to={href} className="btn-outline h-10 px-5 text-sm">
                Ver perfil
              </Link>
              {source !== 'home' && wa ? (
                <WhatsAppPill href={wa} label="Contato" className="text-sm" onClick={trackWhatsApp} />
              ) : source !== 'home' && tel ? (
                <CallPill href={tel} className="text-sm" />
              ) : null}
            </div>
          </div>
          {error ? (
            <p role="alert" className="mt-2 text-sm text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  )
}

function MobileCard({
  business,
  href,
  place,
  viewed,
  wa,
  tel,
  saved,
  favoriteBusy,
  onToggle,
  onWhatsApp,
  error,
}: {
  business: CardBusiness
  href: string
  place: string
  viewed: ReturnType<typeof ratingView>
  wa: string | null
  tel: string | null
  saved: boolean
  favoriteBusy: boolean
  onToggle: () => void
  onWhatsApp: () => void
  error: string
}) {
  return (
    <div className="mobile-card">
      {business.cover_url ? (
        <div className="relative">
          <Link to={href} className="relative block aspect-video overflow-hidden">
            <Photo
              src={business.cover_url}
              alt=""
              width={640}
              height={360}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </Link>
          <FavoriteButton
            saved={saved}
            busy={favoriteBusy}
            onToggle={onToggle}
            className="absolute right-2 top-2"
          />
        </div>
      ) : null}
      <div className="flex items-start gap-3 p-3">
        {business.cover_url ? null : <BrandTile business={business} className="card-avatar" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <Link to={href} className="min-w-0 flex-1 text-[15px] font-semibold leading-snug break-words">
              {business.name}
            </Link>
            {business.cover_url ? null : (
              <FavoriteButton saved={saved} busy={favoriteBusy} onToggle={onToggle} className="shadow-none" />
            )}
          </div>
          <p className="text-[13px] text-muted">{business.categories?.name}</p>
          <p className="mt-0.5 flex items-start gap-1 text-[13px] text-muted">
            <MapPin aria-hidden="true" size={14} className="mt-0.5 shrink-0" />
            <span className="min-w-0 break-words">{place}</span>
          </p>
          <Rating
            className="rating-compact mt-1"
            rating={viewed.rating}
            count={viewed.count}
            source={viewed.source}
          />
        </div>
      </div>
      <div className="flex min-w-0 gap-2 px-3 pb-3">
        <Link to={href} className="btn-outline min-h-11 flex-1 text-sm">
          <span className="btn-label">Ver perfil</span>
        </Link>
        {wa ? (
          <WhatsAppPill
            href={wa}
            label="WhatsApp"
            className="min-h-11 flex-1 text-sm"
            onClick={onWhatsApp}
          />
        ) : tel ? (
          <CallPill href={tel} className="min-h-11 flex-1 text-sm" />
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="px-3 pb-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
