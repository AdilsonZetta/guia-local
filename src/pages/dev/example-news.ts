import type { NewsArticle } from '@/lib/news'

const source = {
  title: 'Fonte de exemplo, não é uma notícia real',
  outlet: 'Exemplo',
  url: 'https://uixi.com.br/',
  published_at: null,
  excerpt:
    'Este trecho existe só para o administrador comparar o rascunho com a fonte. Não descreve um fato.',
}

export const EXAMPLE_NOTICE =
  'Exemplo visual. Este texto não está no banco, não foi publicado e não é uma notícia de Uberaba.'

export const exampleArticle: NewsArticle = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Exemplo visual de uma matéria',
  slug: 'exemplo-visual',
  summary:
    'Este texto mostra o formato da página. Não relata um acontecimento e não deve ser lido como notícia.',
  body: `## Como a matéria aparece

Este parágrafo é só o corpo de exemplo. Ele não cita número, preço ou fato da cidade.

### O que o leitor vê

O título, o resumo, o tempo de leitura e a lista de fontes ficam nesta ordem.

- A data fica acima do título.
- O texto é original, escrito depois da revisão.
- As fontes ficam no fim, com o nome do veículo.`,
  reading_minutes: 1,
  sources: [source],
  status: 'draft',
  generated_by_ai: true,
  cluster_key: 'exemplo-visual',
  created_by: null,
  published_at: null,
  published_by: null,
  created_at: '2026-12-03T15:00:00.000Z',
  category: 'Cidade',
  updated_at: '2026-12-03T15:00:00.000Z',
}
