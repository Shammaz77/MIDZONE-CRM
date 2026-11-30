import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, CalendarRange, Users, Check, ArrowLeft, ArrowRight, CheckCircle2, UserCircle2, Sparkles, LayoutGrid, Building2, ShieldCheck, Search, Ticket, Flame, ChevronLeft, ChevronRight, TicketPercent, X } from 'lucide-react'
import { useStore, countryOf, addonPrice, exCurrency, checkCoupon } from '../store'
import { CONTACT_TYPES } from '../data'
import { Field, Badge } from '../components/ui'
import BoothMap from '../components/BoothMap'
import PricingCards from '../components/PricingCards'
import Flag from '../components/Flag'
import { money, fmtRange, sum } from '../utils'
import logo from '../assets/midpoint-logo.png'
import logoWhite from '../assets/midpoint-logo-white.png'

const STEPS = ['Package', 'Booth', 'Company details', 'Review']

export function PublicHeader({ right }) {
  return (
    <header className="pub-header">
      <Link to="/book" className="pub-brand">
        <img src={logo} alt="Midpoint" />
        <div><div className="pub-brand-name">Midpoint Exhibitions</div><div className="pub-brand-sub">Education & career fairs across the GCC</div></div>
      </Link>
      <div className="row-flex">{right}</div>
    </header>
  )
}

const HOW = [
  { icon: LayoutGrid, title: 'Choose a package', text: 'Compare booth sizes, branding and lead tools side by side.' },
  { icon: MapPin, title: 'Pick your booth', text: 'Select your exact spot on the live floor plan.' },
  { icon: Building2, title: 'Add company details', text: 'Tell us who you are and add any extra services.' },
  { icon: ShieldCheck, title: 'Confirm & pay deposit', text: 'A 30% deposit secures your booth. Track everything in the client portal.' },
]

const POSTERS = [
  ['#330505', '#e20612'], ['#3d0a0d', '#a3161f'], ['#9f1239', '#fb7185'],
  ['#4a0004', '#c2410c'], ['#5c0005', '#be123c'], ['#7f1d1d', '#f97316'], ['#450a0a', '#e11d48'],
]
const posterOf = (i) => { const [a, b] = POSTERS[i % POSTERS.length]; return { background: `linear-gradient(135deg, ${a} 0%, ${b} 100%)` } }
const monthKey = (iso) => iso.slice(0, 7)
const monthLabel = (key) => new Date(`${key}-01`).toLocaleString('en', { month: 'short', year: 'numeric' })

function Poster({ e, db, idx, big }) {
  const d = new Date(e.start)
  return (
    <div className={`tk-poster ${big ? 'big' : ''}`} style={posterOf(idx)}>
      <div className="tk-poster-rings" aria-hidden="true"><span /><span /><span /></div>
      <div className="tk-poster-date"><b>{d.getDate()}</b><span>{d.toLocaleString('en', { month: 'short' })}</span></div>
      <div className="tk-poster-code">{countryOf(db, e.country).name}</div>
    </div>
  )
}

function TicketCard({ e, db, idx, onBook }) {
  const cur = exCurrency(db, e)
  const free = e.booths.filter((b) => b.status === 'Available').length
  const sold = e.booths.length ? Math.round((1 - free / e.booths.length) * 100) : 0
  const open = e.status === 'Open for Booking'
  return (
    <article className={`tk-card ${open ? 'open' : 'closed'}`} onClick={() => open && onBook(e.id)}>
      <Poster e={e} db={db} idx={idx} />
      <div className="tk-card-body">
        {open && free <= 15 && <span className="tk-hot"><Flame size={12} /> Filling fast</span>}
        {!open && <span className={`tk-tag ${e.status === 'Planning' ? 'soon' : 'sold'}`}>{e.status === 'Planning' ? 'Coming soon' : 'Sold out'}</span>}
        <h3>{e.name}</h3>
        <div className="tk-line"><CalendarRange size={14} /> {fmtRange(e.start, e.end)}</div>
        <div className="tk-line"><MapPin size={14} /> {e.venue}</div>
        <div className="tk-cats">{e.categories.slice(0, 3).map((c) => <span key={c}>{c}</span>)}</div>
      </div>
      <div className="tk-perf" aria-hidden="true" />
      <div className="tk-card-foot">
        <div><span>Booths from</span><b>{money(Math.min(...e.packages.map((p) => p.price)), cur)}</b>{open && <small>{free} left · {sold}% booked</small>}</div>
        {open ? <span className="btn btn-primary">Book now</span> : <span className="tk-notify">Not open yet</span>}
      </div>
    </article>
  )
}

export default function BookingSite() {
  const { db } = useStore()
  const [country, setCountry] = useState('')
  const [month, setMonth] = useState('')
  const [q, setQ] = useState('')
  const [openOnly, setOpenOnly] = useState(false)
  const [slide, setSlide] = useState(0)
  const [exId, setExId] = useState(null)
  const book = (id) => { setExId(id); window.scrollTo(0, 0) }

  const upcoming = db.exhibitions.filter((e) => ['Open for Booking', 'Sold Out', 'Planning'].includes(e.status)).sort((a, b) => a.start.localeCompare(b.start))
  const idxOf = (e) => upcoming.indexOf(e)
  const featured = upcoming.filter((e) => e.status === 'Open for Booking')
  const months = [...new Set(upcoming.map((e) => monthKey(e.start)))]
  const countries = db.countries.filter((c) => c.active)
  const term = q.trim().toLowerCase()
  const list = upcoming.filter((e) => (!country || e.country === country) && (!month || monthKey(e.start) === month) && (!openOnly || e.status === 'Open for Booking')
    && (!term || [e.name, e.venue, countryOf(db, e.country).name, ...e.categories].join(' ').toLowerCase().includes(term)))
  const ex = db.exhibitions.find((e) => e.id === exId)
  const f = featured[slide % Math.max(featured.length, 1)]

  const nav = (
    <header className="tk-nav">
      <Link to="/book" className="tk-logo" onClick={() => setExId(null)}>
        <img src={logo} alt="Midpoint" />
        <div><b>Midpoint</b><span>Exhibitions</span></div>
      </Link>
      <label className="tk-search">
        <Search size={17} />
        <input placeholder="Search exhibitions, cities, venues…" value={q} onChange={(e) => { setQ(e.target.value); setExId(null) }} />
      </label>
      <div className="tk-nav-right">
        <label className="tk-loc"><MapPin size={16} />
          <select value={country} onChange={(e) => { setCountry(e.target.value); setExId(null) }}>
            <option value="">All countries</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <Link className="btn btn-primary" to="/portal"><Ticket size={16} /> My bookings</Link>
      </div>
    </header>
  )

  if (ex) return (
    <div className="pub tk">
      {nav}
      <div className="tk-detail-banner" style={posterOf(idxOf(ex))}>
        <div className="tk-poster-rings" aria-hidden="true"><span /><span /><span /></div>
        <div className="tk-detail-inner">
          <button className="tk-back" onClick={() => setExId(null)}><ArrowLeft size={16} /> All exhibitions</button>
          <div className="tk-detail-country">{countryOf(db, ex.country).name}</div>
          <h1>{ex.name}</h1>
          <div className="tk-detail-meta">
            <span><CalendarRange size={15} /> {fmtRange(ex.start, ex.end)}</span>
            <span><MapPin size={15} /> {ex.venue}</span>
            <span><Users size={15} /> {ex.visitors}</span>
          </div>
          <div className="tk-detail-cats">{ex.categories.map((c) => <span key={c}>{c}</span>)}</div>
        </div>
      </div>
      <BookingFlow ex={ex} onBack={() => setExId(null)} />
    </div>
  )

  return (
    <div className="pub tk">
      {nav}

      {f && !term && (
        <section className="tk-hero">
          <div className="tk-hero-card" style={posterOf(idxOf(f))}>
            <div className="tk-poster-rings" aria-hidden="true"><span /><span /><span /></div>
            <div className="tk-hero-text">
              <span className="tk-hero-badge"><Sparkles size={13} /> Featured · Booking open</span>
              <h1>{f.name}</h1>
              <div className="tk-hero-meta">
                <span><CalendarRange size={15} /> {fmtRange(f.start, f.end)}</span>
                <span><MapPin size={15} /> {f.venue}</span>
                <span><Users size={15} /> {f.visitors}</span>
              </div>
              <p>{f.description}</p>
              <div className="tk-hero-cta">
                <button className="btn tk-btn-white" onClick={() => book(f.id)}><Ticket size={16} /> Book a booth</button>
                <div className="tk-hero-price"><span>Booths from</span><b>{money(Math.min(...f.packages.map((p) => p.price)), exCurrency(db, f))}</b></div>
              </div>
            </div>
            <div className="tk-hero-date">
              <b>{new Date(f.start).getDate()}</b>
              <span>{new Date(f.start).toLocaleString('en', { month: 'long' })}</span>
              <small>{new Date(f.start).getFullYear()}</small>
            </div>
            {featured.length > 1 && <>
              <button className="tk-arrow left" aria-label="Previous" onClick={() => setSlide((slide - 1 + featured.length) % featured.length)}><ChevronLeft size={20} /></button>
              <button className="tk-arrow right" aria-label="Next" onClick={() => setSlide((slide + 1) % featured.length)}><ChevronRight size={20} /></button>
              <div className="tk-dots">{featured.map((x, i) => <button key={x.id} className={i === slide % featured.length ? 'on' : ''} aria-label={x.name} onClick={() => setSlide(i)} />)}</div>
            </>}
          </div>
        </section>
      )}

      <div className="tk-body">
        <div className="tk-filters">
          <div className="tk-months">
            <button className={!month ? 'on' : ''} onClick={() => setMonth('')}>Any date</button>
            {months.map((m) => <button key={m} className={month === m ? 'on' : ''} onClick={() => setMonth(m)}>{monthLabel(m)}</button>)}
          </div>
          <label className="tk-toggle"><input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Booking open only</label>
        </div>

        <div className="tk-section-head">
          <h2>{term ? `Results for “${q.trim()}”` : country ? `Exhibitions in ${countryOf(db, country).name}` : 'Upcoming exhibitions'}</h2>
          <span>{list.length} event{list.length === 1 ? '' : 's'}</span>
        </div>

        {list.length === 0
          ? <div className="tk-empty"><Ticket size={32} /><p>No exhibitions match your filters.</p><button className="btn" onClick={() => { setQ(''); setMonth(''); setCountry(''); setOpenOnly(false) }}>Clear filters</button></div>
          : <div className="tk-grid">{list.map((e) => <TicketCard key={e.id} e={e} db={db} idx={idxOf(e)} onBook={book} />)}</div>}

        <div className="tk-section-head" style={{ marginTop: 44 }}><h2>Browse by country</h2></div>
        <div className="tk-countries">
          {countries.map((c) => {
            const n = upcoming.filter((e) => e.country === c.code).length
            return (
              <button key={c.code} className={`tk-country ${country === c.code ? 'on' : ''}`} disabled={!n} onClick={() => { setCountry(c.code); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                <Flag code={c.code} size={42} />
                <span className="tk-country-text"><b>{c.name}</b><span>{n ? `${n} exhibition${n > 1 ? 's' : ''}` : 'Coming later'}</span></span>
                {n > 0 && <ChevronRight size={16} className="tk-country-arrow" />}
              </button>
            )
          })}
        </div>

        <section className="tk-how">
          {HOW.map(({ icon: Icon, title, text }, i) => (
            <div key={title}><div className="tk-how-icon"><Icon size={18} /><b>{i + 1}</b></div><div><strong>{title}</strong><p>{text}</p></div></div>
          ))}
        </section>
      </div>

      <footer className="tk-footer">
        <img src={logoWhite} alt="" />
        <span>© {new Date().getFullYear()} Midpoint Exhibitions · Education & career fairs across the GCC</span>
        <Link to="/portal">My bookings</Link>
      </footer>
    </div>
  )
}

function BookingFlow({ ex, onBack }) {
  const { db, addContact, createBooking, notify } = useStore()
  const cty = countryOf(db, ex.country)
  const [step, setStep] = useState(0)
  const [pkgId, setPkgId] = useState(null)
  const [boothId, setBoothId] = useState(null)
  const [addons, setAddons] = useState([])
  const [info, setInfo] = useState({ name: '', type: 'University', person: '', email: '', phone: '', city: '', country: ex.country, trn: '' })
  const [agree, setAgree] = useState(false)
  const [done, setDone] = useState(null)
  const pkg = ex.packages.find((p) => p.id === pkgId)
  const extras = db.services.filter((s) => s.active && s.price)
  const [codeInput, setCodeInput] = useState('')
  const [couponCode, setCouponCode] = useState('') // applied code; re-validated whenever the selection changes
  const [couponErr, setCouponErr] = useState('')
  const cur = exCurrency(db, ex)
  const gross = (pkg?.price ?? 0) + sum(addons, (s) => addonPrice(db, s, ex.id))
  const cc = couponCode ? checkCoupon(db, couponCode, ex.id, gross) : null
  const off = cc?.ok ? cc.amount : 0
  const subtotal = gross - off
  const vat = subtotal * cty.vat / 100
  const applyCoupon = () => {
    if (!codeInput.trim()) return setCouponErr('Enter a coupon code')
    if (!pkg) return setCouponErr('Select a package first')
    const r = checkCoupon(db, codeInput, ex.id, gross)
    if (!r.ok) { setCouponErr(r.error); return }
    setCouponCode(r.coupon.code); setCouponErr(''); setCodeInput(''); notify(`Coupon ${r.coupon.code} applied — ${money(r.amount, cur)} off`)
  }
  const set = (k) => (e) => setInfo({ ...info, [k]: e.target.value })

  const next = () => {
    if (step === 0 && !pkg) return notify('Choose a package')
    if (step === 1 && pkg.boothType && !boothId) return notify('Pick a booth on the floor plan')
    if (step === 2 && (!info.name || !info.person || !/\S+@\S+\.\S+/.test(info.email))) return notify('Company name, contact person and a valid email are required')
    setStep(step === 0 && !pkg.boothType ? 2 : step + 1)
  }
  const back = () => setStep(step === 2 && !pkg.boothType ? 0 : step - 1)

  const submit = () => {
    if (!agree) return notify('Please accept the participation terms')
    const existing = db.contacts.find((c) => c.email.toLowerCase() === info.email.toLowerCase())
    const contactId = existing?.id ?? addContact({ name: info.name, type: info.type, country: info.country, city: info.city, person: info.person, email: info.email, phone: info.phone, owner: db.staff.find((s) => s.role === 'Sales Executive' && s.country === ex.country)?.id ?? 'U2', industry: info.type === 'University' ? 'Higher Education' : '—', tags: ['Online booking'] })
    const id = createBooking({ contactId, exhibitionId: ex.id, packageId: pkg.id, boothId: pkg.boothType ? boothId : null, addons, source: 'Online', couponCode: cc?.ok ? couponCode : '' })
    setDone({ id, email: info.email })
  }

  if (done) return (
    <div className="pub-body"><div className="pub-done card">
      <CheckCircle2 size={48} className="text-green" />
      <h2>Booking received — {done.id}</h2>
      <p>We’ve emailed a confirmation to <b>{done.email}</b>{boothId ? <> and reserved booth <b>{boothId}</b> for you</> : null}. Our sales team will confirm within one business day.</p>
      <p className="muted">Log in to the client portal with your email to submit company details, sign the agreement and track payments.</p>
      <div className="row-flex" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={onBack}>Browse more exhibitions</button>
        <Link className="btn btn-primary" to={`/portal?email=${encodeURIComponent(done.email)}`}>Go to client portal</Link>
      </div>
    </div></div>
  )

  return (
    <div className="pub-body">
      <button className="btn btn-ghost" onClick={onBack}><ArrowLeft size={16} /> All exhibitions</button>
      <div className="profile-head">
        <div className="grow"><h1>{ex.name}</h1><div className="muted">{ex.venue} · {fmtRange(ex.start, ex.end)} · {ex.visitors}</div>
          <div className="tag-row" style={{ marginTop: 8 }}>{ex.categories.map((c) => <span key={c} className="tag">{c}</span>)}</div></div>
      </div>
      <div className="steps">{STEPS.map((s, i) => <div key={s} className={`step ${i === step ? 'on' : i < step ? 'done' : ''}`}><b>{i < step ? <Check size={13} /> : i + 1}</b>{s}</div>)}</div>

      <div className={step === 0 ? 'pricing-step' : 'grid-2-1'}>
        <div className={step === 0 ? '' : 'card'}><div className={step === 0 ? '' : 'card-body'}>
          {step === 0 && <>
            <div className="pricing-head">
              <span className="pricing-eyebrow">Participation packages</span>
              <h2>Choose the package that fits your goals</h2>
              <p className="muted">All prices in {exCurrency(db, ex)}, excluding VAT. Add seminar slots, lead retrieval and more in the next step.</p>
            </div>
            <PricingCards db={db} ex={ex} selectedId={pkgId} onSelect={(p) => { setPkgId(p.id); setBoothId(null) }} />
          </>}
          {step === 1 && <>
            <h3 style={{ marginBottom: 4 }}>Choose your booth</h3>
            <p className="muted small">Showing {pkg.boothType} booths ({pkg.sqm} sqm). Greyed-out booths are taken or a different size.</p>
            <BoothMap booths={ex.booths} selectableType={pkg.boothType} selected={boothId} onSelect={(b) => setBoothId(b.id)} />
            <h4 style={{ marginTop: 18 }}>Optional add-ons</h4>
            <div className="addon-grid">{extras.map((s) => (
              <label key={s.id} className={`addon ${addons.includes(s.id) ? 'on' : ''}`}>
                <input type="checkbox" checked={addons.includes(s.id)} onChange={() => setAddons(addons.includes(s.id) ? addons.filter((x) => x !== s.id) : [...addons, s.id])} />
                <span className="grow">{s.name}<div className="muted small">{s.unit}</div></span><b>{money(addonPrice(db, s.id, ex.id), exCurrency(db, ex))}</b>
              </label>
            ))}</div>
          </>}
          {step === 2 && <>
            <h3 style={{ marginBottom: 12 }}>Company details</h3>
            <div className="form-grid">
              <Field label="Organisation name *" full><input value={info.name} onChange={set('name')} /></Field>
              <Field label="Organisation type"><select value={info.type} onChange={set('type')}>{CONTACT_TYPES.filter((t) => !['Prospect', 'Client'].includes(t)).map((t) => <option key={t}>{t}</option>)}</select></Field>
              <Field label="Tax / VAT number"><input value={info.trn} onChange={set('trn')} /></Field>
              <Field label="Contact person *"><input value={info.person} onChange={set('person')} /></Field>
              <Field label="Email *"><input type="email" value={info.email} onChange={set('email')} /></Field>
              <Field label="Phone"><input value={info.phone} onChange={set('phone')} /></Field>
              <Field label="City"><input value={info.city} onChange={set('city')} /></Field>
              <Field label="Country"><select value={info.country} onChange={set('country')}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
            </div>
            {pkg.boothType == null && <h4 style={{ marginTop: 18 }}>Optional add-ons</h4>}
            {pkg.boothType == null && <div className="addon-grid">{extras.map((s) => (
              <label key={s.id} className={`addon ${addons.includes(s.id) ? 'on' : ''}`}>
                <input type="checkbox" checked={addons.includes(s.id)} onChange={() => setAddons(addons.includes(s.id) ? addons.filter((x) => x !== s.id) : [...addons, s.id])} />
                <span className="grow">{s.name}</span><b>{money(addonPrice(db, s.id, ex.id), exCurrency(db, ex))}</b>
              </label>
            ))}</div>}
          </>}
          {step === 3 && <>
            <h3 style={{ marginBottom: 12 }}>Review & submit</h3>
            <dl className="kv">
              {[['Organisation', info.name], ['Contact', `${info.person} · ${info.email}`], ['Package', pkg.name], ['Booth', boothId ?? '—'], ...(cc?.ok ? [['Coupon', `${cc.coupon.code} – ${money(off, cur)} off`]] : []),
                ['Payment terms', '30% deposit within 7 days, balance 14 days before opening']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <label className="toggle"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I accept the exhibitor terms & conditions and cancellation policy.</label>
          </>}
          <div className={`flex-between ${step === 0 ? 'pricing-footer' : ''}`} style={{ marginTop: 20 }}>
            {step === 0 ? <span className="small">{pkg ? <>Selected: <b>{pkg.name}</b> · {money(pkg.price, exCurrency(db, ex))}</> : <span className="muted">Select a package to continue</span>}</span>
              : <button className="btn" onClick={back}><ArrowLeft size={16} /> Back</button>}
            {step < 3 ? <button className="btn btn-primary" onClick={next}>Continue <ArrowRight size={16} /></button>
              : <button className="btn btn-primary" onClick={submit}><CheckCircle2 size={16} /> Submit booking</button>}
          </div>
        </div></div>

        {step > 0 && <div className="card summary-card"><div className="card-body">
          <h3 style={{ marginBottom: 10 }}>Your booking</h3>
          {!pkg ? <p className="muted">Select a package to see your total.</p> : <ul className="list compact">
            <li><span className="grow">{pkg.name}{boothId ? ` · ${boothId}` : ''}</span><b>{money(pkg.price, exCurrency(db, ex))}</b></li>
            {addons.map((s) => <li key={s}><span className="grow small">{db.services.find((x) => x.id === s).name}</span><span>{money(addonPrice(db, s, ex.id), exCurrency(db, ex))}</span></li>)}
            {cc?.ok && <li><span className="grow small text-green"><TicketPercent size={13} /> Coupon <b>{cc.coupon.code}</b>{cc.coupon.type === 'percent' ? ` (${cc.coupon.value}%)` : ''}</span><b className="text-green">– {money(off, cur)}</b></li>}
            <li><span className="grow muted">VAT {cty.vat}%</span><span>{money(vat, exCurrency(db, ex))}</span></li>
            <li><span className="grow strong">Total</span><b className="text-green" style={{ fontSize: 17 }}>{money(subtotal + vat, exCurrency(db, ex))}</b></li>
            <li><span className="grow muted small">Deposit due now (30%)</span><span className="small">{money((subtotal + vat) * 0.3, exCurrency(db, ex))}</span></li>
          </ul>}
          {pkg && <div className="coupon-box">
            <div className="small strong row-flex" style={{ gap: 6, marginBottom: 6 }}><TicketPercent size={15} /> Have a coupon code?</div>
            {cc?.ok ? (
              <div className="coupon-applied">
                <span className="grow"><b>{cc.coupon.code}</b> applied<div className="muted small">{cc.coupon.description}</div></span>
                <button className="icon-btn" title="Remove coupon" onClick={() => { setCouponCode(''); setCouponErr('') }}><X size={15} /></button>
              </div>
            ) : <>
              <div className="coupon-input">
                <input value={codeInput} placeholder="Enter code" onChange={(e) => { setCodeInput(e.target.value.toUpperCase()); setCouponErr('') }} onKeyDown={(e) => e.key === 'Enter' && applyCoupon()} />
                <button className="btn btn-sm" onClick={applyCoupon}>Apply</button>
              </div>
              {(couponErr || (cc && !cc.ok)) && <div className="small text-red" style={{ marginTop: 5 }}>{couponErr || `${couponCode}: ${cc.error}`}</div>}
            </>}
          </div>}
        </div></div>}
      </div>
    </div>
  )
}
