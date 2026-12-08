/** Owner taxonomy (UIXI categorias, 05/12/2026). Pages 2–7 are the names and order. */

export type TaxonomySubcategory = {
  slug: string
  name: string
}

export type TaxonomyCategory = {
  slug: string
  name: string
  icon: string
  featured: boolean
  optional: boolean
  subcategories: TaxonomySubcategory[]
}

const subs = (names: string[]): TaxonomySubcategory[] =>
  names.map((name) => ({ name, slug: slugify(name) }))

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export const TAXONOMY: TaxonomyCategory[] = [
  {
    slug: 'comer-e-beber',
    name: 'Comer e beber',
    icon: 'utensils',
    featured: true,
    optional: false,
    subcategories: subs([
      'Restaurantes',
      'Pizzarias',
      'Hamburguerias',
      'Lanchonetes',
      'Marmitarias',
      'Cafeterias',
      'Confeitarias e docerias',
      'Sorveterias',
      'Açaí',
      'Bares e pubs',
      'Espetinhos',
      'Pastelarias',
    ]),
  },
  {
    slug: 'mercados',
    name: 'Mercados',
    icon: 'basket',
    featured: true,
    optional: false,
    subcategories: subs([
      'Supermercados',
      'Mercadinhos e mercearias',
      'Atacarejos',
      'Padarias',
      'Hortifrútis e sacolões',
      'Açougues',
      'Peixarias',
      'Empórios',
      'Produtos naturais',
      'Lojas de conveniência',
      'Distribuidoras de bebidas',
      'Distribuidoras de água e gás',
    ]),
  },
  {
    slug: 'saude',
    name: 'Saúde',
    icon: 'heart-pulse',
    featured: true,
    optional: false,
    subcategories: subs([
      'Clínicas e consultórios médicos',
      'Dentistas',
      'Psicólogos',
      'Fisioterapeutas',
      'Nutricionistas',
      'Fonoaudiólogos',
      'Terapeutas ocupacionais',
      'Laboratórios',
      'Clínicas de exames',
      'Hospitais',
      'Farmácias',
      'Óticas',
      'Atendimento de saúde domiciliar',
    ]),
  },
  {
    slug: 'beleza-e-estetica',
    name: 'Beleza e estética',
    icon: 'scissors',
    featured: true,
    optional: false,
    subcategories: subs([
      'Salões de beleza',
      'Barbearias',
      'Manicure e pedicure',
      'Maquiagem',
      'Sobrancelhas e cílios',
      'Depilação',
      'Estética facial',
      'Estética corporal',
      'Massagens e spas',
      'Tatuagem e piercing',
    ]),
  },
  {
    slug: 'lojas-e-compras',
    name: 'Lojas e compras',
    icon: 'bag',
    featured: true,
    optional: false,
    subcategories: subs([
      'Moda feminina',
      'Moda masculina',
      'Moda infantil',
      'Calçados',
      'Bolsas e acessórios',
      'Joias e relógios',
      'Cosméticos e perfumaria',
      'Móveis e decoração',
      'Eletrodomésticos',
      'Utilidades domésticas',
      'Papelarias e livrarias',
      'Brinquedos',
      'Presentes e artesanato',
      'Brechós',
    ]),
  },
  {
    slug: 'casa-e-construcao',
    name: 'Casa e construção',
    icon: 'hammer',
    featured: false,
    optional: false,
    subcategories: subs([
      'Materiais de construção',
      'Ferragens e ferramentas',
      'Tintas',
      'Pisos e revestimentos',
      'Iluminação',
      'Madeireiras',
      'Vidraçarias',
      'Marmorarias',
      'Marcenarias',
      'Serralherias',
      'Arquitetos',
      'Engenheiros',
      'Construtoras',
      'Pedreiros',
      'Pintores',
      'Gesso e drywall',
    ]),
  },
  {
    slug: 'servicos-e-reparos',
    name: 'Serviços e reparos',
    icon: 'wrench',
    featured: true,
    optional: false,
    subcategories: subs([
      'Eletricistas',
      'Encanadores',
      'Chaveiros',
      'Instalação e manutenção de ar-condicionado',
      'Conserto de eletrodomésticos',
      'Montagem de móveis',
      'Limpeza e diaristas',
      'Lavanderias',
      'Costureiras e ajustes',
      'Conserto de calçados e bolsas',
      'Jardinagem',
      'Manutenção de piscinas',
      'Dedetização',
    ]),
  },
  {
    slug: 'carros-e-motos',
    name: 'Carros e motos',
    icon: 'car',
    featured: true,
    optional: false,
    subcategories: subs([
      'Concessionárias e revendas',
      'Oficinas mecânicas',
      'Oficinas de motos',
      'Autoelétricas',
      'Autopeças',
      'Motopeças',
      'Pneus e borracharias',
      'Funilaria e pintura',
      'Lava-jatos',
      'Estética automotiva',
      'Som e acessórios',
      'Vidros automotivos',
      'Postos de combustível',
      'Estacionamentos',
      'Guinchos',
      'Locadoras de veículos',
      'Despachantes veiculares',
    ]),
  },
  {
    slug: 'tecnologia',
    name: 'Tecnologia',
    icon: 'laptop',
    featured: false,
    optional: false,
    subcategories: subs([
      'Lojas de informática',
      'Lojas de celulares e acessórios',
      'Lojas de eletrônicos',
      'Assistência de celulares',
      'Assistência de computadores',
      'Assistência de eletrônicos',
      'Provedores de internet',
      'Redes e suporte de informática',
      'Câmeras e alarmes',
      'Desenvolvimento de sites e sistemas',
    ]),
  },
  {
    slug: 'educacao-e-cursos',
    name: 'Educação e cursos',
    icon: 'graduation-cap',
    featured: false,
    optional: false,
    subcategories: subs([
      'Escolas',
      'Educação infantil',
      'Faculdades',
      'Cursos técnicos',
      'Cursos profissionalizantes',
      'Idiomas',
      'Reforço escolar',
      'Aulas particulares',
      'Preparatórios para concursos e vestibulares',
      'Música',
      'Artes',
      'Autoescolas',
    ]),
  },
  {
    slug: 'esportes-e-atividades',
    name: 'Esportes e atividades',
    icon: 'dumbbell',
    featured: false,
    optional: false,
    subcategories: subs([
      'Academias',
      'Personal trainers',
      'Pilates',
      'Ioga',
      'Dança',
      'Artes marciais',
      'Natação',
      'Escolas de futebol',
      'Beach tennis',
      'Quadras e campos',
      'Clubes esportivos',
      'Lojas de artigos esportivos',
    ]),
  },
  {
    slug: 'pets',
    name: 'Pets',
    icon: 'paw-print',
    featured: true,
    optional: false,
    subcategories: subs([
      'Pet shops',
      'Clínicas veterinárias',
      'Hospitais veterinários',
      'Banho e tosa',
      'Lojas de rações e acessórios',
      'Adestramento',
      'Hotéis para pets',
      'Creches para pets',
      'Cuidadores e passeadores',
      'Transporte de animais',
    ]),
  },
  {
    slug: 'festas-e-eventos',
    name: 'Festas e eventos',
    icon: 'party-popper',
    featured: false,
    optional: false,
    subcategories: subs([
      'Salões e espaços para festas',
      'Buffets',
      'Decoração',
      'Cerimonialistas',
      'Fotografia e filmagem',
      'DJs e músicos',
      'Som e iluminação',
      'Locação de mesas e cadeiras',
      'Locação de brinquedos',
      'Recreação infantil',
      'Bolos e doces para festas',
      'Salgados para festas',
      'Lojas de artigos para festas',
    ]),
  },
  {
    slug: 'lazer-e-turismo',
    name: 'Lazer e turismo',
    icon: 'palmtree',
    featured: false,
    optional: false,
    subcategories: subs([
      'Parques e atrações',
      'Espaços de diversão infantil',
      'Cinemas',
      'Teatros e centros culturais',
      'Casas de shows',
      'Hotéis',
      'Pousadas',
      'Hospedagem por temporada',
      'Agências de viagens',
      'Guias e passeios turísticos',
      'Pesqueiros',
      'Campings',
    ]),
  },
  {
    slug: 'imoveis',
    name: 'Imóveis',
    icon: 'building',
    featured: false,
    optional: false,
    subcategories: subs([
      'Imobiliárias',
      'Corretores de imóveis',
      'Administradoras de imóveis',
      'Administradoras de condomínios',
      'Loteadoras',
      'Coworkings e escritórios compartilhados',
      'Self storage e guarda-móveis',
    ]),
  },
  {
    slug: 'transporte-e-entregas',
    name: 'Transporte e entregas',
    icon: 'truck',
    featured: false,
    optional: false,
    subcategories: subs([
      'Táxis',
      'Motoristas particulares',
      'Transporte executivo',
      'Transporte escolar',
      'Transporte por vans',
      'Mototáxis',
      'Motoboys',
      'Entregas locais',
      'Fretes',
      'Mudanças',
      'Transportadoras',
    ]),
  },
  {
    slug: 'servicos-profissionais',
    name: 'Serviços profissionais',
    icon: 'briefcase',
    featured: false,
    optional: false,
    subcategories: subs([
      'Advocacia',
      'Contabilidade',
      'Consultoria empresarial',
      'Marketing e publicidade',
      'Design',
      'Gráficas e comunicação visual',
      'Tradução',
      'Recursos humanos e recrutamento',
      'Segurança privada',
      'Consultoria em segurança do trabalho',
    ]),
  },
  {
    slug: 'financas-e-seguros',
    name: 'Finanças e seguros',
    icon: 'landmark',
    featured: false,
    optional: false,
    subcategories: subs([
      'Bancos',
      'Cooperativas de crédito',
      'Correspondentes bancários',
      'Corretoras de seguros',
      'Corretoras de investimentos',
      'Consórcios',
      'Crédito e financiamento',
      'Casas de câmbio',
    ]),
  },
  {
    slug: 'agro-e-campo',
    name: 'Agro e campo',
    icon: 'tractor',
    featured: false,
    optional: false,
    subcategories: subs([
      'Lojas agropecuárias',
      'Rações e nutrição animal',
      'Sementes e mudas',
      'Insumos agrícolas',
      'Máquinas e implementos',
      'Peças e manutenção de máquinas agrícolas',
      'Irrigação',
      'Agrônomos',
      'Veterinários de animais de produção',
      'Serviços rurais',
      'Selarias',
    ]),
  },
  {
    slug: 'utilidade-publica',
    name: 'Utilidade pública',
    icon: 'shield',
    featured: false,
    optional: true,
    subcategories: subs([
      'Órgãos municipais',
      'Atendimento ao cidadão',
      'Unidades públicas de saúde',
      'Assistência social',
      'Cartórios',
      'Correios',
      'Órgãos de trânsito',
      'Bibliotecas públicas',
    ]),
  },
]

/** Page 9 order. These eight stay visible even when a category has no business yet. */
export const FEATURED_SLUGS = [
  'comer-e-beber',
  'mercados',
  'saude',
  'beleza-e-estetica',
  'servicos-e-reparos',
  'carros-e-motos',
  'lojas-e-compras',
  'pets',
] as const

const bySlug = new Map(TAXONOMY.map((category) => [category.slug, category]))

export function taxonomyCategory(slug: string | null | undefined) {
  if (!slug) return null
  return bySlug.get(slug) ?? null
}

export function taxonomySubcategory(categorySlug: string, subSlug: string) {
  return taxonomyCategory(categorySlug)?.subcategories.find((item) => item.slug === subSlug) ?? null
}

export function featuredCategories() {
  return FEATURED_SLUGS.flatMap((slug) => {
    const category = bySlug.get(slug)
    return category ? [category] : []
  })
}

export function subcategoryCount() {
  return TAXONOMY.reduce((total, category) => total + category.subcategories.length, 0)
}

/** Old category slugs that still resolve to one new category for links created before the taxonomy. */
export const LEGACY_CATEGORY_SLUGS: Record<string, string> = {
  'beleza-e-estetica': 'beleza-e-estetica',
  'saude-e-bem-estar': 'saude',
  pet: 'pets',
  educacao: 'educacao-e-cursos',
  tecnologia: 'tecnologia',
  'servicos-automotivos': 'carros-e-motos',
  'hospedagem-e-turismo': 'lazer-e-turismo',
  'servicos-profissionais': 'servicos-profissionais',
  'compras-e-varejo': 'lojas-e-compras',
  'casa-e-reforma': 'casa-e-construcao',
  eletricista: 'servicos-e-reparos',
  encanador: 'servicos-e-reparos',
  limpeza: 'servicos-e-reparos',
  'ar-condicionado': 'servicos-e-reparos',
  'servicos-domesticos': 'servicos-e-reparos',
  eventos: 'festas-e-eventos',
}
