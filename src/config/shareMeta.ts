/**
 * Texto do preço nas metas de compartilhamento (description, og:description, twitter:description).
 *
 * Quando o valor da inscrição for confirmado, troque só SHARE_PRICE_PHRASE.
 * O build grava as três metas a partir daqui (vite.config.ts).
 * O preço mostrado na página vem do evento no banco e não usa esta frase.
 */
export const SHARE_PRICE_PHRASE = 'Inscrição R$ 30,00'

export const META_DESCRIPTION =
    `Garanta sua vaga no Retiro DNA 2026 (12 e 13 de dezembro) com a Comunidade Voz de Deus. ${SHARE_PRICE_PHRASE} com área especial para as crianças.`

export const OG_DESCRIPTION =
    `Garanta sua vaga no Retiro DNA 2026 (12 e 13 de dezembro). ${SHARE_PRICE_PHRASE} com área especial para as crianças.`
