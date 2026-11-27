import { useMemo, useState } from 'react'
import { Activity, ArrowRight, ArrowUpRight, AudioLines, Building2, CircleHelp, Clock3, FileCheck2, Files, FlaskConical, LayoutDashboard, Network, ScanLine, Search, ShieldCheck, ShieldHalf, SlidersHorizontal } from 'lucide-react'
import { byId, defaultThreshold, invoices } from './demo'
import Detail from './Detail'
import { advanceReview } from './review'
import type { Review } from './review'
import { scoreInvoice } from './risk'
import { InvoiceCheck, PayeeNetwork, Settings } from './Tools'
import { BillTable, wholeGbp } from './ui'
import type { Row, Status } from './ui'

const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, subtitle: 'Monitor your payment approvals and catch risky invoices before they leave.' },
  { id: 'payments', label: 'Payment runs', icon: Files, subtitle: 'Review screened supplier bills before they’re approved for payment.' },
  { id: 'check', label: 'Check an invoice', icon: ScanLine, subtitle: 'Try the approval gate on a sample supplier invoice. Scores update as you type.' },
  { id: 'network', label: 'Payee network', icon: Network, subtitle: 'Explore the demo network of known-good supplier bank fingerprints.' },
  { id: 'settings', label: 'Settings', icon: SlidersHorizontal, subtitle: 'Tune when Bastion holds a bill for verification.' },
] as const
type Page = typeof navigation[number]['id']
const filters = ['All bills', 'On hold', 'Passed', 'Rejected'] as const
type Filter = typeof filters[number]
const latestRun = 'RUN–024'

function HeroArtwork() {
  return <svg className="hero-art" viewBox="0 0 450 210" fill="none" aria-hidden="true">
    <defs><pattern id="hero-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0v27" stroke="#9FE7DD" strokeOpacity=".13" /></pattern><radialGradient id="grid-glow"><stop stopColor="white" /><stop offset="1" stopColor="white" stopOpacity="0" /></radialGradient><mask id="grid-mask"><ellipse cx="280" cy="107" rx="205" ry="138" fill="url(#grid-glow)" /></mask><linearGradient id="shield-face" x1="230" y1="36" x2="325" y2="169" gradientUnits="userSpaceOnUse"><stop stopColor="#3DD9BE" stopOpacity=".32" /><stop offset="1" stopColor="#3DD9BE" stopOpacity=".04" /></linearGradient></defs>
    <path d="M0 0h450v210H0z" fill="url(#hero-grid)" mask="url(#grid-mask)" />
    <circle cx="281" cy="104" r="94" stroke="#74E4D2" strokeOpacity=".15" /><circle cx="281" cy="104" r="77" stroke="#74E4D2" strokeOpacity=".27" strokeDasharray="3 5" /><circle cx="281" cy="104" r="59" stroke="#74E4D2" strokeOpacity=".2" />
    <path d="M181 70h-25l-15 15h-37m278 43h24l14-14h28M193 151h-38l-12 12h-22m240-113h37l10 12h32" stroke="#74E4D2" strokeOpacity=".33" />
    <path d="M281 47c16 10 33 16 48 20v35c0 28-17 47-48 62-31-15-48-34-48-62V67c15-4 32-10 48-20Z" fill="url(#shield-face)" stroke="#8AF0DD" strokeWidth="1.5" /><path d="M281 57c12 7 26 12 39 16v29c0 23-13 39-39 52-26-13-39-29-39-52V73c13-4 27-9 39-16Z" stroke="#8AF0DD" strokeOpacity=".37" />
    <path d="m264 104 12 12 24-25" stroke="#8AF0DD" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="104" cy="85" r="3" fill="#8AF0DD" /><circle cx="121" cy="163" r="2" fill="#8AF0DD" fillOpacity=".6" /><circle cx="440" cy="62" r="2" fill="#8AF0DD" /><circle cx="363" cy="151" r="3" fill="#8AF0DD" />
  </svg>
}

export default function App() {
  const [page, setPage] = useState<Page>('overview')
  const [selected, setSelected] = useState<string | null>(null)
  const [threshold, setThreshold] = useState(defaultThreshold)
  const [reviews, setReviews] = useState<Record<string, readonly Review[]>>({})
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('All bills')
  const assessment = useMemo(() => {
    const start = performance.now()
    const items = invoices.map(invoice => ({ invoice, ...scoreInvoice(invoice, byId[invoice.supplierId]) }))
    return { items, averageMs: (performance.now() - start) / items.length }
  }, [])
  const rows: Row[] = assessment.items.map(row => {
    const step = reviews[row.invoice.id]?.at(-1)
    const status: Status = step === 'rejected' ? 'Rejected' : step === 'confirmed' ? 'Cleared' : step === 'escalated' ? 'Escalated' : step === 'contacted' || row.score >= threshold ? 'Hold' : 'Pass'
    return { ...row, status }
  })
  const held = rows.filter(row => row.status === 'Hold' || row.status === 'Escalated')
  const protectedTotal = rows.reduce((sum, row) => sum + (['Hold', 'Escalated', 'Rejected'].includes(row.status) ? row.invoice.amount : 0), 0)
  const active = navigation.find(item => item.id === page)!
  const selectedRow = rows.find(row => row.invoice.id === selected)
  const visible = rows.filter(({ invoice, status }) => {
    const match = filter === 'All bills' || (filter === 'On hold' && (status === 'Hold' || status === 'Escalated')) || (filter === 'Passed' && (status === 'Pass' || status === 'Cleared')) || (filter === 'Rejected' && status === 'Rejected')
    return match && `${invoice.id} ${byId[invoice.supplierId].name} ${invoice.domain}`.toLowerCase().includes(query.trim().toLowerCase())
  })
  const metrics = [
    { title: 'Bills screened', value: rows.length, icon: FileCheck2, foot: 'In the latest payment run', tone: 'blue' },
    { title: 'Value protected', value: wholeGbp.format(protectedTotal), icon: ShieldCheck, foot: 'Value blocked from approval', tone: 'teal' },
    { title: 'Active holds', value: held.length, icon: Clock3, foot: 'Awaiting verification', tone: 'amber' },
    { title: 'Avg. check time', value: assessment.averageMs < 1 ? '< 1 ms' : `${assessment.averageMs.toFixed(1)} ms`, icon: Activity, foot: 'Measured in this browser', tone: 'violet' },
  ]
  function navigate(next: Page, nextFilter: Filter = 'All bills') {
    setPage(next)
    setFilter(nextFilter)
    setQuery('')
    window.scrollTo(0, 0)
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" aria-label="Bastion overview" onClick={() => navigate('overview')}><span className="brand-mark"><ShieldHalf size={23} /></span><span>Bastion<small>PAYMENT FIREWALL</small></span></button>
      <div className="workspace"><span className="workspace-icon"><Building2 size={17} /></span><div><strong>Meridian Works</strong><small>Demo workspace</small></div></div>
      <nav aria-label="Workspace"><p>WORKSPACE</p>{navigation.map(({ id, label, icon: Icon }) => <button key={id} className={id === page ? 'nav-item active' : 'nav-item'} aria-label={label} title={label} aria-current={id === page ? 'page' : undefined} onClick={() => navigate(id)}><Icon size={18} /><span>{label}</span>{id === 'payments' && held.length > 0 && <span className="nav-count">{held.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><CircleHelp size={17} /><div><strong>Demo environment</strong><small>No live accounts connected</small></div></div><div className="profile"><span>PS</span><div><strong>Priya Shah</strong><small>Finance approver</small></div></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{active.label}</strong></div><span className="demo-pill"><FlaskConical size={14} /> Demo mode</span></header>
      <div className="content" key={page}>
        <div className="page-heading"><div><p className="page-kicker">PAYMENT FIREWALL FOR UK BUSINESSES</p><h1>{page === 'overview' ? 'Payment overview' : active.label}</h1><p>{active.subtitle}</p></div>{page === 'overview' && <button className="button primary" onClick={() => navigate('check')}><ScanLine size={17} /> Check an invoice</button>}</div>
        {page === 'overview' && <>
          <section className="hero"><div className="hero-copy"><span className="hero-label"><span className="dot" /> APPROVAL GATE ACTIVE</span><h2>Stop invoice fraud<br />before money moves.</h2><p>Every supplier bill is screened before approval.</p></div><HeroArtwork /><div className="hero-tag"><AudioLines size={14} /> Local screening</div></section>
          <div className="metrics">{metrics.map(({ title, value, icon: Icon, foot, tone }) => <section className="metric panel" key={title}><div className="metric-head"><span className={`metric-icon ${tone}`}><Icon size={18} /></span><h2>{title}</h2></div><p className="metric-value">{value}</p><p className="metric-foot">{foot}</p></section>)}</div>
          <section className="panel payment-panel"><div className="section-heading padded"><div><div className="section-title"><h2>Latest payment run</h2><span className="run-label">{latestRun}</span></div><p>Simulated Xero bills · 27 Nov 2026</p></div><button className="button secondary" onClick={() => navigate('payments')}>View payment run <ArrowRight size={15} /></button></div><BillTable rows={rows.slice(0, 5)} onOpen={setSelected} /><div className="panel-footer">Showing 5 of {rows.length} invoices <button onClick={() => navigate('payments', 'On hold')}>Review active holds <ArrowUpRight size={14} /></button></div></section>
        </>}
        {page === 'payments' && <section className="panel payment-panel"><div className="section-heading padded"><div><div className="section-title"><h2>November supplier run</h2><span className="run-label">{latestRun}</span></div><p>Simulated Xero bills · 27 Nov 2026 · {rows.length} invoices</p></div><span className="count-pill"><span className="dot" /> {held.length} on hold</span></div><div className="table-tools"><div className="filters" aria-label="Filter invoices">{filters.map(item => <button className={filter === item ? 'selected' : ''} aria-pressed={filter === item} key={item} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="search"><Search size={16} /><input aria-label="Search bills" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search bills…" /></label></div><BillTable rows={visible} onOpen={setSelected} /></section>}
        {page === 'check' && <InvoiceCheck threshold={threshold} />}
        {page === 'network' && <PayeeNetwork />}
        {page === 'settings' && <Settings threshold={threshold} onChange={setThreshold} />}
        <footer className="content-footer"><ShieldCheck size={15} /> Bastion demo <span>·</span> Fictional suppliers, bills and approval events</footer>
      </div>
    </main>
    {selectedRow && <Detail key={selectedRow.invoice.id} row={selectedRow} history={reviews[selectedRow.invoice.id] ?? []} onClose={() => setSelected(null)} onAction={action => setReviews(current => ({ ...current, [selectedRow.invoice.id]: advanceReview(current[selectedRow.invoice.id] ?? [], action) }))} />}
  </div>
}
