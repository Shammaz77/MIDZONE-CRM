import { useState } from 'react'
import { X, Search } from 'lucide-react'
import { initials } from '../utils'

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  )
}

export function Card({ title, actions, children, className = '', pad = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <h3>{title}</h3>
          {actions}
        </header>
      )}
      <div className={pad ? 'card-body' : ''}>{children}</div>
    </section>
  )
}

export function Stat({ label, value, sub, icon: Icon, tone = 'green' }) {
  return (
    <div className="stat">
      <div className={`stat-icon tone-${tone}`}>{Icon && <Icon size={20} />}</div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  )
}

const BADGE_TONES = {
  green: ['Won', 'Accepted', 'Approved', 'Completed', 'Paid', 'Active', 'Confirmed', 'Booked', 'Signed', 'Open for Booking', 'University', 'Letter issued', 'Responded', 'read', 'Checked in', 'Done', 'Complimentary', 'Income', 'Under budget'],
  blue: ['Inquiry', 'Sent', 'Viewed', 'Contacted', 'Proposal Sent', 'Upcoming', 'Partially Paid', 'Exhibitor', 'Partner', 'Online', 'Submitted', 'In progress', 'delivered', 'Email', 'Direct'],
  amber: ['Negotiation', 'Planning', 'Pending', 'Pending approval', 'Draft', 'Reserved', 'Due Soon', 'Unsigned', 'Sponsor', 'Prospect', 'Requested', 'Changes requested', 'Deferred', 'Awaiting reply', 'sent', 'Indirect', 'WhatsApp', 'Unpaid'],
  red: ['Lost', 'Rejected', 'Declined', 'Overdue', 'Cancelled', 'Expired', 'Sold Out', 'No response', 'Over budget'],
}

export function Badge({ children, tone }) {
  const t = tone || Object.keys(BADGE_TONES).find((k) => BADGE_TONES[k].includes(children)) || 'gray'
  return <span className={`badge badge-${t}`}>{children}</span>
}

export function Avatar({ name, size = 30 }) {
  const hue = [...name].reduce((h, c) => h + c.charCodeAt(0), 0) % 5
  return (
    <span className={`avatar av-${hue}`} style={{ width: size, height: size, fontSize: size * 0.38 }} title={name}>
      {initials(name)}
    </span>
  )
}

export function Table({ columns, rows, onRowClick, empty = 'No records found' }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((c) => <th key={c.key} style={{ textAlign: c.align }}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} className="empty">{empty}</td></tr>
          )}
          {rows.map((r, i) => (
            <tr key={r.id ?? i} onClick={onRowClick ? () => onRowClick(r) : undefined} className={onRowClick ? 'clickable' : ''}>
              {columns.map((c) => (
                <td key={c.key} style={{ textAlign: c.align }}>{c.render ? c.render(r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Modal({ open, title, onClose, children, footer, wide }) {
  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  )
}

export function Tabs({ tabs, initial, children }) {
  const [active, setActive] = useState(initial ?? tabs[0])
  return (
    <>
      <div className="tabs">
        {tabs.map((t) => (
          <button key={t} className={t === active ? 'active' : ''} onClick={() => setActive(t)}>{t}</button>
        ))}
      </div>
      {children(active)}
    </>
  )
}

export function SearchBox({ value, onChange, placeholder = 'Search…' }) {
  return (
    <label className="search">
      <Search size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  )
}

export function Select({ value, onChange, options, all = 'All' }) {
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      {all && <option value="">{all}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

export function Field({ label, children, full }) {
  return (
    <label className={`field ${full ? 'full' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Progress({ value, tone = 'green' }) {
  return (
    <div className="progress">
      <div className={`progress-bar tone-bg-${tone}`} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  )
}

export function KV({ items }) {
  return (
    <dl className="kv">
      {items.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  )
}

// Upload button: calls onFile(file) with the chosen file
export function FileButton({ onFile, accept = 'image/*', children, className = 'btn' }) {
  return (
    <label className={className} style={{ cursor: 'pointer' }}>
      {children}
      <input type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f) }} />
    </label>
  )
}

// Prints only the element marked .print-area (invoices, receipts, letters, quotations) - "Save as PDF" in the print dialog
export function printDoc() {
  document.body.classList.add('printing-doc')
  setTimeout(() => {
    window.print()
    document.body.classList.remove('printing-doc')
  }, 50)
}

export function Checks({ items }) {
  return (
    <div className="checks">
      {items.map((i) => <span key={i.key} title={`${i.label}: ${i.na ? 'not required' : i.done ? 'done' : 'pending'}`} className={`ck ${i.na ? 'na' : i.done ? 'ok' : ''}`} />)}
    </div>
  )
}
