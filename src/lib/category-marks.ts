import {
  Briefcase,
  Brush,
  Car,
  Droplets,
  GraduationCap,
  Hammer,
  HeartPulse,
  Home,
  LayoutGrid,
  Package,
  PartyPopper,
  PawPrint,
  Scissors,
  Smartphone,
  Snowflake,
  Tag,
  Utensils,
  Zap,
  type LucideIcon,
} from 'lucide-react'

/** One icon and one short label per category slug, shared by home and Buscar. */
const MARKS: Record<string, { icon: LucideIcon; label: string }> = {
  alimentacao: { icon: Utensils, label: 'Comer' },
  'beleza-e-estetica': { icon: Scissors, label: 'Beleza' },
  pet: { icon: PawPrint, label: 'Pets' },
  limpeza: { icon: Brush, label: 'Limpeza' },
  eletricista: { icon: Zap, label: 'Eletricista' },
  encanador: { icon: Droplets, label: 'Encanador' },
  'ar-condicionado': { icon: Snowflake, label: 'Ar-cond.' },
  'casa-e-reforma': { icon: Hammer, label: 'Casa' },
  'saude-e-bem-estar': { icon: HeartPulse, label: 'Saúde' },
  'servicos-automotivos': { icon: Car, label: 'Automotivo' },
  educacao: { icon: GraduationCap, label: 'Educação' },
  tecnologia: { icon: Smartphone, label: 'Tecnologia' },
  eventos: { icon: PartyPopper, label: 'Eventos' },
  'servicos-domesticos': { icon: Home, label: 'Domésticos' },
  'compras-e-varejo': { icon: Package, label: 'Compras' },
  'servicos-profissionais': { icon: Briefcase, label: 'Profissões' },
  'hospedagem-e-turismo': { icon: Home, label: 'Turismo' },
}

const BY_ICON: Record<string, LucideIcon> = {
  utensils: Utensils,
  sparkles: Scissors,
  'paw-print': PawPrint,
  broom: Brush,
  brush: Brush,
  zap: Zap,
  droplets: Droplets,
  snowflake: Snowflake,
  hammer: Hammer,
  'heart-pulse': HeartPulse,
  car: Car,
  'graduation-cap': GraduationCap,
  smartphone: Smartphone,
  'party-popper': PartyPopper,
  home: Home,
  package: Package,
  tag: Tag,
}

export const shortcutIcons = {
  servicos: Briefcase,
  mais: LayoutGrid,
  todas: LayoutGrid,
}

export function categoryMark(slug: string | null | undefined, name = '', iconName?: string | null) {
  const known = slug ? MARKS[slug] : undefined
  const Icon = known?.icon ?? (iconName ? BY_ICON[iconName] : undefined) ?? Tag
  return { Icon, label: known?.label || name }
}
