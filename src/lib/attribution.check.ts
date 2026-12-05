// Self-check: npx esbuild src/lib/attribution.check.ts --bundle --platform=node | node
import assert from 'node:assert'
import {
    atribuicaoDaNota,
    atribuicaoDaUrl,
    atribuicaoDoRegistro,
    comoConheceuValido,
    formatarNotaAtribuicao,
    linkInscricaoCampanha,
    rotuloOrigem,
} from './attribution'

const url = atribuicaoDaUrl('?utm_source=facebook&utm_medium=paid&utm_campaign=dna-2026&fbclid=AbC123&origem=outra')
assert.equal(url.utmSource, 'facebook')
assert.equal(url.utmMedium, 'paid')
assert.equal(url.utmCampaign, 'dna-2026')
assert.equal(url.fbclid, 'AbC123')
assert.equal(url.origem, 'outra')

const link = linkInscricaoCampanha('?utm_source=ig&utm_medium=cpc&fbclid=XYZ&lixo=1')
assert.equal(link, '/inscricao?evento=dna-2026&origem=anuncio-meta&utm_source=ig&utm_medium=cpc&fbclid=XYZ')

const semUtm = linkInscricaoCampanha('')
assert.equal(semUtm, '/inscricao?evento=dna-2026&origem=anuncio-meta')

assert.equal(comoConheceuValido('Igreja'), true)
assert.equal(comoConheceuValido('Outdoor'), false)

const nota = formatarNotaAtribuicao({
    origem: 'anuncio-meta',
    utmSource: 'ig',
    utmMedium: null,
    utmCampaign: 'dna',
    fbclid: null,
    comoConheceu: 'Panfleto',
})
assert.equal(nota, 'Atribuição: origem=anuncio-meta; como_conheceu=Panfleto; utm_source=ig; utm_campaign=dna')
assert.deepEqual(atribuicaoDaNota(`Casal — cônjuge: Ana\n${nota}`), {
    origem: 'anuncio-meta',
    utmSource: 'ig',
    utmMedium: null,
    utmCampaign: 'dna',
    fbclid: null,
    comoConheceu: 'Panfleto',
})

const daColuna = atribuicaoDoRegistro({ origem: 'anuncio-meta', como_conheceu: 'Igreja', notes: nota })
assert.equal(daColuna.origem, 'anuncio-meta')
assert.equal(daColuna.comoConheceu, 'Igreja')
assert.equal(daColuna.viaNota, false)

const daNota = atribuicaoDoRegistro({ notes: nota })
assert.equal(daNota.origem, 'anuncio-meta')
assert.equal(daNota.viaNota, true)
assert.equal(rotuloOrigem('anuncio-meta'), 'Anúncio Meta')
assert.equal(rotuloOrigem(null), '—')

const sujo = atribuicaoDaUrl('?utm_source=' + encodeURIComponent('ig<script>'))
assert.equal(sujo.utmSource?.includes('<'), false)

console.log('ok')
