import { TODAY } from './data'

export const money = (n, cur = 'AED', opts = {}) =>
  `${cur} ` + Number(n || 0).toLocaleString('en-AE', { maximumFractionDigits: opts.decimals ?? 0, minimumFractionDigits: opts.decimals ?? 0 })
export const aed = (n, opts) => money(n, 'AED', opts)

export const compact = (n) => {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 2).replace(/\.?0+$/, '') + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K'
  return String(Math.round(n))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const fmtDate = (d) => {
  if (!d || d === '—') return '—'
  const [y, m, day] = d.slice(0, 10).split('-').map(Number)
  return `${day} ${MONTHS[m - 1]} ${y}`
}
export const fmtRange = (a, b) => {
  const [ya, ma, da] = a.split('-').map(Number)
  const [yb, mb, db] = b.split('-').map(Number)
  if (ya === yb && ma === mb) return `${da}–${db} ${MONTHS[ma - 1]} ${ya}`
  return `${fmtDate(a)} – ${fmtDate(b)}`
}
export const monthLabel = (d) => MONTHS[Number(d.slice(5, 7)) - 1]

export const addDays = (d, n) => {
  const x = new Date(d + 'T00:00:00Z')
  x.setUTCDate(x.getUTCDate() + n)
  return x.toISOString().slice(0, 10)
}

export const daysFromToday = (d) => {
  if (!d || d === '—') return null
  return Math.round((new Date(d.slice(0, 10)) - new Date(TODAY)) / 86400000)
}

export const nowStamp = () => {
  const t = new Date()
  return `${TODAY} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`
}

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

export const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0)

export const nextId = (list, prefix, start) => {
  const nums = list.map((x) => Number(String(x.id).replace(/\D/g, ''))).filter(Boolean)
  return `${prefix}${Math.max(start - 1, ...nums) + 1}`
}

export function downloadCSV(filename, rows) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

// Reads an uploaded file as a data URL. Images are downscaled (JPEG) so they fit in browser storage.
export function readFile(file, maxSize = 1400) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onerror = reject
    r.onload = () => {
      if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
        if (file.size > 1.5e6) return reject(new Error('File too large (max 1.5 MB for non-image files)'))
        return resolve({ name: file.name, type: file.type, url: r.result, uploaded: new Date().toISOString().slice(0, 10) })
      }
      const img = new Image()
      img.onload = () => {
        const k = Math.min(1, maxSize / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
        const ctx = c.getContext('2d')
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
        ctx.drawImage(img, 0, 0, c.width, c.height)
        resolve({ name: file.name, type: 'image/jpeg', url: c.toDataURL('image/jpeg', 0.82), uploaded: new Date().toISOString().slice(0, 10) })
      }
      img.onerror = reject
      img.src = r.result
    }
    r.readAsDataURL(file)
  })
}

export const waLink = (phone, text = '') => `https://wa.me/${String(phone || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`

// demo video-call link (no real meeting is booked): Google Meet abc-defg-hij style, or a Zoom /j/ id with passcode
export function meetingLink(platform) {
  const pick = (chars, n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  const az = 'abcdefghijkmnopqrstuvwxyz'
  if (platform === 'Zoom') return `https://zoom.us/j/${pick('123456789', 1)}${pick('0123456789', 10)}?pwd=${pick('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', 14)}`
  return `https://meet.google.com/${pick(az, 3)}-${pick(az, 4)}-${pick(az, 3)}`
}
