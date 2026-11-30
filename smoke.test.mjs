// Smoke test: server-renders every page, every tab and the main detail views to catch runtime errors.
// Run: node smoke.test.mjs   (test-only transforms force tab / selection state; app code is unchanged)
import { createServer } from 'vite'

globalThis.localStorage = { _s: {}, getItem(k) { return this._s[k] ?? null }, setItem(k, v) { this._s[k] = String(v) }, removeItem(k) { delete this._s[k] } }
globalThis.window = globalThis.window ?? { addEventListener() {}, removeEventListener() {} }
const G = globalThis

const force = {
  'components/ui.jsx': [['useState(initial ?? tabs[0])', 'useState(initial ?? tabs[Math.min(globalThis.__TAB ?? 0, tabs.length - 1)])']],
  'pages/Inbox.jsx': [["useState(params.get('channel') === 'whatsapp' ? 'WhatsApp' : 'Email')", "useState(globalThis.__CH ?? (params.get('channel') === 'whatsapp' ? 'WhatsApp' : 'Email'))"]],
  'pages/Contacts.jsx': [['const [selId, setSelId] = useState(null)', 'const [selId, setSelId] = useState(globalThis.__SEL ?? null)']],
  'pages/Exhibitions.jsx': [['const [selId, setSelId] = useState(null)', 'const [selId, setSelId] = useState(globalThis.__SEL ?? null)']],
  'pages/Leads.jsx': [['const [selId, setSelId] = useState(null)', 'const [selId, setSelId] = useState(globalThis.__SEL ?? null)']],
  'pages/Bookings.jsx': [['const [selId, setSelId] = useState(null)', 'const [selId, setSelId] = useState(globalThis.__SEL ?? null)']],
  'pages/Coordination.jsx': [['const [open, setOpen] = useState(null)', 'const [open, setOpen] = useState(globalThis.__SEL ? { id: globalThis.__SEL, sec: "visa" } : null)']],
  'public/Portal.jsx': [["const [user, setUser] = useState(null)", "const [user, setUser] = useState(globalThis.__USER ?? null)"], ["const [tab, setTab] = useState('Overview')", "const [tab, setTab] = useState(globalThis.__PTAB ?? 'Overview')"]],
}
const vite = await createServer({
  server: { middlewareMode: true }, appType: 'custom', logLevel: 'error',
  plugins: [{ name: 'force-state', enforce: 'pre', transform(code, id) {
    const k = Object.keys(force).find((f) => id.replace(/\\/g, '/').endsWith('/src/' + f))
    if (!k) return
    for (const [a, b] of force[k]) { if (!code.includes(a)) throw new Error(`smoke transform missing in ${k}: ${a}`); code = code.replace(a, b) }
    return code
  } }],
})
const React = (await import('react')).default
const { renderToString } = await import('react-dom/server')
const { MemoryRouter } = await import('react-router-dom')
const { StoreProvider } = await vite.ssrLoadModule('/src/store.jsx')
const h = React.createElement
const err = console.error; console.error = (m, ...a) => { if (!String(m).includes('useLayoutEffect')) err(m, ...a) }

let fail = 0, ok = 0
const run = (name, el) => { try { renderToString(el); ok++ } catch (e) { fail++; console.log('FAIL', name, '→', e.message, '|', e.stack.split('\n').slice(1, 3).join(' | ')) } }
const wrap = (C, url = '/') => h(StoreProvider, null, h(MemoryRouter, { initialEntries: [url] }, h(C)))
const set = (o) => { for (const k of ['__TAB', '__CH', '__SEL', '__USER', '__PTAB']) delete G[k]; Object.assign(G, o) }

const pages = ['Dashboard', 'Calendar', 'Meetings', 'Coupons', 'Leads', 'Contacts', 'Sales', 'Quotations', 'Bookings', 'Exhibitions', 'Coordination', 'Payments', 'Accounting', 'Inbox', 'Automation', 'Settings']
for (const p of pages) {
  const Page = (await vite.ssrLoadModule(`/src/pages/${p}.jsx`)).default
  for (let t = 0; t < 8; t++) { set({ __TAB: t }); run(`${p} tab${t}`, wrap(Page, `/${p.toLowerCase()}`)) }
}
const Q = (await vite.ssrLoadModule('/src/pages/Quotations.jsx')).default
for (const id of ['Q-3001', 'Q-3003', 'Q-3004', 'Q-3007']) { set({}); run(`Quote ${id}`, wrap(Q, `/quotations?q=${id}`)) }
const Inbox = (await vite.ssrLoadModule('/src/pages/Inbox.jsx')).default
for (const ch of ['Email', 'WhatsApp', 'Templates', 'Tracking']) { set({ __CH: ch }); run(`Inbox ${ch}`, wrap(Inbox, '/inbox?m=M-7&c=C-117')) }
const Contacts = (await vite.ssrLoadModule('/src/pages/Contacts.jsx')).default
for (const id of ['C-101', 'C-117']) for (let t = 0; t < 6; t++) { set({ __SEL: id, __TAB: t }); run(`Institution ${id} tab${t}`, wrap(Contacts, '/contacts')) }
const Ex = (await vite.ssrLoadModule('/src/pages/Exhibitions.jsx')).default
for (const id of ['E1', 'E3', 'E5', 'E7']) for (let t = 0; t < 7; t++) { set({ __SEL: id, __TAB: t }); run(`Exhibition ${id} tab${t}`, wrap(Ex, '/exhibitions')) }
const Ld = (await vite.ssrLoadModule('/src/pages/Leads.jsx')).default
for (const id of ['L-1001', 'L-1002', 'L-1005']) { set({ __SEL: id }); run(`Lead ${id}`, wrap(Ld, '/leads')) }
const Bk = (await vite.ssrLoadModule('/src/pages/Bookings.jsx')).default
for (const id of ['B-5001', 'B-5003', 'B-4904']) { set({ __SEL: id }); run(`Booking ${id}`, wrap(Bk, '/bookings')) }
const Co = (await vite.ssrLoadModule('/src/pages/Coordination.jsx')).default
for (const id of ['B-5001', 'B-5004']) { set({ __SEL: id }); run(`Coordination modal ${id}`, wrap(Co, '/coordination')) }

const data = await vite.ssrLoadModule('/src/data.js')
const store = await vite.ssrLoadModule('/src/store.jsx')
const Docs = await vite.ssrLoadModule('/src/components/Docs.jsx')
const Coord = (await vite.ssrLoadModule('/src/components/CoordPanel.jsx')).default
const db = { ...data, autoDone: [] }
for (const b of db.bookings) run(`Invoice ${b.id}`, h(Docs.InvoiceDoc, { db, booking: b }))
for (const p of db.payments) run(`Receipt ${p.id}`, h(Docs.ReceiptDoc, { db, payment: p }))
run('VisaLetter', h(Docs.VisaLetter, { db, booking: db.bookings[0], visa: db.bookings[0].coord.visa[0] }))
for (const id of ['B-5001', 'B-5003', 'B-5004', 'B-4901']) for (const sec of ['profile', 'reps', 'branding', 'requirements', 'visa', 'manuals', 'checkin', 'feedback']) for (const mode of ['staff', 'portal']) {
  set({}); run(`Coord ${id} ${sec} ${mode}`, h(StoreProvider, null, h(MemoryRouter, null, h(Coord, { booking: db.bookings.find((b) => b.id === id), mode, initial: sec }))))
}
const P = (await vite.ssrLoadModule('/src/public/Portal.jsx')).default
const B = (await vite.ssrLoadModule('/src/public/BookingSite.jsx')).default
const Lg = (await vite.ssrLoadModule('/src/pages/Login.jsx')).default
set({}); run('Staff login', wrap(Lg, '/login'))
set({}); run('Portal login', wrap(P, '/portal')); run('BookingSite', wrap(B, '/book'))
for (const u of ['C-101', 'C-102', 'C-104', 'C-110', 'C-106']) for (const t of ['Overview', 'Proposals', 'My bookings', 'Exhibitor kit', 'Packages', 'Company profile']) { set({ __USER: u, __PTAB: t }); run(`Portal ${u} ${t}`, wrap(P, '/portal')) }

// business-rule sanity checks
const check = (name, cond) => { if (cond) ok++; else { fail++; console.log('FAIL', name) } }
const bt = (id) => store.bookingTotals(db, db.bookings.find((b) => b.id === id))
check('E5 booking fully paid', bt('B-4902').payStatus === 'Paid')
check('USD exhibition', bt('B-5001').cur === 'AED' && store.currencyOf(db, 'E3') === 'USD' && store.currencyOf(db, 'E6') === 'EGP' && store.currencyOf(db, 'E7') === 'JOD')
check('complimentary quote needs approval & is free', store.approvalNeeded(db.quotations.find((q) => q.id === 'Q-3007')) && store.quoteTotals(db, db.quotations.find((q) => q.id === 'Q-3007')).total === 0)
check('12% discount needs approval', store.approvalNeeded(db.quotations.find((q) => q.id === 'Q-3003')) && !store.approvalOk(db.quotations.find((q) => q.id === 'Q-3003')))
check('5% discount free to send', !store.approvalNeeded({ discount: 5, items: [] }))
check('USD to AED', Math.round(store.toAED(db, 100, 'USD')) === 367)
check('template fill', store.fillTemplate(db, 'Hi {{person}} – {{event}}', 'C-101', 'E1') === 'Hi Dr. Helen Ward – Global Education Fair Dubai 2026')
check('no-response detection', !store.responseTo(db, db.emails.find((m) => m.id === 'M-8')) && !!store.responseTo(db, db.emails.find((m) => m.id === 'M-7')) && !!store.responseTo(db, db.emails.find((m) => m.id === 'M-9')))
check('checklist', store.coordChecklist(db, db.bookings.find((b) => b.id === 'B-4902')).every((c) => c.done || c.na))

await vite.close()
console.log(`${ok} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
