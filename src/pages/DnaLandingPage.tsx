import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { linkInscricaoCampanha, persistirAtribuicao, ORIGEM_ANUNCIO_META } from '../lib/attribution'
import { rastrearPixel } from '../lib/metaPixel'
import './dna-landing.css'

const TITULO = 'Retiro DNA 2026 — Deus Nos Ama | Comunidade Voz de Deus'
const DESCRICAO = 'Retiro DNA 2026 da Comunidade Voz de Deus. 12 e 13/12 na FAF – Francisco Álvares Florence, Novo Horizonte/SP, sem pernoite. Adulto R$ 30, casal R$ 50, crianças não pagam. Inscrições até 11/12.'
const URL_PAGINA = 'https://retiro.comunidadevozdedeus.com.br/dna'
const IMAGEM_OG = 'https://retiro.comunidadevozdedeus.com.br/dna/retiro-dna-b-og.webp'
const WHATSAPP = 'https://wa.me/5511955501090'

const PERGUNTAS = [
    {
        pergunta: 'Quando é o retiro?',
        resposta: '12 e 13 de dezembro de 2026. Sábado, 12/12, das 14h às 20h. Domingo, 13/12, das 8h às 14h.',
    },
    {
        pergunta: 'Onde acontece?',
        resposta: 'FAF – Francisco Álvares Florence, Novo Horizonte/SP.',
    },
    {
        pergunta: 'Tem pernoite?',
        resposta: 'Não. O retiro é sem pernoite.',
    },
    {
        pergunta: 'Quanto custa?',
        resposta: 'Adulto R$ 30. Casal R$ 50. Crianças não pagam, em qualquer idade.',
    },
    {
        pergunta: 'Como é o pagamento?',
        resposta: 'Por PIX. A chave aparece depois que a inscrição é enviada.',
    },
    {
        pergunta: 'Até quando dá para se inscrever?',
        resposta: 'As inscrições vão até 11/12/2026.',
    },
    {
        pergunta: 'O que acontece no retiro?',
        resposta: 'Missa, pregações, adoração e a noite do hot-dog. Tem área infantil.',
    },
    {
        pergunta: 'O que significa DNA?',
        resposta: 'Deus Nos Ama.',
    },
    {
        pergunta: 'Com quem falo se tiver dúvida?',
        resposta: 'WhatsApp (11) 95550-1090.',
    },
]

function definirMeta(atributo: 'name' | 'property', chave: string, conteudo: string) {
    let el = document.head.querySelector(`meta[${atributo}="${chave}"]`) as HTMLMetaElement | null
    const criada = !el
    if (!el) {
        el = document.createElement('meta')
        el.setAttribute(atributo, chave)
        document.head.appendChild(el)
    }
    const anterior = el.getAttribute('content')
    el.setAttribute('content', conteudo)
    return () => {
        if (!el) return
        if (criada) el.remove()
        else if (anterior !== null) el.setAttribute('content', anterior)
    }
}

function BotaoInscrever({ href, className = '' }: { href: string; className?: string }) {
    return (
        <Link
            to={href}
            className={`inline-flex items-center justify-center min-h-14 w-full rounded-full bg-[#A54222] px-8 text-[#FCF6E6] font-display text-lg font-bold uppercase tracking-[0.14em] hover:bg-[#8C381C] ${className}`}
        >
            Inscreva-se
        </Link>
    )
}

export default function DnaLandingPage() {
    const location = useLocation()
    const hrefInscricao = useMemo(() => linkInscricaoCampanha(location.search), [location.search])
    const botaoHero = useRef<HTMLDivElement>(null)
    const [barraFixa, setBarraFixa] = useState(false)

    // A barra fixa entra quando o botão do cartaz sai da tela, para não cobrir o título seguinte.
    useEffect(() => {
        const alvo = botaoHero.current
        if (!alvo) return
        const observador = new IntersectionObserver(([entrada]) => {
            setBarraFixa(!entrada.isIntersecting)
        }, { threshold: 0.4 })
        observador.observe(alvo)
        return () => observador.disconnect()
    }, [])

    useEffect(() => {
        persistirAtribuicao(location.search, { origem: ORIGEM_ANUNCIO_META })
    }, [location.search])

    useEffect(() => {
        rastrearPixel('PageView')
    }, [])

    useEffect(() => {
        const tituloAnterior = document.title
        document.title = TITULO
        const restaurar = [
            definirMeta('name', 'description', DESCRICAO),
            definirMeta('name', 'robots', 'noindex, nofollow'),
            definirMeta('property', 'og:type', 'website'),
            definirMeta('property', 'og:url', URL_PAGINA),
            definirMeta('property', 'og:title', 'Retiro DNA 2026 — Deus Nos Ama'),
            definirMeta('property', 'og:description', DESCRICAO),
            definirMeta('property', 'og:image', IMAGEM_OG),
            definirMeta('name', 'twitter:card', 'summary_large_image'),
            definirMeta('name', 'twitter:title', 'Retiro DNA 2026 — Deus Nos Ama'),
            definirMeta('name', 'twitter:description', DESCRICAO),
            definirMeta('name', 'twitter:image', IMAGEM_OG),
        ]
        return () => {
            document.title = tituloAnterior
            restaurar.forEach(fn => fn())
        }
    }, [])

    return (
        <div className="dna-lp min-h-screen pb-28 md:pb-16">
            <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-[#FCF6E6] focus:px-3 focus:py-2">
                Ir para o conteúdo
            </a>

            <header className="sticky top-0 z-30 border-b border-[#101F46]/15 bg-[#FCF6E6]">
                <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <img
                            src="/dna/logo-comunidade.webp"
                            width={129}
                            height={154}
                            alt=""
                            className="h-10 w-auto"
                        />
                        <p className="font-display text-sm font-bold leading-tight text-[#101F46]">
                            Comunidade Voz de Deus
                        </p>
                    </div>
                    <Link
                        to={hrefInscricao}
                        className="hidden min-h-11 items-center rounded-full bg-[#A54222] px-5 font-display text-sm font-bold uppercase tracking-[0.12em] text-[#FCF6E6] hover:bg-[#8C381C] md:inline-flex"
                    >
                        Inscreva-se
                    </Link>
                </div>
            </header>

            <main id="conteudo" className="mx-auto max-w-3xl px-4">
                <h1 className="sr-only">Retiro DNA 2026 — Deus Nos Ama</h1>

                <figure className="art-frame mt-6 overflow-hidden">
                    <picture>
                        <source
                            media="(min-width: 768px)"
                            srcSet="/dna/retiro-dna-b-feed.webp"
                            width={1080}
                            height={1076}
                            type="image/webp"
                        />
                        <img
                            src="/dna/retiro-dna-b-story.webp"
                            width={1080}
                            height={1364}
                            alt="Retiro DNA 2026. Deus Nos Ama. Um encontro especial para toda a família. 12 e 13/12, FAF, Novo Horizonte/SP. Adulto R$ 30. Casal R$ 50. Crianças não pagam. Comunidade Voz de Deus."
                            fetchPriority="high"
                            decoding="async"
                        />
                    </picture>
                </figure>

                <div className="mt-5" ref={botaoHero}>
                    <BotaoInscrever href={hrefInscricao} />
                    <p className="mt-4 text-center font-display text-lg font-bold text-[#A54222]">
                        Inscrições até 11/12/2026.
                    </p>
                </div>

                <section className="mt-14">
                    <h2 className="font-news text-4xl leading-tight text-[#101F46] md:text-5xl">Quando e onde</h2>
                    <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-[#243456]">
                        12 e 13 de dezembro de 2026, na FAF – Francisco Álvares Florence, Novo Horizonte/SP.
                    </p>
                    <ul className="mt-6 max-w-[65ch] space-y-2 text-lg leading-relaxed text-[#101F46]">
                        <li>Sábado, 12/12, das 14h às 20h.</li>
                        <li>Domingo, 13/12, das 8h às 14h.</li>
                    </ul>
                    <p className="mt-4 font-display text-xl font-bold">Sem pernoite.</p>
                </section>

                <section className="mt-14">
                    <h2 className="font-news text-4xl leading-tight text-[#101F46] md:text-5xl">No retiro</h2>
                    <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-[#243456]">
                        Missa, pregações, adoração e a noite do hot-dog.
                    </p>
                    <p className="mt-3 max-w-[65ch] font-news text-2xl italic leading-snug text-[#101F46]">
                        Um encontro especial para toda a família.
                    </p>
                </section>

                <section className="mt-14">
                    <h2 className="font-news text-4xl leading-tight text-[#101F46] md:text-5xl">Valores</h2>
                    <table className="mt-6 w-full max-w-xl text-left text-lg">
                        <caption className="sr-only">Valores do Retiro DNA 2026</caption>
                        <tbody>
                            <tr className="border-b border-[#101F46]/15">
                                <th scope="row" className="py-3 font-normal">Adulto</th>
                                <td className="py-3 text-right font-display text-2xl font-bold tabular-nums">R$ 30</td>
                            </tr>
                            <tr className="border-b border-[#101F46]/15">
                                <th scope="row" className="py-3 font-normal">Casal</th>
                                <td className="py-3 text-right font-display text-2xl font-bold tabular-nums">R$ 50</td>
                            </tr>
                            <tr>
                                <th scope="row" className="py-3 font-normal">Crianças</th>
                                <td className="py-3 text-right font-display text-xl font-bold">não pagam</td>
                            </tr>
                        </tbody>
                    </table>
                    <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-[#243456]">
                        Todas as idades. Pagamento por PIX. A chave aparece depois que a inscrição é enviada.
                    </p>
                </section>

                <section className="mt-14">
                    <h2 className="font-news text-4xl leading-tight text-[#101F46] md:text-5xl">Área infantil</h2>
                    <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-[#243456]">
                        Tem área infantil. Crianças não pagam, em qualquer idade.
                    </p>
                </section>

                <section className="mt-14">
                    <h2 className="font-news text-4xl leading-tight text-[#101F46] md:text-5xl">Perguntas</h2>
                    <div className="mt-6 border-t border-[#101F46]/15">
                        {PERGUNTAS.map(item => (
                            <details key={item.pergunta} className="group border-b border-[#101F46]/15">
                                <summary className="flex cursor-pointer items-center justify-between gap-4 py-4 font-display text-lg font-semibold">
                                    {item.pergunta}
                                    <span aria-hidden="true" className="faq-icon text-2xl leading-none text-[#A54222] transition-transform group-open:rotate-45">+</span>
                                </summary>
                                <p className="max-w-[65ch] pb-4 text-lg leading-relaxed text-[#243456]">{item.resposta}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <section className="mt-14">
                    <h2 className="font-news text-4xl leading-tight text-[#101F46] md:text-5xl">Dúvidas</h2>
                    <p className="mt-4 max-w-[65ch] text-lg leading-relaxed text-[#243456]">
                        Fale com a Comunidade Voz de Deus no WhatsApp{' '}
                        <a href={WHATSAPP} className="font-bold underline decoration-[#A54222] underline-offset-4" target="_blank" rel="noopener noreferrer">
                            (11) 95550-1090
                        </a>
                        .
                    </p>
                </section>

                <div className="mt-12">
                    <BotaoInscrever href={hrefInscricao} />
                </div>

                <footer className="mt-16 border-t border-[#101F46]/15 py-8 text-sm text-[#243456]">
                    <p>Retiro DNA 2026 · Comunidade Voz de Deus · Novo Horizonte/SP</p>
                    <p className="mt-1">DNA é Deus Nos Ama.</p>
                </footer>
            </main>

            {barraFixa && (
                <div
                    className="fixed inset-x-0 bottom-0 z-40 border-t border-[#101F46]/15 bg-[#FCF6E6] px-4 pt-3 md:hidden"
                    style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
                >
                    <BotaoInscrever href={hrefInscricao} />
                </div>
            )}
        </div>
    )
}
