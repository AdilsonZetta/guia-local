import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  businessCountLabel,
  loadNeighborhoodShortcuts,
} from '@/lib/neighborhood-shortcuts'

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
      <div className="app-section-head">
        <h2 id="home-bairros-title">Bairros</h2>
        <Link to="/busca" className="app-section-link">
          Ver tudo
        </Link>
      </div>
      <p className="app-section-note">Os bairros com mais negócios cadastrados.</p>
      <ul className="app-bairros">
        {rows.map((neighborhood) => (
          <li key={neighborhood.id}>
            <Link to={`/busca?bairro=${neighborhood.slug}`} className="app-bairro">
              <span className="app-bairro-name">{neighborhood.name}</span>
              <span className="app-bairro-count">{businessCountLabel(neighborhood.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
