import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Photo } from '@/components/Photo'
import { Rating, ratingView } from '@/components/business/BusinessIdentity'
import { supabase } from '@/lib/supabase'
import type { ListedBusiness } from '@/lib/business-search'

type HeroPhoto = { url: string; alt: string }

async function loadHeroPhotos(business: ListedBusiness): Promise<HeroPhoto[]> {
  const { data, error } = await supabase
    .from('business_photos')
    .select('url,alt,sort_order,is_cover')
    .eq('business_id', business.id)
    .order('is_cover', { ascending: false })
    .order('sort_order', { ascending: true })
  if (error) throw error
  const rows = (data ?? []).filter((row) => row.url)
  if (rows.length) {
    return rows.map((row) => ({ url: row.url, alt: row.alt || business.name }))
  }
  if (business.cover_url) return [{ url: business.cover_url, alt: business.name }]
  return []
}

export function HomeFeatured({ business }: { business: ListedBusiness }) {
  const photos = useQuery({
    queryKey: ['home-hero-photos', business.id],
    queryFn: () => loadHeroPhotos(business),
    staleTime: 5 * 60_000,
  })
  const slides = photos.data?.length
    ? photos.data
    : business.cover_url
      ? [{ url: business.cover_url, alt: business.name }]
      : []
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const viewed = ratingView(business)
  const current = slides.length ? index % slides.length : 0

  useEffect(() => {
    if (slides.length < 2 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % slides.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [slides.length, paused])

  return (
    <article
      className={slides.length ? 'app-hero-card' : 'app-hero-card app-hero-plain'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
      }}
    >
      {slides.length ? (
        <div className="app-hero-slides" aria-roledescription="carrossel" aria-label={`Fotos de ${business.name}`}>
          {slides.map((slide, slideIndex) => (
            <Link
              key={slide.url}
              to={`/empresa/${business.slug}`}
              className={slideIndex === current ? 'is-active' : undefined}
              aria-hidden={slideIndex === current ? undefined : true}
              tabIndex={slideIndex === current ? undefined : -1}
            >
              <Photo
                src={slide.url}
                alt={slideIndex === current ? slide.alt : ''}
                width={1200}
                height={720}
                fetchPriority={slideIndex === 0 ? 'high' : undefined}
                decoding="async"
                className="app-hero-photo"
              />
            </Link>
          ))}
        </div>
      ) : null}
      <Link to={`/empresa/${business.slug}`} className={slides.length ? 'app-hero-copy' : 'app-hero-fallback'}>
        {business.categories?.name ? <span className="app-hero-kicker">{business.categories.name}</span> : null}
        <h2>{business.name}</h2>
        {viewed ? (
          <Rating
            className="spot-rating"
            rating={viewed.rating}
            count={viewed.count}
            source={viewed.source}
            compact
          />
        ) : null}
        {viewed?.source === 'google' && viewed.count > 0 ? (
          <span className="app-hero-reviews">
            {viewed.count.toLocaleString('pt-BR')} no Google
          </span>
        ) : null}
      </Link>
      {slides.length > 1 ? (
        <div className="app-hero-dots">
          {slides.map((slide, slideIndex) => (
            <button
              key={slide.url}
              type="button"
              aria-label={`Foto ${slideIndex + 1} de ${slides.length}`}
              aria-current={slideIndex === current ? 'true' : undefined}
              onClick={() => setIndex(slideIndex)}
            />
          ))}
        </div>
      ) : null}
    </article>
  )
}
