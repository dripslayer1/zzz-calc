import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseNumber } from './parseNumber.ts'

test('typed numbers in any digit style', () => {
  assert.equal(parseNumber('2091'), 2091)
  assert.equal(parseNumber('٢٠٩١'), 2091) // Arabic-Indic
  assert.equal(parseNumber('۲۰۹۱'), 2091) // Persian
  assert.equal(parseNumber('٧٢٫٥'), 72.5) // Arabic decimal separator
  assert.equal(parseNumber('72,5'), 72.5)
  assert.equal(parseNumber(' 1 234 '), 1234)
  assert.equal(parseNumber('-20'), -20)
  assert.equal(parseNumber('−20'), -20) // minus sign
  assert.equal(parseNumber('.5'), 0.5)
  assert.equal(parseNumber('3.'), 3)
})

test('half-typed text is not a number yet', () => {
  for (const t of ['', '-', '.', 'abc', '1.2.3', '12a']) assert.equal(parseNumber(t), null, t)
})
