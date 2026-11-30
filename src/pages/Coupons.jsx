import { useState } from 'react'
import { Plus, TicketPercent, Trash2, Shuffle, CheckCircle2, Wallet, Copy, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore, couponStatus, couponUses, couponLabel, contactName, exhibitionOf, currencyOf, toAED, bookingTotals } from '../store'
import { TODAY } from '../data'
import { PageHeader, Card, Badge, Table, SearchBox, Stat, Field, Modal } from '../components/ui'
import { fmtDate, addDays, aed, money } from '../utils'

const STATUSES = ['Active', 'Scheduled', 'Expired', 'Used up', 'Inactive']
const TONE = { Active: 'green', Scheduled: 'blue', Expired: 'gray', 'Used up': 'amber', Inactive: 'gray' }
const randomCode = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('')
const blank = () => ({ code: '', description: '', type: 'percent', value: 10, exhibitionId: '', validFrom: TODAY, validUntil: addDays(TODAY, 30), maxUses: 0, minSpend: 0, active: true })

export default function Coupons() {
  const { db, couponsOps, notify } = useStore()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [edit, setEdit] = useState(null)
  const coupons = db.coupons ?? []

  // bookings that used a coupon, with the discount converted to AED for reporting
  const used = db.bookings.filter((b) => b.coupon && b.status !== 'Cancelled')
  const givenAED = (code) => used.filter((b) => !code || b.coupon.code === code).reduce((s, b) => s + toAED(db, b.coupon.amount, currencyOf(db, b.exhibitionId)), 0)
  const rows = coupons
    .filter((c) => !status || couponStatus(db, c) === status)
    .filter((c) => !q || `${c.code} ${c.description}`.toLowerCase().includes(q.toLowerCase()))

  const save = () => {
    const code = edit.code.trim().toUpperCase().replace(/\s+/g, '')
    if (!code) return notify('Enter a coupon code')
    if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return notify('Code: 3–20 letters, numbers, - or _')
    if (coupons.some((c) => c.code === code && c.id !== edit.id)) return notify(`${code} already exists`)
    const value = Number(edit.value)
    if (!(value > 0)) return notify('Enter the discount value')
    if (edit.type === 'percent' && value > 100) return notify('Percentage cannot be more than 100')
    if (edit.validFrom && edit.validUntil && edit.validUntil < edit.validFrom) return notify('End date is before the start date')
    const data = { ...edit, code, value, maxUses: Math.max(0, Number(edit.maxUses) || 0), minSpend: Math.max(0, Number(edit.minSpend) || 0), exhibitionId: edit.exhibitionId || null }
    if (edit.id) { couponsOps.edit(edit.id, data); notify(`Coupon ${code} updated`) } else { couponsOps.add({ ...data, created: TODAY }); notify(`Coupon ${code} created`) }
    setEdit(null)
  }
  const remove = () => {
    if (couponUses(db, edit.code)) return notify('This coupon has been used — deactivate it instead of deleting')
    couponsOps.remove(edit.id); notify(`Coupon ${edit.code} deleted`); setEdit(null)
  }
  const copy = (code) => { try { navigator.clipboard.writeText(code); notify(`${code} copied`) } catch { notify(code) } }
  const cur = edit ? (edit.exhibitionId ? currencyOf(db, edit.exhibitionId) : 'AED') : 'AED'
  const editUses = edit?.id ? used.filter((b) => b.coupon.code === edit.code) : []

  return (
    <>
      <PageHeader title="Coupons" subtitle="Discount codes clients can enter when booking online: a percentage or a fixed price off, for every exhibition or just one"
        actions={<>
          <Link className="btn" to="/book" target="_blank"><ExternalLink size={16} /> Booking site</Link>
          <button className="btn btn-primary" onClick={() => setEdit(blank())}><Plus size={16} /> New Coupon</button>
        </>} />

      <div className="stats-grid">
        <Stat label="Active coupons" value={coupons.filter((c) => couponStatus(db, c) === 'Active').length} sub={`${coupons.length} in total`} icon={TicketPercent} tone="green" />
        <Stat label="Times used" value={used.length} sub="online bookings with a coupon" icon={CheckCircle2} tone="teal" />
        <Stat label="Discount given" value={aed(givenAED())} sub="before VAT, in AED" icon={Wallet} tone="lime" />
        <Stat label="Expiring in 7 days" value={coupons.filter((c) => couponStatus(db, c) === 'Active' && c.validUntil && c.validUntil <= addDays(TODAY, 7)).length} sub={fmtDate(addDays(TODAY, 7))} icon={TicketPercent} tone="dark" />
      </div>

      <div className="toolbar">
        <div className="seg">{['', ...STATUSES].map((s) => <button key={s} className={status === s ? 'active' : ''} onClick={() => setStatus(s)}>{s || 'All'}</button>)}</div>
        <SearchBox value={q} onChange={setQ} placeholder="Search code or description…" />
      </div>

      <Card pad={false}>
        <Table rows={rows} onRowClick={(c) => setEdit({ ...c, exhibitionId: c.exhibitionId ?? '' })} empty="No coupons yet — create one" columns={[
          { key: 'code', label: 'Code', render: (c) => <span className="row-flex" style={{ gap: 4 }}><span className="coupon-code">{c.code}</span><button className="icon-btn" title="Copy code" onClick={(e) => { e.stopPropagation(); copy(c.code) }}><Copy size={13} /></button></span> },
          { key: 'desc', label: 'Description', render: (c) => <span className="small">{c.description || '—'}</span> },
          { key: 'off', label: 'Discount', render: (c) => <b>{couponLabel(db, c)}</b> },
          { key: 'ex', label: 'Valid for', render: (c) => <span className="small">{c.exhibitionId ? exhibitionOf(db, c.exhibitionId)?.name : 'All exhibitions'}{c.minSpend ? <div className="muted">Min. spend {money(c.minSpend, c.exhibitionId ? currencyOf(db, c.exhibitionId) : 'AED')}</div> : null}</span> },
          { key: 'dates', label: 'Validity', render: (c) => <span className="small">{fmtDate(c.validFrom)} – {fmtDate(c.validUntil)}</span> },
          { key: 'uses', label: 'Used', align: 'right', render: (c) => <span>{couponUses(db, c.code)}{c.maxUses ? ` / ${c.maxUses}` : ''}</span> },
          { key: 'given', label: 'Given (AED)', align: 'right', render: (c) => aed(givenAED(c.code)) },
          { key: 'status', label: 'Status', render: (c) => { const s = couponStatus(db, c); return <Badge tone={TONE[s]}>{s}</Badge> } },
          { key: 'on', label: 'On', render: (c) => <label className="switch" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={c.active} onChange={() => { couponsOps.edit(c.id, { active: !c.active }); notify(`${c.code} ${c.active ? 'deactivated' : 'activated'}`) }} /><span /></label> },
        ]} />
      </Card>

      <Modal open={!!edit} title={edit?.id ? `Edit coupon ${edit.code}` : 'New coupon'} onClose={() => setEdit(null)}
        footer={<>
          {edit?.id && <button className="btn" style={{ marginRight: 'auto' }} onClick={remove}><Trash2 size={15} /> Delete</button>}
          <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>{edit?.id ? 'Save changes' : 'Create coupon'}</button>
        </>}>
        {edit && <>
          <div className="form-grid">
            <div className="field"><span>Coupon code</span>
              <div className="coupon-input">
                <input autoFocus value={edit.code} placeholder="e.g. EARLYBIRD10" onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} />
                <button type="button" className="btn btn-sm" title="Generate a random code" onClick={() => setEdit({ ...edit, code: randomCode() })}><Shuffle size={14} /></button>
              </div>
            </div>
            <Field label="Valid for"><select value={edit.exhibitionId} onChange={(e) => setEdit({ ...edit, exhibitionId: e.target.value })}><option value="">All exhibitions</option>{db.exhibitions.filter((x) => x.status !== 'Completed').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
            <Field label="Description (shown to the client)" full><input value={edit.description} placeholder="e.g. Early-bird 10% off any package" onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <div className="field"><span>Discount</span>
              <div className="discount-input">
                <input type="number" min="0" step="any" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} />
                <select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}><option value="percent">% off</option><option value="amount">{cur} off</option></select>
              </div>
            </div>
            <Field label={`Minimum spend (${cur}, 0 = none)`}><input type="number" min="0" value={edit.minSpend} onChange={(e) => setEdit({ ...edit, minSpend: e.target.value })} /></Field>
            <Field label="Valid from"><input type="date" value={edit.validFrom} onChange={(e) => setEdit({ ...edit, validFrom: e.target.value })} /></Field>
            <Field label="Valid until"><input type="date" value={edit.validUntil} onChange={(e) => setEdit({ ...edit, validUntil: e.target.value })} /></Field>
            <Field label="Usage limit (0 = unlimited)"><input type="number" min="0" value={edit.maxUses} onChange={(e) => setEdit({ ...edit, maxUses: e.target.value })} /></Field>
            <label className="toggle" style={{ alignSelf: 'end' }}><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Active</label>
          </div>
          {edit.type === 'amount' && !edit.exhibitionId && <p className="muted small" style={{ marginBottom: 0 }}>Set in AED and converted to each exhibition’s currency at checkout.</p>}
          {editUses.length > 0 && <>
            <h4 style={{ marginTop: 16 }}>Used on {editUses.length} booking{editUses.length > 1 ? 's' : ''}</h4>
            <ul className="list compact">{editUses.map((b) => { const t = bookingTotals(db, b); return (
              <li key={b.id}><span className="grow small"><b>{b.id}</b> · {contactName(db, b.contactId)}</span><span className="small text-green">– {money(b.coupon.amount, t.cur)}</span></li>
            ) })}</ul>
          </>}
        </>}
      </Modal>
    </>
  )
}
