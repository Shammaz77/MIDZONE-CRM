import { useState } from 'react'
import { ArrowLeft, Plus, MapPin, CalendarRange, Users, LayoutGrid, List, Upload, Trash2, FileText, Download, Image as ImageIcon } from 'lucide-react'
import { useStore, contactName, countryOf, bookingTotals, exCurrency, staffName, toAED } from '../store'
import { EXHIBITION_STATUSES, SUPPORTED_CURRENCIES, TODAY } from '../data'
import { PageHeader, Card, Badge, Table, Modal, Field, Progress, Tabs, Stat, Avatar, FileButton, Select } from '../components/ui'
import BoothMap from '../components/BoothMap'
import { money, fmtRange, fmtDate, sum, aed, readFile } from '../utils'

const blank = { name: '', country: 'AE', currency: 'AED', city: '', venue: '', start: '', end: '', target: 500000, categories: 'Universities, Exhibitors, Sponsors', standard: 12, premium: 4, pavilion: 2, pStd: 18000, pPrem: 32000, pPav: 58000, pSpon: 75000, team: [] }

// event-wise summary used by the list and the detail header
export function exhibitionSummary(db, ex) {
  const bks = db.bookings.filter((b) => b.exhibitionId === ex.id)
  const live = bks.filter((b) => b.status !== 'Cancelled').map((b) => ({ b, t: bookingTotals(db, b) }))
  const cnt = (s) => bks.filter((b) => b.status === s).length
  const booth = (s) => ex.booths.filter((b) => b.status === s).length
  return {
    bks, live, confirmed: cnt('Confirmed'), pending: cnt('Pending'), cancelled: cnt('Cancelled'),
    revenue: sum(live, ({ t }) => t.subtotal), collected: sum(live, ({ t }) => t.paid), outstanding: sum(live, ({ t }) => t.balance),
    available: booth('Available'), reserved: booth('Reserved'), booked: booth('Booked'),
  }
}

export default function Exhibitions() {
  const { db, exhibitionsOps, notify } = useStore()
  const [status, setStatus] = useState('')
  const [view, setView] = useState('cards')
  const [selId, setSelId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank)
  const sel = db.exhibitions.find((e) => e.id === selId)
  if (sel) return <ExhibitionDetail ex={sel} onBack={() => setSelId(null)} />

  const rows = db.exhibitions.filter((e) => !status || e.status === status).sort((a, b) => a.start.localeCompare(b.start))
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const sales = db.staff.filter((s) => s.role === 'Sales Executive' && s.active)

  const save = () => {
    if (!form.name || !form.start || !form.end) return notify('Name and dates are required')
    const n = (k) => Number(form[k]) || 0
    const packages = [
      { id: 'P1', name: 'Standard Booth', category: 'University / Exhibitor', boothType: 'Standard', sqm: 9, price: n('pStd'), features: ['9 sqm shell scheme', 'Basic furniture', '2 exhibitor passes'] },
      { id: 'P2', name: 'Premium Corner', category: 'University / Exhibitor', boothType: 'Premium', sqm: 18, price: n('pPrem'), features: ['18 sqm corner booth', '4 exhibitor passes'] },
      ...(n('pavilion') ? [{ id: 'P3', name: 'Pavilion', category: 'University', boothType: 'Pavilion', sqm: 36, price: n('pPav'), features: ['36 sqm open space', '8 exhibitor passes'] }] : []),
      { id: 'P4', name: 'Event Sponsor', category: 'Sponsor', boothType: null, sqm: 0, price: n('pSpon'), features: ['Logo on all marketing', 'Premium booth'] },
    ]
    const row = (letter, count, type, sqm) => Array.from({ length: count }, (_, i) => ({ id: `${letter}${i + 1}`, type, sqm, status: 'Available' }))
    const half = Math.ceil(n('standard') / 2)
    const booths = [...row('A', half, 'Standard', 9), ...row('B', n('standard') - half, 'Standard', 9), ...row('C', n('premium'), 'Premium', 18), ...row('D', n('pavilion'), 'Pavilion', 36)]
    exhibitionsOps.add({ name: form.name, country: form.country, currency: form.currency, city: form.city, venue: form.venue, start: form.start, end: form.end, status: 'Planning',
      target: n('target'), visitors: '—', description: '', earlyBird: null, categories: form.categories.split(',').map((s) => s.trim()).filter(Boolean), packages, booths,
      team: form.team, floorPlan: null, manuals: [] })
    setAdding(false); setForm(blank); notify('Exhibition created in Planning status')
  }

  return (
    <>
      <PageHeader title="Exhibitions & Events" subtitle="Multiple exhibitions across countries — dates, venues, sales teams, exhibitors, booths, floor plans and revenue per event"
        actions={<>
          <div className="seg">
            <button className={view === 'cards' ? 'active' : ''} onClick={() => setView('cards')}><LayoutGrid size={16} /> Cards</button>
            <button className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}><List size={16} /> Event-wise summary</button>
          </div>
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> New Exhibition</button>
        </>} />
      <div className="status-strip">
        {['', ...EXHIBITION_STATUSES].map((s) => (
          <button key={s} className={`status-tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
            <b>{db.exhibitions.filter((e) => !s || e.status === s).length}</b><span>{s || 'All'}</span>
          </button>
        ))}
      </div>

      {view === 'cards' && <div className="event-grid">
        {rows.map((e) => {
          const cur = exCurrency(db, e)
          const s = exhibitionSummary(db, e)
          const sold = e.booths.length - s.available
          return (
            <div key={e.id} className="event-card" onClick={() => setSelId(e.id)}>
              <div className="event-card-top">
                <div className="date-tile big"><b>{Number(e.start.slice(8))}</b><span>{new Date(e.start).toLocaleString('en', { month: 'short' })}</span></div>
                <div className="grow"><div className="strong">{e.name}</div><div className="row-flex"><Badge>{e.status}</Badge><span className="tag">{cur}</span></div></div>
              </div>
              <div className="event-meta">
                <span><MapPin size={13} /> {e.venue}, {countryOf(db, e.country).name}</span>
                <span><CalendarRange size={13} /> {fmtRange(e.start, e.end)}</span>
                <span><Users size={13} /> {s.confirmed} confirmed · {s.pending} pending · {s.cancelled} cancelled</span>
              </div>
              <div className="flex-between small"><span className="avatar-stack">{(e.team ?? []).map((id) => <Avatar key={id} name={staffName(db, id)} size={24} />)}</span><span className="muted">{(e.team ?? []).length ? `${e.team.length} sales exec${e.team.length > 1 ? 's' : ''}` : 'No sales team assigned'}</span></div>
              <div className="event-foot">
                <div className="flex-between small"><span>{s.available} available · {s.reserved} reserved · {s.booked} booked</span><span className="strong">{money(s.revenue, cur)} / {money(e.target, cur)}</span></div>
                <Progress value={(sold / Math.max(1, e.booths.length)) * 100} />
              </div>
            </div>
          )
        })}
      </div>}

      {view === 'table' && <Card pad={false}>
        <Table onRowClick={(e) => setSelId(e.id)} rows={rows} columns={[
          { key: 'name', label: 'Exhibition', render: (e) => <div><div className="strong">{e.name}</div><div className="muted small">{e.city}, {countryOf(db, e.country).name} · {fmtRange(e.start, e.end)}</div></div> },
          { key: 'status', label: 'Status', render: (e) => <Badge>{e.status}</Badge> },
          { key: 'team', label: 'Sales team', render: (e) => <span className="avatar-stack">{(e.team ?? []).map((id) => <Avatar key={id} name={staffName(db, id)} size={24} />)}</span> },
          { key: 'c', label: 'Confirmed', align: 'center', render: (e) => <b className="text-green">{exhibitionSummary(db, e).confirmed}</b> },
          { key: 'p', label: 'Pending', align: 'center', render: (e) => <span className="text-amber strong">{exhibitionSummary(db, e).pending}</span> },
          { key: 'x', label: 'Cancelled', align: 'center', render: (e) => <span className="text-red">{exhibitionSummary(db, e).cancelled}</span> },
          { key: 'bt', label: 'Booths A / R / B', align: 'center', render: (e) => { const s = exhibitionSummary(db, e); return `${s.available} / ${s.reserved} / ${s.booked}` } },
          { key: 'rev', label: 'Revenue', align: 'right', render: (e) => { const s = exhibitionSummary(db, e); return <div><b>{money(s.revenue, exCurrency(db, e))}</b><div className="muted small">{aed(toAED(db, s.revenue, exCurrency(db, e)))}</div></div> } },
          { key: 'col', label: 'Collected', align: 'right', render: (e) => money(exhibitionSummary(db, e).collected, exCurrency(db, e)) },
          { key: 'tgt', label: 'vs target', render: (e) => { const s = exhibitionSummary(db, e); const p = s.revenue / Math.max(1, e.target) * 100; return <div style={{ minWidth: 90 }}><div className="small">{Math.round(p)}%</div><Progress value={p} /></div> } },
        ]} />
      </Card>}

      <Modal open={adding} wide title="New Exhibition" onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" onClick={save}>Create exhibition</button></>}>
        <div className="form-grid">
          <Field label="Exhibition name *" full><input value={form.name} onChange={set('name')} placeholder="e.g. Bahrain Education Fair 2027" /></Field>
          <Field label="Country"><select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value, currency: countryOf(db, e.target.value).currency })}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}{c.active ? '' : ' (inactive)'}</option>)}</select></Field>
          <Field label="Pricing currency"><select value={form.currency} onChange={set('currency')}>{[...new Set([...SUPPORTED_CURRENCIES, countryOf(db, form.country).currency])].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="City"><input value={form.city} onChange={set('city')} /></Field>
          <Field label="Venue"><input value={form.venue} onChange={set('venue')} /></Field>
          <Field label="Start date *"><input type="date" value={form.start} onChange={set('start')} /></Field>
          <Field label="End date *"><input type="date" value={form.end} onChange={set('end')} /></Field>
          <Field label="Participation categories (comma separated)" full><input value={form.categories} onChange={set('categories')} /></Field>
          <Field label="Assign sales executives" full><div className="chip-select">{sales.map((s) => <button key={s.id} type="button" className={form.team.includes(s.id) ? 'on' : ''} onClick={() => setForm({ ...form, team: form.team.includes(s.id) ? form.team.filter((x) => x !== s.id) : [...form.team, s.id] })}>{s.name}</button>)}</div></Field>
          <Field label={`Revenue target (${form.currency})`}><input type="number" value={form.target} onChange={set('target')} /></Field>
          <div />
          <Field label="Standard booths (9 sqm)"><input type="number" value={form.standard} onChange={set('standard')} /></Field>
          <Field label={`Standard price (${form.currency})`}><input type="number" value={form.pStd} onChange={set('pStd')} /></Field>
          <Field label="Premium corners (18 sqm)"><input type="number" value={form.premium} onChange={set('premium')} /></Field>
          <Field label="Premium price"><input type="number" value={form.pPrem} onChange={set('pPrem')} /></Field>
          <Field label="Pavilions (36 sqm)"><input type="number" value={form.pavilion} onChange={set('pavilion')} /></Field>
          <Field label="Pavilion price"><input type="number" value={form.pPav} onChange={set('pPav')} /></Field>
          <Field label="Sponsor package price"><input type="number" value={form.pSpon} onChange={set('pSpon')} /></Field>
        </div>
      </Modal>
    </>
  )
}

const blankPkg = { name: '', kind: 'Participation', boothType: 'Standard', sqm: 9, price: 0, features: '' }

function ExhibitionDetail({ ex, onBack }) {
  const { db, exhibitionsOps, notify } = useStore()
  const [booth, setBooth] = useState(null)
  const [pkg, setPkg] = useState(null)
  const [newBooths, setNewBooths] = useState(null)
  const [manual, setManual] = useState(null)
  const [exStatus, setExStatus] = useState('')
  const cty = countryOf(db, ex.country)
  const cur = exCurrency(db, ex)
  const s = exhibitionSummary(db, ex)
  const edit = (patch) => exhibitionsOps.edit(ex.id, patch)
  const boothBooking = booth && s.live.find(({ b }) => b.boothId === booth.id)?.b
  const setBoothStatus = (status) => { edit({ booths: ex.booths.map((b) => (b.id === booth.id ? { ...b, status } : b)) }); setBooth(null); notify(`Booth ${booth.id} set to ${status}`) }
  const types = [...new Set(ex.booths.map((b) => b.type))]
  const sales = db.staff.filter((x) => x.role === 'Sales Executive')
  const team = ex.team ?? []

  const savePkg = () => {
    if (!pkg.name) return notify('Package name required')
    const clean = { id: pkg.id, name: pkg.name, category: pkg.kind === 'Sponsorship' ? 'Sponsor' : 'University / Exhibitor', boothType: pkg.boothType || null, sqm: pkg.boothType ? Number(pkg.sqm) : 0, price: Number(pkg.price) || 0,
      features: typeof pkg.features === 'string' ? pkg.features.split(',').map((f) => f.trim()).filter(Boolean) : pkg.features }
    if (pkg.id) edit({ packages: ex.packages.map((p) => (p.id === pkg.id ? clean : p)) })
    else edit({ packages: [...ex.packages, { ...clean, id: `P${Math.max(0, ...ex.packages.map((p) => Number(p.id.slice(1)))) + 1}` }] })
    setPkg(null); notify('Package saved')
  }
  const removePkg = (p) => {
    if (s.live.some(({ b }) => b.packageId === p.id)) return notify('Package has bookings — cannot delete')
    edit({ packages: ex.packages.filter((x) => x.id !== p.id) }); notify(`${p.name} removed`)
  }
  const setTypeSize = (type, sqm) => edit({ booths: ex.booths.map((b) => (b.type === type ? { ...b, sqm } : b)), packages: ex.packages.map((p) => (p.boothType === type ? { ...p, sqm } : p)) })
  const addBooths = () => {
    const { row, count, type, sqm } = newBooths
    const r = row.toUpperCase().slice(0, 1)
    if (!r || !(Number(count) > 0) || !type) return notify('Row, count and type are required')
    const existing = ex.booths.filter((b) => b.id[0] === r).length
    const add = Array.from({ length: Number(count) }, (_, i) => ({ id: `${r}${existing + i + 1}`, type, sqm: Number(sqm), status: 'Available' }))
    edit({ booths: [...ex.booths, ...add] }); setNewBooths(null); notify(`${add.length} booths added to row ${r}`)
  }
  const removeBooth = () => { if (boothBooking) return; edit({ booths: ex.booths.filter((b) => b.id !== booth.id) }); setBooth(null); notify(`Booth ${booth.id} removed`) }
  const uploadPlan = async (f) => {
    try { const file = await readFile(f, 1800); edit({ floorPlan: file }); notify('Floor plan uploaded') } catch (e) { notify(e.message || 'Upload failed') }
  }
  const saveManual = () => {
    if (!manual.title) return notify('Title required')
    const list = ex.manuals ?? []
    if (manual.id) edit({ manuals: list.map((m) => (m.id === manual.id ? manual : m)) })
    else edit({ manuals: [...list, { ...manual, id: `MN${Math.max(0, ...list.map((m) => Number(m.id.slice(2)))) + 1}` }] })
    setManual(null); notify('Saved — visible to confirmed exhibitors in the portal')
  }

  return (
    <>
      <button className="btn btn-ghost" onClick={onBack}><ArrowLeft size={16} /> All exhibitions</button>
      <div className="profile-head">
        <div className="date-tile big"><b>{Number(ex.start.slice(8))}</b><span>{new Date(ex.start).toLocaleString('en', { month: 'short' })}</span></div>
        <div className="grow">
          <h1>{ex.name}</h1>
          <div className="muted">{ex.venue} · {ex.city}, {cty.name} · {fmtRange(ex.start, ex.end)} · priced in {cur}</div>
        </div>
        <select className="select" value={ex.status} onChange={(e) => { edit({ status: e.target.value }); notify(`Status: ${e.target.value}`) }}>{EXHIBITION_STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      <div className="stats-grid five">
        <Stat label="Revenue booked" value={money(s.revenue, cur)} sub={`target ${money(ex.target, cur)}`} />
        <Stat label="Collected" value={money(s.collected, cur)} sub={`${money(s.outstanding, cur)} outstanding`} tone="teal" />
        <Stat label="Exhibitors" value={s.confirmed} sub={`${s.pending} pending · ${s.cancelled} cancelled`} tone="lime" />
        <Stat label="Booths" value={`${s.available} free`} sub={`${s.reserved} reserved · ${s.booked} booked of ${ex.booths.length}`} tone="dark" />
        <Stat label="Days to open" value={Math.max(0, Math.round((new Date(ex.start) - new Date(TODAY)) / 86400000))} sub={`${s.live.length} total bookings`} />
      </div>
      <Card>
        <Tabs tabs={['Booth inventory', 'Floor plan', 'Packages & pricing', 'Exhibitors', 'Sales team', 'Manuals & instructions', 'Details']}>
          {(tab) => <div className="tab-body">
            {tab === 'Booth inventory' && <div className="grid-2-1">
              <BoothMap booths={ex.booths} admin onSelect={setBooth} />
              <div>
                {types.map((t) => {
                  const list = ex.booths.filter((b) => b.type === t)
                  const pk = ex.packages.find((p) => p.boothType === t)
                  return <div key={t} className="camp-row"><div className="flex-between"><span className="strong">{t}</span><span className="small muted">{pk ? money(pk.price, cur) : 'no package'}</span></div>
                    <div className="flex-between small"><span className="muted">{list.filter((b) => b.status === 'Available').length} available · {list.filter((b) => b.status === 'Reserved').length} reserved · {list.filter((b) => b.status === 'Booked').length} booked</span>
                      <span>Size <input type="number" className="inline-input" style={{ width: 52, fontSize: 12 }} value={list[0]?.sqm ?? 0} onChange={(e) => setTypeSize(t, Number(e.target.value))} /> sqm</span></div>
                    <Progress value={list.filter((b) => b.status !== 'Available').length / list.length * 100} /></div>
                })}
                <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => setNewBooths({ row: String.fromCharCode(65 + new Set(ex.booths.map((b) => b.id[0])).size), count: 4, type: types[0] ?? 'Standard', sqm: ex.booths.find((b) => b.type === types[0])?.sqm ?? 9 })}><Plus size={14} /> Add booths / new size</button>
                <p className="muted small">Click a booth to view its booking, hold, release or remove it.</p>
              </div>
            </div>}

            {tab === 'Floor plan' && <div>
              <div className="flex-between" style={{ marginBottom: 12 }}>
                <p className="muted small" style={{ margin: 0 }}>Upload the venue floor plan (image or PDF). It is shown here and to exhibitors in the client portal.</p>
                <div className="row-flex">
                  <FileButton accept="image/*,application/pdf" onFile={uploadPlan} className="btn btn-primary"><Upload size={16} /> {ex.floorPlan ? 'Replace' : 'Upload'} floor plan</FileButton>
                  {ex.floorPlan && <><a className="btn" href={ex.floorPlan.url} download={ex.floorPlan.name}><Download size={16} /> Download</a><button className="btn" onClick={() => { edit({ floorPlan: null }); notify('Floor plan removed') }}><Trash2 size={16} /> Remove</button></>}
                </div>
              </div>
              {ex.floorPlan
                ? <>{ex.floorPlan.type === 'application/pdf'
                  ? <object data={ex.floorPlan.url} type="application/pdf" width="100%" height="600">PDF floor plan: {ex.floorPlan.name}</object>
                  : <img className="floorplan-img" src={ex.floorPlan.url} alt="Floor plan" />}
                  <p className="muted small">{ex.floorPlan.name} · uploaded {fmtDate(ex.floorPlan.uploaded)}</p></>
                : <div className="dropzone"><ImageIcon size={28} /><div>No floor plan uploaded yet — the interactive booth map is used meanwhile.</div></div>}
            </div>}

            {tab === 'Packages & pricing' && <>
              <div className="flex-between" style={{ marginBottom: 12 }}><p className="muted small" style={{ margin: 0 }}>Participation packages (with a booth size) and sponsorship packages. Prices in {cur}, excl. VAT {cty.vat}%.</p>
                <button className="btn btn-primary" onClick={() => setPkg({ ...blankPkg, boothType: types[0] ?? 'Standard', sqm: ex.booths.find((b) => b.type === types[0])?.sqm ?? 9 })}><Plus size={16} /> New package</button></div>
              <Table rows={ex.packages} columns={[
                { key: 'name', label: 'Package', render: (p) => <span className="strong">{p.name}</span> },
                { key: 'kind', label: 'Type', render: (p) => <Badge tone={p.boothType ? 'blue' : 'amber'}>{p.boothType ? 'Participation' : 'Sponsorship'}</Badge> },
                { key: 'booth', label: 'Booth size', render: (p) => (p.boothType ? `${p.boothType} · ${p.sqm} sqm` : '—') },
                { key: 'features', label: 'Includes', render: (p) => <span className="small muted">{p.features.join(' · ')}</span> },
                { key: 'sold', label: 'Sold', align: 'center', render: (p) => s.live.filter(({ b }) => b.packageId === p.id).length },
                { key: 'price', label: `Price (${cur})`, align: 'right', render: (p) => <input type="number" className="inline-input" style={{ textAlign: 'right', width: 110 }} value={p.price} onChange={(e) => edit({ packages: ex.packages.map((x) => (x.id === p.id ? { ...x, price: Number(e.target.value) } : x)) })} /> },
                { key: 'act', label: '', render: (p) => <div className="row-flex"><button className="btn btn-sm" onClick={() => setPkg({ ...p, kind: p.boothType ? 'Participation' : 'Sponsorship', features: p.features.join(', ') })}>Edit</button><button className="icon-btn" onClick={() => removePkg(p)}><Trash2 size={14} /></button></div> },
              ]} />
            </>}

            {tab === 'Exhibitors' && <>
              <div className="toolbar"><Select value={exStatus} onChange={setExStatus} options={['Confirmed', 'Pending', 'Cancelled']} all={`All (${s.bks.length})`} />
                <span className="chip">{s.confirmed} confirmed · {s.pending} pending · {s.cancelled} cancelled</span></div>
              <Table rows={s.bks.filter((b) => !exStatus || b.status === exStatus)} empty="No exhibitors" columns={[
                { key: 'id', label: 'Booking' }, { key: 'c', label: 'Organisation', render: (b) => <span className="strong">{contactName(db, b.contactId)}</span> },
                { key: 'p', label: 'Package', render: (b) => ex.packages.find((p) => p.id === b.packageId)?.name },
                { key: 'booth', label: 'Booth', render: (b) => b.boothId ?? '—' },
                { key: 'owner', label: 'Sales exec', render: (b) => staffName(db, b.owner) },
                { key: 'status', label: 'Status', render: (b) => <Badge>{b.status}</Badge> },
                { key: 'pay', label: 'Payment', render: (b) => <Badge>{bookingTotals(db, b).payStatus}</Badge> },
                { key: 'total', label: 'Total', align: 'right', render: (b) => money(bookingTotals(db, b).total, cur) },
                { key: 'bal', label: 'Balance', align: 'right', render: (b) => money(bookingTotals(db, b).balance, cur) },
              ]} />
            </>}

            {tab === 'Sales team' && <>
              <Field label="Sales executives assigned to this event">
                <div className="chip-select">{sales.map((x) => <button key={x.id} type="button" className={team.includes(x.id) ? 'on' : ''} onClick={() => { edit({ team: team.includes(x.id) ? team.filter((y) => y !== x.id) : [...team, x.id] }); notify(team.includes(x.id) ? `${x.name} removed` : `${x.name} assigned`) }}>{x.name}</button>)}</div>
              </Field>
              <div style={{ marginTop: 16 }}><Table rows={sales.filter((x) => team.includes(x.id) || s.live.some(({ b }) => b.owner === x.id))} empty="No sales executives assigned" columns={[
                { key: 'name', label: 'Sales executive', render: (x) => <div className="row-flex"><Avatar name={x.name} size={28} /><div><div className="strong">{x.name}</div><div className="muted small">{team.includes(x.id) ? 'Assigned' : 'Not assigned (has bookings)'}</div></div></div> },
                { key: 'open', label: 'Open opportunities', align: 'center', render: (x) => db.opportunities.filter((o) => o.exhibitionId === ex.id && o.owner === x.id && !['Won', 'Lost'].includes(o.stage)).length },
                { key: 'bk', label: 'Bookings', align: 'center', render: (x) => s.live.filter(({ b }) => b.owner === x.id).length },
                { key: 'rev', label: 'Revenue', align: 'right', render: (x) => money(sum(s.live.filter(({ b }) => b.owner === x.id), ({ t }) => t.subtotal), cur) },
                { key: 'col', label: 'Collected', align: 'right', render: (x) => money(sum(s.live.filter(({ b }) => b.owner === x.id), ({ t }) => t.paid), cur) },
              ]} /></div>
            </>}

            {tab === 'Manuals & instructions' && <>
              <div className="flex-between" style={{ marginBottom: 12 }}><p className="muted small" style={{ margin: 0 }}>Exhibitor manuals and event instructions shared with every confirmed exhibitor in their portal “Exhibitor kit”.</p>
                <button className="btn btn-primary" onClick={() => setManual({ title: '', type: 'Manual', desc: '', file: null })}><Plus size={16} /> Add document</button></div>
              <Table rows={ex.manuals ?? []} empty="No manuals yet" columns={[
                { key: 'title', label: 'Document', render: (m) => <div><div className="strong"><FileText size={13} /> {m.title}</div><div className="muted small">{m.desc}</div></div> },
                { key: 'type', label: 'Type', render: (m) => <Badge tone="gray">{m.type}</Badge> },
                { key: 'file', label: 'File', render: (m) => m.file ? <a className="link" href={m.file.url} download={m.file.name}>{m.file.name}</a> : <span className="muted small">text only</span> },
                { key: 'ack', label: 'Read by', align: 'center', render: (m) => `${s.live.filter(({ b }) => b.coord?.manualsAck?.includes(m.id)).length} / ${s.confirmed}` },
                { key: 'act', label: '', render: (m) => <div className="row-flex"><button className="btn btn-sm" onClick={() => setManual(m)}>Edit</button><button className="icon-btn" onClick={() => edit({ manuals: ex.manuals.filter((x) => x.id !== m.id) })}><Trash2 size={14} /></button></div> },
              ]} />
            </>}

            {tab === 'Details' && <div className="form-grid">
              <Field label="Name" full><input value={ex.name} onChange={(e) => edit({ name: e.target.value })} /></Field>
              <Field label="Venue"><input value={ex.venue} onChange={(e) => edit({ venue: e.target.value })} /></Field>
              <Field label="City"><input value={ex.city} onChange={(e) => edit({ city: e.target.value })} /></Field>
              <Field label="Country"><select value={ex.country} onChange={(e) => edit({ country: e.target.value })}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
              <Field label="Pricing currency"><select value={cur} onChange={(e) => { edit({ currency: e.target.value }); notify('Currency changed — review package prices') }}>{[...new Set([...SUPPORTED_CURRENCIES, cty.currency])].map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Start"><input type="date" value={ex.start} onChange={(e) => edit({ start: e.target.value })} /></Field>
              <Field label="End"><input type="date" value={ex.end} onChange={(e) => edit({ end: e.target.value })} /></Field>
              <Field label={`Revenue target (${cur})`}><input type="number" value={ex.target} onChange={(e) => edit({ target: Number(e.target.value) })} /></Field>
              <Field label="Expected visitors"><input value={ex.visitors} onChange={(e) => edit({ visitors: e.target.value })} /></Field>
              <Field label="Participation categories" full><input value={ex.categories.join(', ')} onChange={(e) => edit({ categories: e.target.value.split(',').map((x) => x.trim()) })} /></Field>
              <Field label="Public description (booking site)" full><textarea className="textarea" rows={3} value={ex.description} onChange={(e) => edit({ description: e.target.value })} /></Field>
            </div>}
          </div>}
        </Tabs>
      </Card>

      <Modal open={!!booth} title={booth ? `Booth ${booth.id} · ${booth.type} · ${booth.sqm} sqm` : ''} onClose={() => setBooth(null)}
        footer={booth && !boothBooking && <>
          <button className="btn" onClick={removeBooth}><Trash2 size={16} /> Remove booth</button>
          {booth.status !== 'Available' && <button className="btn" onClick={() => setBoothStatus('Available')}>Release booth</button>}
          {booth.status === 'Available' && <button className="btn btn-primary" onClick={() => setBoothStatus('Reserved')}><LayoutGrid size={16} /> Block / hold booth</button>}
        </>}>
        {booth && (boothBooking
          ? <dl className="kv">{[['Status', <Badge key="s">{booth.status}</Badge>], ['Booking', boothBooking.id], ['Organisation', contactName(db, boothBooking.contactId)], ['Booking status', boothBooking.status]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          : <p>Status: <Badge>{booth.status}</Badge> {booth.status === 'Reserved' && <span className="muted small">— held manually, no booking attached.</span>}</p>)}
      </Modal>

      <Modal open={!!pkg} title={pkg?.id ? `Edit ${pkg.name}` : 'New package'} onClose={() => setPkg(null)}
        footer={<><button className="btn" onClick={() => setPkg(null)}>Cancel</button><button className="btn btn-primary" onClick={savePkg}>Save package</button></>}>
        {pkg && <div className="form-grid">
          <Field label="Package name" full><input value={pkg.name} onChange={(e) => setPkg({ ...pkg, name: e.target.value })} placeholder="e.g. Silver Sponsor, Double Booth" /></Field>
          <Field label="Package type"><select value={pkg.kind} onChange={(e) => setPkg({ ...pkg, kind: e.target.value, boothType: e.target.value === 'Sponsorship' ? '' : pkg.boothType || types[0] })}><option>Participation</option><option>Sponsorship</option></select></Field>
          <Field label={`Price (${cur})`}><input type="number" value={pkg.price} onChange={(e) => setPkg({ ...pkg, price: e.target.value })} /></Field>
          <Field label="Booth type"><select value={pkg.boothType || ''} onChange={(e) => setPkg({ ...pkg, boothType: e.target.value, sqm: ex.booths.find((b) => b.type === e.target.value)?.sqm ?? pkg.sqm })}>
            <option value="">No booth (sponsorship only)</option>{types.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Booth size (sqm)"><input type="number" disabled={!pkg.boothType} value={pkg.sqm} onChange={(e) => setPkg({ ...pkg, sqm: e.target.value })} /></Field>
          <Field label="Includes (comma separated)" full><textarea className="textarea" rows={3} value={pkg.features} onChange={(e) => setPkg({ ...pkg, features: e.target.value })} /></Field>
        </div>}
      </Modal>

      <Modal open={!!newBooths} title="Add booths" onClose={() => setNewBooths(null)}
        footer={<><button className="btn" onClick={() => setNewBooths(null)}>Cancel</button><button className="btn btn-primary" onClick={addBooths}>Add booths</button></>}>
        {newBooths && <div className="form-grid">
          <Field label="Row letter"><input maxLength={1} value={newBooths.row} onChange={(e) => setNewBooths({ ...newBooths, row: e.target.value })} /></Field>
          <Field label="Number of booths"><input type="number" value={newBooths.count} onChange={(e) => setNewBooths({ ...newBooths, count: e.target.value })} /></Field>
          <Field label="Booth type (existing or new)"><input list="booth-types" value={newBooths.type} onChange={(e) => setNewBooths({ ...newBooths, type: e.target.value })} /><datalist id="booth-types">{types.map((t) => <option key={t} value={t} />)}</datalist></Field>
          <Field label="Size (sqm)"><input type="number" value={newBooths.sqm} onChange={(e) => setNewBooths({ ...newBooths, sqm: e.target.value })} /></Field>
          <p className="muted small full">For a new booth type, also create a participation package for it under “Packages & pricing”.</p>
        </div>}
      </Modal>

      <Modal open={!!manual} title={manual?.id ? 'Edit document' : 'Add exhibitor document'} onClose={() => setManual(null)}
        footer={<><button className="btn" onClick={() => setManual(null)}>Cancel</button><button className="btn btn-primary" onClick={saveManual}>Save</button></>}>
        {manual && <div className="form-grid">
          <Field label="Title"><input value={manual.title} onChange={(e) => setManual({ ...manual, title: e.target.value })} /></Field>
          <Field label="Type"><select value={manual.type} onChange={(e) => setManual({ ...manual, type: e.target.value })}>{['Manual', 'Instructions', 'Form', 'Schedule', 'Map'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Content / summary" full><textarea className="textarea" rows={4} value={manual.desc} onChange={(e) => setManual({ ...manual, desc: e.target.value })} /></Field>
          <div className="full row-flex">
            <FileButton accept="image/*,application/pdf" onFile={async (f) => { try { setManual({ ...manual, file: await readFile(f) }) } catch (e) { notify(e.message) } }}><Upload size={16} /> Attach file</FileButton>
            {manual.file && <span className="small">{manual.file.name} <button className="icon-btn" onClick={() => setManual({ ...manual, file: null })}><Trash2 size={13} /></button></span>}
          </div>
        </div>}
      </Modal>
    </>
  )
}
