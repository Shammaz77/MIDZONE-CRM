import { company } from '../data'
import { bookingTotals, contactOf, invoiceNo, receiptNo, staffName } from '../store'
import { money, fmtDate, fmtRange } from '../utils'
import { Leaf } from 'lucide-react'

function DocHead({ title, lines }) {
  return (
    <div className="doc-head">
      <div>
        <div className="brand-mark lg"><Leaf size={22} /></div>
        <div className="strong">{company.name}</div>
        <div className="muted small">{company.address}</div>
        <div className="muted small">TRN {company.trn} · {company.phone} · {company.email}</div>
      </div>
      <div className="right">
        <h2>{title}</h2>
        {lines.map((l, i) => <div key={i} className={i ? 'small' : ''}>{i ? l : <b>{l}</b>}</div>)}
      </div>
    </div>
  )
}

// Tax invoice for a booking: all charges, VAT, payments received and the instalment plan
export function InvoiceDoc({ db, booking }) {
  const t = bookingTotals(db, booking)
  const ct = contactOf(db, booking.contactId)
  const pays = db.payments.filter((p) => p.bookingId === booking.id)
  return (
    <div className="doc print-area">
      <DocHead title="TAX INVOICE" lines={[invoiceNo(booking), `Date ${fmtDate(booking.created)}`, `Booking ${booking.id}`, `Currency ${t.cur}`]} />
      <div className="quote-to">
        <div><div className="muted small">Bill to</div><div className="strong">{booking.details?.['Legal name'] || ct.name}</div><div className="small">{ct.person} · {ct.email}</div><div className="small">{booking.details?.['Billing address'] || ct.city}</div>{booking.details?.['Tax / VAT no.'] && <div className="small">VAT no. {booking.details['Tax / VAT no.']}</div>}</div>
        <div><div className="muted small">Exhibition</div><div className="strong">{t.ex.name}</div><div className="small">{t.ex.venue}</div><div className="small">{fmtRange(t.ex.start, t.ex.end)}{booking.boothId ? ` · Booth ${booking.boothId}` : ''}</div></div>
      </div>
      <table className="quote-table">
        <thead><tr><th>Description</th><th className="num">Amount ({t.cur})</th></tr></thead>
        <tbody>{t.lines.map((l, i) => <tr key={i}><td>{l.desc}</td><td className="num">{money(l.amount, t.cur)}</td></tr>)}</tbody>
      </table>
      <div className="quote-totals">
        <div><span>Subtotal</span><b>{money(t.subtotal, t.cur)}</b></div>
        <div><span>VAT {t.cty.vat}%</span><b>{money(t.vat, t.cur)}</b></div>
        <div className="grand"><span>Invoice total</span><b>{money(t.total, t.cur)}</b></div>
        <div><span>Paid to date</span><b>– {money(t.paid, t.cur)}</b></div>
        <div className="grand"><span>Balance due</span><b className={t.overdue ? 'text-red' : ''}>{money(t.balance, t.cur)}</b></div>
      </div>
      <h4 style={{ marginTop: 20 }}>Payment plan</h4>
      <table className="quote-table">
        <thead><tr><th>Instalment</th><th>Due date</th><th className="num">Amount</th><th className="num">Paid</th><th>Status</th></tr></thead>
        <tbody>{t.schedule.map((s, i) => <tr key={i}><td>{s.label}{s.deferred ? ' (deferred)' : ''}</td><td>{fmtDate(s.due)}</td><td className="num">{money(s.amount, t.cur)}</td><td className="num">{money(s.paid, t.cur)}</td><td>{s.status}</td></tr>)}</tbody>
      </table>
      {pays.length > 0 && <p className="small muted" style={{ marginTop: 10 }}>Payments received: {pays.map((p) => `${receiptNo(p)} ${money(p.amount, t.cur)} on ${fmtDate(p.date)}`).join(' · ')}</p>}
      <div className="quote-terms">
        <h4>Bank details</h4><p>Emirates NBD · Account {company.name} · IBAN AE07 0260 0010 1234 5678 901 · SWIFT EBILAEAD. Please quote {invoiceNo(booking)} as reference.</p>
        <h4>Online payment</h4><p>Pay by card any time from the GreenStage client portal.</p>
      </div>
    </div>
  )
}

export function ReceiptDoc({ db, payment }) {
  const bk = db.bookings.find((b) => b.id === payment.bookingId)
  const t = bookingTotals(db, bk)
  const ct = contactOf(db, bk.contactId)
  return (
    <div className="doc print-area">
      <DocHead title="PAYMENT RECEIPT" lines={[receiptNo(payment), `Date ${fmtDate(payment.date)}`, `Invoice ${invoiceNo(bk)}`]} />
      <div className="quote-to">
        <div><div className="muted small">Received from</div><div className="strong">{ct.name}</div><div className="small">{ct.person} · {ct.email}</div></div>
        <div><div className="muted small">For</div><div className="strong">{t.ex.name}</div><div className="small">Booking {bk.id}{bk.boothId ? ` · Booth ${bk.boothId}` : ''}</div></div>
      </div>
      <table className="quote-table">
        <thead><tr><th>Payment method</th><th>Reference</th><th className="num">Amount received</th></tr></thead>
        <tbody><tr><td>{payment.method}</td><td>{payment.ref || '—'}</td><td className="num"><b>{money(payment.amount, t.cur)}</b></td></tr></tbody>
      </table>
      <div className="quote-totals">
        <div><span>Invoice total</span><b>{money(t.total, t.cur)}</b></div>
        <div><span>Total paid to date</span><b>{money(t.paid, t.cur)}</b></div>
        <div className="grand"><span>Remaining balance</span><b>{money(t.balance, t.cur)}</b></div>
      </div>
      <div style={{ marginTop: 24 }}><span className="stamp">{t.balance === 0 ? 'PAID IN FULL' : 'RECEIVED'}</span></div>
    </div>
  )
}

// Visa invitation letter for one exhibitor representative
export function VisaLetter({ db, booking, visa }) {
  const ex = db.exhibitions.find((e) => e.id === booking.exhibitionId)
  const ct = contactOf(db, booking.contactId)
  const rep = booking.coord?.reps?.find((r) => r.id === visa.repId)
  return (
    <div className="doc print-area letter">
      <DocHead title="INVITATION LETTER" lines={[`Ref VL-${booking.id.replace(/\D/g, '')}-${visa.id}`, `Date ${fmtDate(visa.issuedAt || visa.requestedAt)}`]} />
      <p>To: The Consular Section / Immigration Authorities</p>
      <p><b>Subject: Invitation to participate as an exhibitor – {ex.name}</b></p>
      <p>We, {company.name}, the official organiser of <b>{ex.name}</b>, to be held at <b>{ex.venue}, {ex.city}</b> from <b>{fmtDate(ex.start)}</b> to <b>{fmtDate(ex.end)}</b>, hereby confirm that the following person is an officially registered exhibitor representative of <b>{ct.name}</b> (booking {booking.id}{booking.boothId ? `, booth ${booking.boothId}` : ''}):</p>
      <table className="quote-table" style={{ margin: '10px 0 16px' }}>
        <tbody>
          <tr><td className="muted">Full name</td><td><b>{visa.name}</b></td></tr>
          <tr><td className="muted">Position</td><td>{rep?.title || '—'}</td></tr>
          <tr><td className="muted">Nationality</td><td>{visa.nationality}</td></tr>
          <tr><td className="muted">Passport number</td><td>{visa.passport}</td></tr>
          <tr><td className="muted">Expected arrival</td><td>{fmtDate(visa.arrival)}</td></tr>
        </tbody>
      </table>
      <p>We kindly request that the necessary entry visa be granted to allow attendance during the exhibition period, including build-up and dismantling days. All travel and accommodation costs are borne by the exhibitor. This letter does not constitute a financial guarantee.</p>
      <p>For verification please contact {company.phone} or {company.email}.</p>
      <p style={{ marginTop: 30 }}>Yours faithfully,<br /><br /><b>{staffName(db, 'U5')}</b><br />Event Operations Manager, {company.name}</p>
      {visa.status !== 'Letter issued' && <div><span className="stamp red">DRAFT – NOT ISSUED</span></div>}
    </div>
  )
}
