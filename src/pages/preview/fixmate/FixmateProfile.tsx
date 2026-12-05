import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, Heart, MapPin, Phone, Share2 } from 'lucide-react'
import { Photo } from '@/components/Photo'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { useAuth } from '@/context/AuthProvider'
import { publicBusiness } from '@/lib/public-data'
import { supabase } from '@/lib/supabase'
import { businessTelHref, businessWhatsappHref } from '@/lib/utils'
import { RatingLine, StatusBlock, VerifiedMark } from './cards'
import { businessDirections, useCityName } from './nearby'
import { sharePage } from './share'

export function FixmateProfile() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const queryClient = useQueryClient()
  const city = useCityName()
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState('')
  const [photo, setPhoto] = useState('')
  const resource = useQuery({
    queryKey: ['fixmate-profile', slug],
    enabled: slug.length > 0,
    queryFn: async () => {
      const business = await publicBusiness(slug)
      if (!business) return null
      const photos = await supabase
        .from('business_photos')
        .select('id,url,alt,sort_order,is_cover')
        .eq('business_id', business.id)
        .order('is_cover', { ascending: false })
        .order('sort_order', { ascending: true })
      if (photos.error) throw photos.error
      return { business, photos: photos.data ?? [] }
    },
  })
  const business = resource.data?.business
  const savedQuery = useQuery({
    queryKey: ['fixmate-saved', user?.id, business?.id],
    enabled: Boolean(user && business),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('favorites')
        .select('business_id')
        .eq('business_id', business!.id)
        .eq('user_id', user!.id)
        .maybeSingle()
      if (error) throw error
      return Boolean(data)
    },
  })
  const saved = savedQuery.data ?? false

  async function favorite() {
    if (!business) return
    if (!user) {
      navigate('/entrar', { state: { from: `/preview/fixmate/empresa/${slug}` } })
      return
    }
    setSaving(true)
    setNote('')
    const result = saved
      ? await supabase.from('favorites').delete().eq('user_id', user.id).eq('business_id', business.id)
      : await supabase.from('favorites').insert({ user_id: user.id, business_id: business.id })
    setSaving(false)
    if (result.error) {
      setNote('Não foi possível atualizar seus favoritos.')
      return
    }
    queryClient.setQueryData(['fixmate-saved', user.id, business.id], !saved)
  }

  if (resource.isPending) {
    return (
      <div className="fx-screen">
        <div className="fx-skel" style={{ height: 220 }} />
      </div>
    )
  }
  if (resource.isError) {
    return (
      <div className="fx-screen">
        <StatusBlock
          title="Não foi possível abrir esta empresa."
          body={resource.error instanceof Error ? resource.error.message : undefined}
          onRetry={() => void resource.refetch()}
        />
      </div>
    )
  }
  if (!business || !resource.data) {
    return (
      <div className="fx-screen">
        <StatusBlock title="Esta empresa não está publicada." />
        <Link to="/preview/fixmate/inicio" className="fx-back-link">
          Voltar ao início
        </Link>
      </div>
    )
  }

  const cityName = city.data || 'Uberaba'
  const pictures = [
    ...(business.cover_url ? [{ url: business.cover_url, alt: business.name }] : []),
    ...resource.data.photos
      .filter((item) => item.url && item.url.split('?')[0] !== business.cover_url?.split('?')[0])
      .map((item) => ({ url: item.url, alt: item.alt || business.name })),
  ]
  const hero = pictures[0]
  const gallery = pictures.length > 1 ? pictures.slice(1) : pictures.length === 1 ? [] : []
  const whatsapp = businessWhatsappHref(business)
  const tel = businessTelHref(business)
  const maps = businessDirections({ ...business, city: cityName })
  const verified = business.owner_verified || business.contact_verified
  const place = [business.neighborhoods?.name, cityName].filter(Boolean).join(' · ')
  const primary = whatsapp
    ? { href: whatsapp, label: 'WhatsApp', external: true, icon: 'whatsapp' as const }
    : tel
      ? { href: tel, label: 'Ligar', external: false, icon: 'phone' as const }
      : { href: maps, label: 'Como chegar', external: true, icon: 'map' as const }
  const secondary = whatsapp && tel
    ? { href: tel, label: 'Ligar', external: false, icon: 'phone' as const }
    : primary.label === 'Como chegar'
      ? null
      : { href: maps, label: 'Como chegar', external: true, icon: 'map' as const }

  return (
    <article className="fx-profile">
      <div className="fx-profile-body">
      <div className="fx-hero">
        <Link to="/preview/fixmate/inicio" className="fx-icon-btn fx-hero-back" aria-label="Voltar ao início">
          <ChevronLeft size={22} />
        </Link>
        {hero ? (
          <Photo src={hero.url} alt={hero.alt} width={900} height={600} fetchPriority="high" />
        ) : (
          <span className="fx-fallback">{business.name.charAt(0)}</span>
        )}
      </div>
      <div className="fx-sheet">
        <div className="fx-sheet-top">
          <h1>
            {business.name} <VerifiedMark verified={verified} />
          </h1>
          <span className="fx-sheet-tools">
            <button
              type="button"
              className="fx-icon-btn"
              aria-label="Compartilhar"
              onClick={() => void sharePage(business.name).then(setNote)}
            >
              <Share2 size={18} />
            </button>
            <button
              type="button"
              className="fx-icon-btn"
              aria-pressed={saved}
              aria-label={saved ? 'Remover dos favoritos' : 'Favoritar'}
              disabled={saving || authLoading}
              onClick={() => void favorite()}
            >
              <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </span>
        </div>
        <div className="fx-identity">
          {business.categories?.name ? <span className="fx-pill">{business.categories.name}</span> : null}
          {place ? (
            <span className="fx-place">
              <MapPin size={14} aria-hidden="true" /> {place}
            </span>
          ) : null}
        </div>
        <RatingLine business={business} />
        <section className="fx-about">
          <h2>Sobre</h2>
          <p>
            {business.description?.trim() ||
              business.tagline?.trim() ||
              'Esta empresa ainda não publicou uma apresentação.'}
          </p>
        </section>
        {gallery.length > 0 ? (
          <section className="fx-gallery">
            <h2>Galeria</h2>
            <div className="fx-strip">
              {gallery.map((item) => (
                <button key={item.url} type="button" onClick={() => setPhoto(item.url)}>
                  <Photo src={item.url} alt={item.alt} width={224} height={168} />
                </button>
              ))}
            </div>
          </section>
        ) : null}
        <div className="fx-sheet-pad" />
        {note || savedQuery.isError ? (
          <p className="fx-banner" role="status">
            {note || 'Não foi possível consultar seus favoritos.'}
          </p>
        ) : null}
      </div>
      </div>
      <div className={secondary ? 'fx-dock' : 'fx-dock fx-dock-one'}>
        {secondary ? <DockLink action={secondary} /> : null}
        <DockLink action={primary} primary />
      </div>
      {photo ? <Lightbox url={photo} alt={business.name} onClose={() => setPhoto('')} /> : null}
    </article>
  )
}

function Lightbox({ url, alt, onClose }: { url: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fx-lightbox" role="dialog" aria-modal="true" aria-label="Foto da galeria">
      <button type="button" className="fx-lightbox-hit" aria-label="Fechar" onClick={onClose} />
      <div className="fx-lightbox-card">
        <Photo src={url} alt={alt} />
        <button type="button" className="fx-btn fx-btn-ghost fx-btn-block" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  )
}

function DockLink({
  action,
  primary,
}: {
  action: { href: string; label: string; external: boolean; icon: 'whatsapp' | 'phone' | 'map' }
  primary?: boolean
}) {
  const className = primary ? 'fx-btn fx-btn-primary' : 'fx-btn fx-btn-ghost'
  const icon =
    action.icon === 'whatsapp' ? (
      <WhatsAppIcon size={18} />
    ) : action.icon === 'phone' ? (
      <Phone size={18} aria-hidden="true" />
    ) : (
      <MapPin size={18} aria-hidden="true" />
    )
  if (action.external) {
    return (
      <a className={className} href={action.href} target="_blank" rel="noopener noreferrer">
        {icon}
        {action.label}
      </a>
    )
  }
  return (
    <a className={className} href={action.href}>
      {icon}
      {action.label}
    </a>
  )
}
