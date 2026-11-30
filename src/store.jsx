import { createContext, useContext, useEffect, useRef, useState } from 'react'
import * as seed from './data'
import { TODAY, APPROVAL } from './data'
import { addDays, daysFromToday, fmtRange, money, nextId, nowStamp, sum } from './utils'

// Single app database, seeded with demo data and saved to localStorage so the admin CRM,
// the public booking site and the client portal (even in other tabs) all share it.
const KEY = 'greenstage-exhibitions-crm-v2'
const SESSION_KEY = 'greenstage-crm-session'
const fresh = () => ({
  contacts: seed.contacts, opportunities: seed.opportunities, quotations: seed.quotations,
  exhibitions: seed.exhibitions, bookings: seed.bookings, payments: seed.payments,
  emails: seed.emails, automations: seed.automations, automationLog: seed.automationLog,
  countries: seed.countries, currencies: seed.currencies, services: seed.services, staff: seed.staff,
  expenses: seed.expenses, budgets: seed.budgets, commissionPayouts: seed.commissionPayouts,
  templates: seed.templates, whatsapp: seed.whatsapp, meetings: seed.meetings, coupons: seed.coupons, leads: seed.leads, autoDone: [],
})
const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved ? { meetings: seed.meetings, coupons: seed.coupons, leads: seed.leads, ...saved } : fresh() // older saved data predates meetings / coupons
  } catch { return fresh() }
}

// ---------- derived helpers (pure) ----------
export const contactOf = (db, id) => db.contacts.find((c) => c.id === id)
export const contactName = (db, id) => contactOf(db, id)?.name ?? '—'
export const staffName = (db, id) => db.staff.find((s) => s.id === id)?.name ?? '—'
export const exhibitionOf = (db, id) => db.exhibitions.find((e) => e.id === id)
export const countryOf = (db, code) => db.countries.find((c) => c.code === code) ?? db.countries[0]
// each exhibition trades in its own currency (USD, AED, SAR, BHD, EGP, JOD …), defaulting to the country's
export const exCurrency = (db, ex) => ex?.currency || countryOf(db, ex?.country).currency
export const currencyOf = (db, exId) => exCurrency(db, exhibitionOf(db, exId))
export const rateOf = (db, cur) => db.currencies.find((c) => c.code === cur)?.rate ?? 1
export const toAED = (db, amount, cur) => amount * rateOf(db, cur)
export const packageOf = (ex, pkgId) => ex?.packages.find((p) => p.id === pkgId)
// add-on services are priced in AED and converted into the exhibition's currency
export const addonPrice = (db, serviceId, exId) => {
  const s = db.services.find((x) => x.id === serviceId)
  return Math.round((s?.price ?? 0) / rateOf(db, currencyOf(db, exId)))
}
export const invoiceNo = (bk) => `INV-${bk.id.replace(/\D/g, '')}`
export const receiptNo = (p) => `RCPT-${p.id.replace(/\D/g, '')}`

export function quoteTotals(db, q) {
  const ex = exhibitionOf(db, q.exhibitionId)
  const cty = countryOf(db, ex?.country)
  const gross = sum(q.items, (i) => i.qty * i.price)
  const comp = sum(q.items.filter((i) => i.comp || q.complimentary), (i) => i.qty * i.price)
  const base = gross - comp
  const discount = q.discountType === 'amount' ? Math.min(Math.max(q.discount || 0, 0), base) : base * (q.discount || 0) / 100
  const net = gross - comp - discount
  const vat = net * cty.vat / 100
  return { cur: exCurrency(db, ex), vatRate: cty.vat, gross, comp, discount, net, vat, total: net + vat }
}
// discounts above the limit or any complimentary item need Management approval before sending
// a fixed-amount discount is checked as its percentage of the chargeable subtotal
export const discountPct = (q) => {
  if (q.discountType !== 'amount') return q.discount || 0
  const base = sum(q.items.filter((i) => !i.comp && !q.complimentary), (i) => i.qty * i.price)
  return base > 0 ? (q.discount || 0) / base * 100 : 0
}
export const discountLabel = (q, cur) => (q.discountType === 'amount' ? money(q.discount || 0, cur) : `${q.discount || 0}%`)
export const approvalNeeded = (q) => discountPct(q) > APPROVAL.discountLimit || !!q.complimentary || q.items.some((i) => i.comp)
export const approvalOk = (q) => !approvalNeeded(q) || q.approval?.status === 'Approved'

// ---------- coupons ----------
export const couponUses = (db, code) => db.bookings.filter((b) => b.coupon?.code === code && b.status !== 'Cancelled').length
export const couponStatus = (db, c) => {
  if (!c.active) return 'Inactive'
  if (c.validFrom && TODAY < c.validFrom) return 'Scheduled'
  if (c.validUntil && TODAY > c.validUntil) return 'Expired'
  if (c.maxUses && couponUses(db, c.code) >= c.maxUses) return 'Used up'
  return 'Active'
}
// value of a coupon in a given exhibition's currency (unlinked fixed coupons are set in AED)
export const couponValueIn = (db, c, exId) => (c.type === 'amount' && !c.exhibitionId ? Math.round(c.value / rateOf(db, currencyOf(db, exId))) : c.value)
export const couponLabel = (db, c, exId) => (c.type === 'percent' ? `${c.value}% off` : `${money(exId ? couponValueIn(db, c, exId) : c.value, exId ? currencyOf(db, exId) : (c.exhibitionId ? currencyOf(db, c.exhibitionId) : 'AED'))} off`)
// validates a code for an exhibition and pre-VAT subtotal → { ok, coupon, amount } or { ok: false, error }
export function checkCoupon(db, code, exId, subtotal) {
  const c = (db.coupons ?? []).find((x) => x.code.toUpperCase() === String(code || '').trim().toUpperCase())
  if (!c) return { ok: false, error: 'This coupon code is not valid' }
  const st = couponStatus(db, c)
  if (st === 'Expired') return { ok: false, error: `This coupon expired on ${c.validUntil}` }
  if (st === 'Scheduled') return { ok: false, error: `This coupon can be used from ${c.validFrom}` }
  if (st === 'Used up') return { ok: false, error: 'This coupon has reached its usage limit' }
  if (st !== 'Active') return { ok: false, error: 'This coupon is not active' }
  if (c.exhibitionId && c.exhibitionId !== exId) return { ok: false, error: `This coupon is only valid for ${exhibitionOf(db, c.exhibitionId)?.name}` }
  const cur = currencyOf(db, exId)
  const min = c.minSpend ? (c.exhibitionId ? c.minSpend : Math.round(c.minSpend / rateOf(db, cur))) : 0
  if (min && subtotal < min) return { ok: false, error: `Minimum spend of ${money(min, cur)} before VAT` }
  const amount = Math.min(subtotal, c.type === 'percent' ? Math.round(subtotal * c.value / 100) : couponValueIn(db, c, exId))
  return { ok: true, coupon: c, amount }
}

export function bookingTotals(db, bk) {
  const ex = exhibitionOf(db, bk.exhibitionId)
  const cty = countryOf(db, ex.country)
  const cur = exCurrency(db, ex)
  const pkg = packageOf(ex, bk.packageId) ?? { name: 'Custom package', price: 0 }
  const qt = bk.quoteId && db.quotations.find((x) => x.id === bk.quoteId)
  let lines
  if (qt) {
    const qtT = quoteTotals(db, qt)
    lines = qt.items.map((i) => ({ desc: `${i.desc}${i.qty > 1 ? ` × ${i.qty}` : ''}${i.comp || qt.complimentary ? ' (complimentary)' : ''}`, amount: i.comp || qt.complimentary ? 0 : i.qty * i.price }))
    if (qtT.discount) lines.push({ desc: `Discount ${qt.discountType === 'amount' ? '' : `${qt.discount}%`}`.trim(), amount: -qtT.discount })
  } else {
    lines = [{ desc: pkg.name + (bk.boothId ? ` – Booth ${bk.boothId}` : ''), amount: pkg.price },
      ...bk.addons.map((s) => ({ desc: db.services.find((x) => x.id === s)?.name, amount: addonPrice(db, s, ex.id) }))]
    if (bk.coupon?.amount) lines.push({ desc: `Coupon ${bk.coupon.code}${bk.coupon.type === 'percent' ? ` (${bk.coupon.value}% off)` : ''}`, amount: -Math.min(bk.coupon.amount, sum(lines, (l) => l.amount)) })
  }
  const subtotal = sum(lines, (l) => l.amount)
  const vat = subtotal * cty.vat / 100
  const total = subtotal + vat
  const paid = sum(db.payments.filter((p) => p.bookingId === bk.id), (p) => p.amount)
  let left = paid
  const schedule = bk.schedule.map((s) => {
    const amount = Math.round(total * s.pct / 100)
    const covered = Math.min(left, amount)
    left -= covered
    const d = daysFromToday(s.due)
    const status = covered >= amount - 1 ? 'Paid' : d < 0 ? 'Overdue' : d <= 7 ? 'Due Soon' : 'Upcoming'
    return { ...s, amount, paid: covered, outstanding: amount - covered, status, partial: covered > 0 && covered < amount - 1 }
  })
  const balance = Math.max(0, Math.round(total - paid))
  const overdue = sum(schedule.filter((s) => s.status === 'Overdue'), (s) => s.outstanding)
  const nextDue = schedule.find((s) => s.status !== 'Paid')
  const payStatus = total === 0 ? 'Complimentary' : balance === 0 ? 'Paid' : overdue ? 'Overdue' : paid ? 'Partially Paid' : 'Unpaid'
  return { ex, pkg, cty, cur, lines, subtotal, vat, total, paid, balance, overdue, schedule, nextDue, payStatus, quote: qt }
}

// latest inbound email / WhatsApp from a contact after a given time = client response
export const responseTo = (db, m) =>
  db.emails.find((x) => x.folder === 'Inbox' && x.contactId === m.contactId && x.date > m.date) ||
  db.whatsapp.find((x) => x.dir === 'in' && x.contactId === m.contactId && x.date > m.date)

export const blankCoord = () => ({
  profile: { logo: null, description: '', website: '', programmes: '', submitted: null },
  reps: [], branding: { fascia: '', colors: '', notes: '', artworkStatus: 'Not started', artwork: null },
  furniture: [], electrical: { sockets: 1, powerKw: 1, lighting: 'Standard', notes: '' }, requirementsSubmitted: null,
  visa: [], manualsAck: [], feedback: null,
})
export const coordOf = (bk) => ({ ...blankCoord(), ...(bk.coord || {}) })
// checklist used by staff and the exhibitor portal
export function coordChecklist(db, bk) {
  const c = coordOf(bk)
  const ex = exhibitionOf(db, bk.exhibitionId)
  return [
    { key: 'profile', label: 'Logo & profile', done: !!c.profile.submitted },
    { key: 'reps', label: 'Representatives', done: c.reps.length > 0 },
    { key: 'branding', label: 'Booth branding', done: c.branding.artworkStatus === 'Approved' },
    { key: 'requirements', label: 'Furniture & electrical', done: !!c.requirementsSubmitted },
    { key: 'visa', label: 'Visa letters', done: c.visa.every((v) => ['Letter issued', 'Rejected'].includes(v.status)), na: c.visa.length === 0 },
    { key: 'manuals', label: 'Manuals read', done: (ex.manuals ?? []).length > 0 && (ex.manuals ?? []).every((m) => c.manualsAck.includes(m.id)), na: !(ex.manuals ?? []).length },
    { key: 'checkin', label: 'Checked in', done: c.reps.some((r) => Object.keys(r.checkins || {}).length) },
    { key: 'feedback', label: 'Feedback', done: !!c.feedback },
  ]
}

// fills {{placeholders}} in a template for a contact (+ optional exhibition)
export function fillTemplate(db, text, contactId, exId, senderId) {
  const ct = contactOf(db, contactId)
  const ex = exhibitionOf(db, exId)
  const vars = {
    person: ct?.person ?? '', institution: ct?.name ?? '', event: ex?.name ?? 'our upcoming exhibition', venue: ex?.venue ?? '',
    dates: ex ? fmtRange(ex.start, ex.end) : '', city: ex?.city ?? '', sender: staffName(db, senderId || ct?.owner),
  }
  return (text || '').replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '')
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [db, setDbState] = useState(load)
  const dbRef = useRef(db)
  const [session, setSession] = useState(() => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) } catch { return null } })
  const sessionStaff = session ? db.staff.find((x) => x.id === session.staffId && x.active) : null
  const [role, setRole] = useState(() => sessionStaff?.role ?? 'Management')
  SESSION_STAFF = sessionStaff ?? null
  const [toast, setToast] = useState(null)
  const ran = useRef(false)
  const setDb = (next) => { dbRef.current = next; setDbState(next) }

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { notify('Browser storage is full — remove large uploaded files') }
  }, [db])
  useEffect(() => {
    const sync = (e) => e.key === KEY && e.newValue && setDb(JSON.parse(e.newValue))
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // demo sign-in: any active staff email with the shared demo password
  const login = (email, password) => {
    const st = dbRef.current.staff.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase())
    if (!st) return 'No staff account found for this email'
    if (!st.active) return 'This account is disabled. Ask an administrator to re-activate it.'
    if (password !== DEMO_PASSWORD) return 'Incorrect password'
    const next = { staffId: st.id, at: nowStamp() }
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(next)) } catch { /* storage unavailable */ }
    setSession(next); setRole(st.role)
    return null
  }
  const logout = () => {
    try { localStorage.removeItem(SESSION_KEY) } catch { /* storage unavailable */ }
    setSession(null); setRole('Management')
  }

  const notify = (msg) => {
    setToast(msg)
    clearTimeout(window.__toastTimer)
    window.__toastTimer = setTimeout(() => setToast(null), 2800)
  }

  // All mutations go through here; fn receives the latest db and returns the changed slices.
  // Applied synchronously so a caller can chain actions and read back generated ids.
  const update = (fn) => setDb({ ...dbRef.current, ...fn(dbRef.current) })
  const ruleOn = (d, id) => d.automations.find((r) => r.id === id)?.active
  const bumpRule = (d, id, text, extra = 0) => ({
    automations: d.automations.map((r) => (r.id === id ? { ...r, runs: r.runs + 1 + extra } : r)),
    automationLog: [{ date: nowStamp(), rule: id, text }, ...d.automationLog],
  })
  const mail = (d, m) => ({ id: nextId(d.emails, 'M-', 1), folder: 'Sent', date: nowStamp(), read: true, opens: 0, clicks: 0, from: seed.company.email, ...m })

  // ---------- institutions & contacts ----------
  const addContact = (data) => {
    let id
    update((d) => {
      id = nextId(d.contacts, 'C-', 101)
      const people = data.people?.length ? data.people : [{ id: `${id}-P1`, name: data.person, title: data.title || '', department: data.department || '', email: data.email, phone: data.phone, whatsapp: data.phone, primary: true }]
      return { contacts: [{ tags: [], notes: [], history: [], created: TODAY, instType: 'University', department: '', website: '', ...data, people, id }, ...d.contacts] }
    })
    return id
  }
  // keeps the primary person mirrored into person/email/phone for the rest of the app
  const updateContact = (id, patch) => update((d) => ({
    contacts: d.contacts.map((c) => {
      if (c.id !== id) return c
      const next = { ...c, ...patch }
      const p = next.people?.find((x) => x.primary) ?? next.people?.[0]
      return p && patch.people ? { ...next, person: p.name, email: p.email, phone: p.phone } : next
    }),
  }))
  const logComm = (contactId, entry) => update((d) => ({
    contacts: d.contacts.map((c) => (c.id === contactId ? { ...c, notes: [{ date: TODAY, by: 'U1', ...entry }, ...c.notes] } : c)),
  }))

  const addOpportunity = (data) => update((d) => ({
    opportunities: [{ notes: [], created: TODAY, followUp: '—', stage: 'Inquiry', ...data, id: nextId(d.opportunities, 'O-', 2001) }, ...d.opportunities],
  }))

  // ---------- quotations ----------
  const buildQuote = (d, opp) => {
    const ex = exhibitionOf(d, opp.exhibitionId)
    const p = packageOf(ex, opp.packageId)
    return {
      id: nextId(d.quotations, 'Q-', 3001), oppId: opp.id, contactId: opp.contactId, exhibitionId: opp.exhibitionId,
      items: [{ desc: p.sqm ? `${p.name} (${p.sqm} sqm)` : `${p.name} package`, qty: 1, price: p.price }],
      discount: 0, status: 'Draft', issued: TODAY, validUntil: addDays(TODAY, 14), approval: null, notes: '',
    }
  }

  const updateOpportunity = (id, patch) => update((d) => {
    const opp = { ...d.opportunities.find((x) => x.id === id), ...patch }
    let out = { opportunities: d.opportunities.map((x) => (x.id === id ? opp : x)) }
    if (patch.stage === 'Proposal Sent' && ruleOn(d, 'R2') && !d.quotations.some((x) => x.oppId === id)) {
      const nq = buildQuote(d, opp)
      out = { ...out, quotations: [nq, ...d.quotations], ...bumpRule(d, 'R2', `Quotation ${nq.id} generated for ${contactName(d, opp.contactId)}`) }
      setTimeout(() => notify(`Automation: quotation ${nq.id} generated`), 0)
    }
    return out
  })

  const generateQuote = (oppId) => {
    let qid
    update((d) => {
      const nq = buildQuote(d, d.opportunities.find((x) => x.id === oppId))
      qid = nq.id
      return { quotations: [nq, ...d.quotations] }
    })
    return qid
  }
  const newQuote = (data) => {
    let qid
    update((d) => { qid = nextId(d.quotations, 'Q-', 3001); return { quotations: [{ oppId: null, discount: 0, status: 'Draft', issued: TODAY, validUntil: addDays(TODAY, 14), approval: null, notes: '', ...data, id: qid }, ...d.quotations] } })
    return qid
  }
  // editing pricing after an approval invalidates it
  const updateQuote = (id, patch) => update((d) => ({
    quotations: d.quotations.map((x) => {
      if (x.id !== id) return x
      const next = { ...x, ...patch }
      const pricing = ['items', 'discount', 'discountType', 'complimentary'].some((k) => k in patch)
      if (pricing && x.approval?.status === 'Approved' && !('approval' in patch)) next.approval = approvalNeeded(next) ? { ...x.approval, status: 'Pending', requestedAt: TODAY, reason: `${x.approval.reason} (re-submitted after changes)` } : null
      if (pricing && !approvalNeeded(next) && x.approval?.status !== 'Approved') next.approval = null
      return next
    }),
  }))
  const requestApproval = (id, reason, by) => updateQuote(id, { approval: { status: 'Pending', reason, requestedBy: by, requestedAt: TODAY } })
  const decideApproval = (id, approve, by, note = '') => update((d) => {
    const qt = d.quotations.find((x) => x.id === id)
    return {
      quotations: d.quotations.map((x) => (x.id === id ? { ...x, approval: { ...x.approval, status: approve ? 'Approved' : 'Declined', decidedBy: by, decidedAt: TODAY, note } } : x)),
      opportunities: d.opportunities.map((o) => (o.id === qt.oppId ? { ...o, notes: [{ date: TODAY, by, type: 'Note', text: `${approve ? 'Approved' : 'Declined'} special pricing on ${id}${note ? ` — ${note}` : ''}` }, ...o.notes] } : o)),
    }
  })
  const sendQuote = (id) => {
    const qt0 = dbRef.current.quotations.find((x) => x.id === id)
    if (!approvalOk(qt0)) return false
    update((d) => {
      const qt = d.quotations.find((x) => x.id === id)
      const ct = contactOf(d, qt.contactId)
      const t = quoteTotals(d, qt)
      return {
        quotations: d.quotations.map((x) => (x.id === id ? { ...x, status: x.status === 'Negotiation' ? 'Negotiation' : 'Sent', issued: TODAY } : x)),
        opportunities: d.opportunities.map((o) => (o.id === qt.oppId && ['Inquiry', 'Contacted'].includes(o.stage) ? { ...o, stage: 'Proposal Sent' } : o)),
        emails: [mail(d, { to: ct.email, contactId: ct.id, track: true, subject: `Your quotation ${id} – ${exhibitionOf(d, qt.exhibitionId).name}`,
          body: `Dear ${ct.person},\n\nPlease find attached quotation ${id} for ${money(t.total, t.cur)} (incl. VAT), valid until ${qt.validUntil}.\nYou can review, request changes or approve it online from your client portal.\n\nBest regards,\n${seed.company.name}` }), ...d.emails],
      }
    })
    return true
  }

  // ---------- bookings ----------
  const reserveBooth = (ex, boothId, status) => ({ ...ex, booths: ex.booths.map((b) => (b.id === boothId ? { ...b, status } : b)) })

  const createBooking = ({ contactId, exhibitionId, packageId, boothId = null, addons = [], source = 'Online', owner, status = 'Pending', agreement, quoteId = null, couponCode = '' }) => {
    let id
    update((d) => {
      id = nextId(d.bookings, 'B-', 5001)
      const ct = contactOf(d, contactId)
      const ex = exhibitionOf(d, exhibitionId)
      const depositDue = addDays(TODAY, 7)
      const balanceDue = addDays(ex.start, -14) > depositDue ? addDays(ex.start, -14) : depositDue
      const bk = {
        id, contactId, exhibitionId, packageId, boothId, addons, status, source, owner: owner || ct.owner || 'U2', created: TODAY, quoteId,
        agreement: agreement || { signed: false }, coord: null, reminders: [],
        schedule: [{ label: 'Deposit (30%)', due: depositDue, pct: 30 }, { label: 'Balance (70%)', due: balanceDue, pct: 70 }],
      }
      // coupon re-checked here so the booking only keeps a code that is still valid; the discount is fixed at booking time
      if (couponCode && !quoteId) {
        const pre = (packageOf(ex, packageId)?.price ?? 0) + sum(addons, (s) => addonPrice(d, s, exhibitionId))
        const cc = checkCoupon(d, couponCode, exhibitionId, pre)
        if (cc.ok) bk.coupon = { code: cc.coupon.code, type: cc.coupon.type, value: cc.coupon.value, amount: cc.amount }
      }
      const hasOpp = d.opportunities.some((o) => o.contactId === contactId && o.exhibitionId === exhibitionId && o.stage !== 'Lost')
      const pkg = packageOf(ex, packageId)
      let out = {
        bookings: [bk, ...d.bookings],
        exhibitions: d.exhibitions.map((e) => (e.id === exhibitionId && boothId ? reserveBooth(e, boothId, status === 'Confirmed' ? 'Booked' : 'Reserved') : e)),
        opportunities: hasOpp
          ? d.opportunities.map((o) => (o.contactId === contactId && o.exhibitionId === exhibitionId && o.stage !== 'Lost' ? { ...o, stage: 'Won', followUp: '—' } : o))
          : [{ id: nextId(d.opportunities, 'O-', 2001), contactId, exhibitionId, packageId, value: pkg.price, stage: 'Won', owner: bk.owner, source: source === 'Online' ? 'Online Booking' : 'Referral', followUp: '—', created: TODAY, notes: [] }, ...d.opportunities],
      }
      if (source === 'Online' && ruleOn(d, 'R1')) {
        const t = bookingTotals({ ...d, ...out }, bk)
        out = {
          ...out, ...bumpRule(d, 'R1', `Booking ${id} received from ${ct.name} — confirmation emailed${boothId ? `, booth ${boothId} reserved` : ''}`),
          emails: [mail(d, { to: ct.email, contactId, auto: true, subject: `Booking received – ${ex.name} (${id})`,
            body: `Dear ${ct.person},\n\nThank you for booking ${pkg.name}${boothId ? ` (booth ${boothId})` : ''} at ${ex.name}.\nTotal: ${money(t.total, t.cur)} incl. VAT. Deposit of ${money(t.schedule[0].amount, t.cur)} is due by ${depositDue}.\n\nPlease log in to your client portal to complete company details and sign the participation agreement.\n\n${seed.company.name}` }), ...d.emails],
        }
      }
      return out
    })
    return id
  }

  const setBookingStatus = (id, status) => update((d) => {
    const bk = d.bookings.find((x) => x.id === id)
    const ct = contactOf(d, bk.contactId)
    const ex = exhibitionOf(d, bk.exhibitionId)
    const boothStatus = status === 'Confirmed' ? 'Booked' : status === 'Cancelled' ? 'Available' : 'Reserved'
    const out = {
      bookings: d.bookings.map((x) => (x.id === id ? { ...x, status, cancelledAt: status === 'Cancelled' ? TODAY : x.cancelledAt } : x)),
      exhibitions: d.exhibitions.map((e) => (e.id === bk.exhibitionId && bk.boothId ? reserveBooth(e, bk.boothId, boothStatus) : e)),
    }
    if (status === 'Confirmed') {
      out.emails = [mail(d, { to: ct.email, contactId: ct.id, auto: true, subject: `Booking confirmed – ${ex.name} (${id})`,
        body: `Dear ${ct.person},\n\nYour participation in ${ex.name} is confirmed${bk.boothId ? ` — booth ${bk.boothId}` : ''}.\nVenue: ${ex.venue}, ${ex.start} to ${ex.end}.\n\nYour exhibitor kit is now open in the client portal: please upload your logo and profile, add your representatives, booth branding, furniture/electrical needs and any visa invitation letter requests.\n\nWe look forward to seeing you.\n${seed.company.name}` }), ...d.emails]
    }
    return out
  })
  const updateBooking = (id, patch) => update((d) => ({ bookings: d.bookings.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
  const signAgreement = (id, by) => updateBooking(id, { agreement: { signed: true, by, at: TODAY } })
  const moveBooth = (id, boothId) => update((d) => {
    const bk = d.bookings.find((x) => x.id === id)
    const st = bk.status === 'Confirmed' ? 'Booked' : 'Reserved'
    return {
      bookings: d.bookings.map((x) => (x.id === id ? { ...x, boothId } : x)),
      exhibitions: d.exhibitions.map((e) => (e.id === bk.exhibitionId ? reserveBooth(reserveBooth(e, bk.boothId, 'Available'), boothId, st) : e)),
    }
  })

  // client (or sales on their behalf) approves a quotation -> booking is created from it
  const acceptQuote = (qid, by) => {
    const d = dbRef.current
    const qt = d.quotations.find((x) => x.id === qid)
    updateQuote(qid, { status: 'Approved', acceptedBy: by, acceptedAt: TODAY })
    const opp = d.opportunities.find((o) => o.id === qt.oppId)
    const exhibitionId = opp?.exhibitionId ?? qt.exhibitionId
    const ex = exhibitionOf(d, exhibitionId)
    const pkg = packageOf(ex, opp?.packageId) ?? ex.packages.find((p) => qt.items.some((i) => i.desc.startsWith(p.name))) ?? ex.packages[0]
    const booth = pkg.boothType && ex.booths.find((b) => b.type === pkg.boothType && b.status === 'Available')
    return createBooking({ contactId: qt.contactId, exhibitionId, packageId: pkg.id, boothId: booth?.id ?? null, source: 'Sales', owner: opp?.owner, quoteId: qid })
  }

  // ---------- payments ----------
  const recordPayment = (p) => update((d) => {
    const id = nextId(d.payments, 'PAY-', 801)
    const bk = d.bookings.find((x) => x.id === p.bookingId)
    const ct = contactOf(d, bk.contactId)
    let out = { payments: [{ ...p, id }, ...d.payments] }
    if (ruleOn(d, 'R6')) {
      const t = bookingTotals({ ...d, ...out }, bk)
      out = {
        ...out, ...bumpRule(d, 'R6', `Receipt ${receiptNo({ id })} sent to ${ct.name}`),
        emails: [mail(d, { from: 'finance@greenstage.ae', to: ct.email, contactId: ct.id, auto: true, subject: `Payment received – ${bk.id} (${receiptNo({ id })})`,
          body: `Dear ${ct.person},\n\nWe have received ${money(p.amount, t.cur)} via ${p.method} (ref ${p.ref || '—'}) for booking ${bk.id}.\nReceipt: ${receiptNo({ id })}. Remaining balance: ${money(t.balance, t.cur)}.\n\nThank you,\nFinance Team` }), ...d.emails],
      }
    }
    return out
  })
  // custom instalment plans (partial / deferred payments); pct must total 100
  const setSchedule = (bookingId, schedule) => updateBooking(bookingId, { schedule })
  const deferInstalment = (bookingId, idx, due, reason, by) => update((d) => ({
    bookings: d.bookings.map((b) => (b.id !== bookingId ? b : {
      ...b, schedule: b.schedule.map((s, i) => (i === idx ? { ...s, due, deferred: { from: s.deferred?.from ?? s.due, reason, by, at: TODAY } } : s)),
    })),
  }))
  const sendPaymentReminder = (bookingId, channel, by) => {
    const d = dbRef.current
    const bk = d.bookings.find((x) => x.id === bookingId)
    const t = bookingTotals(d, bk)
    const ct = contactOf(d, bk.contactId)
    const due = t.nextDue
    if (!due) return
    const text = `${due.status === 'Overdue' ? 'Our records show that' : 'This is a reminder that'} ${due.label} of ${money(due.outstanding, t.cur)} for booking ${bk.id} (${t.ex.name}) ${due.status === 'Overdue' ? `was due on ${due.due}` : `is due on ${due.due}`}. Invoice ${invoiceNo(bk)}. You can pay online in the client portal.`
    if (channel === 'WhatsApp') sendWhatsApp({ contactId: ct.id, text: `Hello ${ct.person}, ${text[0].toLowerCase() + text.slice(1)} Thank you!`, by })
    else sendEmail({ from: 'finance@greenstage.ae', to: ct.email, contactId: ct.id, subject: `${due.status === 'Overdue' ? 'Overdue payment' : 'Payment reminder'} – ${bk.id}`, body: `Dear ${ct.person},\n\n${text}\n\nFinance Team\n${seed.company.name}` })
    update((x) => ({ bookings: x.bookings.map((b) => (b.id === bookingId ? { ...b, reminders: [{ date: nowStamp(), channel, instalment: due.label, by }, ...(b.reminders ?? [])] } : b)) }))
  }

  // ---------- email & WhatsApp ----------
  const sendEmail = (m) => update((d) => ({ emails: [mail(d, m), ...d.emails] }))
  const updateEmail = (id, patch) => update((d) => ({ emails: d.emails.map((m) => (m.id === id ? { ...m, ...patch } : m)) }))
  const sendWhatsApp = ({ contactId, text, by, auto }) => {
    let id
    update((d) => { id = nextId(d.whatsapp, 'W-', 1); return { whatsapp: [...d.whatsapp, { id, contactId, dir: 'out', text, date: nowStamp(), status: 'sent', by, auto }] } })
    // simulated delivery receipts from the WhatsApp Business API
    setTimeout(() => update((d) => ({ whatsapp: d.whatsapp.map((w) => (w.id === id ? { ...w, status: 'delivered' } : w)) })), 1200)
    setTimeout(() => update((d) => ({ whatsapp: d.whatsapp.map((w) => (w.id === id ? { ...w, status: 'read' } : w)) })), 4000)
    return id
  }
  const receiveWhatsApp = (contactId, text) => update((d) => ({ whatsapp: [...d.whatsapp, { id: nextId(d.whatsapp, 'W-', 1), contactId, dir: 'in', text, date: nowStamp(), status: 'read' }] }))

  // ---------- exhibitor coordination ----------
  const updateCoord = (bookingId, patch) => update((d) => ({
    bookings: d.bookings.map((b) => (b.id === bookingId ? { ...b, coord: { ...coordOf(b), ...(typeof patch === 'function' ? patch(coordOf(b)) : patch) } } : b)),
  }))
  const checkIn = (bookingId, repId, date, undo) => updateCoord(bookingId, (c) => ({
    reps: c.reps.map((r) => {
      if (r.id !== repId) return r
      const checkins = { ...(r.checkins || {}) }
      if (undo) delete checkins[date]; else checkins[date] = new Date().toTimeString().slice(0, 5)
      return { ...r, checkins }
    }),
  }))

  // ---------- automation engine ----------
  const pendingReminders = (d) => {
    const out = []
    if (ruleOn(d, 'R3')) d.opportunities.filter((o) => !['Won', 'Lost'].includes(o.stage) && o.followUp !== '—' && o.followUp <= TODAY)
      .forEach((o) => out.push({ rule: 'R3', key: `R3:${o.id}:${o.followUp}`, contactId: o.contactId, subject: `Following up – ${exhibitionOf(d, o.exhibitionId).name}`,
        body: 'we wanted to follow up on your interest in participating. Do you have any questions about the packages or booth availability?', text: `Follow-up reminder for ${contactName(d, o.contactId)} (${o.id}) sent to ${staffName(d, o.owner)}` }))
    d.bookings.filter((b) => b.status !== 'Cancelled').forEach((b) => {
      const t = bookingTotals(d, b)
      t.schedule.forEach((s) => {
        const left = daysFromToday(s.due)
        if (s.status === 'Due Soon' && ruleOn(d, 'R4')) out.push({ rule: 'R4', key: `R4:${b.id}:${s.due}`, contactId: b.contactId, from: 'finance@greenstage.ae', subject: `Payment reminder – ${b.id}`,
          body: `this is a reminder that ${s.label} of ${money(s.outstanding, t.cur)} for booking ${b.id} is due on ${s.due} (${left} days).`, text: `Payment reminder sent for ${b.id} (${money(s.outstanding, t.cur)} due ${s.due})` })
        if (s.status === 'Overdue' && ruleOn(d, 'R5')) out.push({ rule: 'R5', key: `R5:${b.id}:${s.due}`, contactId: b.contactId, from: 'finance@greenstage.ae', subject: `Overdue payment – ${b.id}`,
          body: `our records show ${s.label} of ${money(s.outstanding, t.cur)} for booking ${b.id} was due on ${s.due}. Please arrange payment to keep your booth reserved.`, text: `Overdue notice sent for ${b.id} (${money(s.outstanding, t.cur)}), Finance alerted` })
      })
    })
    if (ruleOn(d, 'R7')) d.quotations.filter((x) => ['Sent', 'Negotiation'].includes(x.status) && daysFromToday(x.validUntil) >= 0 && daysFromToday(x.validUntil) <= 3)
      .forEach((x) => out.push({ rule: 'R7', key: `R7:${x.id}`, contactId: x.contactId, subject: `Your quotation ${x.id} expires soon`,
        body: `a quick reminder that quotation ${x.id} expires on ${x.validUntil}. Reply or accept online to secure your booth.`, text: `Expiry reminder sent for quotation ${x.id}` }))
    if (ruleOn(d, 'R8')) d.emails.filter((m) => m.folder === 'Sent' && m.track && !m.followedUp && daysFromToday(m.date) <= -5 && !responseTo(d, m))
      .forEach((m) => out.push({ rule: 'R8', key: `R8:${m.id}`, contactId: m.contactId, subject: `Re: ${m.subject}`, emailId: m.id,
        body: 'I am following up on my earlier email below in case it was missed. Would you like to receive the packages and floor plan, or schedule a short call?', text: `No-response follow-up sent to ${contactName(d, m.contactId)} (${m.subject})` }))
    return out.filter((r) => !d.autoDone.includes(r.key))
  }

  const runAutomations = (silent) => {
    let count = 0
    update((d) => {
      const todo = pendingReminders(d)
      count = todo.length
      if (!count) return {}
      let emails = d.emails
      todo.forEach((r) => {
        const ct = contactOf(d, r.contactId)
        emails = [mail({ emails }, { to: ct.email, contactId: ct.id, auto: true, from: r.from || seed.company.email, subject: r.subject, body: `Dear ${ct.person},\n\n${r.body[0].toUpperCase() + r.body.slice(1)}\n\nKind regards,\n${seed.company.name}` }), ...emails]
      })
      const followed = todo.filter((r) => r.emailId).map((r) => r.emailId)
      emails = emails.map((m) => (followed.includes(m.id) ? { ...m, followedUp: true } : m))
      return {
        emails, autoDone: [...d.autoDone, ...todo.map((r) => r.key)],
        automations: d.automations.map((a) => ({ ...a, runs: a.runs + todo.filter((r) => r.rule === a.id).length })),
        automationLog: [...todo.map((r) => ({ date: nowStamp(), rule: r.rule, text: r.text })), ...d.automationLog],
      }
    })
    setTimeout(() => { if (!silent || count) notify(count ? `Automation sent ${count} reminder${count > 1 ? 's' : ''}` : 'No reminders due right now') }, 0)
  }
  useEffect(() => { if (!ran.current) { ran.current = true; runAutomations(true) } }, [])

  const toggleRule = (id) => update((d) => ({ automations: d.automations.map((r) => (r.id === id ? { ...r, active: !r.active } : r)) }))

  // ---------- leads ----------
  const addLead = (data) => {
    let id
    update((d) => { id = nextId(d.leads, 'L-', 1001); return { leads: [{ status: 'New', notes: [], created: TODAY, followUp: addDays(TODAY, 2), website: '', converted: null, exhibitionId: null, ...data, id }, ...d.leads] } })
    return id
  }
  // lead -> institution (re-uses an existing one with the same email) + optional pipeline opportunity
  const convertLead = (leadId, { crmType = 'Client', exhibitionId = null, packageId = null } = {}) => {
    const lead = dbRef.current.leads.find((l) => l.id === leadId)
    if (!lead || lead.converted) return null
    const existing = dbRef.current.contacts.find((c) => c.email && lead.email && c.email.toLowerCase() === lead.email.toLowerCase())
    const contactId = existing?.id ?? addContact({
      name: lead.name, type: crmType, instType: lead.instType, country: lead.country, city: lead.city, website: lead.website,
      person: lead.person, title: lead.title, email: lead.email, phone: lead.phone, owner: lead.owner,
      industry: ['Company', 'Association'].includes(lead.instType) ? '—' : 'Higher Education', tags: ['Converted lead'],
    })
    let oppId = null
    if (exhibitionId) {
      const ex = exhibitionOf(dbRef.current, exhibitionId)
      const pkg = packageOf(ex, packageId) ?? ex.packages[0]
      update((d) => {
        oppId = nextId(d.opportunities, 'O-', 2001)
        return { opportunities: [{ id: oppId, contactId, exhibitionId, packageId: pkg.id, value: pkg.price, stage: 'Contacted', owner: lead.owner, source: lead.source, followUp: addDays(TODAY, 2), created: TODAY, notes: [{ date: TODAY, by: lead.owner, type: 'Note', text: `Created from lead ${lead.id}` }] }, ...d.opportunities] }
      })
    }
    update((d) => ({
      leads: d.leads.map((l) => (l.id === leadId ? { ...l, status: 'Converted', followUp: '—', converted: { contactId, oppId, date: TODAY } } : l)),
      contacts: d.contacts.map((c) => (c.id === contactId ? { ...c, notes: [{ date: TODAY, by: lead.owner, type: 'Note', text: `Converted from lead ${lead.id} (source: ${lead.source})` }, ...lead.notes, ...c.notes] } : c)),
    }))
    return { contactId, oppId, existing: !!existing }
  }

  // ---------- calendar ----------
  // new meeting; when linked to a client it is also logged on the client's communication history
  const addMeeting = (data) => {
    let id
    update((d) => {
      id = nextId(d.meetings, 'MT-', 1)
      const m = { status: 'Scheduled', staff: [], notes: '', location: '', contactId: null, exhibitionId: null, ...data, id }
      const out = { meetings: [...d.meetings, m] }
      if (m.contactId) out.contacts = d.contacts.map((c) => (c.id === m.contactId ? { ...c, notes: [{ date: TODAY, by: m.staff[0] ?? 'U1', type: 'Meeting', text: `Meeting scheduled: ${m.title} on ${m.date} ${m.start}` }, ...c.notes] } : c))
      return out
    })
    return id
  }

  // ---------- generic list operations ----------
  const listOps = (slice, prefix, start) => ({
    add: (item) => { let id; update((d) => { id = prefix ? nextId(d[slice], prefix, start) : item.id ?? item.code; return { [slice]: [...d[slice], prefix ? { ...item, id } : item] } }); return id },
    edit: (id, patch) => update((d) => ({ [slice]: d[slice].map((x) => ((x.id ?? x.code) === id ? { ...x, ...patch } : x)) })),
    remove: (id) => update((d) => ({ [slice]: d[slice].filter((x) => (x.id ?? x.code) !== id) })),
  })

  const value = {
    db, getDb: () => dbRef.current, update, role, setRole, notify, toast, session, sessionStaff, login, logout,
    can: (key) => seed.ROLE_ACCESS[role].includes(key),
    addContact, updateContact, logComm, addOpportunity, updateOpportunity,
    generateQuote, newQuote, updateQuote, sendQuote, acceptQuote, requestApproval, decideApproval,
    createBooking, setBookingStatus, updateBooking, signAgreement, moveBooth,
    recordPayment, setSchedule, deferInstalment, sendPaymentReminder,
    sendEmail, updateEmail, sendWhatsApp, receiveWhatsApp, updateCoord, checkIn,
    runAutomations, toggleRule, pendingReminders: () => pendingReminders(db),
    exhibitionsOps: listOps('exhibitions', 'E', 1), countriesOps: listOps('countries'), currenciesOps: listOps('currencies'),
    servicesOps: listOps('services', 'S', 1), staffOps: listOps('staff', 'U', 1),
    expensesOps: listOps('expenses', 'X-', 1001), budgetsOps: listOps('budgets', 'BG-', 1), payoutsOps: listOps('commissionPayouts', 'CP-', 1),
    templatesOps: listOps('templates', 'T', 1),
    meetingsOps: listOps('meetings', 'MT-', 1), addMeeting,
    couponsOps: listOps('coupons', 'CPN-', 1),
    leadsOps: listOps('leads', 'L-', 1001), addLead, convertLead,
    resetDemo: () => { setDb(fresh()); notify('Demo data reset') },
  }
  return (
    <StoreContext.Provider value={value}>
      {children}
      {toast && <div className="toast">{toast}</div>}
    </StoreContext.Provider>
  )
}

export const useStore = () => useContext(StoreContext)

// staff user represented by each role in the demo
export const ROLE_USER = { 'Management': 'U1', 'Sales Executive': 'U2', 'Event Operations': 'U5', 'Finance': 'U6' }
// the staff member acting in the CRM: the signed-in user, or (when Management previews another role) that role's demo user
let SESSION_STAFF = null
export const actingUser = (role) => (SESSION_STAFF && SESSION_STAFF.role === role ? SESSION_STAFF.id : ROLE_USER[role])
export const DEMO_PASSWORD = 'demo1234'
