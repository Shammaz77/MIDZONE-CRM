import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TrendingUp, Wallet, AlertTriangle, Target, Ticket, CalendarRange } from 'lucide-react'
import { useStore, bookingTotals, toAED, contactName, countryOf, currencyOf, exCurrency } from '../store'
import { TODAY } from '../data'
import { PageHeader, Card, Stat, Table, Badge, Progress, Avatar, Select } from '../components/ui'
import { ColumnChart, Donut, BarList } from '../components/charts'
import { aed, compact, fmtRange, monthLabel, money, sum, addDays } from '../utils'

export default function Dashboard() {
  const { db } = useStore()
  const [country, setCountry] = useState('')

  const exs = db.exhibitions.filter((e) => !country || e.country === country)
  const exIds = exs.map((e) => e.id)
  const bks = db.bookings.filter((b) => exIds.includes(b.exhibitionId))
  const live = bks.filter((b) => b.status !== 'Cancelled').map((b) => ({ b, t: bookingTotals(db, b) }))
  const A = (n, cur) => toAED(db, n, cur)

  const revenue = sum(live, ({ t }) => A(t.subtotal, t.cur))
  const collected = sum(live, ({ t }) => A(t.paid, t.cur))
  const outstanding = sum(live, ({ t }) => A(t.balance, t.cur))
  const overdue = sum(live, ({ t }) => A(t.overdue, t.cur))
  const opps = db.opportunities.filter((o) => exIds.includes(o.exhibitionId))
  const openOpps = opps.filter((o) => !['Won', 'Lost'].includes(o.stage))
  const pipeline = sum(openOpps, (o) => A(o.value, currencyOf(db, o.exhibitionId)))
  const sales = db.staff.filter((s) => s.role === 'Sales Executive' && (!country || s.country === country))
  const target = sum(sales, (s) => s.target)

  // monthly booked vs collected, last 6 months
  const months = Array.from({ length: 6 }, (_, i) => addDays(TODAY, -30 * (5 - i)).slice(0, 7))
  const monthly = months.map((m) => ({
    label: monthLabel(m + '-01'),
    booked: sum(live.filter(({ b }) => b.created.startsWith(m)), ({ t }) => A(t.subtotal, t.cur)),
    collected: sum(db.payments.filter((p) => p.date.startsWith(m) && live.some(({ b }) => b.id === p.bookingId)),
      (p) => { const { t } = live.find(({ b }) => b.id === p.bookingId); return A(p.amount, t.cur) }),
  }))

  const perf = sales.map((s) => {
    const mine = live.filter(({ b }) => b.owner === s.id)
    const won = sum(mine, ({ t }) => A(t.subtotal, t.cur))
    const myOpen = openOpps.filter((o) => o.owner === s.id)
    return {
      ...s, won, deals: mine.length, pct: s.target ? (won / s.target) * 100 : 0,
      open: myOpen.length, late: myOpen.filter((o) => o.followUp !== '—' && o.followUp < TODAY).length,
      conv: (() => { const closed = opps.filter((o) => o.owner === s.id && ['Won', 'Lost'].includes(o.stage)); return closed.length ? Math.round(closed.filter((o) => o.stage === 'Won').length / closed.length * 100) : 0 })(),
    }
  }).sort((a, b) => b.won - a.won)

  const status = ['Confirmed', 'Pending', 'Cancelled'].map((s, i) => ({ label: s, value: bks.filter((b) => b.status === s).length, color: ['#15803d', '#f59e0b', '#dc2626'][i] }))
  const owing = live.filter(({ t }) => t.balance > 0).sort((a, b) => A(b.t.overdue, b.t.cur) - A(a.t.overdue, a.t.cur) || (a.t.nextDue?.due ?? '').localeCompare(b.t.nextDue?.due ?? '')).slice(0, 6)

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Live view across ${exs.length} exhibitions · figures in AED`}
        actions={<Select value={country} onChange={setCountry} options={db.countries.filter((c) => c.active).map((c) => c.code)} all="All countries" />} />

      <div className="stats-grid five">
        <Stat label="Revenue booked" value={aed(revenue)} sub={`${live.length} active bookings`} icon={TrendingUp} />
        <Stat label="Collected" value={aed(collected)} sub={`${collected + outstanding ? Math.round(collected / (collected + outstanding) * 100) : 0}% of invoiced (incl. VAT)`} icon={Wallet} tone="teal" />
        <Stat label="Outstanding" value={aed(outstanding)} sub={<span className={overdue ? 'text-red' : ''}>{aed(overdue)} overdue</span>} icon={AlertTriangle} tone="red" />
        <Stat label="Sales target" value={`${target ? Math.round(sum(perf, (p) => p.won) / target * 100) : 0}%`} sub={`of ${aed(target)}`} icon={Target} tone="lime" />
        <Stat label="Open pipeline" value={aed(pipeline)} sub={`${openOpps.length} opportunities`} icon={Ticket} tone="dark" />
      </div>

      <div className="grid-2-1">
        <Card title="Booked vs collected (last 6 months)">
          <ColumnChart data={monthly} series={[{ key: 'booked', name: 'Booked', color: '#330505' }, { key: 'collected', name: 'Collected', color: '#f4a3a8' }]} />
        </Card>
        <Card title="Booking status">
          <Donut data={status} center={`${bks.length} total`} />
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Revenue vs target by exhibition" actions={<Link className="link" to="/exhibitions">Exhibitions →</Link>}>
          {exs.filter((e) => e.status !== 'Planning').map((e) => {
            const cur = exCurrency(db, e)
            const rev = sum(live.filter(({ b }) => b.exhibitionId === e.id), ({ t }) => t.subtotal)
            const sold = e.booths.filter((b) => b.status !== 'Available').length
            return (
              <div key={e.id} className="camp-row">
                <div className="flex-between"><span className="strong">{e.name}</span><Badge>{e.status}</Badge></div>
                <div className="flex-between small muted"><span>{money(rev, cur)} of {money(e.target, cur)}</span><span>{sold}/{e.booths.length} booths sold or reserved</span></div>
                <Progress value={(rev / e.target) * 100} tone={rev >= e.target ? 'green' : 'teal'} />
              </div>
            )
          })}
        </Card>
        <Card title="Revenue by country">
          <BarList format={(v) => 'AED ' + compact(v)} data={db.countries.filter((c) => c.active && (!country || c.code === country)).map((c) => ({
            label: c.name, value: sum(live.filter(({ t }) => t.cty.code === c.code), ({ t }) => A(t.subtotal, t.cur)),
          }))} />
          <h4 style={{ marginTop: 20 }}><CalendarRange size={14} /> Upcoming exhibitions</h4>
          <ul className="list compact">
            {exs.filter((e) => e.end >= TODAY).sort((a, b) => a.start.localeCompare(b.start)).map((e) => (
              <li key={e.id}><div className="grow"><div className="strong">{e.name}</div><div className="muted small">{e.venue} · {fmtRange(e.start, e.end)}</div></div><Badge>{e.status}</Badge></li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Employee performance" pad={false}>
        <Table rows={perf} columns={[
          { key: 'name', label: 'Sales executive', render: (s) => <div className="row-flex"><Avatar name={s.name} size={28} /><div><div className="strong">{s.name}</div><div className="muted small">{countryOf(db, s.country).name}</div></div></div> },
          { key: 'deals', label: 'Bookings', align: 'center' },
          { key: 'won', label: 'Revenue', align: 'right', render: (s) => aed(s.won) },
          { key: 'target', label: 'Target', align: 'right', render: (s) => aed(s.target) },
          { key: 'pct', label: 'Achievement', render: (s) => <div style={{ minWidth: 140 }}><div className="small strong">{Math.round(s.pct)}%</div><Progress value={s.pct} tone={s.pct >= 100 ? 'green' : s.pct >= 60 ? 'teal' : 'amber'} /></div> },
          { key: 'conv', label: 'Win rate', align: 'center', render: (s) => `${s.conv}%` },
          { key: 'open', label: 'Open opps', align: 'center' },
          { key: 'late', label: 'Overdue follow-ups', align: 'center', render: (s) => s.late ? <Badge tone="red">{s.late}</Badge> : <span className="muted">0</span> },
        ]} />
      </Card>

      <Card title="Outstanding payments" actions={<Link className="link" to="/payments">All payments →</Link>} pad={false}>
        <Table rows={owing.map(({ b, t }) => ({ id: b.id, b, t }))} columns={[
          { key: 'id', label: 'Booking' },
          { key: 'client', label: 'Client', render: ({ b }) => contactName(db, b.contactId) },
          { key: 'ex', label: 'Exhibition', render: ({ t }) => t.ex.name },
          { key: 'next', label: 'Next deadline', render: ({ t }) => t.nextDue ? <span>{t.nextDue.label} · {t.nextDue.due}</span> : '—' },
          { key: 'st', label: 'Status', render: ({ t }) => <Badge>{t.nextDue?.status ?? 'Paid'}</Badge> },
          { key: 'bal', label: 'Balance', align: 'right', render: ({ t }) => <b>{money(t.balance, t.cur)}</b> },
        ]} />
      </Card>
    </>
  )
}
