import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import casa from '@/assets/home/casa.png'
import comer from '@/assets/home/comer.png'
import passeios from '@/assets/home/passeios.png'

export function HomeIntent() {
  return (
    <section className="home-intent" aria-labelledby="home-intent-title">
      <h2 id="home-intent-title">O que você precisa hoje?</h2>
      <Link to="/busca?categoria=casa-e-reforma" className="intent-card intent-casa">
        <span className="intent-copy">
          <strong>Serviços para sua casa</strong>
          <span>Limpeza, reparos e manutenção</span>
        </span>
        <span className="intent-go" aria-hidden="true">
          <ArrowRight size={16} />
        </span>
        <img src={casa} alt="" />
      </Link>
      <div className="intent-pair">
        <Link to="/busca?categoria=alimentacao" className="intent-card intent-comer">
          <span className="intent-copy">
            <strong>Comer e beber</strong>
          </span>
          <span className="intent-go" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
          <img src={comer} alt="" />
        </Link>
        <Link to="/eventos" className="intent-card intent-passeios">
          <span className="intent-copy">
            <strong>Eventos na cidade</strong>
          </span>
          <span className="intent-go" aria-hidden="true">
            <ArrowRight size={16} />
          </span>
          <img src={passeios} alt="" />
        </Link>
      </div>
    </section>
  )
}
