import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byId, defaultThreshold, invoices, knownInvoice } from './demo.ts'
import { fingerprint, scoreInvoice } from './risk.ts'

test('routine bills clear and the illustrative Coventry invoice is held', () => {
  const normal = scoreInvoice(invoices[1], byId.northline)
  assert.equal(normal.score, 0)
  assert.deepEqual(normal.checks.map(check => check.severity), ['pass', 'pass', 'pass', 'pass', 'pass'])
  const fraud = scoreInvoice(invoices[0], byId.hartwell)
  assert.equal(fraud.score, 100)
  assert.deepEqual(fraud.checks.map(check => check.severity), ['fail', 'fail', 'pass', 'fail', 'fail'])
  assert.equal(invoices.filter(invoice => scoreInvoice(invoice, byId[invoice.supplierId]).score >= defaultThreshold).length, 2)
})

test('formatting does not count as drift, but payee, amount and pressure changes contribute', () => {
  const item = byId.hartwell
  const result = scoreInvoice({ ...knownInvoice(item), payee: 'Different Ltd', amount: 19000, bank: { ...item.bank, sortCode: '002143' }, message: 'Please pay immediately.' }, item)
  assert.equal(result.score, 50)
  assert.deepEqual(result.checks.map(check => check.severity), ['pass', 'pass', 'fail', 'warn', 'warn'])
})

test('the network fingerprint is full SHA-256 and independent of bank formatting', async () => {
  const raw = byId.hartwell.bank
  const full = await fingerprint(raw)
  assert.match(full, /^[0-9a-f]{64}$/)
  assert.equal(full, await fingerprint({ ...raw, sortCode: '002143' }))
  assert.notEqual(full, await fingerprint(invoices[0].bank))
})
