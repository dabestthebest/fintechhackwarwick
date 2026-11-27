import type { Invoice, Supplier } from './risk.ts'

const supplier = (id: string, name: string, companyNumber: string, domain: string, sortCode: string, account: string, base: number, firms: number): Supplier => ({
  id, name, companyNumber, domain: `${domain}.example`, bank: { sortCode, account }, firms,
  history: [base * .89, base, base * 1.13, base * .96, base * 1.04],
  contact: { name: id === 'hartwell' ? 'Maya Clarke' : 'Supplier accounts team', email: `accounts@${domain}.example`, phone: '+44 7700 900 042' },
})

export const suppliers = [
  supplier('hartwell', 'Hartwell Industrial Ltd', '09148236', 'hartwell-industrial', '00-21-43', '00001234', 14500, 18),
  supplier('northline', 'Northline Logistics Ltd', '08236519', 'northline', '00-31-52', '00002345', 6400, 12),
  supplier('shore', 'Shorefield IT Services Ltd', '10627540', 'shorefield-it', '00-32-53', '00003456', 3400, 9),
  supplier('apex', 'Apex Electrical Ltd', '07416382', 'apex-electrical', '00-33-54', '00004567', 8000, 14),
  supplier('bright', 'Brightwell Print Ltd', '11120738', 'brightwell-print', '00-34-55', '00005678', 1250, 5),
  supplier('meridian', 'Meridian Office Supplies Ltd', '10387246', 'meridian-office', '00-35-56', '00006789', 5900, 22),
  supplier('cobalt', 'Cobalt Facilities Ltd', '09318024', 'cobalt-facilities', '00-36-57', '00007890', 2700, 7),
  supplier('fenwick', 'Fenwick Tooling Ltd', '11427173', 'fenwick-tooling', '00-37-58', '00008901', 4830, 6),
  supplier('ashdown', 'Ashdown Packaging Ltd', '08824063', 'ashdown-packaging', '00-38-59', '00009012', 1970, 11),
  supplier('orbit', 'Orbit Telecoms Ltd', '11526097', 'orbit-telecoms', '00-39-60', '00009123', 940, 4),
]

export const byId = Object.fromEntries(suppliers.map(item => [item.id, item]))
export const approver = 'Priya Shah'
export const defaultThreshold = 40

export function knownInvoice(item: Supplier, amount = item.history[1]): Invoice {
  return { id: '', supplierId: item.id, payee: item.name, domain: item.domain, bank: item.bank, amount, message: 'Please find our invoice attached for the usual payment run.' }
}

const normal = (id: string, invoiceId: string, amount?: number): Invoice => ({ ...knownInvoice(byId[id], amount), id: invoiceId })

export const invoices: Invoice[] = [
  { ...normal('hartwell', 'INV-2481', 68000), domain: 'hartwe11-industrial.example', bank: { sortCode: '00-65-43', account: '00005551' }, message: 'Our bank details have changed. Please pay immediately. This is urgent; do not call.' },
  normal('northline', 'INV-2480', 6480),
  normal('shore', 'INV-2479', 3420),
  normal('apex', 'INV-2478', 8240),
  normal('bright', 'INV-2477', 1215),
  { ...normal('meridian', 'INV-2476', 8930), bank: { sortCode: '00-35-56', account: '00005880' }, message: 'Please use the new account on this invoice. Payment is due immediately.' },
  normal('cobalt', 'INV-2475', 2680),
  normal('fenwick', 'INV-2474'),
  normal('ashdown', 'INV-2473'),
  normal('orbit', 'INV-2472'),
]
