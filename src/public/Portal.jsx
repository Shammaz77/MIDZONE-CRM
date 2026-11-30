import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LogOut, FileText, Ticket, PenLine, CreditCard, Building2, CheckCircle2, Globe, AlertTriangle, LayoutGrid, ClipboardCheck, MessagesSquare, Receipt, FileDown, Map, Mail, Lock, ArrowRight, LayoutDashboard, CalendarRange, Wallet, ChevronRight, Phone, ShieldCheck, Sparkles, MapPin, UserCircle2 } from 'lucide-react'
import { useStore, bookingTotals, quoteTotals, contactOf, exhibitionOf, countryOf, coordChecklist, invoiceNo, receiptNo } from '../store'
import { portalUsers, company, TODAY } from '../data'
import { Badge, Field, Modal, Table, KV, printDoc } from '../components/ui'
import CoordPanel from '../components/CoordPanel'
import PricingCards from '../components/PricingCards'
import { InvoiceDoc, ReceiptDoc } from '../components/Docs'
import { money, fmtDate, fmtRange, addDays, daysFromToday, initials } from '../utils'
import logo from '../assets/midpoint-logo.png'
import logoWhite from '../assets/midpoint-logo-white.png'

export default function Portal() {
  const { db } = useStore()
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [user, setUser] = useState(null)
  const [err, setErr] = useState('')
  const contact = user && contactOf(db, user)

  const login = (e) => {
    e?.preventDefault()
    const c = db.contacts.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
    if (!c || !(db.bookings.some((b) => b.contactId === c.id) || db.quotations.some((q) => q.contactId === c.id && q.status !== 'Draft')))
      return setErr('No portal account found for this email. Accounts are created when you receive a proposal or make a booking.')
    setErr(''); setUser(c.id)
  }

  if (!contact) return (
    <div className="pl">
      <aside className="pl-brand">
        <Link to="/book"><img src={logoWhite} alt="Midpoint" className="pl-logo" /></Link>
        <div className="pl-brand-body">
          <span className="pl-eyebrow">Exhibitor portal</span>
          <h1>Everything for your exhibition, in one place.</h1>
          <ul className="pl-points">
            {[[FileText, 'Review and approve proposals'], [PenLine, 'Sign agreements online'], [CreditCard, 'Pay instalments and download invoices'], [ClipboardCheck, 'Complete your exhibitor kit']].map(([I, t]) => <li key={t}><span><I size={16} /></span>{t}</li>)}
          </ul>
        </div>
        <div className="pl-rings"><span /><span /><span /></div>
        <div className="pl-foot">© {new Date().getFullYear()} {company.name}</div>
      </aside>
      <main className="pl-main">
        <div className="pl-top"><img src={logo} alt="Midpoint" className="pl-logo-mobile" /><Link className="btn btn-sm" to="/book"><Globe size={15} /> Book online</Link></div>
        <form className="pl-form" onSubmit={login}>
          <div className="pl-icon"><UserCircle2 size={26} /></div>
          <h2>Welcome back</h2>
          <p className="muted">Sign in to manage your bookings and proposals.</p>
          <label className="pl-input"><Mail size={17} /><input value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} placeholder="you@organisation.com" autoComplete="email" aria-label="Email address" /></label>
          <label className="pl-input"><Lock size={17} /><input type="password" defaultValue="demo1234" aria-label="Password" /></label>
          {err && <div className="pl-error"><AlertTriangle size={15} /> {err}</div>}
          <button className="btn btn-primary pl-submit">Sign in <ArrowRight size={16} /></button>
          <div className="pl-divider"><span>Demo accounts</span></div>
          <div className="pl-demo">
            {portalUsers.map((u) => { const c = contactOf(db, u.contactId); return (
              <button type="button" key={u.email} className={email === u.email ? 'on' : ''} onClick={() => { setEmail(u.email); setErr('') }}>
                <span className="pl-demo-av">{initials(c?.name)}</span><span className="grow"><b>{c?.name}</b><small>{u.email}</small></span>
              </button>
            ) })}
          </div>
          <p className="muted small center" style={{ marginTop: 18 }}>New exhibitor? <Link to="/book" className="link">Book an exhibition</Link> to get an account.</p>
        </form>
      </main>
    </div>
  )
  return <PortalHome contact={contact} onLogout={() => setUser(null)} />
}

const PNAV = [
  { key: 'Overview', short: 'Home', icon: LayoutDashboard },
  { key: 'Proposals', short: 'Proposals', icon: FileText },
  { key: 'My bookings', short: 'Bookings', icon: Ticket },
  { key: 'Exhibitor kit', short: 'Kit', icon: ClipboardCheck },
  { key: 'Packages', short: 'Packages', icon: LayoutGrid },
  { key: 'Company profile', short: 'Profile', icon: Building2 },
]
const SUBTITLE = {
  Overview: 'Your exhibitions, payments and next steps at a glance',
  Proposals: 'Quotations prepared for you by our sales team',
  'My bookings': 'Bookings, payments, invoices and agreements',
  'Exhibitor kit': 'Everything we need from you before the event',
  Packages: 'Request a proposal for an upcoming exhibition',
  'Company profile': 'Your organisation details on file',
}
const firstName = (person) => person.split(' ').filter((w) => !/^(dr|mr|mrs|ms|prof)\.?$/i.test(w))[0] ?? person
const mon = (d) => new Date(d + 'T00:00:00').toLocaleString('en', { month: 'short' })

function PortalHome({ contact, onLogout }) {
  const { db, acceptQuote, updateQuote, addOpportunity, updateContact, sendEmail, notify } = useStore()
  const [kitId, setKitId] = useState(null)
  const [changes, setChanges] = useState('')
  const [tab, setTab] = useState('Overview')
  const [quoteId, setQuoteId] = useState(null)
  const [bookingId, setBookingId] = useState(null)
  const myBookings = db.bookings.filter((b) => b.contactId === contact.id)
  const myQuotes = db.quotations.filter((q) => q.contactId === contact.id && q.status !== 'Draft')
  const live = myBookings.filter((b) => b.status !== 'Cancelled').map((b) => ({ b, t: bookingTotals(db, b) }))
  const quote = db.quotations.find((q) => q.id === quoteId)
  const booking = db.bookings.find((b) => b.id === bookingId)
  const manager = db.staff.find((s) => s.id === contact.owner)

  const todo = [
    ...myQuotes.filter((q) => ['Sent', 'Negotiation'].includes(q.status)).map((q) => ({ icon: FileText, text: `Review proposal ${q.id} for ${exhibitionOf(db, q.exhibitionId).name}`, go: () => openQuote(q) })),
    ...live.filter(({ b }) => !b.agreement.signed).map(({ b }) => ({ icon: PenLine, text: `Sign participation agreement for ${b.id}`, go: () => setBookingId(b.id) })),
    ...live.filter(({ b }) => !b.details).map(({ b }) => ({ icon: Building2, text: `Submit company details for ${b.id}`, go: () => setBookingId(b.id) })),
    ...live.filter(({ b }) => b.status === 'Confirmed').flatMap(({ b, t }) => { const open = coordChecklist(db, b).filter((c) => !c.na && !c.done && !['checkin', 'feedback'].includes(c.key)); return open.length && t.ex.end >= TODAY ? [{ icon: ClipboardCheck, text: `Exhibitor kit for ${t.ex.name}: ${open.map((c) => c.label.toLowerCase()).join(', ')}`, go: () => { setTab('Exhibitor kit'); setKitId(b.id) } }] : [] }),
    ...live.filter(({ b, t }) => b.status === 'Confirmed' && TODAY >= t.ex.start && !b.coord?.feedback).map(({ b, t }) => ({ icon: ClipboardCheck, text: `Share your feedback on ${t.ex.name}`, go: () => { setTab('Exhibitor kit'); setKitId(b.id) } })),
    ...live.filter(({ t }) => t.nextDue && t.nextDue.status !== 'Upcoming').map(({ b, t }) => ({ icon: CreditCard, tone: t.nextDue.status === 'Overdue' ? 'red' : '', text: `${t.nextDue.label} of ${money(t.nextDue.outstanding, t.cur)} ${t.nextDue.status === 'Overdue' ? 'is overdue' : `due ${fmtDate(t.nextDue.due)}`} (${b.id})`, go: () => setBookingId(b.id) })),
  ]
  const openQuote = (q) => { setQuoteId(q.id); setChanges('') }
  const kitBookings = live.filter(({ b }) => b.status === 'Confirmed')
  const kit = db.bookings.find((b) => b.id === (kitId ?? kitBookings[0]?.b.id))
  const openProposals = myQuotes.filter((q) => ['Sent', 'Negotiation'].includes(q.status))
  const badge = { Overview: todo.length, Proposals: openProposals.length }
  const next = live.filter(({ t }) => t.ex.end >= TODAY).sort((a, b) => a.t.ex.start.localeCompare(b.t.ex.start))[0]
  const dueByCur = Object.entries(live.reduce((m, { t }) => ({ ...m, [t.cur]: (m[t.cur] || 0) + t.balance }), {})).filter(([, v]) => v > 0)
  const go = (k) => { setTab(k); if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo({ top: 0 }) }
  const hour = new Date().getHours()
  const daysTo = next ? daysFromToday(next.t.ex.start) : null

  return (
    <div className="pt">
      <aside className="pt-side">
        <Link to="/book" className="pt-logo"><img src={logoWhite} alt="Midpoint" /></Link>
        <div className="pt-side-label">Exhibitor portal</div>
        <nav>
          {PNAV.map(({ key, icon: I }) => (
            <button key={key} className={`pt-link ${tab === key ? 'active' : ''}`} onClick={() => go(key)}>
              <I size={18} /><span>{key}</span>{badge[key] > 0 && <b className="pt-count">{badge[key]}</b>}
            </button>
          ))}
        </nav>
        <Link to="/book" className="pt-book"><Sparkles size={16} /> Book another exhibition</Link>
        <div className="pt-user">
          <span className="pt-av">{initials(contact.name)}</span>
          <div className="grow" style={{ minWidth: 0 }}><b>{contact.name}</b><small>{contact.person}</small></div>
          <button className="pt-icon" title="Sign out" onClick={onLogout}><LogOut size={17} /></button>
        </div>
      </aside>

      <div className="pt-main">
        <header className="pt-top">
          <img src={logo} alt="Midpoint" className="pt-top-logo" />
          <div className="pt-top-title"><h1>{tab === 'Overview' ? `Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, ${firstName(contact.person)}` : tab}</h1><p>{SUBTITLE[tab]}</p></div>
          <div className="pt-top-actions">
            <button className={`pt-avatar-btn ${tab === 'Company profile' ? 'on' : ''}`} title="Company profile" onClick={() => go('Company profile')}>{initials(contact.name)}</button>
            <button className="pt-icon pt-logout" title="Sign out" onClick={onLogout}><LogOut size={18} /></button>
          </div>
        </header>

        <div className="pt-content">
          {tab === 'Overview' && <>
            <section className="pt-hero">
              <div className="grow">
                <span className="pt-hero-eyebrow">{next ? (daysTo > 0 ? `Your next exhibition · in ${daysTo} days` : 'Happening now') : 'Welcome'}</span>
                <h2>{next ? next.t.ex.name : contact.name}</h2>
                <p>{next ? <><MapPin size={14} /> {next.t.ex.venue} · {fmtRange(next.t.ex.start, next.t.ex.end)}{next.b.boothId ? ` · Booth ${next.b.boothId}` : ''}</> : 'Browse upcoming exhibitions and request a proposal.'}</p>
              </div>
              {next ? <button className="btn pt-hero-btn" onClick={() => setBookingId(next.b.id)}>View booking <ChevronRight size={16} /></button>
                : <button className="btn pt-hero-btn" onClick={() => go('Packages')}>Browse packages <ChevronRight size={16} /></button>}
              <div className="pl-rings"><span /><span /><span /></div>
            </section>

            <div className="pt-stats">
              <button className="pt-stat" onClick={() => go('My bookings')}><span className="pt-stat-icon"><Ticket size={18} /></span><b>{live.length}</b><small>Active bookings</small></button>
              <button className="pt-stat" onClick={() => go('Proposals')}><span className="pt-stat-icon"><FileText size={18} /></span><b>{openProposals.length}</b><small>Open proposals</small></button>
              <button className="pt-stat" onClick={() => go('My bookings')}><span className="pt-stat-icon"><Wallet size={18} /></span><b className={live.some(({ t }) => t.overdue) ? 'text-red' : ''}>{dueByCur.length ? dueByCur.map(([c, v]) => money(v, c)).join(' + ') : 'All paid'}</b><small>Balance due</small></button>
              <button className="pt-stat" onClick={() => go('Exhibitor kit')}><span className="pt-stat-icon"><CalendarRange size={18} /></span><b>{next ? fmtDate(next.t.ex.start) : '—'}</b><small>Next exhibition</small></button>
            </div>

            <div className="pt-cols">
              <section className="pt-card">
                <div className="pt-card-head"><h3>Action items</h3>{todo.length > 0 && <Badge tone="amber">{todo.length} to do</Badge>}</div>
                {todo.length === 0 && <div className="pt-empty"><CheckCircle2 size={28} className="text-green" /><p>You’re all set: nothing needs your attention.</p></div>}
                <ul className="pt-todo">{todo.map((t, i) => (
                  <li key={i} onClick={t.go}><span className={`pt-todo-icon ${t.tone === 'red' ? 'red' : ''}`}><t.icon size={16} /></span><span className="grow">{t.text}</span><ChevronRight size={16} className="muted" /></li>
                ))}</ul>
              </section>
              <div className="pt-stack">
                <section className="pt-card">
                  <div className="pt-card-head"><h3>My exhibitions</h3><button className="link pt-link-btn" onClick={() => go('My bookings')}>See all</button></div>
                  {live.length === 0 && <p className="muted small">No bookings yet.</p>}
                  <ul className="pt-mini">{live.slice(0, 4).map(({ b, t }) => (
                    <li key={b.id} onClick={() => setBookingId(b.id)}>
                      <span className="pt-date"><b>{Number(t.ex.start.slice(8))}</b><small>{mon(t.ex.start)}</small></span>
                      <span className="grow" style={{ minWidth: 0 }}><b className="small">{t.ex.name}</b><small className="muted">{t.pkg.name}{b.boothId ? ` · ${b.boothId}` : ''}</small></span>
                      <Badge>{b.status}</Badge>
                    </li>
                  ))}</ul>
                </section>
                {manager && <section className="pt-card pt-manager">
                  <span className="pt-av lg">{initials(manager.name)}</span>
                  <div className="grow"><small className="muted">Your account manager</small><b>{manager.name}</b>
                    <div className="row-flex" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      <a className="btn btn-sm" href={`mailto:${manager.email}`}><Mail size={14} /> Email</a>
                      <a className="btn btn-sm" href={`tel:${company.phone}`}><Phone size={14} /> Call</a>
                    </div>
                  </div>
                </section>}
              </div>
            </div>
          </>}

          {tab === 'Proposals' && (myQuotes.length === 0
            ? <div className="pt-card pt-empty"><FileText size={30} /><p>No proposals yet. Request one from the Packages tab.</p><button className="btn btn-primary" onClick={() => go('Packages')}>Browse packages</button></div>
            : <div className="pt-list">{myQuotes.map((q) => { const t = quoteTotals(db, q); const ex = exhibitionOf(db, q.exhibitionId); const open = ['Sent', 'Negotiation'].includes(q.status); return (
              <button key={q.id} className={`pt-row ${open ? 'attention' : ''}`} onClick={() => openQuote(q)}>
                <span className="pt-row-icon"><FileText size={18} /></span>
                <span className="grow" style={{ minWidth: 0 }}><b>{ex.name}</b><small className="muted">{q.id} · valid until {fmtDate(q.validUntil)}</small></span>
                <span className="pt-row-end"><b>{money(t.total, t.cur)}</b><Badge>{q.status}</Badge></span>
              </button>
            ) })}</div>)}

          {tab === 'My bookings' && (myBookings.length === 0
            ? <div className="pt-card pt-empty"><Ticket size={30} /><p>No bookings yet.</p><Link className="btn btn-primary" to="/book">Book an exhibition</Link></div>
            : <div className="pt-bookings">{myBookings.map((b) => { const t = bookingTotals(db, b); const pct = t.total ? Math.min(100, Math.round(t.paid / t.total * 100)) : 100; return (
              <button key={b.id} className="pt-booking" onClick={() => setBookingId(b.id)}>
                <div className="pt-booking-top"><span className="pt-date"><b>{Number(t.ex.start.slice(8))}</b><small>{mon(t.ex.start)}</small></span><span className="grow" style={{ minWidth: 0 }}><b>{t.ex.name}</b><small>{t.ex.venue}</small></span><Badge>{b.status}</Badge></div>
                <div className="pt-booking-meta"><span>{t.pkg.name}</span>{b.boothId && <span>Booth {b.boothId}</span>}<span>{b.id}</span></div>
                <div className="pt-progress"><i style={{ width: `${pct}%` }} /></div>
                <div className="pt-booking-foot"><span>Paid {money(t.paid, t.cur)} of {money(t.total, t.cur)}</span><b className={t.overdue ? 'text-red' : t.balance ? '' : 'text-green'}>{t.balance ? `${money(t.balance, t.cur)} due` : 'Paid in full'}</b></div>
                <div className="pt-booking-tags"><Badge tone={b.agreement.signed ? 'green' : 'amber'}>{b.agreement.signed ? 'Agreement signed' : 'Agreement unsigned'}</Badge>{!b.details && <Badge tone="amber">Details needed</Badge>}</div>
              </button>) })}</div>)}

          {tab === 'Exhibitor kit' && <div className="pt-card">
            {kitBookings.length === 0 ? <div className="pt-empty"><ClipboardCheck size={30} /><p>Your exhibitor kit opens once a booking is confirmed.</p></div> : <>
              <div className="flex-between" style={{ marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                <div><h3>Exhibitor kit</h3><p className="muted small" style={{ margin: 0 }}>Everything we need from you before the event, plus your check-in, manuals and feedback.</p></div>
                <select className="select" value={kit?.id} onChange={(e) => setKitId(e.target.value)}>{kitBookings.map(({ b, t }) => <option key={b.id} value={b.id}>{t.ex.name} · {b.boothId ?? 'Sponsor'}</option>)}</select>
              </div>
              {kit && <CoordPanel key={kit.id} booking={kit} mode="portal" />}
            </>}
          </div>}

          {tab === 'Packages' && <PackagesTab onRequest={(ex, p) => {
            addOpportunity({ contactId: contact.id, exhibitionId: ex.id, packageId: p.id, value: p.price, owner: contact.owner, source: 'Website', followUp: addDays(TODAY, 1), notes: [{ date: TODAY, by: contact.owner, type: 'Email', text: `Requested ${p.name} via client portal` }] })
            notify('Request sent: your account manager will send a proposal shortly')
          }} />}

          {tab === 'Company profile' && <div className="pt-card">
            <div className="pt-profile-head"><span className="pt-av xl">{initials(contact.name)}</span><div><h3>{contact.name}</h3><p className="muted small" style={{ margin: 0 }}>{contact.instType ?? contact.type} · {contact.city}{contact.country ? `, ${countryOf(db, contact.country).name}` : ''}</p></div></div>
            <div className="form-grid">
              {[['name', 'Organisation name'], ['person', 'Contact person'], ['email', 'Email'], ['phone', 'Phone'], ['city', 'City'], ['industry', 'Industry']].map(([k, l]) => (
                <Field key={k} label={l}><input value={contact[k] ?? ''} onChange={(e) => updateContact(contact.id, { [k]: e.target.value })} /></Field>
              ))}
            </div>
            <p className="muted small" style={{ marginTop: 12 }}><ShieldCheck size={13} /> Changes update your record with our team immediately.</p>
            <button className="btn pt-signout-mobile" onClick={onLogout}><LogOut size={16} /> Sign out</button>
          </div>}
        </div>
      </div>

      <nav className="pt-bottom">
        {PNAV.slice(0, 5).map(({ key, short, icon: I }) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => go(key)}>
            <span className="pt-bottom-icon"><I size={20} />{badge[key] > 0 && <b>{badge[key]}</b>}</span>{short}
          </button>
        ))}
      </nav>

      <Modal open={!!quote} wide title={quote ? `Proposal ${quote.id}` : ''} onClose={() => setQuoteId(null)}
        footer={quote && ['Sent', 'Negotiation'].includes(quote.status) && <>
          <button className="btn" onClick={() => { updateQuote(quote.id, { status: 'Rejected' }); notify('Proposal declined'); setQuoteId(null) }}>Decline</button>
          <button className="btn" onClick={() => { if (!changes) return notify('Tell us what you would like changed'); updateQuote(quote.id, { status: 'Negotiation' }); sendEmail({ folder: 'Inbox', from: contact.email, to: db.staff.find((s) => s.id === contact.owner)?.email, contactId: contact.id, read: false, subject: `Re: Quotation ${quote.id} – change request`, body: `${changes}\n\n${contact.person}` }); setChanges(''); notify('Your request was sent to your account manager') }}><MessagesSquare size={16} /> Request changes</button>
          <button className="btn btn-primary" onClick={() => { const bid = acceptQuote(quote.id, contact.person); setQuoteId(null); setTab('My bookings'); setBookingId(bid); notify('Proposal approved: your booking has been created') }}><CheckCircle2 size={16} /> Approve proposal</button>
        </>}>
        {quote && (() => { const t = quoteTotals(db, quote); const ex = exhibitionOf(db, quote.exhibitionId); return <>
          <p><b>{ex.name}</b> · {ex.venue} · {fmtRange(ex.start, ex.end)}</p>
          <Table rows={quote.items.map((it, i) => ({ ...it, id: i }))} columns={[
            { key: 'desc', label: 'Item' }, { key: 'qty', label: 'Qty', align: 'center' },
            { key: 'amt', label: 'Amount', align: 'right', render: (it) => it.comp || quote.complimentary ? <span><s className="muted">{money(it.qty * it.price, t.cur)}</s> <b className="text-green">Complimentary</b></span> : money(it.qty * it.price, t.cur) },
          ]} />
          <div className="quote-totals">
            {t.discount > 0 && <div><span>Discount</span><b>– {money(t.discount, t.cur)}</b></div>}
            <div><span>VAT {t.vatRate}%</span><b>{money(t.vat, t.cur)}</b></div>
            <div className="grand"><span>Total</span><b>{money(t.total, t.cur)}</b></div>
          </div>
          <p className="muted small">Valid until {fmtDate(quote.validUntil)}. Status: <Badge>{quote.status}</Badge></p>
          {quote.notes && <p className="small">{quote.notes}</p>}
          {['Sent', 'Negotiation'].includes(quote.status) && <Field label="Need changes? (booth location, items, price…)"><textarea className="textarea" rows={2} value={changes} onChange={(e) => setChanges(e.target.value)} /></Field>}
        </> })()}
      </Modal>

      <BookingModal booking={booking} contact={contact} onClose={() => setBookingId(null)} />
    </div>
  )
}

function PackagesTab({ onRequest }) {
  const { db } = useStore()
  const [sent, setSent] = useState({})
  const open = db.exhibitions.filter((e) => e.status === 'Open for Booking')
  if (!open.length) return <div className="pt-card pt-empty"><LayoutGrid size={30} /><p>No exhibitions are open for booking right now.</p></div>
  return open.map((ex) => (
    <section key={ex.id} className="pt-card pt-pricing">
      <div className="pt-pricing-head">
        <div><span className="pricing-eyebrow">{fmtRange(ex.start, ex.end)}</span><h3>{ex.name}</h3><div className="muted small"><MapPin size={12} /> {ex.venue}</div></div>
        <div className="row-flex" style={{ flexWrap: 'wrap' }}>{ex.floorPlan && <a className="btn btn-sm" href={ex.floorPlan.url} target="_blank" rel="noreferrer" download={ex.floorPlan.name}><Map size={15} /> Floor plan</a>}<Link className="btn btn-sm" to="/book" target="_blank"><LayoutGrid size={15} /> Pick a booth online</Link></div>
      </div>
      <PricingCards db={db} ex={ex} selectedId={sent[ex.id]} cta="Request proposal" selectedCta="Requested" onSelect={(p) => { if (sent[ex.id] === p.id) return; setSent({ ...sent, [ex.id]: p.id }); onRequest(ex, p) }} />
    </section>
  ))
}

function BookingModal({ booking, contact, onClose }) {
  const { db, updateBooking, signAgreement, recordPayment, notify } = useStore()
  const [signName, setSignName] = useState('')
  const [card, setCard] = useState(null)
  const [doc, setDoc] = useState(null)
  const canvas = useRef(null)
  const drawing = useRef(false)
  const [drawn, setDrawn] = useState(false)
  if (!booking) return null
  const t = bookingTotals(db, booking)
  const d = booking.details ?? { 'Legal name': contact.name, 'Trade licence / CR no.': '', 'Tax / VAT no.': '', 'Billing address': '', 'Fascia name (booth sign)': contact.name, 'Badge names': contact.person }

  const pos = (e) => { const r = canvas.current.getBoundingClientRect(); const p = e.touches?.[0] ?? e; return [p.clientX - r.left, p.clientY - r.top] }
  const start = (e) => { drawing.current = true; const ctx = canvas.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(...pos(e)) }
  const move = (e) => { if (!drawing.current) return; const ctx = canvas.current.getContext('2d'); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#3d0a0d'; ctx.lineTo(...pos(e)); ctx.stroke(); setDrawn(true) }
  const pay = () => {
    recordPayment({ bookingId: booking.id, amount: card.amount, method: 'Card', ref: `WEB-${Math.floor(Math.random() * 90000 + 10000)}`, date: TODAY })
    setCard(null); notify('Payment successful — receipt emailed')
  }

  return (
    <Modal open wide title={`${booking.id} · ${t.ex.name}`} onClose={onClose}>
      <div className="detail-grid">
        <div>
          <KV items={[['Package', t.pkg.name], ['Booth', booking.boothId ?? '—'], ['Venue', t.ex.venue], ['Dates', fmtRange(t.ex.start, t.ex.end)], ['Status', <Badge key="s">{booking.status}</Badge>]]} />
          <h4 style={{ marginTop: 16 }}><Building2 size={14} /> Company details</h4>
          <div className="form-grid one">
            {Object.entries(d).map(([k, v]) => <Field key={k} label={k}><input defaultValue={v} onBlur={(e) => updateBooking(booking.id, { details: { ...d, [k]: e.target.value } })} /></Field>)}
          </div>
          {!booking.details && <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => { updateBooking(booking.id, { details: d }); notify('Company details submitted') }}>Submit details</button>}
          {booking.details && <p className="small text-green" style={{ marginTop: 8 }}>✓ Details on file — edits save automatically.</p>}
        </div>
        <div>
          <h4><CreditCard size={14} /> Payments</h4>
          <Table rows={t.schedule.map((s, i) => ({ ...s, id: i }))} columns={[
            { key: 'label', label: 'Instalment' }, { key: 'due', label: 'Due', render: (s) => fmtDate(s.due) },
            { key: 'amount', label: 'Amount', align: 'right', render: (s) => money(s.amount, t.cur) },
            { key: 'status', label: '', render: (s) => s.status === 'Paid' ? <Badge>Paid</Badge> : booking.status !== 'Cancelled' && <button className="btn btn-sm btn-primary" onClick={() => setCard({ amount: s.outstanding, label: s.label })}>Pay {money(s.outstanding, t.cur)}</button> },
          ]} />
          <div className="row-flex" style={{ marginTop: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" onClick={() => setDoc({ kind: 'invoice' })}><FileText size={13} /> Invoice {invoiceNo(booking)}</button>
            {db.payments.filter((p) => p.bookingId === booking.id).map((p) => <button key={p.id} className="btn btn-sm" onClick={() => setDoc({ kind: 'receipt', id: p.id })}><Receipt size={13} /> {receiptNo(p)}</button>)}
          </div>
          <div className="flex-between small" style={{ margin: '8px 0 16px' }}><span>Paid {money(t.paid, t.cur)} of {money(t.total, t.cur)}</span>{t.overdue > 0 && <span className="text-red"><AlertTriangle size={12} /> {money(t.overdue, t.cur)} overdue</span>}</div>

          <h4><PenLine size={14} /> Participation agreement</h4>
          {booking.agreement.signed
            ? <div className="note-box">✓ Signed by <b>{booking.agreement.by}</b> on {fmtDate(booking.agreement.at)}</div>
            : <>
              <div className="agreement-text small">This agreement is between {company.name} and {contact.name} for participation in {t.ex.name} ({fmtRange(t.ex.start, t.ex.end)}) with the {t.pkg.name} package{booking.boothId ? `, booth ${booking.boothId}` : ''}, for a total of {money(t.total, t.cur)} incl. VAT. The exhibitor agrees to the payment schedule above, the exhibitor manual and the cancellation policy (deposit non-refundable; 100% payable within 30 days of opening).</div>
              <Field label="Full name of signatory"><input value={signName} onChange={(e) => setSignName(e.target.value)} placeholder={contact.person} /></Field>
              <div className="field" style={{ marginTop: 10 }}><span>Signature</span>
                <canvas ref={canvas} width={380} height={110} className="sign-pad"
                  onMouseDown={start} onMouseMove={move} onMouseUp={() => { drawing.current = false }} onMouseLeave={() => { drawing.current = false }}
                  onTouchStart={start} onTouchMove={move} onTouchEnd={() => { drawing.current = false }} />
              </div>
              <button className="btn btn-primary" style={{ marginTop: 10 }} disabled={!signName || !drawn} onClick={() => { signAgreement(booking.id, signName); notify('Agreement signed') }}><PenLine size={16} /> Sign agreement</button>
            </>}
        </div>
      </div>
      <Modal open={!!doc} wide title={doc?.kind === 'invoice' ? `Invoice ${invoiceNo(booking)}` : 'Payment receipt'} onClose={() => setDoc(null)}
        footer={<button className="btn btn-primary" onClick={printDoc}><FileDown size={16} /> Download PDF / Print</button>}>
        {doc?.kind === 'invoice' && <InvoiceDoc db={db} booking={booking} />}
        {doc?.kind === 'receipt' && <ReceiptDoc db={db} payment={db.payments.find((p) => p.id === doc.id)} />}
      </Modal>
      {card && <div className="pay-sheet">
        <h4>Pay {card.label} · {money(card.amount, t.cur)}</h4>
        <div className="form-grid">
          <Field label="Card number" full><input defaultValue="4242 4242 4242 4242" /></Field>
          <Field label="Expiry"><input defaultValue="12/28" /></Field>
          <Field label="CVC"><input defaultValue="123" /></Field>
        </div>
        <div className="row-flex" style={{ marginTop: 10, justifyContent: 'flex-end' }}><button className="btn" onClick={() => setCard(null)}>Cancel</button><button className="btn btn-primary" onClick={pay}>Pay now</button></div>
      </div>}
    </Modal>
  )
}
