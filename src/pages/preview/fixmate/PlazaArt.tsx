import { CategoryIcon } from '@/components/CategoryIcon'
import { tileTone } from './tones'

const FLOATS = [
  { icon: 'broom', className: 'fx-float-a' },
  { icon: 'zap', className: 'fx-float-b' },
  { icon: 'utensils', className: 'fx-float-c' },
  { icon: 'heart-pulse', className: 'fx-float-d' },
] as const

export function PlazaArt() {
  return (
    <div className="fx-art" aria-hidden="true">
      {FLOATS.map((item, index) => {
        const tone = tileTone(index)
        return (
          <span
            key={item.icon}
            className={`fx-float ${item.className}`}
            style={{ background: tone.bg, color: tone.ink, ['--lip' as string]: tone.lip }}
          >
            <CategoryIcon name={item.icon} className="h-7 w-7" />
          </span>
        )
      })}
      <div className="fx-art-stage">
        <svg viewBox="0 0 280 220" fill="none">
          <circle cx="214" cy="48" r="22" fill="#E95F0C" />
          <circle cx="214" cy="48" r="12" fill="#FFF7F1" />
          <path d="M18 168h244" stroke="#E7D3C4" strokeWidth="8" strokeLinecap="round" />
          <rect x="36" y="92" width="46" height="76" rx="10" fill="#23292A" />
          <rect x="92" y="68" width="54" height="100" rx="12" fill="#B84308" />
          <rect x="156" y="104" width="42" height="64" rx="10" fill="#3D4E0C" />
          <rect x="46" y="108" width="10" height="14" rx="2" fill="#FFF7F1" />
          <rect x="62" y="108" width="10" height="14" rx="2" fill="#FFF7F1" />
          <rect x="46" y="130" width="10" height="14" rx="2" fill="#FFF7F1" />
          <rect x="62" y="130" width="10" height="14" rx="2" fill="#FFF7F1" />
          <rect x="106" y="86" width="12" height="16" rx="2" fill="#FFF1E6" />
          <rect x="124" y="86" width="12" height="16" rx="2" fill="#FFF1E6" />
          <rect x="106" y="110" width="12" height="16" rx="2" fill="#FFF1E6" />
          <rect x="124" y="110" width="12" height="16" rx="2" fill="#FFF1E6" />
          <circle cx="214" cy="128" r="22" fill="#A2BD2B" />
          <rect x="210" y="146" width="8" height="22" rx="3" fill="#3D4E0C" />
          <path d="M128 168c8-18 22-18 30 0" stroke="#E95F0C" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  )
}
