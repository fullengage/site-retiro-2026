/**
 * Frase do preço nas metas (description, og:description, twitter:description)
 * e nos textos de inscrição que citam o valor.
 *
 * A inscrição do Retiro DNA 2026 é gratuita. Troque só SHARE_PRICE_PHRASE
 * se isso mudar. O build grava as três metas a partir daqui (vite.config.ts).
 */
export const SHARE_PRICE_PHRASE = 'Inscrição gratuita'

export const META_DESCRIPTION =
    `Garanta sua vaga no Retiro DNA 2026 (12 e 13 de dezembro) com a Comunidade Voz de Deus. ${SHARE_PRICE_PHRASE} com área especial para as crianças.`

export const OG_DESCRIPTION =
    `Garanta sua vaga no Retiro DNA 2026 (12 e 13 de dezembro). ${SHARE_PRICE_PHRASE} com área especial para as crianças.`
