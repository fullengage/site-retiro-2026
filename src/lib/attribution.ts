// Origem da inscrição: o anúncio manda UTMs e fbclid; o formulário pergunta como a pessoa conheceu o retiro.
// Guarda na sessionStorage para sobreviver ao caminho da landing até o envio.

export const CHAVE_ATRIBUICAO = 'retiro.inscricao.atribuicao'
export const ORIGEM_ANUNCIO_META = 'anuncio-meta'
export const EVENTO_DNA = 'dna-2026'

export const OPCOES_COMO_CONHECEU = [
    'Instagram/Facebook',
    'Panfleto',
    'Igreja',
    'Amigo',
    'Outro',
] as const

export type ComoConheceu = (typeof OPCOES_COMO_CONHECEU)[number]

export interface Atribuicao {
    origem: string | null
    utmSource: string | null
    utmMedium: string | null
    utmCampaign: string | null
    fbclid: string | null
    comoConheceu: string | null
}

const VAZIA: Atribuicao = {
    origem: null,
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    fbclid: null,
    comoConheceu: null,
}

function limpar(valor: string | null | undefined, limite: number): string | null {
    if (!valor) return null
    const texto = valor.replace(/[\u0000-\u001F\u007F<>;"']/g, '').trim().slice(0, limite)
    return texto || null
}

export function atribuicaoVazia(): Atribuicao {
    return { ...VAZIA }
}

export function atribuicaoDaUrl(search: string): Atribuicao {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
    return {
        origem: limpar(params.get('origem'), 80),
        utmSource: limpar(params.get('utm_source'), 120),
        utmMedium: limpar(params.get('utm_medium'), 120),
        utmCampaign: limpar(params.get('utm_campaign'), 120),
        fbclid: limpar(params.get('fbclid'), 512),
        comoConheceu: null,
    }
}

function mesclar(base: Atribuicao, vindo: Partial<Atribuicao>): Atribuicao {
    const escolher = (novo: string | null | undefined, anterior: string | null) =>
        novo === undefined ? anterior : (novo ?? anterior)
    return {
        origem: escolher(vindo.origem, base.origem),
        utmSource: escolher(vindo.utmSource, base.utmSource),
        utmMedium: escolher(vindo.utmMedium, base.utmMedium),
        utmCampaign: escolher(vindo.utmCampaign, base.utmCampaign),
        fbclid: escolher(vindo.fbclid, base.fbclid),
        comoConheceu: escolher(vindo.comoConheceu, base.comoConheceu),
    }
}

// Origem, utm_source ou campanha explícitos e diferentes trocam o clique.
// Nesse caso o campo que a URL nova não trouxe não pode herdar o anúncio anterior.
const CAMPOS_FLUXO = ['origem', 'utmSource', 'utmCampaign'] as const

function fluxoSubstituido(anterior: Atribuicao, vindo: Atribuicao): boolean {
    return CAMPOS_FLUXO.some(campo => vindo[campo] != null && vindo[campo] !== anterior[campo])
}

export function lerAtribuicao(): Atribuicao {
    if (typeof sessionStorage === 'undefined') return atribuicaoVazia()
    try {
        const cru = sessionStorage.getItem(CHAVE_ATRIBUICAO)
        if (!cru) return atribuicaoVazia()
        const dado = JSON.parse(cru) as Partial<Atribuicao>
        return {
            origem: limpar(dado.origem, 80),
            utmSource: limpar(dado.utmSource, 120),
            utmMedium: limpar(dado.utmMedium, 120),
            utmCampaign: limpar(dado.utmCampaign, 120),
            fbclid: limpar(dado.fbclid, 512),
            comoConheceu: limpar(dado.comoConheceu, 40),
        }
    } catch {
        return atribuicaoVazia()
    }
}

// No mesmo clique, campo vazio na URL não apaga o que já estava guardado.
// Origem, fonte ou campanha novas substituem o fluxo e zeram UTMs e fbclid omitidos.
export function persistirAtribuicao(search: string, extras?: Partial<Atribuicao>): Atribuicao {
    const vindo = mesclar(atribuicaoDaUrl(search), extras || {})
    const anterior = lerAtribuicao()
    const mesclada = fluxoSubstituido(anterior, vindo)
        ? {
            origem: vindo.origem,
            utmSource: vindo.utmSource,
            utmMedium: vindo.utmMedium,
            utmCampaign: vindo.utmCampaign,
            fbclid: vindo.fbclid,
            comoConheceu: vindo.comoConheceu ?? anterior.comoConheceu,
        }
        : mesclar(anterior, vindo)
    try {
        sessionStorage.setItem(CHAVE_ATRIBUICAO, JSON.stringify(mesclada))
    } catch {
        // navegador privado pode recusar; a URL do botão ainda leva os parâmetros
    }
    return mesclada
}

// Botões da landing: origem fixa do anúncio e os UTMs/fbclid que chegaram na própria LP.
export function linkInscricaoCampanha(search: string): string {
    const chegada = atribuicaoDaUrl(search)
    const params = new URLSearchParams()
    params.set('evento', EVENTO_DNA)
    params.set('origem', ORIGEM_ANUNCIO_META)
    if (chegada.utmSource) params.set('utm_source', chegada.utmSource)
    if (chegada.utmMedium) params.set('utm_medium', chegada.utmMedium)
    if (chegada.utmCampaign) params.set('utm_campaign', chegada.utmCampaign)
    if (chegada.fbclid) params.set('fbclid', chegada.fbclid)
    return `/inscricao?${params.toString()}`
}

export function comoConheceuValido(valor: string): valor is ComoConheceu {
    return (OPCOES_COMO_CONHECEU as readonly string[]).includes(valor)
}

// Linha estável nas observações, só usada se a função nova do banco ainda não existir.
export function formatarNotaAtribuicao(atribuicao: Atribuicao): string | null {
    const partes = [
        atribuicao.origem ? `origem=${atribuicao.origem}` : '',
        atribuicao.comoConheceu ? `como_conheceu=${atribuicao.comoConheceu}` : '',
        atribuicao.utmSource ? `utm_source=${atribuicao.utmSource}` : '',
        atribuicao.utmMedium ? `utm_medium=${atribuicao.utmMedium}` : '',
        atribuicao.utmCampaign ? `utm_campaign=${atribuicao.utmCampaign}` : '',
        atribuicao.fbclid ? `fbclid=${atribuicao.fbclid}` : '',
    ].filter(Boolean)
    if (!partes.length) return null
    return `Atribuição: ${partes.join('; ')}`
}

export function atribuicaoDaNota(notes: string | null | undefined): Atribuicao {
    const vazia = atribuicaoVazia()
    if (!notes) return vazia
    const linha = notes.split('\n').find(item => item.startsWith('Atribuição:'))
    if (!linha) return vazia
    const corpo = linha.slice('Atribuição:'.length)
    const mapa = new Map<string, string>()
    corpo.split(';').forEach(parte => {
        const [chave, ...resto] = parte.split('=')
        const valor = resto.join('=').trim()
        if (chave && valor) mapa.set(chave.trim(), valor)
    })
    return {
        origem: limpar(mapa.get('origem'), 80),
        utmSource: limpar(mapa.get('utm_source'), 120),
        utmMedium: limpar(mapa.get('utm_medium'), 120),
        utmCampaign: limpar(mapa.get('utm_campaign'), 120),
        fbclid: limpar(mapa.get('fbclid'), 512),
        comoConheceu: limpar(mapa.get('como_conheceu'), 40),
    }
}

export interface RegistroComOrigem {
    origem?: string | null
    utm_source?: string | null
    utm_medium?: string | null
    utm_campaign?: string | null
    fbclid?: string | null
    como_conheceu?: string | null
    notes?: string | null
}

// Colunas do banco primeiro. Se a migração ainda não rodou, lê a linha deixada nas observações.
export function atribuicaoDoRegistro(reg: RegistroComOrigem): Atribuicao & { viaNota: boolean } {
    const temColuna = Boolean(reg.origem || reg.utm_source || reg.utm_medium || reg.utm_campaign || reg.fbclid || reg.como_conheceu)
    if (temColuna) {
        return {
            origem: reg.origem || null,
            utmSource: reg.utm_source || null,
            utmMedium: reg.utm_medium || null,
            utmCampaign: reg.utm_campaign || null,
            fbclid: reg.fbclid || null,
            comoConheceu: reg.como_conheceu || null,
            viaNota: false,
        }
    }
    return { ...atribuicaoDaNota(reg.notes), viaNota: true }
}

export function rotuloOrigem(origem: string | null | undefined): string {
    if (!origem) return '—'
    if (origem === ORIGEM_ANUNCIO_META) return 'Anúncio Meta'
    return origem
}
