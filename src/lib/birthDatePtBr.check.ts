// Self-check: npx esbuild src/lib/birthDatePtBr.check.ts --bundle --platform=node | node
import assert from 'node:assert'
import { birthDateValidityMessage, brToIso, isoToBr, maskBirthDate } from './birthDatePtBr'

assert.equal(isoToBr('1998-03-07'), '07/03/1998')
assert.equal(isoToBr(''), '')
assert.equal(isoToBr('07/03/1998'), '')

assert.equal(maskBirthDate('07031998'), '07/03/1998')
assert.equal(maskBirthDate('07/03/1998'), '07/03/1998')
assert.equal(maskBirthDate('1998-03-07'), '07/03/1998')
assert.equal(maskBirthDate('7'), '7')

assert.equal(brToIso('07/03/1998'), '1998-03-07')
assert.equal(brToIso('07/03'), '')
assert.equal(brToIso('31/02/2000'), '')
assert.equal(brToIso('29/02/2000'), '2000-02-29')
assert.equal(brToIso('29/02/2001'), '')

assert.equal(birthDateValidityMessage(''), '')
assert.equal(birthDateValidityMessage('07/03/1998'), '')
assert.equal(birthDateValidityMessage(isoToBr('1998-03-07')), '')
assert.equal(birthDateValidityMessage('31/02/2000'), 'Informe a data no formato dd/mm/aaaa.')
assert.equal(birthDateValidityMessage('07/03'), 'Informe a data no formato dd/mm/aaaa.')

console.log('ok')
