import { taxonomyCategory, taxonomySubcategory } from './taxonomy.ts'

export type ClassifyInput = {
  slug: string
  name: string
  googleCategory?: string | null
  oldSlug?: string | null
  description?: string | null
}

export type Classification = {
  category: string
  subcategory: string
  primary: boolean
  evidence: string
  confidence: 'alta' | 'media'
}

export type ClassifyResult = {
  primary: Classification | null
  extras: Classification[]
}

type Field = 'google' | 'name' | 'old'

type Rule = {
  field: Field
  category: string
  sub: string
  phrases: string[]
  exclude?: string[]
}

const g = (category: string, sub: string, phrases: string[], exclude: string[] = []): Rule => ({
  field: 'google',
  category,
  sub,
  phrases,
  exclude,
})

const n = (category: string, sub: string, phrases: string[]): Rule => ({
  field: 'name',
  category,
  sub,
  phrases,
})

const o = (category: string, sub: string, phrases: string[]): Rule => ({
  field: 'old',
  category,
  sub,
  phrases,
})

/** First match wins. Longer, more specific phrases come before the general ones. */
const RULES: Rule[] = [
  g('lazer-e-turismo', 'parques-e-atracoes', ['parque de diversao', 'parque de diversões', 'parque aquatico']),
  g('lazer-e-turismo', 'cinemas', ['cinema']),
  g('lazer-e-turismo', 'teatros-e-centros-culturais', ['teatro', 'centro cultural']),
  g('lazer-e-turismo', 'casas-de-shows', ['casa de show', 'casa noturna', 'local com musica ao vivo']),
  g('lazer-e-turismo', 'pousadas', ['pousada']),
  g('lazer-e-turismo', 'hospedagem-por-temporada', ['temporada', 'cama e cafe']),
  g('lazer-e-turismo', 'hoteis', ['hotel', 'hospedaria', 'pensao']),
  g('lazer-e-turismo', 'agencias-de-viagens', ['agencia de viagem', 'agencia de viagens', 'agencias de viagem', 'agencia de turismo', 'passagens aereas']),
  g('lazer-e-turismo', 'pesqueiros', ['pesqueiro']),
  g('lazer-e-turismo', 'campings', ['camping']),
  g('lazer-e-turismo', 'espacos-de-diversao-infantil', ['diversao infantil', 'brincadeira infantil']),

  g('festas-e-eventos', 'saloes-e-espacos-para-festas', ['salao de festas', 'salao de eventos', 'local para eventos', 'salao de baile', 'espaco para festas']),
  g('festas-e-eventos', 'buffets', ['buffet de casamento', 'buffet infantil', 'servico de catering', 'catering']),
  g('festas-e-eventos', 'bolos-e-doces-para-festas', ['buffet de doces']),
  g('festas-e-eventos', 'cerimonialistas', ['organizacao de eventos', 'planejador de eventos', 'cerimonial']),
  g('festas-e-eventos', 'fotografia-e-filmagem', ['fotografo', 'estudio de fotografia', 'estudio fotografico', 'servico de fotografia', 'impressoes fotograficas'], ['comercial', 'aereo']),
  g('festas-e-eventos', 'recreacao-infantil', ['festas infantis', 'recreacao infantil']),
  g('festas-e-eventos', 'locacao-de-mesas-e-cadeiras', ['locacao de artigos de festa', 'artigos de festa']),
  g('festas-e-eventos', 'lojas-de-artigos-para-festas', ['loja de artigos para festas', 'loja de fantasias', 'loja de baloes']),
  g('servicos-profissionais', 'design', ['fotografo comercial', 'fotografo aereo']),

  g('comer-e-beber', 'pizzarias', ['pizzaria', 'delivery de pizza', 'pizza para levar']),
  g('comer-e-beber', 'hamburguerias', ['hamburguer']),
  g('comer-e-beber', 'acai', ['acai']),
  g('comer-e-beber', 'sorveterias', ['sorveteria', 'frozen yogurt']),
  g('comer-e-beber', 'confeitarias-e-docerias', ['confeitaria', 'doceria', 'loja de bolos', 'loja de chocolates', 'atacadista de confeitaria']),
  g('comer-e-beber', 'cafeterias', ['cafeteria', 'espresso', 'loja de cafe', 'torrefacao de cafe']),
  g('comer-e-beber', 'cafeterias', ['cafe']),
  g('comer-e-beber', 'pastelarias', ['pastelaria']),
  g('comer-e-beber', 'espetinhos', ['espetinho', 'petiscaria']),
  g('comer-e-beber', 'bares-e-pubs', ['bar e grill', 'bar de cerveja', 'bar com musica', 'bar esportivo', 'lounge bar', 'chop bar', 'cervejaria', 'adega', 'pub']),
  g('comer-e-beber', 'bares-e-pubs', ['bar', 'bares']),
  g('comer-e-beber', 'lanchonetes', ['lanchonete', 'cachorro-quente', 'sanduiche', 'esfiharia', 'loja de sucos']),
  g('comer-e-beber', 'marmitarias', ['marmita', 'marmitaria']),
  g('comer-e-beber', 'restaurantes', ['restaurante', 'churrascaria', 'bistro', 'diner', 'poke', 'self-service', 'fast-food', 'comida']),

  g('mercados', 'supermercados', ['supermercado', 'hipermercado']),
  g('mercados', 'atacarejos', ['atacarejo', 'mercearia atacadista', 'atacadista de alimentos', 'loja atacadista de alimentos']),
  g('mercados', 'hortifrutis-e-sacoloes', ['hortifruti', 'sacolao', 'frutas e vegetais', 'verdureiro', 'atacadista de frutas', 'atacadista de hortifruti']),
  g('mercados', 'acougues', ['acougue', 'atacadista de carnes', 'produtos carneos']),
  g('mercados', 'peixarias', ['peixaria']),
  g('mercados', 'padarias', ['padaria', 'panificadora']),
  g('mercados', 'emporios', ['emporio', 'torrefacao']),
  g('mercados', 'produtos-naturais', ['produtos naturais', 'comidas naturais', 'alimentos organicos', 'vitaminas e suplementos']),
  g('mercados', 'lojas-de-conveniencia', ['conveniencia']),
  g('mercados', 'distribuidoras-de-bebidas', ['distribuidor de bebidas', 'distribuidora de bebidas', 'fornecedor de bebidas', 'loja de bebidas', 'loja de cervejas']),
  g('mercados', 'distribuidoras-de-agua-e-gas', ['companhia de gas', 'fornecedor de gas', 'agua engarrafada', 'tipos de gas']),
  g('mercados', 'mercadinhos-e-mercearias', ['mercadinho', 'mercearia', 'mercado tradicional']),
  g('mercados', 'mercadinhos-e-mercearias', ['mercado'], ['roupas', 'industrial', 'frutas']),

  g('saude', 'dentistas', ['dentista', 'odontolog', 'ortodont', 'endodont', 'odontoped']),
  g('saude', 'psicologos', ['psicologo', 'neuropsicologo', 'psicanalista', 'saude mental']),
  g('saude', 'fisioterapeutas', ['fisioterap', 'quiropraxia']),
  g('saude', 'nutricionistas', ['nutricionista', 'nutrologo']),
  g('saude', 'fonoaudiologos', ['fonoaudiolog']),
  g('saude', 'terapeutas-ocupacionais', ['terapeuta ocupacional']),
  g('saude', 'laboratorios', ['laboratorio']),
  g('saude', 'clinicas-de-exames', ['diagnostico', 'exame de sangue', 'imagem']),
  g('utilidade-publica', 'unidades-publicas-de-saude', ['posto de saude', 'hospital publico', 'centro medico publico', 'saude publica']),
  g('saude', 'hospitais', ['hospital', 'pronto atendimento', 'pronto-socorro', 'centro cirurgico']),
  g('pets', 'lojas-de-racoes-e-acessorios', ['farmacia veterinaria']),
  g('saude', 'farmacias', ['farmacia', 'drogaria']),
  g('saude', 'oticas', ['otica', 'optometrista', 'conserto de oculos']),
  g('saude', 'atendimento-de-saude-domiciliar', ['saude domiciliar', 'cuidados para idosos', 'home care']),
  g('saude', 'clinicas-e-consultorios-medicos', [
    'assistencia medica',
    'medico', 'clinica', 'policlinica', 'consultorio', 'dermatolog', 'ginecolog', 'cardiolog',
    'psiquiatra', 'pediatra', 'neurolog', 'oftalmolog', 'ortoped', 'gastro', 'endocrino',
    'reumatolog', 'pneumolog', 'oncolog', 'geriatra', 'enfermeir', 'parteira', 'ambulatorio',
  ], ['veterinar', 'estetica', 'beleza']),

  g('beleza-e-estetica', 'tatuagem-e-piercing', ['tatuagem', 'tatuador', 'piercing']),
  g('beleza-e-estetica', 'barbearias', ['barbearia']),
  g('beleza-e-estetica', 'manicure-e-pedicure', ['manicure', 'pedicure']),
  g('beleza-e-estetica', 'sobrancelhas-e-cilios', ['sobrancelha', 'cilios', 'extensao capilar']),
  g('beleza-e-estetica', 'depilacao', ['depilacao']),
  g('beleza-e-estetica', 'massagens-e-spas', ['massagem', 'massoterapeuta', 'spa']),
  g('beleza-e-estetica', 'estetica-facial', ['esteticista', 'centro estetico', 'estetica facial', 'maquiagem']),
  g('beleza-e-estetica', 'saloes-de-beleza', ['salao de beleza', 'cabeleireiro', 'saude e beleza', 'centro de saude e beleza']),

  g('esportes-e-atividades', 'artes-marciais', ['artes marciais', 'jiu-jitsu', 'judo', 'karate', 'muay']),
  g('esportes-e-atividades', 'pilates', ['pilates']),
  g('esportes-e-atividades', 'ioga', ['yoga', 'ioga']),
  g('esportes-e-atividades', 'danca', ['danca']),
  g('esportes-e-atividades', 'natacao', ['natacao']),
  g('esportes-e-atividades', 'escolas-de-futebol', ['futebol']),
  g('esportes-e-atividades', 'beach-tennis', ['beach tennis']),
  g('esportes-e-atividades', 'quadras-e-campos', ['quadra']),
  g('esportes-e-atividades', 'lojas-de-artigos-esportivos', ['artigos esportivos', 'roupas esportivas', 'loja de bicicleta', 'bicicletaria']),
  g('esportes-e-atividades', 'academias', ['academia', 'sala de fitness', 'estudio fitness', 'condicionamento fisico'], ['artes marciais']),
  g('esportes-e-atividades', 'clubes-esportivos', ['clube de', 'clube esportivo']),
  g('esportes-e-atividades', 'personal-trainers', ['personal trainer']),

  g('educacao-e-cursos', 'autoescolas', ['autoescola']),
  g('educacao-e-cursos', 'idiomas', ['idioma', 'ingles', 'escola de ingles']),
  g('educacao-e-cursos', 'educacao-infantil', ['creche', 'pre-escola', 'jardim de infancia', 'educacao infantil', 'pre-escolar']),
  g('educacao-e-cursos', 'faculdades', ['universidade', 'faculdade', 'educacao superior']),
  g('educacao-e-cursos', 'cursos-tecnicos', ['escola tecnica', 'curso tecnico']),
  g('educacao-e-cursos', 'musica', ['escola de musica', 'aula de musica']),
  g('educacao-e-cursos', 'artes', ['escola de artes']),
  g('educacao-e-cursos', 'cursos-profissionalizantes', ['aula de costura', 'curso profissionalizante']),
  g('educacao-e-cursos', 'escolas', ['escola', 'ensino fundamental', 'ensino medio', 'centro educacional', 'instituicao educacional', 'colegio']),

  g('carros-e-motos', 'oficinas-de-motos', ['oficina mecanica de motos', 'oficina de motos', 'lavagem de motos']),
  g('carros-e-motos', 'concessionarias-e-revendas', ['concessionaria', 'revendedora de carros', 'revenda de carros', 'agente comercial de carros', 'loja de motocicletas', 'loja de motos']),
  g('carros-e-motos', 'motopecas', ['pecas para motocicletas', 'pecas para motos']),
  g('carros-e-motos', 'autoeletricas', ['autoeletrico']),
  g('carros-e-motos', 'autopecas', ['autopecas', 'pecas automotivas', 'pecas automotivas usadas', 'baterias de carro']),
  g('carros-e-motos', 'pneus-e-borracharias', ['borracharia', 'pneu', 'pneus']),
  g('carros-e-motos', 'funilaria-e-pintura', ['funilaria', 'pintura automotiva', 'martelinho', 'carroceria']),
  g('carros-e-motos', 'lava-jatos', ['lava-rapido', 'lava rapido', 'limpeza completa de automoveis', 'lavagem de']),
  g('carros-e-motos', 'som-e-acessorios', ['som para carros', 'acessorios automotivos', 'som automotivo']),
  g('carros-e-motos', 'vidros-automotivos', ['vidros automotivos', 'pelicula automotiva']),
  g('carros-e-motos', 'postos-de-combustivel', ['posto de combustivel', 'fornecedor de combustivel']),
  g('carros-e-motos', 'estacionamentos', ['estacionamento', 'garagem de estacionamento']),
  g('carros-e-motos', 'guinchos', ['guincho', 'reboque']),
  g('carros-e-motos', 'locadoras-de-veiculos', ['aluguel de carros', 'locacao de carros', 'aluguel de motocicletas', 'locacao de vans', 'locacao de caminhoes']),
  g('carros-e-motos', 'despachantes-veiculares', ['despachante']),
  g('carros-e-motos', 'oficinas-mecanicas', [
    'oficina mecanica', 'mecanica para carros', 'mecanico', 'oficina de caminhoes', 'troca de oleo',
    'regulagem automotiva', 'ar condicionado automotivo', 'alinhamento e balanceamento',
  ]),

  g('tecnologia', 'assistencia-de-celulares', ['reparos de celulares', 'reparo de celulares', 'conserto de aparelhos telefonicos']),
  g('tecnologia', 'lojas-de-celulares-e-acessorios', ['loja de celulares', 'acessorios para dispositivos moveis']),
  g('tecnologia', 'assistencia-de-computadores', ['assistencia tecnica de informatica', 'suporte e servicos para computadores', 'servico de informatica']),
  g('tecnologia', 'lojas-de-informatica', ['loja de informatica', 'loja de softwares']),
  g('tecnologia', 'assistencia-de-eletronicos', ['conserto de eletronicos', 'conserto de televisores']),
  g('tecnologia', 'lojas-de-eletronicos', ['loja de eletronicos']),
  g('tecnologia', 'provedores-de-internet', ['telecomunicacao', 'operadora de internet', 'provedor de internet']),
  g('tecnologia', 'desenvolvimento-de-sites-e-sistemas', ['software', 'comercio eletronico', 'desenvolvimento de sites', 'desenvolvimento de sistemas']),
  g('tecnologia', 'cameras-e-alarmes', ['sistema de seguranca', 'alarmes', 'camera de seguranca', 'instalacao de sistema de seguranca']),
  g('tecnologia', 'redes-e-suporte-de-informatica', ['consultoria de informatica', 'redes e suporte', 'seguranca de computadores']),

  g('casa-e-construcao', 'gesso-e-drywall', ['gesso', 'drywall']),
  g('casa-e-construcao', 'arquitetos', ['arquitet', 'designer de interiores', 'decorador de interiores', 'paisagista']),
  g('casa-e-construcao', 'engenheiros', ['engenheir', 'engenharia civil', 'engenharia', 'topografia', 'consultoria em engenharia']),
  g('casa-e-construcao', 'marmorarias', ['marmoraria']),
  g('casa-e-construcao', 'vidracarias', ['vidracaria', 'vidraceiro', 'especializada em vidros']),
  g('casa-e-construcao', 'serralherias', ['serralharia', 'serralheria', 'soldador', 'ferreiro', 'estruturas metalicas']),
  g('casa-e-construcao', 'marcenarias', ['marceneiro', 'marcenaria', 'moveleiro', 'fabricante de moveis', 'moveis planejados']),
  g('casa-e-construcao', 'madeireiras', ['madeireira', 'loja de madeiras', 'serraria']),
  g('casa-e-construcao', 'tintas', ['loja de tintas', 'tintas']),
  g('casa-e-construcao', 'pisos-e-revestimentos', ['pisos', 'revestimento', 'azulejos', 'acabamento de pisos']),
  g('casa-e-construcao', 'ferragens-e-ferramentas', ['ferragem', 'ferragens', 'ferramentas', 'parafusos', 'loja de ferramentas']),
  g('casa-e-construcao', 'materiais-de-construcao', ['materiais de construcao', 'material de construcao', 'material hidraulico', 'materiais eletricos', 'esquadrias']),
  g('casa-e-construcao', 'construtoras', ['construtora', 'empreiteira', 'construcao civil', 'terraplenagem']),
  g('casa-e-construcao', 'pedreiros', ['pedreiro']),
  g('casa-e-construcao', 'pintores', ['pintor', 'pintura'], ['automotiva']),
  g('casa-e-construcao', 'iluminacao', ['iluminacao']),

  g('servicos-e-reparos', 'instalacao-e-manutencao-de-ar-condicionado', ['ar-condicionado', 'ar condicionado', 'climatizacao'], ['automotivo']),
  g('servicos-e-reparos', 'eletricistas', ['eletricista', 'instalacao eletrica'], ['engenheir']),
  g('servicos-e-reparos', 'encanadores', ['encanador', 'hidraulic', 'desentupidora']),
  g('servicos-e-reparos', 'chaveiros', ['chaveiro']),
  g('servicos-e-reparos', 'conserto-de-eletrodomesticos', ['eletrodomesticos', 'refrigerador'], ['loja de']),
  g('servicos-e-reparos', 'limpeza-e-diaristas', ['limpeza', 'diarista'], ['produtos de limpeza', 'automoveis', 'automotivo']),
  g('servicos-e-reparos', 'lavanderias', ['lavanderia']),
  g('servicos-e-reparos', 'costureiras-e-ajustes', ['costureira', 'alfaiate', 'ajuste de roupas']),
  g('servicos-e-reparos', 'conserto-de-calcados-e-bolsas', ['sapateiro', 'conserto de calcados']),
  g('servicos-e-reparos', 'jardinagem', ['jardinagem', 'paisagismo', 'centro de jardinagem']),
  g('servicos-e-reparos', 'manutencao-de-piscinas', ['piscina']),
  g('servicos-e-reparos', 'dedetizacao', ['dedetiz']),
  g('lojas-e-compras', 'utilidades-domesticas', ['produtos de limpeza']),

  g('pets', 'hospitais-veterinarios', ['hospital veterinario']),
  g('pets', 'banho-e-tosa', ['banho e tosa']),
  g('pets', 'hoteis-para-pets', ['hotel para animais', 'hotel para pets']),
  g('pets', 'creches-para-pets', ['cuidados diurnos para cachorros', 'creche para pets', 'creche para caes']),
  g('pets', 'pet-shops', ['pet shop']),
  g('pets', 'lojas-de-racoes-e-acessorios', ['loja de racao', 'racao', 'racoes', 'suprimentos para animais']),
  g('pets', 'clinicas-veterinarias', ['veterinario', 'veterinaria'], ['producao', 'pecuaria', 'bovino']),

  g('imoveis', 'self-storage-e-guarda-moveis', ['self storage', 'guarda-moveis', 'guarda moveis']),
  g('imoveis', 'coworkings-e-escritorios-compartilhados', ['coworking']),
  g('imoveis', 'loteadoras', ['loteamento', 'loteadora', 'desenvolvedora de imoveis']),
  g('imoveis', 'administradoras-de-condominios', ['condominio']),
  g('imoveis', 'administradoras-de-imoveis', ['administracao de propriedades', 'administradora de imoveis']),
  g('imoveis', 'corretores-de-imoveis', ['corretor de imoveis', 'agente imobiliario', 'consultora de imoveis', 'inspetor de imoveis']),
  g('imoveis', 'imobiliarias', ['imobiliaria']),

  g('transporte-e-entregas', 'taxis', ['taxi']),
  g('transporte-e-entregas', 'mototaxis', ['mototaxi']),
  g('transporte-e-entregas', 'motoboys', ['motoboy']),
  g('transporte-e-entregas', 'transporte-escolar', ['transporte escolar']),
  g('transporte-e-entregas', 'transporte-executivo', ['transporte executivo']),
  g('transporte-e-entregas', 'mudancas', ['mudanca', 'armazenamento de moveis']),
  g('transporte-e-entregas', 'fretes', ['frete']),
  g('transporte-e-entregas', 'entregas-locais', ['servico de entrega', 'entregas expresso']),
  g('transporte-e-entregas', 'transportadoras', ['transporte rodoviario', 'transportadora', 'logistica', 'agenciamento de carga']),
  g('transporte-e-entregas', 'transporte-por-vans', ['transporte por van', 'locacao de vans']),

  g('servicos-profissionais', 'advocacia', ['advogad', 'advocacia', 'servicos juridicos', 'assistencia juridica']),
  g('servicos-profissionais', 'contabilidade', ['contabil', 'contador']),
  g('servicos-profissionais', 'marketing-e-publicidade', ['marketing', 'publicidade', 'branding']),
  g('servicos-profissionais', 'design', ['designer grafico', 'design grafico']),
  g('servicos-profissionais', 'graficas-e-comunicacao-visual', ['grafica', 'impressao', 'comunicacao visual', 'faixas e placas', 'copiadora']),
  g('servicos-profissionais', 'recursos-humanos-e-recrutamento', ['recursos humanos', 'recrutamento']),
  g('servicos-profissionais', 'consultoria-em-seguranca-do-trabalho', ['seguranca do trabalho', 'saude ocupacional']),
  g('servicos-profissionais', 'seguranca-privada', ['empresa de seguranca', 'servico de seguranca'], ['sistema', 'computador', 'trabalho']),
  g('servicos-profissionais', 'consultoria-empresarial', ['consultoria empresarial', 'consultoria']),
  g('servicos-profissionais', 'traducao', ['traducao', 'tradutor']),

  g('financas-e-seguros', 'bancos', ['banco']),
  g('financas-e-seguros', 'cooperativas-de-credito', ['cooperativa de credito']),
  g('financas-e-seguros', 'corretoras-de-seguros', ['seguro']),
  g('financas-e-seguros', 'corretoras-de-investimentos', ['investimento', 'consultor financeiro']),
  g('financas-e-seguros', 'credito-e-financiamento', ['emprestimo', 'financiamento', 'credito']),
  g('financas-e-seguros', 'consorcios', ['consorcio']),
  g('financas-e-seguros', 'casas-de-cambio', ['cambio']),
  g('financas-e-seguros', 'correspondentes-bancarios', ['correspondente bancario']),

  g('agro-e-campo', 'selarias', ['selaria']),
  g('agro-e-campo', 'veterinarios-de-animais-de-producao', ['veterinario de producao', 'veterinario de grandes']),
  g('agro-e-campo', 'agronomos', ['agronomo']),
  g('agro-e-campo', 'irrigacao', ['irrigacao']),
  g('agro-e-campo', 'pecas-e-manutencao-de-maquinas-agricolas', ['pecas para tratores', 'conserto de tratores', 'equipamentos agricolas']),
  g('agro-e-campo', 'maquinas-e-implementos', ['tratores', 'maquinas agricolas']),
  g('agro-e-campo', 'insumos-agricolas', ['agroquimic', 'insumos agricolas']),
  g('agro-e-campo', 'sementes-e-mudas', ['sementes', 'viveiro de plantas']),
  g('agro-e-campo', 'lojas-agropecuarias', ['agropecuaria', 'suprimentos agricolas', 'produtos agricolas']),
  g('agro-e-campo', 'servicos-rurais', ['servico agricola', 'cooperativa agricola', 'agricultura e pecuaria', 'treinador de cavalos']),
  g('agro-e-campo', 'racoes-e-nutricao-animal', ['nutricao animal']),

  g('utilidade-publica', 'cartorios', ['cartorio']),
  g('utilidade-publica', 'correios', ['correios']),
  g('utilidade-publica', 'bibliotecas-publicas', ['biblioteca publica']),
  g('utilidade-publica', 'orgaos-de-transito', ['departamento de transporte', 'veiculos automotores', 'detran']),
  g('utilidade-publica', 'assistencia-social', ['assistencia social', 'cras']),
  g('utilidade-publica', 'orgaos-municipais', ['prefeitura', 'orgao municipal', 'departamento de seguranca publica']),

  g('lojas-e-compras', 'moda-feminina', ['moda feminina', 'roupa feminina', 'lingerie', 'vestidos']),
  g('lojas-e-compras', 'moda-masculina', ['moda masculina', 'roupa masculina']),
  g('lojas-e-compras', 'moda-infantil', ['moda infantil', 'roupa infantil', 'roupas para bebes', 'loja infantil', 'loja para bebe']),
  g('lojas-e-compras', 'brechos', ['brecho', 'consignacao', 'roupas vintage']),
  g('lojas-e-compras', 'calcados', ['calcado', 'sapato', 'fabrica de calcados']),
  g('lojas-e-compras', 'bolsas-e-acessorios', ['bolsas', 'malas e bolsas', 'acessorios de moda']),
  g('lojas-e-compras', 'joias-e-relogios', ['joalh', 'relojoaria', 'relogio']),
  g('lojas-e-compras', 'cosmeticos-e-perfumaria', ['cosmetico', 'perfumaria', 'produtos de beleza']),
  g('lojas-e-compras', 'moveis-e-decoracao', ['loja de moveis', 'colchao', 'colchoes', 'sofa', 'cama, mesa e banho', 'cortinas', 'persianas']),
  g('lojas-e-compras', 'eletrodomesticos', ['loja de eletrodomesticos']),
  g('lojas-e-compras', 'utilidades-domesticas', ['artigos domesticos', 'utilidades domesticas', 'utensilios de cozinha']),
  g('lojas-e-compras', 'papelarias-e-livrarias', ['papelaria', 'livraria']),
  g('lojas-e-compras', 'brinquedos', ['brinquedo', 'boneca']),
  g('lojas-e-compras', 'presentes-e-artesanato', ['presentes', 'cestas de presente', 'artesanato', 'aviamentos', 'floricultura', 'entrega de flores', 'artigos religiosos', 'bazar']),

  n('comer-e-beber', 'pizzarias', ['pizzaria']),
  n('comer-e-beber', 'hamburguerias', ['hamburgueria', 'hamburguer']),
  n('comer-e-beber', 'pastelarias', ['pastelaria']),
  n('comer-e-beber', 'sorveterias', ['sorveteria']),
  n('comer-e-beber', 'cafeterias', ['cafeteria']),
  n('comer-e-beber', 'acai', ['acai']),
  n('beleza-e-estetica', 'barbearias', ['barbearia']),
  n('beleza-e-estetica', 'saloes-de-beleza', ['salao de beleza', 'cabeleireiro']),
  n('saude', 'farmacias', ['farmacia', 'drogaria']),
  n('saude', 'dentistas', ['odontolog', 'dentista']),
  n('pets', 'pet-shops', ['pet shop', 'petshop']),
  n('mercados', 'padarias', ['padaria']),
  n('mercados', 'supermercados', ['supermercado']),
  n('mercados', 'acougues', ['acougue']),
  n('carros-e-motos', 'oficinas-mecanicas', ['oficina mecanica']),
  n('carros-e-motos', 'postos-de-combustivel', ['posto de combustivel']),
  n('imoveis', 'imobiliarias', ['imobiliaria']),
  n('servicos-e-reparos', 'eletricistas', ['eletricista']),
  n('servicos-e-reparos', 'encanadores', ['encanador']),
  n('servicos-e-reparos', 'chaveiros', ['chaveiro']),

  o('servicos-e-reparos', 'eletricistas', ['eletricista']),
  o('servicos-e-reparos', 'encanadores', ['encanador']),
  o('servicos-e-reparos', 'instalacao-e-manutencao-de-ar-condicionado', ['ar-condicionado']),
  o('servicos-e-reparos', 'limpeza-e-diaristas', ['limpeza']),
]

const GENERIC_GOOGLE = new Set([
  '',
  'loja',
  'escritorio da empresa',
  'fabricante',
  'fornecedor',
  'servico de transporte',
  'servicos administrativos',
  'servico de distribuicao',
  'servico de conserto',
  'atacadista',
  'empresa',
  'deposito',
  'consultoria',
  'servico de empresa para empresa',
])

const EXTRA_RULES: { category: string; sub: string; phrases: string[]; whenSub?: string[] }[] = [
  { category: 'mercados', sub: 'padarias', phrases: ['padaria'], whenSub: ['supermercados', 'atacarejos', 'mercadinhos-e-mercearias'] },
  { category: 'comer-e-beber', sub: 'cafeterias', phrases: ['cafeteria', 'cafe'], whenSub: ['padarias'] },
  { category: 'comer-e-beber', sub: 'lanchonetes', phrases: ['lanchonete', 'lanche'], whenSub: ['padarias'] },
  { category: 'tecnologia', sub: 'desenvolvimento-de-sites-e-sistemas', phrases: ['site', 'sites', 'software', 'sistema'], whenSub: ['marketing-e-publicidade'] },
  { category: 'servicos-profissionais', sub: 'marketing-e-publicidade', phrases: ['marketing', 'publicidade'], whenSub: ['desenvolvimento-de-sites-e-sistemas'] },
]

export function fold(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function hasPhrase(text: string, phrase: string) {
  const folded = fold(text)
  const needle = fold(phrase)
  if (!needle) return false
  if (needle.length <= 4) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`).test(folded)
  }
  return folded.includes(needle)
}

function hits(text: string, phrases: string[]) {
  return phrases.some((phrase) => hasPhrase(text, phrase))
}

function blocked(text: string, exclude: string[] | undefined) {
  return Boolean(exclude?.some((phrase) => hasPhrase(text, phrase)))
}

function known(category: string, sub: string) {
  return Boolean(taxonomyCategory(category) && taxonomySubcategory(category, sub))
}

function matchRule(rule: Rule, google: string, name: string, oldSlug: string) {
  const source = rule.field === 'google' ? google : rule.field === 'name' ? name : oldSlug
  if (!source) return false
  if (rule.field === 'name' && !GENERIC_GOOGLE.has(fold(google))) return false
  if (rule.field === 'old') return rule.phrases.includes(oldSlug)
  if (blocked(source, rule.exclude)) return false
  return hits(source, rule.phrases)
}

function evidenceFor(field: Field, input: ClassifyInput) {
  if (field === 'google') return `google_category: ${input.googleCategory}`
  if (field === 'name') return `nome: ${input.name}`
  return `categoria anterior: ${input.oldSlug}`
}

export function classifyBusiness(input: ClassifyInput): ClassifyResult {
  const name = input.name ?? ''
  const google = input.googleCategory ?? ''
  const oldSlug = input.oldSlug ?? ''
  const foldedName = fold(name)
  const foldedSlug = fold(input.slug ?? '')

  if (foldedName.includes('ujump') || foldedSlug.includes('ujump')) {
    const googleBit = google ? `; google_category: ${google}` : ''
    return {
      primary: {
        category: 'lazer-e-turismo',
        subcategory: 'parques-e-atracoes',
        primary: true,
        evidence: `nome: ${name}${googleBit}; sugestão da taxonomia, pág. 8`,
        confidence: 'alta',
      },
      extras: [
        {
          category: 'festas-e-eventos',
          subcategory: 'saloes-e-espacos-para-festas',
          primary: false,
          evidence: 'sugestão da taxonomia, pág. 8',
          confidence: 'alta',
        },
      ],
    }
  }

  if (foldedName.includes('ubox') || foldedSlug.includes('ubox')) {
    const googleBit = google ? `; google_category: ${google}` : ''
    return {
      primary: {
        category: 'imoveis',
        subcategory: 'self-storage-e-guarda-moveis',
        primary: true,
        evidence: `nome: ${name}${googleBit}; sugestão da taxonomia, pág. 8`,
        confidence: 'alta',
      },
      extras: [],
    }
  }

  const rule = RULES.find((item) => item.sub !== 'energia-solar-skip' && known(item.category, item.sub) && matchRule(item, google, name, oldSlug))
  if (!rule) return { primary: null, extras: [] }

  const primary: Classification = {
    category: rule.category,
    subcategory: rule.sub,
    primary: true,
    evidence: evidenceFor(rule.field, input),
    confidence: rule.field === 'google' ? 'alta' : 'media',
  }
  const blob = `${google} ${name}`
  const extras: Classification[] = []
  for (const extra of EXTRA_RULES) {
    if (extra.whenSub && !extra.whenSub.includes(primary.subcategory)) continue
    if (extra.category === primary.category && extra.sub === primary.subcategory) continue
    if (!hits(blob, extra.phrases)) continue
    if (!known(extra.category, extra.sub)) continue
    extras.push({
      category: extra.category,
      subcategory: extra.sub,
      primary: false,
      evidence: `nome ou google_category também indica: ${extra.phrases.find((phrase) => hits(blob, [phrase]))}`,
      confidence: 'media',
    })
  }
  return { primary, extras }
}

export function classificationsOf(input: ClassifyInput) {
  const result = classifyBusiness(input)
  return result.primary ? [result.primary, ...result.extras] : []
}
