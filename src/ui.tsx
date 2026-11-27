import { AlertCircle, Check, ChevronRight, CircleAlert, ShieldCheck } from 'lucide-react'
import { byId } from './demo'
import type { Check as RiskCheck, Invoice } from './risk'

export type Status = 'Pass' | 'Hold' | 'Escalated' | 'Cleared' | 'Rejected'
export type Row = { invoice: Invoice; checks: RiskCheck[]; score: number; status: Status }

export const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
export const wholeGbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 })
export const initial = (name: string) => name.split(' ').slice(0, 2).map(word => word[0]).join('')

export function StatusBadge({ status }: { status: Status }) {
  const tone = status === 'Hold' || status === 'Escalated' ? 'amber' : status === 'Rejected' ? 'red' : 'green'
  return <span className={`status ${tone}`}><span className="dot" />{status}</span>
}

export function RiskMeter({ score }: { score: number }) {
  const tone = score >= 70 ? 'red' : score >= 30 ? 'amber' : 'green'
  return <span className={`risk ${tone}`}><span className="risk-track"><span style={{ width: `${score}%` }} /></span><strong>{score}</strong><span className="risk-max">/ 100</span></span>
}

export function CheckList({ checks }: { checks: RiskCheck[] }) {
  return <ul className="checks">{checks.map(item => {
    const Icon = item.severity === 'pass' ? Check : item.severity === 'warn' ? AlertCircle : CircleAlert
    return <li key={item.label}><span className={`check-icon ${item.severity}`}><Icon size={15} /></span><div><strong>{item.label}</strong><p>{item.detail}</p></div><span className={`check-label ${item.severity}`}>{item.severity}</span></li>
  })}</ul>
}

export function BillTable({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  if (!rows.length) return <div className="empty"><ShieldCheck size={28} /><strong>No matching bills</strong><span>Try a different search or status filter.</span></div>
  return <div className="table-scroll"><table><thead><tr><th>Supplier</th><th>Invoice</th><th>Amount</th><th>Risk score</th><th>Status</th><th><span className="sr-only">Review</span></th></tr></thead><tbody>
    {rows.map(({ invoice, score, status }) => {
      const supplier = byId[invoice.supplierId]
      return <tr key={invoice.id} onClick={() => onOpen(invoice.id)}><td><div className="supplier-cell"><span className={`supplier-icon color-${supplier.id}`}>{initial(supplier.name)}</span><span><strong>{supplier.name}</strong><small>{supplier.id === 'hartwell' ? 'Illustrative Coventry case' : supplier.domain}</small></span></div></td><td><span className="id-text">{invoice.id}</span></td><td className="amount">{gbp.format(invoice.amount)}</td><td><RiskMeter score={score} /></td><td><StatusBadge status={status} /></td><td><button className="row-button" aria-label={`Review ${invoice.id} for ${supplier.name}`} onClick={event => { event.stopPropagation(); onOpen(invoice.id) }}><ChevronRight size={17} /></button></td></tr>
    })}
  </tbody></table></div>
}
