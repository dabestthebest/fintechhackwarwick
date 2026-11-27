import { useEffect, useRef } from 'react'
import { ArrowUpRight, Building2, Check, CircleAlert, Clock3, Fingerprint, MailCheck, ShieldCheck, X } from 'lucide-react'
import { approver, byId } from './demo'
import type { Review } from './review'
import { CheckList, gbp, RiskMeter, StatusBadge } from './ui'
import type { Row } from './ui'

const steps: Record<Review, { title: string; detail: string }> = {
  contacted: { title: 'Verification sent', detail: 'Simulated SMS and email to the supplier contacts on file.' },
  escalated: { title: `Assigned to ${approver}`, detail: 'Finance approver notified (simulation). Approval remains blocked.' },
  confirmed: { title: 'Details confirmed', detail: 'Verification recorded. Bill is cleared for approval in this demo; no money is sent.' },
  rejected: { title: 'Details rejected', detail: 'Verification recorded. The approval gate remains blocked.' },
}

export default function Detail({ row, history, onAction, onClose }: { row: Row; history: readonly Review[]; onAction: (action: Review) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  const { invoice, checks, score, status } = row
  const supplier = byId[invoice.supplierId]
  const last = history.at(-1)
  const hasHold = status !== 'Pass'

  return <dialog ref={dialog} className="drawer" aria-labelledby="invoice-heading" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="drawer-inner">
      <header className="drawer-top"><div><span className="eyebrow"><Fingerprint size={14} /> Invoice review</span><h2 id="invoice-heading">{invoice.id}</h2></div><button autoFocus className="icon-button" aria-label="Close invoice review" onClick={onClose}><X size={20} /></button></header>
      <div className="invoice-overview">
        <div className="invoice-title"><span className="invoice-icon"><Building2 size={21} /></span><div><strong>{supplier.name}</strong><small>{invoice.domain}</small></div><StatusBadge status={status} /></div>
        <div className="invoice-values"><div><small>Invoice amount</small><strong>{gbp.format(invoice.amount)}</strong></div><div><small>Risk score</small><RiskMeter score={score} /></div></div>
        <div className="bank-line"><span>On invoice · demo bank details</span><code>{invoice.bank.sortCode} / {invoice.bank.account}</code></div>
      </div>
      {supplier.id === 'hartwell' && <div className="note"><CircleAlert size={17} /><span><strong>Illustrative Coventry example, not a real case.</strong> A lookalike sender asks a 40-person firm to redirect a £68,000 supplier payment.</span></div>}
      <section className="drawer-section"><h3>Risk assessment <span>5 checks</span></h3><CheckList checks={checks} /></section>
      <section className="drawer-section"><h3>Approval timeline</h3><ol className="timeline">
        <li><span><ShieldCheck size={15} /></span><div><strong>Invoice screened</strong><p>Five checks completed locally before approval.</p></div></li>
        {hasHold && <li><span><Clock3 size={15} /></span><div><strong>Approval blocked</strong><p>Risk threshold met. Out-of-band verification queued.</p></div></li>}
        {history.map(step => <li key={step}><span>{step === 'contacted' ? <MailCheck size={15} /> : step === 'escalated' ? <ArrowUpRight size={15} /> : step === 'confirmed' ? <Check size={15} /> : <X size={15} />}</span><div><strong>{steps[step].title}</strong><p>{steps[step].detail}</p></div></li>)}
        {!hasHold && <li><span><Check size={15} /></span><div><strong>Ready for approval</strong><p>No hold required at the current threshold.</p></div></li>}
      </ol></section>
      {(status === 'Hold' || status === 'Escalated') && <section className="drawer-section verify-box"><h3>Out-of-band verification</h3><p>Uses the trusted supplier contact already on file, never the address on the invoice.</p><div className="contact"><strong>{supplier.contact.name}</strong><span>{supplier.contact.email} · {supplier.contact.phone}</span></div><div className="actions">
        {!last && <button className="button primary" onClick={() => onAction('contacted')}><MailCheck size={16} /> Simulate SMS + email</button>}
        {last && <><button className="button primary" onClick={() => onAction('confirmed')}>{last === 'escalated' ? 'Approver: confirm' : 'Supplier confirms'}</button><button className="button danger" onClick={() => onAction('rejected')}>{last === 'escalated' ? 'Approver: reject' : 'Supplier rejects'}</button></>}
        {last === 'contacted' && <button className="button secondary" onClick={() => onAction('escalated')}>Escalate to {approver} <ArrowUpRight size={15} /></button>}
      </div></section>}
      <div className="drawer-foot">Demo workflow · No messages or payments are actually sent</div>
    </div>
  </dialog>
}
