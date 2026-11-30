// Floor plan of an exhibition's booths, grouped by row. Used by admin and the public booking site.
export default function BoothMap({ booths, selected, onSelect, selectableType, admin }) {
  const rows = [...new Set(booths.map((b) => b.id[0]))]
  return (
    <div className="booth-map">
      <div className="booth-entrance">Main entrance</div>
      {rows.map((r) => {
        const list = booths.filter((b) => b.id[0] === r)
        return (
          <div key={r} className="booth-row">
            <span className="booth-row-label">{r}</span>
            {list.map((b) => {
              const canPick = admin || (b.status === 'Available' && (!selectableType || b.type === selectableType))
              return (
                <button key={b.id} type="button" disabled={!canPick || !onSelect}
                  className={`booth booth-${b.type.toLowerCase()} st-${b.status.toLowerCase()} ${selected === b.id ? 'sel' : ''} ${!canPick ? 'dim' : ''}`}
                  title={`${b.id} · ${b.type} · ${b.sqm} sqm · ${b.status}`} onClick={() => onSelect?.(b)}>
                  {b.id}
                </button>
              )
            })}
          </div>
        )
      })}
      <div className="booth-legend">
        <span><i className="st-available" /> Available</span>
        <span><i className="st-reserved" /> Reserved</span>
        <span><i className="st-booked" /> Booked</span>
        <span className="muted">Wider tiles = Premium / Pavilion</span>
      </div>
    </div>
  )
}
