import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { classifyBusiness } from '../src/lib/taxonomy-classify.ts'
import { FEATURED_SLUGS, subcategoryCount, TAXONOMY } from '../src/lib/taxonomy.ts'

describe('taxonomia do guia', () => {
  it('tem 20 categorias e 231 subcategorias com os nomes da página 9', () => {
    assert.equal(TAXONOMY.length, 20)
    assert.equal(subcategoryCount(), 231)
    assert.deepEqual(
      FEATURED_SLUGS.map((slug) => TAXONOMY.find((item) => item.slug === slug)?.name),
      [
        'Comer e beber',
        'Mercados',
        'Saúde',
        'Beleza e estética',
        'Serviços e reparos',
        'Carros e motos',
        'Lojas e compras',
        'Pets',
      ],
    )
    assert.equal(TAXONOMY.find((item) => item.slug === 'utilidade-publica')?.optional, true)
  })

  it('não repete slug de subcategoria dentro da mesma categoria', () => {
    for (const category of TAXONOMY) {
      const slugs = category.subcategories.map((item) => item.slug)
      assert.equal(new Set(slugs).size, slugs.length, category.slug)
    }
  })
})

describe('classificação pelo cadastro existente', () => {
  it('segue a sugestão da página 8 para UJUMP e UBOX', () => {
    const ujump = classifyBusiness({
      slug: 'ujump-park-trampolim',
      name: 'Ujump Park Trampolim',
      googleCategory: 'Parque de diversão',
    })
    assert.equal(ujump.primary?.category, 'lazer-e-turismo')
    assert.equal(ujump.primary?.subcategory, 'parques-e-atracoes')
    assert.equal(ujump.extras[0]?.category, 'festas-e-eventos')
    assert.equal(ujump.extras[0]?.subcategory, 'saloes-e-espacos-para-festas')

    const ubox = classifyBusiness({
      slug: 'ubox-uberaba-mg',
      name: 'Ubox Uberaba MG',
      googleCategory: 'Depósito',
    })
    assert.equal(ubox.primary?.category, 'imoveis')
    assert.equal(ubox.primary?.subcategory, 'self-storage-e-guarda-moveis')
    assert.equal(ubox.extras.length, 0)
  })

  it('usa a categoria do Google quando ela aponta uma subcategoria', () => {
    const pizza = classifyBusiness({
      slug: 'pizza-exemplo',
      name: 'Forno da Praça',
      googleCategory: 'Pizzaria',
    })
    assert.equal(pizza.primary?.category, 'comer-e-beber')
    assert.equal(pizza.primary?.subcategory, 'pizzarias')
    assert.equal(pizza.primary?.confidence, 'alta')
  })

  it('reconhece plurais e escritórios que o nome do Google deixa explícitos', () => {
    assert.equal(
      classifyBusiness({ slug: 'a', name: 'A', googleCategory: 'Agência de viagens' }).primary?.subcategory,
      'agencias-de-viagens',
    )
    assert.equal(
      classifyBusiness({ slug: 'b', name: 'B', googleCategory: 'Escritório de advocacia' }).primary?.subcategory,
      'advocacia',
    )
    assert.equal(
      classifyBusiness({ slug: 'c', name: 'C', googleCategory: 'Loja de motocicletas' }).primary?.subcategory,
      'concessionarias-e-revendas',
    )
    assert.equal(
      classifyBusiness({ slug: 'd', name: 'D', googleCategory: 'Loja de ferragens' }).primary?.subcategory,
      'ferragens-e-ferramentas',
    )
  })

  it('não classifica cadastro genérico sem evidência', () => {
    const generic = classifyBusiness({
      slug: 'loja-exemplo',
      name: 'Casa Silva',
      googleCategory: 'Loja',
      oldSlug: 'compras-e-varejo',
    })
    assert.equal(generic.primary, null)
  })
})
