import { MeshBackground } from '@/components/layout/MeshBackground'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { Link, useParams } from 'react-router-dom'
import { Share2, ChevronRight } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { isWhatsAppUrl, publicBusiness, safeExternalUrl } from '@/lib/public-data'
import { useQueryResource } from '@/lib/queries'
import { logWhatsAppClick } from '@/lib/analytics'
import { useAuth } from '@/context/AuthProvider'
import { CategoryIcon } from '@/components/CategoryIcon'
import {
  BrandTile,
  Rating,
  ReceivingChip,
  ratingView,
} from '@/components/business/BusinessIdentity'
import { useState } from 'react'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState, LoadError } from '@/components/PageContent'

const themes: Record<
  string,
  { background: string; card: string; accent: string }
> = {
  dark: { background: 'var(--color-ink)', card: 'var(--color-green)', accent: 'var(--color-canvas)' },
  forest: { background: 'var(--color-canvas)', card: 'var(--color-green)', accent: 'var(--color-ink)' },
  rose: { background: 'var(--color-brand-soft)', card: 'var(--color-orange)', accent: 'var(--color-ink)' },
  ocean: { background: 'var(--color-green-wash)', card: 'var(--color-green-strong)', accent: 'var(--color-ink)' },
  sand: { background: 'var(--color-canvas)', card: 'var(--color-orange-soft)', accent: 'var(--color-ink)' },
}
export function LinkInBioPage() {
  const { slug = '' } = useParams()
  const { user } = useAuth()
  const [shareMessage, setShareMessage] = useState('')
  const resource = useQueryResource({
    queryKey: ['link-in-bio', slug],
    staleTime: 60_000,
    queryFn: async () => {
    const [settings, link] = await Promise.all([
      supabase
        .from('site_settings')
        .select('link_in_bio_enabled')
        .eq('id', 1)
        .maybeSingle(),
      supabase
        .from('link_in_bio')
        .select('*')
        .eq('slug', slug)
        .eq('enabled', true)
        .maybeSingle(),
    ])
    if (settings.error) throw settings.error
    if (link.error) throw link.error
    if (!settings.data?.link_in_bio_enabled || !link.data) return null
    const { data: raw, error } = await supabase
      .from('businesses')
      .select('slug')
      .eq('id', link.data.business_id)
      .eq('status', 'active')
      .eq('is_paused', false)
      .maybeSingle()
    if (error) throw error
    if (!raw) return null
    const [business, buttons] = await Promise.all([
      publicBusiness(raw.slug),
      supabase
        .from('link_in_bio_buttons')
        .select('*')
        .eq('link_id', link.data.id)
        .eq('enabled', true)
        .order('sort_order'),
    ])
    if (buttons.error) throw buttons.error
    if (!business) return null
    return { link: link.data, business, buttons: buttons.data }
  },
  })
  if (resource.loading) return <Spinner />
  if (resource.error)
    return (
      <div className="mx-auto max-w-md p-6">
        <LoadError message={resource.error} retry={resource.reload} />
      </div>
    )
  if (!resource.data)
    return (
      <div className="mx-auto max-w-md p-6">
        <EmptyState title="Página indisponível">
          <Link to="/" className="text-brand">
            Conhecer o Uixi
          </Link>
        </EmptyState>
      </div>
    )
  const { link, business, buttons } = resource.data
  const theme = themes[link.theme] ?? themes.forest
  return (
    <main
      className="bio-page mesh-shell relative flex min-h-svh justify-center overflow-hidden px-5 py-12"
      style={{ background: theme.background, color: theme.accent }}
    >
      <MeshBackground />
      <div className="relative z-10 w-full max-w-xl py-8 text-center">
        <button
          aria-label="Compartilhar página"
          className="bio-share"
          onClick={async () => {
            try {
              if (navigator.share)
                await navigator.share({
                  title: business.name,
                  url: window.location.href,
                })
              else {
                await navigator.clipboard.writeText(window.location.href)
                setShareMessage('Link copiado!')
              }
            } catch (err) {
              if (!(err instanceof DOMException && err.name === 'AbortError'))
                setShareMessage(
                  'Copie o endereço desta página para compartilhar.',
                )
            }
          }}
        >
          <Share2 size={28} />
        </button>
        {shareMessage && (
          <p role="status" className="mb-4 text-sm">
            {shareMessage}
          </p>
        )}
        <BrandTile business={business} className="bio-logo" />
        <h1 className="mt-5 text-4xl font-extrabold md:text-5xl">
          {link.headline || business.name}
        </h1>
        {link.bio && (
          <p className="mt-3 whitespace-pre-wrap text-2xl leading-snug opacity-80">
            {link.bio}
          </p>
        )}
        <div className="mt-5 text-xl">
          <Rating {...ratingView(business)} />
        </div>
        <div className="mt-3">
          <ReceivingChip business={business} />
        </div>
        <div className="mt-8 space-y-3">
          {buttons.map((button) => {
            const url = safeExternalUrl(
              button.url.startsWith('/')
                ? new URL(button.url, window.location.origin).href
                : button.url,
            )
            if (!url) return null
            const whatsapp = isWhatsAppUrl(url)
            return (
              <a
                key={button.id}
                href={url}
                target={
                  url.startsWith(window.location.origin + '/')
                    ? undefined
                    : '_blank'
                }
                rel="noopener noreferrer"
                style={{
                  backgroundColor: whatsapp ? 'var(--color-whatsapp)' : 'var(--glass-fill)',
                  color: whatsapp ? '#fff' : 'var(--color-ink)',
                  borderColor: whatsapp ? 'var(--color-whatsapp)' : theme.card,
                }}
                className="bio-link flex min-h-20 items-center justify-between gap-4 rounded-2xl border-2 px-6 py-5 text-xl font-extrabold shadow-sm transition hover:-translate-y-0.5"
                onClick={() => {
                  if (whatsapp)
                    void logWhatsAppClick({
                      businessId: business.id,
                      source: 'link_in_bio',
                      userId: user?.id,
                    })
                }}
              >
                {whatsapp ? (
                  <WhatsAppIcon size={20} />
                ) : (
                  <CategoryIcon name={button.icon} className="h-7 w-7" />
                )}
                <span className="min-w-0 flex-1 truncate">{button.label}</span>
                <ChevronRight size={25} />
              </a>
            )
          })}
        </div>
        <Link
          to={`/empresa/${business.slug}`}
          className="mt-8 inline-block text-xl font-bold underline underline-offset-4"
        >
          Ver perfil completo
        </Link>
        <Link
          to="/"
          className={cn(
            'mt-12 inline-flex items-center justify-center',
            link.theme === 'dark' && 'brand-plate',
          )}
        >
          <BrandMark className="brand-mark-bio" />
        </Link>
      </div>
    </main>
  )
}
