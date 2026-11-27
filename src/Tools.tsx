import { useEffect, useMemo, useState } from 'react'
import { Fingerprint, FlaskConical, Network, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { byId, defaultThreshold, invoices, knownInvoice, suppliers } from './demo'
import { fingerprint, scoreInvoice, validBank } from './risk'
import type { Invoice } from './risk'
import { CheckList, initial, RiskMeter, StatusBadge } from './ui'

export function InvoiceCheck({ threshold }: { threshold: number }) {
  const [draft, setDraft] = useState(() => knownInvoice(suppliers[0]))
  const supplier = byId[draft.supplierId]
  const result = useMemo(() => scoreInvoice(draft, supplier), [draft, supplier])
  const incomplete = !draft.payee.trim() || !draft.domain.trim() || !validBank(draft.bank) || !(draft.amount > 0)
  const update = (fields: Partial<Invoice>) => setDraft(current => ({ ...current, ...fields }))

  return <div className="tool-grid">
    <form className="panel tool-panel" onSubmit={event => event.preventDefault()}>
      <div className="section-heading"><div><h2>Invoice inputs</h2><p>Use sample details or change any field to see the score update.</p></div><button type="button" className="button secondary" onClick={() => setDraft(invoices[0])}><FlaskConical size={15} /> Load £68k example</button></div>
      <div className="form-grid">
        <label className="span-two">Supplier<select value={draft.supplierId} onChange={event => setDraft(knownInvoice(byId[event.target.value]))}>{suppliers.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Payee name<input value={draft.payee} onChange={event => update({ payee: event.target.value })} /></label>
        <label>Sender domain<input value={draft.domain} onChange={event => update({ domain: event.target.value })} /></label>
        <label>Sort code<input inputMode="numeric" value={draft.bank.sortCode} onChange={event => update({ bank: { ...draft.bank, sortCode: event.target.value } })} /></label>
        <label>Account number<input inputMode="numeric" value={draft.bank.account} onChange={event => update({ bank: { ...draft.bank, account: event.target.value } })} /></label>
        <label className="span-two">Amount (£)<input type="number" min="0.01" step="0.01" value={Number.isNaN(draft.amount) ? '' : draft.amount} onChange={event => update({ amount: event.target.valueAsNumber })} /></label>
        <label className="span-two">Invoice email text<textarea rows={4} value={draft.message} onChange={event => update({ message: event.target.value })} /></label>
      </div>
      <p className="panel-hint"><ShieldCheck size={16} /> Nothing here is uploaded or added to the payment run.</p>
    </form>
    <section className="panel tool-panel"><div className="section-heading"><div><h2>Live assessment</h2><p>Same five checks as the approval gate.</p></div><span className="live-label"><span className="dot" /> Live</span></div><div className="live-score" aria-live="polite"><RiskMeter score={result.score} />{incomplete ? <span className="status amber">Incomplete</span> : <StatusBadge status={result.score >= threshold ? 'Hold' : 'Pass'} />}</div><CheckList checks={result.checks} /></section>
  </div>
}

export function PayeeNetwork() {
  const [items, setItems] = useState<string[]>([])
  const [error, setError] = useState(false)
  useEffect(() => {
    let mounted = true
    void Promise.all(suppliers.map(item => fingerprint(item.bank))).then(
      values => { if (mounted) setItems(values) },
      () => { if (mounted) setError(true) },
    )
    return () => { mounted = false }
  }, [])

  return <>
    <div className="network-banner"><span className="network-icon"><Network size={24} /></span><div><h2>Recognise a supplier before the first payment</h2><p>Link a known-good bank fingerprint to a public company number. A new account won’t match the existing fingerprint.</p></div><span className="algorithm"><Fingerprint size={15} /> SHA-256</span></div>
    <section className="panel"><div className="section-heading padded"><div><h2>Known-good payees</h2><p>Illustrative network records and firm counts. Raw bank details aren’t shown here.</p></div><span className="count-pill">{suppliers.length} payees</span></div>
      {error && <p className="network-error" role="alert">WebCrypto requires a secure context. Open the demo on localhost or HTTPS to see fingerprints.</p>}
      <div className="table-scroll"><table><thead><tr><th>Registered supplier</th><th>Company number</th><th>Bank fingerprint</th><th>Network coverage</th></tr></thead><tbody>{suppliers.map((item, index) => <tr key={item.id}><td><div className="supplier-cell"><span className={`supplier-icon color-${item.id}`}>{initial(item.name)}</span><strong>{item.name}</strong></div></td><td><span className="id-text">{item.companyNumber}</span></td><td>{items[index] ? <details className="hash"><summary title="Expand full fingerprint">{items[index].slice(0, 16)}…</summary><code>{items[index]}</code></details> : <span className="id-text">{error ? 'Unavailable' : 'Calculating…'}</span>}</td><td><span className="network-seen"><span className="dot" /> Seen at {item.firms} firms</span></td></tr>)}</tbody></table></div>
    </section>
  </>
}

export function Settings({ threshold, onChange }: { threshold: number; onChange: (value: number) => void }) {
  return <section className="panel tool-panel settings-panel"><div className="section-heading"><div><h2>Hold threshold</h2><p>Bills with a score at or above this number are held for verification.</p></div><span className="network-icon"><SlidersHorizontal size={21} /></span></div><label className="range-label" htmlFor="threshold">Risk score <strong>{threshold} / 100</strong></label><input id="threshold" type="range" min="10" max="100" step="1" value={threshold} onChange={event => onChange(event.target.valueAsNumber)} /><div className="range-scale"><span>10 · More holds</span><span>100 · Fewer holds</span></div><p className="panel-hint">Changes apply to unreviewed bills and the live invoice checker. In-progress reviews stay blocked.</p><button className="button secondary" onClick={() => onChange(defaultThreshold)}>Reset to default</button></section>
}
