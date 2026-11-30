import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, Plus, Send, Trash2, CheckCircle2, FileText, ShieldCheck, ShieldAlert, Gift, Percent, FileDown, XCircle, MessagesSquare, Package } from 'lucide-react'
import { useStore, quoteTotals, contactOf, contactName, exhibitionOf, addonPrice, approvalNeeded, approvalOk, staffName, exCurrency, discountPct, discountLabel, actingUser } from '../store'
import { QUOTE_STATUSES, APPROVAL, company, TODAY } from '../data'
import { PageHeader, Card, Badge, Table, SearchBox, Stat, Field, Modal, printDoc } from '../components/ui'
import { money, fmtDate, fmtRange } from '../utils'

export default function Quotations() {
  const { db, newQuote, role, notify } = useStore()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState(params.get('status') ?? '')
  const [creating, setCreating] = useState(false)
  const openEx = db.exhibitions.filter((e) => e.status !== 'Completed')
  const [form, setForm] = useState({ contactId: db.contacts[0].id, exhibitionId: openEx[0].id, packageId: openEx[0].packages[0].id, discountType: 'percent', discount: '' })
  const selId = params.get('q')
  const sel = db.quotations.find((x) => x.id === selId)
  if (sel) return <QuoteEditor quote={sel} onBack={() => setParams({})} />

  const awaiting = db.quotations.filter((x) => x.approval?.status === 'Pending')
  const rows = db.quotations.filter((x) => (status === 'approval' ? x.approval?.status === 'Pending' : !status || x.status === status) &&
    (!q || `${x.id} ${contactName(db, x.contactId)}`.toLowerCase().includes(q.toLowerCase())))
  const formEx = exhibitionOf(db, form.exhibitionId)
  const formCur = exCurrency(db, formEx)
  const formPkg = formEx.packages.find((x) => x.id === form.packageId) ?? formEx.packages[0]
  const formDraft = { discountType: form.discountType, discount: Number(form.discount) || 0, items: [{ qty: 1, price: formPkg.price }] }
  const formOff = form.discountType === 'amount' ? Math.min(formDraft.discount, formPkg.price) : formPkg.price * formDraft.discount / 100

  const create = () => {
    const p = formEx.packages.find((x) => x.id === form.packageId) ?? formEx.packages[0]
    const id = newQuote({ contactId: form.contactId, exhibitionId: form.exhibitionId, discountType: form.discountType, discount: Math.max(0, Number(form.discount) || 0), items: [{ desc: `${p.name}${p.sqm ? ` (${p.sqm} sqm)` : ' package'}`, qty: 1, price: p.price }] })
    setCreating(false); setForm({ ...form, discount: '' }); setParams({ q: id }); notify(`${id} created`)
  }

  return (
    <>
      <PageHeader title="Packages & Quotations" subtitle="Customised quotations for each university — special pricing and complimentary participation go through approval"
        actions={<><Link className="btn" to="/exhibitions"><Package size={16} /> Manage packages</Link><button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> New Quotation</button></>} />
      <div className="status-strip" style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {['', ...QUOTE_STATUSES].map((s) => (
          <button key={s} className={`status-tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
            <b>{db.quotations.filter((x) => !s || x.status === s).length}</b><span>{s || 'All'}</span>
          </button>
        ))}
        <button className={`status-tab ${status === 'approval' ? 'active' : ''}`} onClick={() => setStatus('approval')}>
          <b className={awaiting.length ? 'text-amber' : ''}>{awaiting.length}</b><span>Awaiting approval</span>
        </button>
      </div>
      {awaiting.length > 0 && role === 'Management' && status !== 'approval' && (
        <div className="approval-box row-flex"><ShieldAlert size={18} className="text-amber" /><span className="grow"><b>{awaiting.length} quotation{awaiting.length > 1 ? 's' : ''}</b> with special pricing or complimentary participation need your approval.</span><button className="btn btn-sm" onClick={() => setStatus('approval')}>Review</button></div>
      )}
      <div className="toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search quotation or client…" /></div>
      <Card pad={false}>
        <Table onRowClick={(x) => setParams({ q: x.id })} rows={rows} columns={[
          { key: 'id', label: 'Quotation', render: (x) => <span className="strong">{x.id}</span> },
          { key: 'c', label: 'Client', render: (x) => contactName(db, x.contactId) },
          { key: 'ex', label: 'Exhibition', render: (x) => exhibitionOf(db, x.exhibitionId).name },
          { key: 'issued', label: 'Issued', render: (x) => fmtDate(x.issued) },
          { key: 'valid', label: 'Valid until', render: (x) => <span className={x.validUntil < TODAY && ['Sent', 'Negotiation'].includes(x.status) ? 'text-red' : ''}>{fmtDate(x.validUntil)}</span> },
          { key: 'special', label: 'Special pricing', render: (x) => approvalNeeded(x) ? <div className="row-flex">{x.items.some((i) => i.comp) || x.complimentary ? <Badge tone="green">Complimentary</Badge> : <Badge tone="gray">{discountLabel(x, exCurrency(db, exhibitionOf(db, x.exhibitionId)))} off</Badge>}<Badge>{x.approval?.status === 'Pending' ? 'Pending approval' : x.approval?.status ?? 'Not requested'}</Badge></div> : x.discount ? <span className="small">{discountLabel(x, exCurrency(db, exhibitionOf(db, x.exhibitionId)))} off</span> : <span className="muted">—</span> },
          { key: 'status', label: 'Status', render: (x) => <Badge>{x.status}</Badge> },
          { key: 'total', label: 'Total', align: 'right', render: (x) => { const t = quoteTotals(db, x); return <b>{money(t.total, t.cur)}</b> } },
        ]} />
      </Card>
      <Modal open={creating} title="New Quotation" onClose={() => setCreating(false)}
        footer={<><button className="btn" onClick={() => setCreating(false)}>Cancel</button><button className="btn btn-primary" onClick={create}>Create</button></>}>
        <div className="form-grid one">
          <Field label="University / client"><select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })}>{db.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Exhibition"><select value={form.exhibitionId} onChange={(e) => setForm({ ...form, exhibitionId: e.target.value, packageId: exhibitionOf(db, e.target.value).packages[0].id })}>{openEx.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
          <Field label="Starting package"><select value={form.packageId} onChange={(e) => setForm({ ...form, packageId: e.target.value })}>{formEx.packages.map((p) => <option key={p.id} value={p.id}>{p.name} – {money(p.price, formCur)}</option>)}</select></Field>
          <Field label="Discount">
            <div className="discount-input">
              <input type="number" min="0" step="any" placeholder="0" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
              <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                <option value="percent">%</option>
                <option value="amount">{formCur}</option>
              </select>
            </div>
          </Field>
          {formDraft.discount > 0 && <p className="small muted" style={{ margin: 0 }}>
            Discount on starting package: <b>– {money(formOff, formCur)}</b> → {money(formPkg.price - formOff, formCur)} before VAT.
            {discountPct(formDraft) > APPROVAL.discountLimit && <span className="text-amber"> Above {APPROVAL.discountLimit}% — Management approval will be needed before sending.</span>}
          </p>}
        </div>
      </Modal>
    </>
  )
}

function QuoteEditor({ quote, onBack }) {
  const { db, updateQuote, sendQuote, acceptQuote, requestApproval, decideApproval, role, notify } = useStore()
  const [reason, setReason] = useState('')
  const [decision, setDecision] = useState('')
  const ex = exhibitionOf(db, quote.exhibitionId)
  const ct = contactOf(db, quote.contactId)
  const t = quoteTotals(db, quote)
  const me = actingUser(role)
  const locked = ['Approved', 'Rejected'].includes(quote.status)
  const needs = approvalNeeded(quote)
  const ok = approvalOk(quote)
  const ap = quote.approval
  const setItem = (i, patch) => updateQuote(quote.id, { items: quote.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) })
  const catalog = [
    ...ex.packages.map((p) => ({ desc: `${p.name}${p.sqm ? ` (${p.sqm} sqm)` : ' package'}`, price: p.price })),
    ...db.services.filter((s) => s.active && s.price).map((s) => ({ desc: s.name, price: addonPrice(db, s.id, ex.id) })),
  ]
  const send = () => {
    if (!sendQuote(quote.id)) return notify('Special pricing must be approved before sending')
    notify(`Quotation emailed to ${ct.email}`)
  }

  return (
    <>
      <button className="btn btn-ghost no-print" onClick={onBack}><ArrowLeft size={16} /> All quotations</button>
      <div className="flex-between no-print" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        <div className="row-flex"><h2>{quote.id}</h2><Badge>{quote.status}</Badge></div>
        <div className="page-actions">
          <button className="btn" onClick={printDoc}><FileDown size={16} /> Generate PDF</button>
          {!locked && <button className="btn" disabled={!ok} title={ok ? '' : 'Needs approval first'} onClick={send}><Send size={16} /> {quote.status === 'Draft' ? 'Send to client' : 'Resend'}</button>}
          {!locked && quote.status !== 'Draft' && quote.status !== 'Negotiation' && <button className="btn" onClick={() => { updateQuote(quote.id, { status: 'Negotiation' }); notify('Moved to negotiation') }}><MessagesSquare size={16} /> Negotiation</button>}
          {!locked && quote.status !== 'Draft' && <button className="btn" onClick={() => { updateQuote(quote.id, { status: 'Rejected' }); notify('Marked rejected') }}><XCircle size={16} /> Rejected</button>}
          {!locked && quote.status !== 'Draft' && <button className="btn btn-primary" disabled={!ok} onClick={() => { const bid = acceptQuote(quote.id, 'Sales team'); notify(`Approved by client — booking ${bid} created`) }}><CheckCircle2 size={16} /> Client approved</button>}
        </div>
      </div>

      {needs && <div className={`approval-box no-print ${ap?.status === 'Approved' ? 'ok' : ap?.status === 'Declined' ? 'bad' : ''}`}>
        <div className="row-flex" style={{ marginBottom: 6 }}>
          {ap?.status === 'Approved' ? <ShieldCheck size={18} className="text-green" /> : <ShieldAlert size={18} className="text-amber" />}
          <b className="grow">{quote.complimentary || quote.items.some((i) => i.comp) ? 'Complimentary participation' : `Special discount ${discountLabel(quote, t.cur)}${quote.discountType === 'amount' ? ` (${discountPct(quote).toFixed(1)}%)` : ''} (limit ${APPROVAL.discountLimit}%)`} — {ap?.status === 'Pending' ? 'awaiting Management approval' : ap?.status === 'Approved' ? 'approved' : ap?.status === 'Declined' ? 'declined' : 'approval required before sending'}</b>
          {ap && <Badge>{ap.status === 'Pending' ? 'Pending approval' : ap.status}</Badge>}
        </div>
        {ap && <div className="small">Requested by {staffName(db, ap.requestedBy)} on {fmtDate(ap.requestedAt)} — “{ap.reason}”{ap.decidedBy && <> · {ap.status} by {staffName(db, ap.decidedBy)} on {fmtDate(ap.decidedAt)}{ap.note ? ` — “${ap.note}”` : ''}</>}</div>}
        {(!ap || ap.status === 'Declined') && !locked && <div className="note-input" style={{ marginTop: 8, marginBottom: 0 }}>
          <input placeholder="Reason / business justification" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn btn-primary" onClick={() => { if (!reason) return notify('Add a reason'); requestApproval(quote.id, reason, me); setReason(''); notify('Sent for Management approval') }}>Request approval</button>
        </div>}
        {ap?.status === 'Pending' && (role === 'Management'
          ? <div className="note-input" style={{ marginTop: 8, marginBottom: 0 }}>
            <input placeholder="Comment (optional)" value={decision} onChange={(e) => setDecision(e.target.value)} />
            <button className="btn" onClick={() => { decideApproval(quote.id, false, me, decision); setDecision(''); notify('Special pricing declined') }}>Decline</button>
            <button className="btn btn-primary" onClick={() => { decideApproval(quote.id, true, me, decision); setDecision(''); notify('Special pricing approved — quotation can be sent') }}><ShieldCheck size={16} /> Approve</button>
          </div>
          : <p className="muted small" style={{ margin: '6px 0 0' }}>Switch to the Management role to approve.</p>)}
      </div>}

      <div className="quote-doc print-area">
        <div className="quote-head">
          <div>
            <div className="brand-mark lg">GS</div>
            <div className="strong">{company.name}</div>
            <div className="muted small">{company.address}</div>
            <div className="muted small">TRN {company.trn} · {company.email}</div>
          </div>
          <div className="right">
            <h2>QUOTATION</h2>
            <div><b>{quote.id}</b></div>
            <div className="small">Issued {fmtDate(quote.issued)}</div>
            <div className="small no-print">Valid until <input type="date" className="inline-input" style={{ width: 150, fontSize: 12 }} value={quote.validUntil} disabled={locked} onChange={(e) => updateQuote(quote.id, { validUntil: e.target.value })} /></div>
            <div className="small print-only">Valid until {fmtDate(quote.validUntil)}</div>
            <div className="small">Currency {t.cur}</div>
          </div>
        </div>
        <div className="quote-to">
          <div><div className="muted small">Prepared for</div><div className="strong">{ct.name}</div><div className="small">{ct.person} · {ct.email}</div><div className="small">{ct.city}</div></div>
          <div><div className="muted small">Exhibition</div><div className="strong">{ex.name}</div><div className="small">{ex.venue}</div><div className="small">{fmtRange(ex.start, ex.end)}</div></div>
        </div>
        <table className="quote-table">
          <thead><tr><th>Description</th><th className="num">Qty</th><th className="num">Unit price ({t.cur})</th><th className="num">Amount</th><th className="no-print" title="Complimentary">Comp.</th><th className="no-print" /></tr></thead>
          <tbody>
            {quote.items.map((it, i) => {
              const comp = it.comp || quote.complimentary
              return (
                <tr key={i}>
                  <td><input value={it.desc} disabled={locked} onChange={(e) => setItem(i, { desc: e.target.value })} />{comp && <span className="print-only small">Complimentary</span>}</td>
                  <td className="num"><input type="number" min="1" value={it.qty} disabled={locked} onChange={(e) => setItem(i, { qty: Number(e.target.value) })} /></td>
                  <td className="num"><input type="number" value={it.price} disabled={locked} onChange={(e) => setItem(i, { price: Number(e.target.value) })} /></td>
                  <td className="num">{comp ? <span><s className="muted">{money(it.qty * it.price, t.cur)}</s> <b className="text-green">FREE</b></span> : money(it.qty * it.price, t.cur)}</td>
                  <td className="no-print center"><input type="checkbox" style={{ width: 'auto' }} checked={!!it.comp} disabled={locked || quote.complimentary} onChange={(e) => setItem(i, { comp: e.target.checked })} /></td>
                  <td className="no-print">{!locked && <button className="icon-btn" onClick={() => updateQuote(quote.id, { items: quote.items.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!locked && (
          <div className="row-flex no-print" style={{ marginTop: 10, flexWrap: 'wrap' }}>
            <select className="select" value="" onChange={(e) => { const c = catalog[e.target.value]; updateQuote(quote.id, { items: [...quote.items, { ...c, qty: 1 }] }) }}>
              <option value="">+ Add package or service…</option>
              {catalog.map((c, i) => <option key={i} value={i}>{c.desc} – {money(c.price, t.cur)}</option>)}
            </select>
            <button className="btn btn-sm" onClick={() => updateQuote(quote.id, { items: [...quote.items, { desc: 'Custom item', qty: 1, price: 0 }] })}><Plus size={14} /> Custom line</button>
            <label className="toggle" style={{ margin: 0 }}><input type="checkbox" checked={!!quote.complimentary} onChange={(e) => updateQuote(quote.id, { complimentary: e.target.checked })} /><Gift size={15} /> Complimentary participation (whole quotation free)</label>
          </div>
        )}
        <div className="quote-totals">
          <div><span>Subtotal</span><b>{money(t.gross, t.cur)}</b></div>
          {t.comp > 0 && <div><span>Complimentary</span><b className="text-green">– {money(t.comp, t.cur)}</b></div>}
          <div><span><Percent size={12} className="no-print" /> Discount <input type="number" min="0" step="any" className="inline-input no-print" style={{ width: quote.discountType === 'amount' ? 90 : 56 }} value={quote.discount} disabled={locked || quote.complimentary} onChange={(e) => updateQuote(quote.id, { discount: Math.max(0, Number(e.target.value)) })} />
            <select className="inline-input no-print" style={{ width: 'auto' }} value={quote.discountType ?? 'percent'} disabled={locked || quote.complimentary} onChange={(e) => updateQuote(quote.id, { discountType: e.target.value, discount: 0 })}><option value="percent">%</option><option value="amount">{t.cur}</option></select>
            <span className="print-only" style={{ display: 'inline' }}>{quote.discountType === 'amount' ? '' : `${quote.discount}%`}</span></span><b>– {money(t.discount, t.cur)}</b></div>
          <div><span>VAT {t.vatRate}%</span><b>{money(t.vat, t.cur)}</b></div>
          <div className="grand"><span>Total</span><b>{money(t.total, t.cur)}</b></div>
        </div>
        <div className="quote-terms">
          {(quote.notes || !locked) && <><h4>Special terms</h4>
            <textarea className="textarea no-print" rows={2} disabled={locked} value={quote.notes ?? ''} placeholder="e.g. includes lanyard branding, complimentary in exchange for media promotion…" onChange={(e) => updateQuote(quote.id, { notes: e.target.value })} />
            <p className="print-only">{quote.notes}</p></>}
          <h4>Payment terms</h4><p>30% deposit within 7 days of acceptance to secure the booth; balance due 14 days before the exhibition opens. Payable in {t.cur}.</p>
          <h4>Acceptance</h4><p>Approve online through the GreenStage client portal, or reply to this quotation by email.{quote.acceptedBy ? ` Approved by ${quote.acceptedBy}${quote.acceptedAt ? ` on ${fmtDate(quote.acceptedAt)}` : ''}.` : ''}</p>
          {ap?.status === 'Approved' && <p className="small">Special pricing authorised by {staffName(db, ap.decidedBy)}.</p>}
        </div>
      </div>
    </>
  )
}
