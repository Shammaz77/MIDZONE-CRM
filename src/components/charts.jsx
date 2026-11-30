import { compact } from '../utils'

// Lightweight SVG/CSS charts – no chart library needed.
export const PALETTE = ['#330505', '#e20612', '#f59e0b', '#9f1239', '#fb7185', '#b45309', '#78716c', '#fca5a5']

export function BarList({ data, format = compact, color = '#330505' }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="barlist">
      {data.map((d) => (
        <div key={d.label} className="barlist-row">
          <div className="barlist-label">{d.label}</div>
          <div className="barlist-track">
            <div className="barlist-fill" style={{ width: `${(d.value / max) * 100}%`, background: d.color || color }} />
          </div>
          <div className="barlist-value">{format(d.value)}</div>
        </div>
      ))}
    </div>
  )
}

export function ColumnChart({ data, series, height = 220, format = compact }) {
  // data: [{label, a, b}], series: [{key, name, color}]
  const max = Math.max(...data.flatMap((d) => series.map((s) => d[s.key])), 1)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max * t)
  return (
    <div className="colchart">
      <div className="colchart-legend">
        {series.map((s) => (
          <span key={s.key}><i style={{ background: s.color }} />{s.name}</span>
        ))}
      </div>
      <div className="colchart-plot" style={{ height }}>
        <div className="colchart-grid">
          {ticks.slice().reverse().map((t) => (
            <div key={t}><span>{format(Math.round(t))}</span></div>
          ))}
        </div>
        <div className="colchart-cols">
          {data.map((d) => (
            <div key={d.label} className="colchart-group">
              <div className="colchart-bars">
                {series.map((s) => (
                  <div key={s.key} className="colchart-bar" title={`${s.name}: ${format(d[s.key])}`}
                    style={{ height: `${(d[s.key] / max) * 100}%`, background: s.color }} />
                ))}
              </div>
              <div className="colchart-label">{d.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Donut({ data, size = 160, thickness = 22, center }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  const r = (size - thickness) / 2
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="donut">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f3ecec" strokeWidth={thickness} />
        {data.map((d, i) => {
          const len = (d.value / total) * c
          const el = (
            <circle key={d.label} cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke={d.color || PALETTE[i % PALETTE.length]} strokeWidth={thickness}
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}>
              <title>{`${d.label}: ${d.value}`}</title>
            </circle>
          )
          offset += len
          return el
        })}
        {center && (
          <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="donut-center">{center}</text>
        )}
      </svg>
      <ul className="legend">
        {data.map((d, i) => (
          <li key={d.label}>
            <i style={{ background: d.color || PALETTE[i % PALETTE.length] }} />
            <span>{d.label}</span>
            <b>{d.display ?? d.value}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Sparkline({ values, width = 120, height = 36, color = '#330505' }) {
  const max = Math.max(...values), min = Math.min(...values)
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * width},${height - ((v - min) / (max - min || 1)) * (height - 4) - 2}`).join(' ')
  return (
    <svg width={width} height={height}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function Funnel({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="funnel">
      {data.map((d, i) => (
        <div key={d.label} className="funnel-row">
          <div className="funnel-bar" style={{ width: `${Math.max(18, (d.value / max) * 100)}%`, background: PALETTE[i % PALETTE.length] }}>
            <span>{d.label}</span><b>{d.value}</b>
          </div>
        </div>
      ))}
    </div>
  )
}
