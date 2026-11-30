import { Check, Sparkles, Maximize2, Users } from 'lucide-react'
import { exCurrency } from '../store'
import { money } from '../utils'

// most-chosen tier: the premium booth if there is one, otherwise the middle package
export const popularId = (ex) => (ex.packages.find((p) => p.boothType === 'Premium') ?? ex.packages[Math.floor((ex.packages.length - 1) / 2)])?.id

export const availability = (ex, p) => {
  if (!p.boothType) return { left: null, soldOut: false, text: 'Limited places' }
  const left = ex.booths.filter((b) => b.type === p.boothType && b.status === 'Available').length
  return { left, soldOut: left === 0, text: left === 0 ? 'Sold out' : left <= 3 ? `Only ${left} left` : `${left} booths available` }
}

// Website-style pricing section: one card per package, the popular tier highlighted.
export default function PricingCards({ db, ex, selectedId, onSelect, cta = 'Select package', selectedCta = 'Selected' }) {
  const cur = exCurrency(db, ex)
  const pop = popularId(ex)
  return (
    <div className="pricing-grid" style={{ '--cols': Math.min(ex.packages.length, 4) }}>
      {ex.packages.map((p) => {
        const av = availability(ex, p)
        const sel = selectedId === p.id
        return (
          <div key={p.id} className={`price-card ${p.id === pop ? 'popular' : ''} ${sel ? 'selected' : ''} ${av.soldOut ? 'sold' : ''}`}>
            {p.id === pop && <div className="price-ribbon"><Sparkles size={12} /> Most popular</div>}
            <div className="price-cat">{p.category}</div>
            <h3 className="price-name">{p.name}</h3>
            <div className="price-amount">
              <span className="price-cur">{cur}</span>
              <b>{money(p.price, cur).replace(/[^\d.,]/g, '')}</b>
            </div>
            <div className="price-sub">{p.sqm ? `${money(Math.round(p.price / p.sqm), cur)} per sqm · excl. VAT` : 'per event · excl. VAT'}</div>
            <div className="price-meta">
              <span><Maximize2 size={13} /> {p.sqm ? `${p.sqm} sqm` : 'Sponsorship'}</span>
              <span className={av.soldOut ? 'text-red' : av.left !== null && av.left <= 3 ? 'text-amber' : ''}><Users size={13} /> {av.text}</span>
            </div>
            <button className={`btn price-cta ${sel || p.id === pop ? 'btn-primary' : ''}`} disabled={av.soldOut} onClick={() => onSelect(p)}>
              {av.soldOut ? 'Sold out' : sel ? <><Check size={16} /> {selectedCta}</> : cta}
            </button>
            <ul className="price-features">
              {p.features.map((f) => <li key={f}><span className="price-check"><Check size={12} /></span>{f}</li>)}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
