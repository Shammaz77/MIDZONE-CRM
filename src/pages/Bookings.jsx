import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, CheckCircle2, XCircle, PenLine, Globe, Ticket, Clock, ClipboardCheck, Wallet } from 'lucide-react'
import { useStore, bookingTotals, contactOf, contactName, staffName, exhibitionOf, packageOf } from '../store'
import { PageHeader, Card, Badge, Table, Modal, SearchBox, Select, Field, KV, Stat } from '../components/ui'
import BoothMap from '../components/BoothMap'
import { money, fmtDate } from '../utils'

export default function Bookings() {
  const { db, createBooking, setBookingStatus, moveBooth, notify } = useStore()
  const [q, setQ] = useState('')
  const [ex, setEx] = useState('')
  const [status, setStatus] = useState('')
  const [selId, setSelId] = useState(null)
  const [adding, setAdding] = useState(false)
  const openExs = db.exhibitions.filter((e) => e.status === 'Open for Booking')
  const [form, setForm] = useState({ contactId: db.contacts[0].id, exhibitionId: openExs[0]?.id, packageId: 'P1', boothId: null, addons: [] })

  const rows = db.bookings.filter((b) => (!ex || b.exhibitionId === ex) && (!status || b.status === status) &&
    (!q || `${b.id} ${contactName(db, b.contactId)}`.toLowerCase().includes(q.toLowerCase())))
  const sel = db.bookings.find((b) => b.id === selId)
  const st = sel && bookingTotals(db, sel)
  const formEx = exhibitionOf(db, form.exhibitionId)
  const formPkg = formEx && packageOf(formEx, form.packageId)

  const save = () => {
    if (formPkg.boothType && !form.boothId) return notify('Select a booth on the floor plan')
    const id = createBooking({ ...form, source: 'Sales', status: 'Confirmed' })
    setAdding(false); setSelId(id); notify(`Booking ${id} created`)
  }

  return (
    <>
      <PageHeader title="Bookings" subtitle="Confirmed participations from the sales team and the online booking site"
        actions={<button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> New Booking</button>} />
      <div className="stats-grid">
        <Stat label="Confirmed" value={db.bookings.filter((b) => b.status === 'Confirmed').length} icon={CheckCircle2} />
        <Stat label="Pending review" value={db.bookings.filter((b) => b.status === 'Pending').length} sub="Submitted online" icon={Clock} tone="lime" />
        <Stat label="Agreements unsigned" value={db.bookings.filter((b) => b.status !== 'Cancelled' && !b.agreement.signed).length} icon={PenLine} tone="red" />
        <Stat label="Booked online" value={db.bookings.filter((b) => b.source === 'Online').length} sub="via booking site" icon={Globe} tone="teal" />
      </div>
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search booking or client…" />
        <select className="select" value={ex} onChange={(e) => setEx(e.target.value)}><option value="">All exhibitions</option>{db.exhibitions.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        <Select value={status} onChange={setStatus} options={['Pending', 'Confirmed', 'Cancelled']} all="All statuses" />
      </div>
      <Card pad={false}>
        <Table onRowClick={(b) => setSelId(b.id)} rows={rows} columns={[
          { key: 'id', label: 'Booking', render: (b) => <span className="strong">{b.id}</span> },
          { key: 'c', label: 'Client', render: (b) => <div><div className="strong">{contactName(db, b.contactId)}</div><div className="muted small">{contactOf(db, b.contactId).type}</div></div> },
          { key: 'ex', label: 'Exhibition', render: (b) => exhibitionOf(db, b.exhibitionId).name },
          { key: 'pkg', label: 'Package / booth', render: (b) => `${packageOf(exhibitionOf(db, b.exhibitionId), b.packageId).name}${b.boothId ? ` · ${b.boothId}` : ''}` },
          { key: 'source', label: 'Source', render: (b) => <Badge tone={b.source === 'Online' ? 'blue' : 'gray'}>{b.source}</Badge> },
          { key: 'agr', label: 'Agreement', render: (b) => <Badge>{b.agreement.signed ? 'Signed' : 'Unsigned'}</Badge> },
          { key: 'pay', label: 'Payment', render: (b) => <Badge>{bookingTotals(db, b).payStatus}</Badge> },
          { key: 'status', label: 'Status', render: (b) => <Badge>{b.status}</Badge> },
          { key: 'total', label: 'Total / balance', align: 'right', render: (b) => { const t = bookingTotals(db, b); return <div><b>{money(t.total, t.cur)}</b><div className={`small ${t.overdue ? 'text-red' : 'muted'}`}>{t.balance ? `${money(t.balance, t.cur)} due` : 'Paid in full'}</div></div> } },
        ]} />
      </Card>

      <Modal open={!!sel} wide title={sel ? `Booking ${sel.id} · ${contactName(db, sel.contactId)}` : ''} onClose={() => setSelId(null)}
        footer={sel && sel.status !== 'Cancelled' && <>
          {sel.status === 'Confirmed' && <Link className="btn" to="/coordination"><ClipboardCheck size={16} /> Exhibitor coordination</Link>}
          <Link className="btn" to="/payments"><Wallet size={16} /> Invoice & payments</Link>
          <button className="btn" onClick={() => { setBookingStatus(sel.id, 'Cancelled'); notify('Booking cancelled — booth released') }}><XCircle size={16} /> Cancel booking</button>
          {sel.status === 'Pending' && <button className="btn btn-primary" onClick={() => { setBookingStatus(sel.id, 'Confirmed'); notify('Booking confirmed — confirmation emailed') }}><CheckCircle2 size={16} /> Confirm booking</button>}
        </>}>
        {sel && (
          <div className="detail-grid">
            <div>
              <KV items={[
                ['Exhibition', st.ex.name], ['Package', st.pkg.name], ['Booth', sel.boothId ?? '— (sponsorship)'],
                ['Status', <Badge key="s">{sel.status}</Badge>], ['Source', sel.source], ['Owner', staffName(db, sel.owner)], ['Booked on', fmtDate(sel.created)],
                ['Agreement', sel.agreement.signed ? `Signed by ${sel.agreement.by} on ${fmtDate(sel.agreement.at)}` : <span key="a" className="text-amber strong">Awaiting e-signature in client portal</span>],
              ]} />
              <h4 style={{ marginTop: 16 }}>Company details (from client)</h4>
              {sel.details ? <KV items={Object.entries(sel.details)} /> : <p className="muted small">Not yet submitted through the client portal.</p>}
            </div>
            <div>
              <h4>Charges</h4>
              <ul className="list compact">
                {st.lines.map((l, i) => <li key={i}><span className="grow">{l.desc}</span><b>{money(l.amount, st.cur)}</b></li>)}
                <li><span className="grow muted">VAT {st.cty.vat}%</span><b>{money(st.vat, st.cur)}</b></li>
                <li><span className="grow strong">Total</span><b>{money(st.total, st.cur)}</b></li>
              </ul>
              <h4 style={{ marginTop: 14 }}>Payment schedule</h4>
              <Table rows={st.schedule.map((s, i) => ({ ...s, id: i }))} columns={[
                { key: 'label', label: 'Instalment', render: (s) => <span>{s.label}{s.deferred && <span className="text-amber small"> · deferred</span>}</span> }, { key: 'due', label: 'Deadline', render: (s) => fmtDate(s.due) },
                { key: 'amount', label: 'Amount', align: 'right', render: (s) => money(s.amount, st.cur) },
                { key: 'status', label: 'Status', render: (s) => <Badge>{s.status}</Badge> },
              ]} />
              <div className="flex-between small" style={{ marginTop: 8 }}><span>Paid {money(st.paid, st.cur)}</span><b className={st.overdue ? 'text-red' : ''}>Balance {money(st.balance, st.cur)}</b></div>
              {sel.status !== 'Cancelled' && sel.boothId && (
                <Field label="Move to another booth">
                  <select value={sel.boothId} onChange={(e) => { moveBooth(sel.id, e.target.value); notify(`Moved to booth ${e.target.value}`) }}>
                    <option value={sel.boothId}>{sel.boothId} (current)</option>
                    {st.ex.booths.filter((b) => b.status === 'Available' && b.type === st.pkg.boothType).map((b) => <option key={b.id}>{b.id}</option>)}
                  </select>
                </Field>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={adding} wide title="New Booking (on behalf of client)" onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" onClick={save}><Ticket size={16} /> Create booking</button></>}>
        {formEx && (
          <div className="detail-grid">
            <div className="form-grid one">
              <Field label="Client"><select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })}>{db.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <Field label="Exhibition"><select value={form.exhibitionId} onChange={(e) => setForm({ ...form, exhibitionId: e.target.value, packageId: 'P1', boothId: null })}>{openExs.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
              <Field label="Package"><select value={form.packageId} onChange={(e) => setForm({ ...form, packageId: e.target.value, boothId: null })}>{formEx.packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
              <Field label="Add-on services">
                <div className="chip-select">{db.services.filter((s) => s.active && s.price).map((s) => (
                  <button key={s.id} type="button" className={form.addons.includes(s.id) ? 'on' : ''} onClick={() => setForm({ ...form, addons: form.addons.includes(s.id) ? form.addons.filter((x) => x !== s.id) : [...form.addons, s.id] })}>{s.name}</button>
                ))}</div>
              </Field>
              <div className="muted small">Selected booth: <b>{form.boothId ?? (formPkg.boothType ? 'none' : 'not required')}</b></div>
            </div>
            <div>{formPkg.boothType
              ? <BoothMap booths={formEx.booths} selectableType={formPkg.boothType} selected={form.boothId} onSelect={(b) => setForm({ ...form, boothId: b.id })} />
              : <p className="muted">Sponsorship packages don’t need a booth selection.</p>}</div>
          </div>
        )}
      </Modal>
    </>
  )
}
