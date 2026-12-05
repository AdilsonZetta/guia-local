export const TILES = [
  { bg: '#FFE4D2', ink: '#9A3606', lip: '#F0B48A' },
  { bg: '#E7F3B8', ink: '#3D4E0C', lip: '#C5D97A' },
  { bg: '#FFF1D6', ink: '#8A4B08', lip: '#F0D59A' },
  { bg: '#F4F8E4', ink: '#2F4A12', lip: '#D5E2A8' },
  { bg: '#FFD8C2', ink: '#8E3208', lip: '#F0A882' },
  { bg: '#EEF6C8', ink: '#3A4C10', lip: '#C9DC86' },
  { bg: '#FFF6EE', ink: '#23292A', lip: '#E7D3C4' },
  { bg: '#DDE8A8', ink: '#243206', lip: '#B7C87A' },
] as const

export function tileTone(index: number) {
  return TILES[index % TILES.length]
}
