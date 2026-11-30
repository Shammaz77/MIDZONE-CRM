import { useState } from 'react'
import { Plus, Trash2, TrendingUp, Receipt, PiggyBank, Percent, Download, Copy, HandCoins } from 'lucide-react'
import { useStore, bookingTotals, exCurrency, toAED, staffName, contactName, receiptNo, actingUser } from '../store'
import { EXPENSE_CATEGORIES, TODAY } from '../data'
import { PageHeader, Card, Badge, Table, Modal, Field, Stat, Tabs, Select, Progress, Avatar } from '../components/ui'
import { aed, money, fmtDate, sum, downloadCSV } from '../utils'

// event P&L: revenue excludes VAT; expenses are entered in the event currency
export function eventPL(db, ex) {
  const cur = exCurrency(db, ex)
  const live = db.bookings.filter((b) => b.exhibitionId === ex.id && b.status !== 'Cancelled').map((b) => bookingTotals(db, b))
  const revenue = sum(live, (t) => t.subtotal)
  const collected = sum(live, (t) => t.paid)
  const exps = db.expenses.filter((x) => x.exhibitionId === ex.id)
  const direct = sum(exps.filter((x) => x.type === 'Direct'), (x) => x.amount)
  const indirect = sum(exps.filter((x) => x.type === 'Indirect'), (x) => x.amount)
  const budget = sum(db.budgets.filter((x) => x.exhibitionId === ex.id), (x) => x.amount)
  const gross = revenue - direct
  const net = gross - indirect
  return { ex, cur, revenue, collected, direct, indirect, cost: direct + indirect, budget, gross, net, margin: revenue ? (net / revenue) * 100 : 0 }
}

export default function Accounting() {
  const { db, expensesOps, budgetsOps, payoutsOps, staffOps, role, notify } = useStore()
  const me = actingUser(role)
  const [exF, setExF] = useState('')
  const [typeF, setTypeF] = useState('')
  const [exp, setExp] = useState(null)
  const [budgetEx, setBudgetEx] = useState(db.exhibitions.find((e) => e.status !== 'Completed')?.id ?? db.exhibitions[0].id)
  const [line, setLine] = useState(null)
  const [payout, setPayout] = useState(null)
  const [commEx, setCommEx] = useState(null)
  const A = (n, c) => toAED(db, n, c)

  const pls = db.exhibitions.filter((e) => e.status !== 'Planning' || db.expenses.some((x) => x.exhibitionId === e.id)).map((e) => eventPL(db, e)).sort((a, b) => a.ex.start.localeCompare(b.ex.start))
  const tot = (k) => sum(pls, (p) => A(p[k], p.cur))
  const expRows = db.expenses.filter((x) => (!exF || x.exhibitionId === exF) && (!typeF || x.type === typeF)).sort((a, b) => b.date.localeCompare(a.date))
  const exOf = (id) => db.exhibitions.find((e) => e.id === id)
  const curOf = (id) => exCurrency(db, exOf(id))

  const saveExp = () => {
    if (!exp.desc || !(Number(exp.amount) > 0)) return notify('Description and amount are required')
    const data = { ...exp, amount: Number(exp.amount) }
    if (exp.id) expensesOps.edit(exp.id, data); else expensesOps.add(data)
    setExp(null); notify('Expense saved')
  }

  // ---- budget / cost sheet ----
  const bEx = exOf(budgetEx)
  const bCur = curOf(budgetEx)
  const bPL = eventPL(db, bEx)
  const bLines = db.budgets.filter((x) => x.exhibitionId === budgetEx)
  const cats = [...new Set([...bLines.map((l) => l.category), ...db.expenses.filter((x) => x.exhibitionId === budgetEx).map((x) => x.category)])]
  const sheet = cats.map((cat) => {
    const lines = bLines.filter((l) => l.category === cat)
    const actual = sum(db.expenses.filter((x) => x.exhibitionId === budgetEx && x.category === cat), (x) => x.amount)
    const budget = sum(lines, (l) => l.amount)
    const type = lines[0]?.type ?? db.expenses.find((x) => x.exhibitionId === budgetEx && x.category === cat)?.type ?? 'Direct'
    return { id: cat, cat, type, lines, budget, actual, variance: budget - actual, pct: budget ? (actual / budget) * 100 : actual ? 999 : 0 }
  }).sort((a, b) => a.type.localeCompare(b.type) || b.budget - a.budget)
  const copyBudget = (fromId) => {
    const src = db.budgets.filter((x) => x.exhibitionId === fromId)
    if (!src.length) return notify('That event has no cost sheet')
    src.forEach((l) => budgetsOps.add({ exhibitionId: budgetEx, category: l.category, type: l.type, amount: l.amount, notes: `Copied from ${exOf(fromId).name}` }))
    notify(`${src.length} budget lines copied — adjust for currency/scale`)
  }

  // ---- commissions on actual collections ----
  const salesStaff = db.staff.filter((s) => s.role === 'Sales Executive' || (s.commission ?? 0) > 0)
  const commRows = salesStaff.map((s) => {
    const pays = db.payments.map((p) => ({ p, bk: db.bookings.find((b) => b.id === p.bookingId) })).filter(({ bk }) => bk && bk.owner === s.id && (!commEx || bk.exhibitionId === commEx))
    const collected = sum(pays, ({ p, bk }) => A(p.amount, curOf(bk.exhibitionId)))
    const vatShare = sum(pays, ({ p, bk }) => { const t = bookingTotals(db, bk); return t.total ? A(p.amount * (t.vat / t.total), t.cur) : 0 })
    const base = collected - vatShare
    const earned = base * (s.commission ?? 0) / 100
    const paidOut = commEx ? 0 : sum(db.commissionPayouts.filter((x) => x.staffId === s.id), (x) => x.amount)
    return { ...s, pays, collected, base, earned, paidOut, payable: Math.max(0, earned - paidOut) }
  })

  return (
    <>
      <PageHeader title="Accounts & Profitability" subtitle="Event-wise revenue and profit, direct & indirect expenses, budget cost sheets and sales commissions on actual collections"
        actions={<button className="btn" onClick={() => downloadCSV('event-profitability.csv', pls.map((p) => ({ event: p.ex.name, currency: p.cur, revenue: p.revenue, collected: p.collected, direct: p.direct, indirect: p.indirect, budget: p.budget, grossProfit: p.gross, netProfit: p.net, marginPct: Math.round(p.margin), netProfitAED: Math.round(A(p.net, p.cur)) })))}><Download size={16} /> Export P&amp;L</button>} />
      <div className="stats-grid five">
        <Stat label="Revenue (excl. VAT)" value={aed(tot('revenue'))} sub={`${pls.length} events`} icon={TrendingUp} />
        <Stat label="Direct expenses" value={aed(tot('direct'))} icon={Receipt} tone="teal" />
        <Stat label="Indirect expenses" value={aed(tot('indirect'))} icon={Receipt} tone="lime" />
        <Stat label="Net profit" value={aed(tot('net'))} sub={`${tot('revenue') ? Math.round(tot('net') / tot('revenue') * 100) : 0}% margin`} icon={PiggyBank} tone={tot('net') >= 0 ? 'green' : 'red'} />
        <Stat label="Commission payable" value={aed(sum(commRows, (r) => r.payable))} sub="on collected amounts" icon={Percent} tone="dark" />
      </div>

      <Card>
        <Tabs tabs={['Event profitability', 'Expenses', 'Cost sheet / budget', 'Sales commissions']}>
          {(tab) => <div className="tab-body">
            {tab === 'Event profitability' && <>
              <Table rows={pls.map((p) => ({ ...p, id: p.ex.id }))} columns={[
                { key: 'ex', label: 'Exhibition', render: (p) => <div><div className="strong">{p.ex.name}</div><div className="muted small">{p.ex.status} · {p.cur}</div></div> },
                { key: 'rev', label: 'Revenue', align: 'right', render: (p) => money(p.revenue, p.cur) },
                { key: 'col', label: 'Collected', align: 'right', render: (p) => money(p.collected, p.cur) },
                { key: 'dir', label: 'Direct', align: 'right', render: (p) => money(p.direct, p.cur) },
                { key: 'ind', label: 'Indirect', align: 'right', render: (p) => money(p.indirect, p.cur) },
                { key: 'gp', label: 'Gross profit', align: 'right', render: (p) => <span className={p.gross >= 0 ? 'var-pos' : 'var-neg'}>{money(p.gross, p.cur)}</span> },
                { key: 'np', label: 'Net profit', align: 'right', render: (p) => <div><b className={p.net >= 0 ? 'var-pos' : 'var-neg'}>{money(p.net, p.cur)}</b><div className="muted small">{aed(A(p.net, p.cur))}</div></div> },
                { key: 'm', label: 'Margin', align: 'center', render: (p) => p.revenue ? <Badge tone={p.margin >= 20 ? 'green' : p.margin >= 0 ? 'amber' : 'red'}>{Math.round(p.margin)}%</Badge> : '—' },
                { key: 'bud', label: 'Spend vs budget', render: (p) => p.budget ? <div style={{ minWidth: 110 }}><div className="small">{money(p.cost, p.cur)} / {money(p.budget, p.cur)}</div><Progress value={p.cost / p.budget * 100} tone={p.cost > p.budget ? 'red' : 'teal'} /></div> : <span className="muted small">no budget</span> },
              ]} />
              <p className="muted small" style={{ marginTop: 10 }}>Gross profit = revenue − direct expenses. Net profit = gross profit − indirect (overhead) expenses. Revenue is invoiced value excluding VAT, after discounts and complimentary items.</p>
            </>}

            {tab === 'Expenses' && <>
              <div className="toolbar">
                <select className="select" value={exF} onChange={(e) => setExF(e.target.value)}><option value="">All exhibitions</option>{db.exhibitions.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
                <Select value={typeF} onChange={setTypeF} options={['Direct', 'Indirect']} all="Direct & indirect" />
                <span className="chip">{expRows.length} entries · {aed(sum(expRows, (x) => A(x.amount, curOf(x.exhibitionId))))}</span>
                <span className="grow" />
                <button className="btn btn-primary" onClick={() => setExp({ exhibitionId: exF || db.exhibitions[0].id, type: 'Direct', category: 'Venue rental', desc: '', amount: '', date: TODAY, vendor: '' })}><Plus size={16} /> Add expense</button>
              </div>
              <Table rows={expRows} empty="No expenses recorded" onRowClick={(x) => setExp(x)} columns={[
                { key: 'date', label: 'Date', render: (x) => fmtDate(x.date) },
                { key: 'ex', label: 'Exhibition', render: (x) => <span className="small">{exOf(x.exhibitionId)?.name}</span> },
                { key: 'type', label: 'Type', render: (x) => <Badge>{x.type}</Badge> },
                { key: 'cat', label: 'Category' },
                { key: 'desc', label: 'Description', render: (x) => <div><div>{x.desc}</div><div className="muted small">{x.vendor}</div></div> },
                { key: 'amt', label: 'Amount', align: 'right', render: (x) => <b>{money(x.amount, curOf(x.exhibitionId))}</b> },
                { key: 'del', label: '', render: (x) => <button className="icon-btn" onClick={(e) => { e.stopPropagation(); expensesOps.remove(x.id); notify('Expense deleted') }}><Trash2 size={14} /></button> },
              ]} />
            </>}

            {tab === 'Cost sheet / budget' && <>
              <div className="toolbar">
                <select className="select" value={budgetEx} onChange={(e) => setBudgetEx(e.target.value)}>{db.exhibitions.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
                <select className="select" value="" onChange={(e) => e.target.value && copyBudget(e.target.value)}><option value="">Copy budget from…</option>{db.exhibitions.filter((e) => e.id !== budgetEx && db.budgets.some((x) => x.exhibitionId === e.id)).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
                <span className="grow" />
                <button className="btn btn-primary" onClick={() => setLine({ exhibitionId: budgetEx, category: 'Venue rental', type: 'Direct', amount: '', notes: '' })}><Plus size={16} /> Add budget line</button>
              </div>
              <div className="stats-grid">
                <Stat label="Budgeted cost" value={money(bPL.budget, bCur)} sub={`${bLines.length} lines`} />
                <Stat label="Actual spend" value={money(bPL.cost, bCur)} sub={`${bPL.budget ? Math.round(bPL.cost / bPL.budget * 100) : 0}% of budget`} tone={bPL.cost > bPL.budget ? 'red' : 'teal'} />
                <Stat label="Projected profit (target)" value={money(bEx.target - bPL.budget, bCur)} sub={`target ${money(bEx.target, bCur)} − budget`} tone="lime" />
                <Stat label="Current profit (booked)" value={money(bPL.revenue - Math.max(bPL.budget, bPL.cost), bCur)} sub="booked revenue − max(budget, actual)" tone="dark" />
              </div>
              <Table rows={sheet} empty="No budget yet — add lines or copy from another event" columns={[
                { key: 'cat', label: 'Cost category', render: (r) => <div><div className="strong">{r.cat}</div>{r.lines.map((l) => l.notes).filter(Boolean).map((n, i) => <div key={i} className="muted small">{n}</div>)}</div> },
                { key: 'type', label: 'Type', render: (r) => <Badge>{r.type}</Badge> },
                { key: 'budget', label: `Budget (${bCur})`, align: 'right', render: (r) => r.lines.length === 1
                  ? <input type="number" className="inline-input" style={{ width: 120, textAlign: 'right' }} value={r.lines[0].amount} onChange={(e) => budgetsOps.edit(r.lines[0].id, { amount: Number(e.target.value) })} />
                  : money(r.budget, bCur) },
                { key: 'actual', label: 'Actual', align: 'right', render: (r) => money(r.actual, bCur) },
                { key: 'var', label: 'Variance', align: 'right', render: (r) => <span className={r.variance >= 0 ? 'var-pos' : 'var-neg'}>{r.variance >= 0 ? '' : '−'}{money(Math.abs(r.variance), bCur)}</span> },
                { key: 'pct', label: 'Used', render: (r) => <div style={{ minWidth: 100 }}><div className="small">{r.budget ? `${Math.round(r.pct)}%` : 'unbudgeted'}</div><Progress value={r.pct} tone={r.pct > 100 ? 'red' : r.pct > 85 ? 'amber' : 'teal'} /></div> },
                { key: 'st', label: '', render: (r) => <Badge>{r.actual > r.budget ? 'Over budget' : 'Under budget'}</Badge> },
                { key: 'del', label: '', render: (r) => r.lines.length > 0 && <button className="icon-btn" title="Remove budget line" onClick={() => r.lines.forEach((l) => budgetsOps.remove(l.id))}><Trash2 size={14} /></button> },
              ]} />
              {sheet.length > 0 && <div className="quote-totals">
                <div><span>Direct budget</span><b>{money(sum(sheet.filter((r) => r.type === 'Direct'), (r) => r.budget), bCur)}</b></div>
                <div><span>Indirect budget</span><b>{money(sum(sheet.filter((r) => r.type === 'Indirect'), (r) => r.budget), bCur)}</b></div>
                <div className="grand"><span>Total expected expenses</span><b>{money(bPL.budget, bCur)}</b></div>
                <div><span>Actual to date</span><b>{money(bPL.cost, bCur)}</b></div>
              </div>}
            </>}

            {tab === 'Sales commissions' && <>
              <div className="toolbar">
                <select className="select" value={commEx ?? ''} onChange={(e) => setCommEx(e.target.value || null)}><option value="">All exhibitions</option>{db.exhibitions.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
                <span className="chip"><HandCoins size={14} /> Commission is earned only on money actually collected (excl. VAT), not on bookings</span>
              </div>
              <Table rows={commRows} columns={[
                { key: 'name', label: 'Sales executive', render: (s) => <div className="row-flex"><Avatar name={s.name} size={28} /><div><div className="strong">{s.name}</div><div className="muted small">{s.pays.length} payments</div></div></div> },
                { key: 'rate', label: 'Rate', render: (s) => <span><input type="number" step="0.5" className="inline-input" style={{ width: 56 }} value={s.commission ?? 0} onChange={(e) => staffOps.edit(s.id, { commission: Number(e.target.value) })} />%</span> },
                { key: 'col', label: 'Collected (AED)', align: 'right', render: (s) => aed(s.collected) },
                { key: 'base', label: 'Commission base', align: 'right', render: (s) => aed(s.base) },
                { key: 'earn', label: 'Earned', align: 'right', render: (s) => <b>{aed(s.earned)}</b> },
                { key: 'paid', label: 'Paid out', align: 'right', render: (s) => commEx ? <span className="muted small">all events only</span> : aed(s.paidOut) },
                { key: 'pay', label: 'Payable', align: 'right', render: (s) => commEx ? '—' : <b className="text-green">{aed(s.payable)}</b> },
                { key: 'act', label: '', render: (s) => !commEx && s.payable > 0 && <button className="btn btn-sm" onClick={() => setPayout({ staffId: s.id, amount: Math.round(s.payable), date: TODAY, note: '' })}>Record payout</button> },
              ]} />
              <h4 style={{ marginTop: 18 }}>Collections behind the commission</h4>
              <Table rows={commRows.flatMap((s) => s.pays.map(({ p, bk }) => ({ id: p.id, s, p, bk })))} empty="No collections" columns={[
                { key: 'r', label: 'Receipt', render: ({ p }) => receiptNo(p) }, { key: 'd', label: 'Date', render: ({ p }) => fmtDate(p.date) },
                { key: 's', label: 'Sales exec', render: ({ s }) => s.name }, { key: 'c', label: 'Client', render: ({ bk }) => contactName(db, bk.contactId) },
                { key: 'e', label: 'Exhibition', render: ({ bk }) => <span className="small">{exOf(bk.exhibitionId).name}</span> },
                { key: 'a', label: 'Collected', align: 'right', render: ({ p, bk }) => money(p.amount, curOf(bk.exhibitionId)) },
                { key: 'k', label: 'Commission', align: 'right', render: ({ p, bk, s }) => { const t = bookingTotals(db, bk); return aed(A(p.amount * (t.total ? t.subtotal / t.total : 1), t.cur) * (s.commission ?? 0) / 100) } },
              ]} />
              {db.commissionPayouts.length > 0 && <><h4 style={{ marginTop: 18 }}>Payouts</h4>
                <Table rows={db.commissionPayouts} columns={[{ key: 'date', label: 'Date', render: (x) => fmtDate(x.date) }, { key: 's', label: 'Sales exec', render: (x) => staffName(db, x.staffId) }, { key: 'note', label: 'Note' }, { key: 'amount', label: 'Amount', align: 'right', render: (x) => aed(x.amount) }]} /></>}
            </>}
          </div>}
        </Tabs>
      </Card>

      <Modal open={!!exp} title={exp?.id ? `Expense ${exp.id}` : 'Add expense'} onClose={() => setExp(null)}
        footer={<><button className="btn" onClick={() => setExp(null)}>Cancel</button><button className="btn btn-primary" onClick={saveExp}>Save</button></>}>
        {exp && <div className="form-grid">
          <Field label="Exhibition" full><select value={exp.exhibitionId} onChange={(e) => setExp({ ...exp, exhibitionId: e.target.value })}>{db.exhibitions.map((e) => <option key={e.id} value={e.id}>{e.name} ({exCurrency(db, e)})</option>)}</select></Field>
          <Field label="Category"><select value={exp.category} onChange={(e) => setExp({ ...exp, category: e.target.value, type: EXPENSE_CATEGORIES.find(([c]) => c === e.target.value)?.[1] ?? exp.type })}>{EXPENSE_CATEGORIES.map(([c]) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Type"><select value={exp.type} onChange={(e) => setExp({ ...exp, type: e.target.value })}><option>Direct</option><option>Indirect</option></select></Field>
          <Field label="Description" full><input value={exp.desc} onChange={(e) => setExp({ ...exp, desc: e.target.value })} /></Field>
          <Field label={`Amount (${curOf(exp.exhibitionId)})`}><input type="number" value={exp.amount} onChange={(e) => setExp({ ...exp, amount: e.target.value })} /></Field>
          <Field label="Date"><input type="date" value={exp.date} onChange={(e) => setExp({ ...exp, date: e.target.value })} /></Field>
          <Field label="Vendor / payee" full><input value={exp.vendor} onChange={(e) => setExp({ ...exp, vendor: e.target.value })} /></Field>
          <p className="muted small full">Direct = costs caused by this event (venue, build, marketing…). Indirect = shared overheads allocated to it (office, salaries, software…).</p>
        </div>}
      </Modal>

      <Modal open={!!line} title="Add budget line" onClose={() => setLine(null)}
        footer={<><button className="btn" onClick={() => setLine(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { if (!(Number(line.amount) > 0)) return notify('Enter an amount'); budgetsOps.add({ ...line, amount: Number(line.amount) }); setLine(null); notify('Budget line added') }}>Add</button></>}>
        {line && <div className="form-grid">
          <Field label="Category"><select value={line.category} onChange={(e) => setLine({ ...line, category: e.target.value, type: EXPENSE_CATEGORIES.find(([c]) => c === e.target.value)?.[1] ?? line.type })}>{EXPENSE_CATEGORIES.map(([c]) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Type"><select value={line.type} onChange={(e) => setLine({ ...line, type: e.target.value })}><option>Direct</option><option>Indirect</option></select></Field>
          <Field label={`Expected amount (${bCur})`}><input type="number" value={line.amount} onChange={(e) => setLine({ ...line, amount: e.target.value })} /></Field>
          <Field label="Notes"><input value={line.notes} onChange={(e) => setLine({ ...line, notes: e.target.value })} /></Field>
        </div>}
      </Modal>

      <Modal open={!!payout} title={payout ? `Commission payout · ${staffName(db, payout.staffId)}` : ''} onClose={() => setPayout(null)}
        footer={<><button className="btn" onClick={() => setPayout(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { payoutsOps.add({ ...payout, amount: Number(payout.amount), by: me }); setPayout(null); notify('Payout recorded') }}>Record payout</button></>}>
        {payout && <div className="form-grid">
          <Field label="Amount (AED)"><input type="number" value={payout.amount} onChange={(e) => setPayout({ ...payout, amount: e.target.value })} /></Field>
          <Field label="Date"><input type="date" value={payout.date} onChange={(e) => setPayout({ ...payout, date: e.target.value })} /></Field>
          <Field label="Note" full><input value={payout.note} onChange={(e) => setPayout({ ...payout, note: e.target.value })} placeholder="e.g. Q4 payout" /></Field>
        </div>}
      </Modal>
    </>
  )
}
