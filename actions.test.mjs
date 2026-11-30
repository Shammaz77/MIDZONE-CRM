// Exercises store actions (approvals, bookings, payments, coordination, automation) without a browser.
// Run: node actions.test.mjs
import { createServer } from 'vite'
globalThis.localStorage = { _s: {}, getItem(k) { return this._s[k] ?? null }, setItem(k, v) { this._s[k] = String(v) }, removeItem(k) { delete this._s[k] } }
globalThis.window = { addEventListener() {}, removeEventListener() {} }
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const React = (await import('react')).default
const { renderToString } = await import('react-dom/server')
const S = await vite.ssrLoadModule('/src/store.jsx')
let api
const Grab = () => { api = S.useStore(); return null }
renderToString(React.createElement(S.StoreProvider, null, React.createElement(Grab)))
const db = () => api.getDb()
let ok = 0, fail = 0
const check = (n, c) => { if (c) ok++; else { fail++; console.log('FAIL', n) } }

// approvals
check('12% discount cannot be sent before approval', api.sendQuote('Q-3003') === false)
api.decideApproval('Q-3003', true, 'U1', 'ok')
check('approved quote can be sent', api.sendQuote('Q-3003') === true && db().quotations.find((q) => q.id === 'Q-3003').status === 'Negotiation')
api.updateQuote('Q-3003', { discount: 15 })
check('editing price re-opens approval', db().quotations.find((q) => q.id === 'Q-3003').approval.status === 'Pending')
api.updateQuote('Q-3003', { discount: 5 })
check('dropping under limit clears approval', !S.approvalNeeded(db().quotations.find((q) => q.id === 'Q-3003')))

// complimentary -> booking with zero invoice
api.decideApproval('Q-3007', true, 'U1')
const bid = api.acceptQuote('Q-3007', 'Yousef')
const bk = db().bookings.find((b) => b.id === bid)
check('quote approval creates booking linked to quote', bk && bk.quoteId === 'Q-3007' && db().quotations.find((q) => q.id === 'Q-3007').status === 'Approved')
check('complimentary booking invoice is zero', S.bookingTotals(db(), bk).total === 0 && S.bookingTotals(db(), bk).payStatus === 'Complimentary')

// partial / deferred payments
const t0 = S.bookingTotals(db(), db().bookings.find((b) => b.id === 'B-5007'))
api.recordPayment({ bookingId: 'B-5007', amount: 1000, method: 'Card', ref: 'x', date: '2026-10-30' })
const t1 = S.bookingTotals(db(), db().bookings.find((b) => b.id === 'B-5007'))
check('partial payment', t1.paid === 1000 && t1.payStatus === 'Partially Paid' && t1.schedule[0].partial)
api.deferInstalment('B-5007', 1, '2026-12-01', 'budget', 'U6')
check('deferred instalment', db().bookings.find((b) => b.id === 'B-5007').schedule[1].deferred.from === t0.schedule[1].due)
api.setSchedule('B-5007', [{ label: 'A', due: '2026-11-01', pct: 20 }, { label: 'B', due: '2026-11-10', pct: 30 }, { label: 'C', due: '2026-12-01', pct: 50 }])
check('custom 3-part plan', S.bookingTotals(db(), db().bookings.find((b) => b.id === 'B-5007')).schedule.length === 3)
const nW = db().whatsapp.length, nE = db().emails.length
api.sendPaymentReminder('B-5007', 'WhatsApp', 'U6'); api.sendPaymentReminder('B-5007', 'Email', 'U6')
check('reminders sent and logged', db().whatsapp.length === nW + 1 && db().emails.length === nE + 1 && db().bookings.find((b) => b.id === 'B-5007').reminders.length === 2)

// institutions
const cid = api.addContact({ name: 'Test Uni', email: 't@u.edu', person: 'Ann', phone: '1', type: 'University', country: 'EG', city: 'Cairo' })
const c = db().contacts.find((x) => x.id === cid)
api.updateContact(cid, { people: [{ ...c.people[0], primary: false }, { id: 'p2', name: 'Bob', email: 'b@u.edu', phone: '2', primary: true }] })
check('primary contact mirrored', db().contacts.find((x) => x.id === cid).email === 'b@u.edu')

// coordination
api.updateCoord('B-5004', { reps: [{ id: 'R1', name: 'Karim', checkins: {} }] })
api.checkIn('B-5004', 'R1', '2026-11-18')
check('check-in recorded', !!db().bookings.find((b) => b.id === 'B-5004').coord.reps[0].checkins['2026-11-18'])
api.updateCoord('B-5004', (cur) => ({ visa: [...cur.visa, { id: 'V1', repId: 'R1', name: 'Karim', status: 'Requested' }] }))
check('functional coord update keeps reps', db().bookings.find((b) => b.id === 'B-5004').coord.reps.length === 1)

// accounting ops
const xid = api.expensesOps.add({ exhibitionId: 'E1', type: 'Direct', category: 'Venue rental', desc: 't', amount: 10, date: '2026-10-30' })
check('expense added', db().expenses.some((x) => x.id === xid)); api.expensesOps.remove(xid)
check('expense removed', !db().expenses.some((x) => x.id === xid))

// automation R8 (no-response follow-up) — runs on app load in the browser; trigger explicitly here
api.runAutomations(true)
check('R8 follow-up sent for unanswered invitation', db().emails.find((m) => m.id === 'M-8').followedUp === true && db().autoDone.includes('R8:M-8'))
check('R8 skipped answered email', !db().autoDone.includes('R8:M-9') && !db().autoDone.includes('R8:M-7'))

// discounts: % or fixed amount, entered at creation
const qa = api.newQuote({ contactId: 'C-101', exhibitionId: 'E1', discountType: 'amount', discount: 500, items: [{ desc: 'Booth', qty: 1, price: 10000 }] })
const qaq = db().quotations.find((q) => q.id === qa)
check('fixed-amount discount applied', S.quoteTotals(db(), qaq).discount === 500 && S.discountPct(qaq) === 5 && !S.approvalNeeded(qaq))
api.updateQuote(qa, { discount: 2000 })
check('fixed amount above limit needs approval', S.approvalNeeded(db().quotations.find((q) => q.id === qa)))
api.updateQuote(qa, { discount: 50000 })
check('fixed amount capped at subtotal', S.quoteTotals(db(), db().quotations.find((q) => q.id === qa)).net === 0)
const qp = api.newQuote({ contactId: 'C-101', exhibitionId: 'E1', discountType: 'percent', discount: 8, items: [{ desc: 'Booth', qty: 1, price: 10000 }] })
check('percent discount at creation', S.quoteTotals(db(), db().quotations.find((q) => q.id === qp)).discount === 800)

// meetings
const n0 = db().meetings.length
const mid = api.addMeeting({ title: 'Test meeting', date: '2026-11-05', start: '09:00', end: '10:00', type: 'Online', contactId: 'C-101', staff: ['U2'] })
const U = await vite.ssrLoadModule('/src/utils.js')
check('Google Meet demo link', /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(U.meetingLink('Google Meet')))
check('Zoom demo link', /^https:\/\/zoom\.us\/j\/\d{11}\?pwd=\w{14}$/.test(U.meetingLink('Zoom')))
const zid = api.addMeeting({ title: 'Zoom call', date: '2026-11-06', start: '10:00', end: '10:30', type: 'Online', platform: 'Zoom', link: U.meetingLink('Zoom'), staff: ['U2', 'U5'] })
const zm = db().meetings.find((m) => m.id === zid)
check('online meeting keeps platform, link and staff', zm.platform === 'Zoom' && zm.link.startsWith('https://zoom.us/j/') && zm.staff.length === 2)
check('meeting created', db().meetings.length === n0 + 2 && db().meetings.find((m) => m.id === mid).status === 'Scheduled')
check('client meeting logged on contact', db().contacts.find((c) => c.id === 'C-101').notes[0].text.includes('Test meeting'))
api.meetingsOps.edit(mid, { status: 'Completed' })
check('meeting edited', db().meetings.find((m) => m.id === mid).status === 'Completed')
api.meetingsOps.remove(mid)
check('meeting deleted', !db().meetings.some((m) => m.id === mid))

// coupons
const pre = (code, ex, amt) => S.checkCoupon(db(), code, ex, amt)
check('percent coupon', pre('earlybird10', 'E1', 20000).ok && pre('EARLYBIRD10', 'E1', 20000).amount === 2000)
check('expired coupon rejected', !pre('SUMMER25', 'E1', 20000).ok)
check('unknown coupon rejected', !pre('NOPE', 'E1', 20000).ok)
check('exhibition-only coupon rejected elsewhere', !pre('DUBAI2026', 'E2', 20000).ok && pre('DUBAI2026', 'E1', 20000).amount === 1500)
check('min spend enforced', !pre('WELCOME500', 'E1', 1000).ok && pre('WELCOME500', 'E1', 9000).amount === 500)
check('AED coupon converted to USD exhibition', pre('WELCOME500', 'E3', 9000).amount === Math.round(500 / S.rateOf(db(), 'USD')))
const e1 = db().exhibitions.find((e) => e.id === 'E1')
const pk = e1.packages.find((p) => !p.boothType) ?? e1.packages[0]
const cb = api.createBooking({ contactId: 'C-101', exhibitionId: 'E1', packageId: pk.id, boothId: pk.boothType ? e1.booths.find((b) => b.type === pk.boothType && b.status === 'Available').id : null, couponCode: 'EARLYBIRD10' })
const cbk = db().bookings.find((b) => b.id === cb)
const ct = S.bookingTotals(db(), cbk)
check('booking keeps coupon and invoice shows discount', cbk.coupon?.code === 'EARLYBIRD10' && ct.lines.some((l) => l.desc.startsWith('Coupon') && l.amount === -Math.round(pk.price * 0.1)))
const bad = api.createBooking({ contactId: 'C-101', exhibitionId: 'E1', packageId: pk.id, boothId: pk.boothType ? db().exhibitions.find((e) => e.id === 'E1').booths.find((b) => b.type === pk.boothType && b.status === 'Available')?.id : null, couponCode: 'SUMMER25' })
check('invalid coupon not stored on booking', !db().bookings.find((b) => b.id === bad).coupon)
api.couponsOps.add({ code: 'ONCE', type: 'amount', value: 100, exhibitionId: null, validFrom: '2026-01-01', validUntil: '2027-01-01', maxUses: 1, minSpend: 0, active: true })
check('new coupon usable', pre('ONCE', 'E1', 5000).ok)
api.createBooking({ contactId: 'C-102', exhibitionId: 'E1', packageId: pk.id, boothId: pk.boothType ? db().exhibitions.find((e) => e.id === 'E1').booths.find((b) => b.type === pk.boothType && b.status === 'Available')?.id : null, couponCode: 'ONCE' })
check('usage limit enforced', !pre('ONCE', 'E1', 5000).ok)

// leads
const lid = api.addLead({ name: 'Test Business School', instType: 'Business School', country: 'AE', city: 'Dubai', person: 'Ann Lee', title: 'Dean', email: 'ann@tbs.ae', phone: '1', source: 'Website', owner: 'U2' })
check('lead created', db().leads.find((l) => l.id === lid)?.status === 'New')
const conv = api.convertLead(lid, { crmType: 'Client', exhibitionId: 'E1', packageId: db().exhibitions.find((e) => e.id === 'E1').packages[0].id })
const lc = db().contacts.find((c) => c.id === conv.contactId)
check('lead converted to client', lc && lc.instType === 'Business School' && lc.type === 'Client' && db().leads.find((l) => l.id === lid).status === 'Converted')
check('conversion creates opportunity', db().opportunities.some((o) => o.id === conv.oppId && o.contactId === conv.contactId))
check('converted lead cannot convert twice', api.convertLead(lid) === null)
const dup = api.addLead({ name: 'Dup', instType: 'University', country: 'AE', city: '', person: 'X', email: 'ann@tbs.ae', source: 'Email', owner: 'U2' })
check('conversion reuses existing institution by email', api.convertLead(dup).contactId === conv.contactId)

// staff sign-in
check('unknown email rejected', api.login('nobody@x.com', 'demo1234') === 'No staff account found for this email')
check('wrong password rejected', api.login('rahul@greenstage.ae', 'nope') === 'Incorrect password')
// (the provider renders once here, so the session is checked where it is stored)
const saved = () => JSON.parse(globalThis.localStorage.getItem('greenstage-crm-session'))
check('login succeeds and stores the session', api.login('Rahul@greenstage.ae', S.DEMO_PASSWORD) === null && saved()?.staffId === 'U3')
api.logout()
check('logout clears session', saved() === null)
api.staffOps.edit('U6', { active: false })
check('disabled staff cannot sign in', api.login('arjun@greenstage.ae', 'demo1234').includes('disabled'))

await vite.close()
console.log(`${ok} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
