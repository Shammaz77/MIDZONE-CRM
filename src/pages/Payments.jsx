import { useState } from 'react'
import { Plus, Wallet, AlertTriangle, CalendarClock, CheckCircle2, Download, FileText, Receipt, Mail, MessageCircle, CalendarPlus, ListOrdered, Trash2, FileDown } from 'lucide-react'
import { useStore, bookingTotals, contactName, toAED, invoiceNo, receiptNo, actingUser } from '../store'
import { TODAY, SUPPORTED_CURRENCIES } from '../data'
import { PageHeader, Card, Badge, Table, Modal, Field, Stat, Tabs, Select, printDoc } from '../components/ui'
import { InvoiceDoc, ReceiptDoc } from '../components/Docs'
import { aed, money, fmtDate, sum, daysFromToday, downloadCSV, addDays } from '../utils'

const METHODS = ['Bank Transfer', 'Card', 'Cheque', 'Cash', 'Online (portal)']

export default function Payments() {
  const { db, recordPayment, setSchedule, deferInstalment, sendPaymentReminder, role, notify } = useStore()
  const me = actingUser(role)
  const [paying, setPaying] = useState(null)
  const [form, setForm] = useState({ amount: '', method: 'Bank Transfer', ref: '', date: TODAY })
  const [filter, setFilter] = useState('')
  const [cur, setCur] = useState('')
  const [plan, setPlan] = useState(null)
  const [defer, setDefer] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [receipt, setReceipt] = useState(null)

  const live = db.bookings.filter((b) => b.status !== 'Cancelled').map((b) => ({ b, t: bookingTotals(db, b) })).filter(({ t }) => !cur || t.cur === cur)
  const A = (n, c) => toAED(db, n, c)
  const deadlines = live.flatMap(({ b, t }) => t.schedule.map((s, idx) => ({ id: `${b.id}-${idx}`, idx, b, t, s })).filter((r) => r.s.status !== 'Paid'))
    .filter((r) => !filter || r.s.status === filter).sort((a, b) => a.s.due.localeCompare(b.s.due))
  const txns = db.payments.map((p) => ({ ...p, t: live.find(({ b }) => b.id === p.bookingId)?.t })).filter((p) => p.t).sort((a, b) => b.date.localeCompare(a.date))
  const currencies = [...new Set(db.bookings.map((b) => bookingTotals(db, b).cur))]

  const open = (b, t) => { setPaying({ b, t }); setForm({ amount: t.nextDue?.outstanding ?? t.balance, method: 'Bank Transfer', ref: '', date: TODAY }) }
  const save = () => {
    const amount = Number(form.amount)
    if (!amount || amount <= 0) return notify('Enter a valid amount')
    if (amount > paying.t.balance + 1) return notify(`Amount exceeds the balance of ${money(paying.t.balance, paying.t.cur)}`)
    recordPayment({ ...form, amount, bookingId: paying.b.id })
    setPaying(null); notify(amount < paying.t.balance ? 'Partial payment recorded — receipt emailed' : 'Payment recorded — paid in full')
  }
  const openPlan = (b) => setPlan({ bookingId: b.id, rows: b.schedule.map((s) => ({ ...s })) })
  const savePlan = () => {
    const total = sum(plan.rows, (r) => Number(r.pct) || 0)
    if (Math.round(total) !== 100) return notify(`Instalments must total 100% (now ${total}%)`)
    if (plan.rows.some((r) => !r.label || !r.due)) return notify('Each instalment needs a label and due date')
    setSchedule(plan.bookingId, plan.rows.map((r) => ({ ...r, pct: Number(r.pct) })))
    setPlan(null); notify('Payment plan updated')
  }
  const remind = (b, channel) => { sendPaymentReminder(b.id, channel, me); notify(`${channel} reminder sent to ${contactName(db, b.contactId)}`) }

  const byCurrency = currencies.map((c) => {
    const rows = db.bookings.filter((b) => b.status !== 'Cancelled').map((b) => bookingTotals(db, b)).filter((t) => t.cur === c)
    return { id: c, cur: c, invoiced: sum(rows, (t) => t.total), paid: sum(rows, (t) => t.paid), balance: sum(rows, (t) => t.balance), overdue: sum(rows, (t) => t.overdue), n: rows.length }
  })

  return (
    <>
      <PageHeader title="Payments & Invoices" subtitle="Advance and outstanding payments, partial and deferred instalments, invoices, receipts and reminders — in USD, AED, SAR, BHD, EGP and JOD"
        actions={<>
          <select className="select" value={cur} onChange={(e) => setCur(e.target.value)}><option value="">All currencies</option>{currencies.map((c) => <option key={c}>{c}</option>)}</select>
          <button className="btn" onClick={() => downloadCSV('payments.csv', txns.map(({ t, ...p }) => ({ receipt: receiptNo(p), ...p, currency: t.cur, amountAED: Math.round(A(p.amount, t.cur)), client: contactName(db, db.bookings.find((b) => b.id === p.bookingId).contactId) })))}><Download size={16} /> Export</button>
        </>} />
      <div className="stats-grid five">
        <Stat label="Advance / collected" value={aed(sum(live, ({ t }) => A(t.paid, t.cur)))} sub={`${txns.length} receipts`} icon={CheckCircle2} />
        <Stat label="Outstanding" value={aed(sum(live, ({ t }) => A(t.balance, t.cur)))} sub={`${live.filter(({ t }) => t.balance > 0).length} invoices open`} icon={Wallet} tone="teal" />
        <Stat label="Overdue" value={aed(sum(live, ({ t }) => A(t.overdue, t.cur)))} sub={`${live.flatMap(({ t }) => t.schedule).filter((s) => s.status === 'Overdue').length} instalments`} icon={AlertTriangle} tone="red" />
        <Stat label="Due in next 7 days" value={aed(sum(live.flatMap(({ t }) => t.schedule.filter((s) => s.status === 'Due Soon').map((s) => A(s.outstanding, t.cur))), (x) => x))} icon={CalendarClock} tone="lime" />
        <Stat label="Deferred instalments" value={live.flatMap(({ b }) => b.schedule).filter((s) => s.deferred).length} sub={`${live.filter(({ t }) => t.payStatus === 'Partially Paid').length} partially paid`} icon={CalendarPlus} tone="dark" />
      </div>

      <Card>
        <Tabs tabs={['Balances', 'Deadlines & reminders', 'Invoices', 'Receipts', 'By currency']}>
          {(tab) => <div className="tab-body">
            {tab === 'Balances' && <Table rows={live.map(({ b, t }) => ({ id: b.id, b, t }))} columns={[
              { key: 'id', label: 'Booking', render: (r) => <span className="strong">{r.id}</span> },
              { key: 'c', label: 'Client', render: ({ b }) => contactName(db, b.contactId) },
              { key: 'ex', label: 'Exhibition', render: ({ t }) => t.ex.name },
              { key: 'total', label: 'Total', align: 'right', render: ({ t }) => money(t.total, t.cur) },
              { key: 'paid', label: 'Advance paid', align: 'right', render: ({ t }) => money(t.paid, t.cur) },
              { key: 'bal', label: 'Outstanding', align: 'right', render: ({ t }) => <b className={t.overdue ? 'text-red' : ''}>{money(t.balance, t.cur)}</b> },
              { key: 'st', label: 'Status', render: ({ t }) => <Badge>{t.payStatus}</Badge> },
              { key: 'act', label: '', render: ({ b, t }) => <div className="row-flex">
                <button className="btn btn-sm" onClick={() => setInvoice(b.id)}><FileText size={14} /> Invoice</button>
                <button className="btn btn-sm" title="Payment plan" onClick={() => openPlan(b)}><ListOrdered size={14} /></button>
                {t.balance > 0 && <button className="btn btn-sm btn-primary" onClick={() => open(b, t)}><Plus size={14} /> Payment</button>}
              </div> },
            ]} />}

            {tab === 'Deadlines & reminders' && <>
              <div className="toolbar"><Select value={filter} onChange={setFilter} options={['Overdue', 'Due Soon', 'Upcoming']} all="All open instalments" />
                <span className="chip"><MessageCircle size={14} /> Reminders go by email or WhatsApp and are logged on the institution</span></div>
              <Table rows={deadlines} empty="No open instalments" columns={[
                { key: 'due', label: 'Deadline', render: ({ s }) => { const d = daysFromToday(s.due); return <div><div className="strong">{fmtDate(s.due)}</div><div className={`small ${d < 0 ? 'text-red' : 'muted'}`}>{d < 0 ? `${-d} days overdue` : d === 0 ? 'today' : `in ${d} days`}</div>{s.deferred && <div className="small text-amber">deferred from {fmtDate(s.deferred.from)}</div>}</div> } },
                { key: 'c', label: 'Client', render: ({ b }) => <div><div>{contactName(db, b.contactId)}</div><div className="muted small">{b.id} · {invoiceNo(b)}</div></div> },
                { key: 'label', label: 'Instalment', render: ({ s, t }) => <div>{s.label}{s.partial && <div className="small muted">part-paid {money(s.paid, t.cur)}</div>}</div> },
                { key: 'st', label: 'Status', render: ({ s }) => <div className="row-flex"><Badge>{s.status}</Badge>{s.deferred && <Badge>Deferred</Badge>}</div> },
                { key: 'amt', label: 'Outstanding', align: 'right', render: ({ s, t }) => <b>{money(s.outstanding, t.cur)}</b> },
                { key: 'last', label: 'Last reminder', render: ({ b }) => b.reminders?.[0] ? <span className="small">{b.reminders[0].channel} · {b.reminders[0].date.slice(0, 10)}</span> : <span className="muted small">—</span> },
                { key: 'act', label: '', render: ({ b, t, s, idx }) => <div className="row-flex">
                  <button className="btn btn-sm" title="Email reminder" onClick={() => remind(b, 'Email')}><Mail size={14} /></button>
                  <button className="btn btn-sm" title="WhatsApp reminder" onClick={() => remind(b, 'WhatsApp')}><MessageCircle size={14} /></button>
                  <button className="btn btn-sm" title="Defer" onClick={() => setDefer({ b, idx, s, due: addDays(s.due, 14), reason: '' })}><CalendarPlus size={14} /></button>
                  <button className="btn btn-sm btn-primary" onClick={() => open(b, t)}>Record</button>
                </div> },
              ]} />
            </>}

            {tab === 'Invoices' && <Table rows={live.map(({ b, t }) => ({ id: b.id, b, t }))} columns={[
              { key: 'no', label: 'Invoice', render: ({ b }) => <span className="strong">{invoiceNo(b)}</span> },
              { key: 'date', label: 'Date', render: ({ b }) => fmtDate(b.created) },
              { key: 'c', label: 'Bill to', render: ({ b }) => contactName(db, b.contactId) },
              { key: 'ex', label: 'Exhibition', render: ({ t }) => t.ex.name },
              { key: 'cur', label: 'Currency', render: ({ t }) => t.cur },
              { key: 'total', label: 'Total incl. VAT', align: 'right', render: ({ t }) => money(t.total, t.cur) },
              { key: 'st', label: 'Status', render: ({ t }) => <Badge>{t.payStatus}</Badge> },
              { key: 'act', label: '', render: ({ b }) => <button className="btn btn-sm" onClick={() => setInvoice(b.id)}><FileText size={14} /> View / PDF</button> },
            ]} />}

            {tab === 'Receipts' && <Table rows={txns} columns={[
              { key: 'no', label: 'Receipt', render: (p) => <span className="strong">{receiptNo(p)}</span> },
              { key: 'date', label: 'Date', render: (p) => fmtDate(p.date) },
              { key: 'bk', label: 'Booking', render: (p) => p.bookingId },
              { key: 'c', label: 'Client', render: (p) => contactName(db, db.bookings.find((b) => b.id === p.bookingId).contactId) },
              { key: 'method', label: 'Method' }, { key: 'ref', label: 'Reference' },
              { key: 'amount', label: 'Amount', align: 'right', render: (p) => <div><b className="text-green">{money(p.amount, p.t.cur)}</b><div className="muted small">{aed(A(p.amount, p.t.cur))}</div></div> },
              { key: 'act', label: '', render: (p) => <button className="btn btn-sm" onClick={() => setReceipt(p.id)}><Receipt size={14} /> Receipt</button> },
            ]} />}

            {tab === 'By currency' && <>
              <p className="muted small">Each exhibition is invoiced in its own currency. Supported: {SUPPORTED_CURRENCIES.join(', ')}. Totals converted to AED using the rates in Settings.</p>
              <Table rows={byCurrency} columns={[
                { key: 'cur', label: 'Currency', render: (r) => <span className="strong">{r.cur}</span> },
                { key: 'n', label: 'Invoices', align: 'center' },
                { key: 'inv', label: 'Invoiced', align: 'right', render: (r) => money(r.invoiced, r.cur) },
                { key: 'paid', label: 'Collected', align: 'right', render: (r) => money(r.paid, r.cur) },
                { key: 'bal', label: 'Outstanding', align: 'right', render: (r) => money(r.balance, r.cur) },
                { key: 'od', label: 'Overdue', align: 'right', render: (r) => <span className={r.overdue ? 'text-red strong' : 'muted'}>{money(r.overdue, r.cur)}</span> },
                { key: 'aed', label: 'Outstanding (AED)', align: 'right', render: (r) => aed(A(r.balance, r.cur)) },
              ]} />
            </>}
          </div>}
        </Tabs>
      </Card>

      <Modal open={!!paying} title={paying ? `Record payment · ${paying.b.id}` : ''} onClose={() => setPaying(null)}
        footer={<><button className="btn" onClick={() => setPaying(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save payment</button></>}>
        {paying && <>
          <p className="muted">{contactName(db, paying.b.contactId)} · outstanding <b>{money(paying.t.balance, paying.t.cur)}</b> · next: {paying.t.nextDue?.label} {money(paying.t.nextDue?.outstanding, paying.t.cur)}</p>
          <div className="form-grid">
            <Field label={`Amount (${paying.t.cur}) — partial payments allowed`}><input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Method"><select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
            <Field label="Reference"><input value={form.ref} onChange={(e) => setForm({ ...form, ref: e.target.value })} placeholder="TT / cheque / card ref" /></Field>
          </div>
          <div className="chip-select" style={{ marginTop: 12 }}>
            <button type="button" onClick={() => setForm({ ...form, amount: paying.t.nextDue?.outstanding ?? 0 })}>Next instalment</button>
            <button type="button" onClick={() => setForm({ ...form, amount: paying.t.balance })}>Full balance</button>
            <button type="button" onClick={() => setForm({ ...form, amount: Math.round(paying.t.balance / 2) })}>50%</button>
          </div>
        </>}
      </Modal>

      <Modal open={!!plan} wide title={plan ? `Payment plan · ${plan.bookingId}` : ''} onClose={() => setPlan(null)}
        footer={<><button className="btn" onClick={() => setPlan(null)}>Cancel</button><button className="btn btn-primary" onClick={savePlan}>Save plan</button></>}>
        {plan && <>
          <p className="muted small">Split the invoice into any number of instalments (advance, partial, deferred). Percentages must total 100%. Payments are applied to instalments in order.</p>
          {plan.rows.map((r, i) => (
            <div key={i} className="req-row">
              <input style={{ flex: 2 }} value={r.label} onChange={(e) => setPlan({ ...plan, rows: plan.rows.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} placeholder="Label" />
              <input type="date" value={r.due} onChange={(e) => setPlan({ ...plan, rows: plan.rows.map((x, j) => (j === i ? { ...x, due: e.target.value } : x)) })} />
              <input type="number" style={{ width: 80 }} value={r.pct} onChange={(e) => setPlan({ ...plan, rows: plan.rows.map((x, j) => (j === i ? { ...x, pct: e.target.value } : x)) })} />%
              {r.deferred && <Badge>Deferred</Badge>}
              <button className="icon-btn" onClick={() => setPlan({ ...plan, rows: plan.rows.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
            </div>
          ))}
          <div className="flex-between" style={{ marginTop: 8 }}>
            <button className="btn btn-sm" onClick={() => setPlan({ ...plan, rows: [...plan.rows, { label: `Instalment ${plan.rows.length + 1}`, due: addDays(TODAY, 30), pct: 0 }] })}><Plus size={14} /> Add instalment</button>
            <b className={Math.round(sum(plan.rows, (r) => Number(r.pct) || 0)) === 100 ? 'text-green' : 'text-red'}>Total {sum(plan.rows, (r) => Number(r.pct) || 0)}%</b>
          </div>
        </>}
      </Modal>

      <Modal open={!!defer} title={defer ? `Defer ${defer.s.label} · ${defer.b.id}` : ''} onClose={() => setDefer(null)}
        footer={<><button className="btn" onClick={() => setDefer(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { if (!defer.reason) return notify('Add a reason'); deferInstalment(defer.b.id, defer.idx, defer.due, defer.reason, me); setDefer(null); notify('Instalment deferred') }}>Defer payment</button></>}>
        {defer && <div className="form-grid">
          <Field label="Current due date"><input disabled value={fmtDate(defer.s.due)} /></Field>
          <Field label="New due date"><input type="date" value={defer.due} onChange={(e) => setDefer({ ...defer, due: e.target.value })} /></Field>
          <Field label="Reason" full><input value={defer.reason} onChange={(e) => setDefer({ ...defer, reason: e.target.value })} placeholder="e.g. awaiting purchase order / budget release" /></Field>
        </div>}
      </Modal>

      <Modal open={!!invoice} wide title={invoice ? `Invoice ${invoiceNo(db.bookings.find((b) => b.id === invoice))}` : ''} onClose={() => setInvoice(null)}
        footer={<button className="btn btn-primary" onClick={printDoc}><FileDown size={16} /> Download PDF / Print</button>}>
        {invoice && <InvoiceDoc db={db} booking={db.bookings.find((b) => b.id === invoice)} />}
      </Modal>
      <Modal open={!!receipt} wide title={receipt ? `Receipt ${receiptNo({ id: receipt })}` : ''} onClose={() => setReceipt(null)}
        footer={<button className="btn btn-primary" onClick={printDoc}><FileDown size={16} /> Download PDF / Print</button>}>
        {receipt && <ReceiptDoc db={db} payment={db.payments.find((p) => p.id === receipt)} />}
      </Modal>
    </>
  )
}
