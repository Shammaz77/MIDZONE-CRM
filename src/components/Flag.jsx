// Simplified inline SVG flags (no external images). Unknown country codes fall back to a code badge.
const zigzag = (x, teeth) => {
  const h = 20 / teeth
  let d = `M0 0 H${x}`
  for (let i = 0; i < teeth; i++) d += ` L${x + 3} ${i * h + h / 2} L${x} ${(i + 1) * h}`
  return `${d} H0 Z`
}

const FLAGS = {
  AE: <><rect width="30" height="20" fill="#fff" /><rect width="30" height="6.67" fill="#00732f" /><rect y="13.33" width="30" height="6.67" fill="#000" /><rect width="8" height="20" fill="#ff0000" /></>,
  SA: <><rect width="30" height="20" fill="#006c35" /><rect x="8" y="6" width="14" height="2" rx="1" fill="#fff" /><rect x="10" y="9.5" width="10" height="1.4" rx=".7" fill="#fff" /><path d="M8 13.6 H22 L23.5 13 V14.2 L22 13.9 H8 Z" fill="#fff" /></>,
  QA: <><rect width="30" height="20" fill="#8a1538" /><path d={zigzag(8, 9)} fill="#fff" /></>,
  OM: <><rect width="30" height="20" fill="#db161b" /><rect x="9" width="21" height="6.67" fill="#fff" /><rect x="9" y="13.33" width="21" height="6.67" fill="#008000" /><circle cx="4.5" cy="4" r="2" fill="none" stroke="#fff" strokeWidth=".8" /></>,
  BH: <><rect width="30" height="20" fill="#ce1126" /><path d={zigzag(8, 5)} fill="#fff" /></>,
  EG: <><rect width="30" height="20" fill="#fff" /><rect width="30" height="6.67" fill="#ce1126" /><rect y="13.33" width="30" height="6.67" fill="#000" /><path d="M15 7.6 L16.6 9 L16 12.2 H14 L13.4 9 Z" fill="#c09300" /></>,
  JO: <><rect width="30" height="20" fill="#fff" /><rect width="30" height="6.67" fill="#000" /><rect y="13.33" width="30" height="6.67" fill="#007a3d" /><path d="M0 0 L15 10 L0 20 Z" fill="#ce1126" /><circle cx="5" cy="10" r="1.3" fill="#fff" /></>,
  KW: <><rect width="30" height="20" fill="#fff" /><rect width="30" height="6.67" fill="#007a3d" /><rect y="13.33" width="30" height="6.67" fill="#ce1126" /><path d="M0 0 L7.5 6.67 V13.33 L0 20 Z" fill="#000" /></>,
}

export default function Flag({ code, size = 36 }) {
  const f = FLAGS[code]
  const style = { width: size, height: size * 2 / 3 }
  if (!f) return <span className="flag flag-code" style={style}>{code}</span>
  return <svg className="flag" viewBox="0 0 30 20" style={style} role="img" aria-label={`${code} flag`}>{f}</svg>
}
