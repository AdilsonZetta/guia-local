import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { loadNeighborhoodShortcuts } from '@/lib/neighborhood-shortcuts'

export function HomeNeighborhoods() {
  const neighborhoods = useQuery({
    queryKey: ['home-neighborhoods'],
    queryFn: () => loadNeighborhoodShortcuts(),
    staleTime: 10 * 60_000,
  })
  const rows = neighborhoods.data ?? []
  if (rows.length === 0) return null

  return (
    <section className="home-bairros" aria-labelledby="home-bairros-title">
      <h2 id="home-bairros-title">Busque por bairro</h2>
      <div className="bairro-pills">
        {rows.map((neighborhood) => (
          <Link key={neighborhood.id} to={`/busca?bairro=${neighborhood.slug}`} className="bairro-pill">
            {neighborhood.name}
          </Link>
        ))}
      </div>
    </section>
  )
}
