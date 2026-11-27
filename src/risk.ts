export type Bank = { sortCode: string; account: string }

export type Supplier = {
  id: string
  name: string
  companyNumber: string
  domain: string
  bank: Bank
  history: readonly number[]
  contact: { name: string; email: string; phone: string }
  firms: number
}

export type Invoice = {
  id: string
  supplierId: string
  payee: string
  domain: string
  bank: Bank
  amount: number
  message: string
}

type Severity = 'pass' | 'warn' | 'fail'
export type Check = { label: string; severity: Severity; detail: string; points: number }

const digits = (value: string) => value.replace(/\D/g, '')
export const bankKey = (bank: Bank) => digits(bank.sortCode) + digits(bank.account)
export const validBank = (bank: Bank) => digits(bank.sortCode).length === 6 && digits(bank.account).length === 8
const normalizeName = (value: string) => value.toLowerCase().replace(/\bltd\b/g, 'limited').replace(/[^a-z0-9]/g, '')
const normalizeDomain = (value: string) => value.trim().toLowerCase().split('@').at(-1)!.replace(/\.$/, '')
const homoglyphs: Record<string, string> = { '0': 'o', '1': 'l', 'і': 'i', 'а': 'a', 'о': 'o', 'е': 'e', 'с': 'c' }
const skeleton = (value: string) => value.normalize('NFKC').replace(/[01іаоес]/g, char => homoglyphs[char])

function distance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(row[j - 1] + 1, previous[j] + 1, previous[j - 1] + Number(a[i - 1] !== b[j - 1]))
    }
    previous = row
  }
  return previous[b.length]
}

const pressure = [/\burgent(?:ly)?\b/i, /\b(?:today only|same day|immediately|by close of business)\b/i, /\b(?:keep (?:this|it) confidential|do not (?:call|tell|share)|don't (?:call|tell|share)|skip (?:the )?(?:usual )?approval)\b/i]
const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 })

export function scoreInvoice(invoice: Invoice, supplier: Supplier) {
  const check = (label: string, severity: Severity, detail: string, points = 0): Check => ({ label, severity, detail, points })
  const bank = !validBank(invoice.bank)
    ? check('Bank detail drift', 'fail', 'A UK sort code and account number must be 6 and 8 digits.', 45)
    : bankKey(invoice.bank) !== bankKey(supplier.bank)
      ? check('Bank detail drift', 'fail', 'The sort code or account number differs from this supplier’s known-good record.', 45)
      : check('Bank detail drift', 'pass', 'The sort code and account number match the supplier record.')

  const domain = normalizeDomain(invoice.domain)
  const known = normalizeDomain(supplier.domain)
  const lookalike = !!domain && distance(skeleton(domain).slice(0, 253), skeleton(known)) <= 2
  const sender = domain === known
    ? check('Sender authenticity', 'pass', `Sender domain matches ${known}.`)
    : lookalike
      ? check('Sender authenticity', 'fail', `${domain} looks like ${known}, but is not the registered supplier domain.`, 32)
      : check('Sender authenticity', 'warn', `Sender domain does not match ${known}.`, 18)

  const identity = normalizeName(invoice.payee) === normalizeName(supplier.name)
    ? check('Companies House identity', 'pass', `Payee matches the demo registered name for company ${supplier.companyNumber}.`)
    : check('Companies House identity', 'fail', `Payee differs from the demo registered name: ${supplier.name}.`, 30)

  const avg = supplier.history.reduce((sum, amount) => sum + amount, 0) / supplier.history.length
  const variance = supplier.history.reduce((sum, amount) => sum + (amount - avg) ** 2, 0) / supplier.history.length
  const z = (invoice.amount - avg) / Math.max(Math.sqrt(variance), avg / 10, 1)
  const behavior = !Number.isFinite(invoice.amount) || invoice.amount <= 0
    ? check('Supplier behaviour', 'fail', 'Enter a positive invoice amount.', 24)
    : z >= 5
      ? check('Supplier behaviour', 'fail', `Amount is unusually high against the supplier’s average of ${money.format(avg)}.`, 22)
      : z >= 2.5
        ? check('Supplier behaviour', 'warn', `Amount is higher than the supplier’s average of ${money.format(avg)}.`, 12)
        : check('Supplier behaviour', 'pass', `Amount is consistent with the supplier’s payment history (average ${money.format(avg)}).`)

  const signals = pressure.flatMap(pattern => invoice.message.match(pattern)?.[0] ?? [])
  const wording = signals.length
    ? check('Pressure signals', signals.length > 1 ? 'fail' : 'warn', `Flagged language: ${signals.map(signal => `“${signal}”`).join(', ')}.`, signals.length > 1 ? 12 : 8)
    : check('Pressure signals', 'pass', 'No urgency or secrecy language detected.')

  const checks = [bank, sender, identity, behavior, wording]
  return { checks, score: Math.min(100, checks.reduce((sum, item) => sum + item.points, 0)) }
}

export async function fingerprint(bank: Bank) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bankKey(bank)))
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}
