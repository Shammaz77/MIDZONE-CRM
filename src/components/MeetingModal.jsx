import { useState } from 'react'
import { Trash2, RefreshCw, Copy, ExternalLink, Video } from 'lucide-react'
import { useStore } from '../store'
import { MEETING_TYPES, MEETING_STATUSES, MEETING_PLATFORMS } from '../data'
import { Field, Modal } from './ui'
import { fmtDate, meetingLink } from '../utils'

// a new, empty meeting on a given date, organised by the signed-in user
export const blankMeeting = (date, me) => {
  const platform = MEETING_PLATFORMS[0]
  return { title: '', date, start: '10:00', end: '11:00', type: 'Online', platform, link: meetingLink(platform), location: '', contactId: '', exhibitionId: '', staff: me ? [me] : [], notes: '', status: 'Scheduled' }
}
// a stored meeting opened for editing (selects need '' rather than null)
export const editableMeeting = (m) => ({ platform: '', link: '', ...m, contactId: m.contactId ?? '', exhibitionId: m.exhibitionId ?? '' })

export const copyLink = (link, notify) => {
  try { navigator.clipboard.writeText(link); notify('Meeting link copied') } catch { notify(link) }
}

export function PlatformIcon({ platform, size = 14 }) {
  return <span className={`platform-dot ${platform === 'Zoom' ? 'zoom' : 'gmeet'}`} style={{ width: size + 6, height: size + 6 }}><Video size={size - 2} /></span>
}

// Create / edit a meeting. Online meetings get a demo Google Meet or Zoom link.
export default function MeetingModal({ meeting, onClose, onSaved }) {
  const { db, addMeeting, meetingsOps, notify } = useStore()
  const [m, setM] = useState(meeting)
  const set = (patch) => setM({ ...m, ...patch })
  const toggleStaff = (id) => set({ staff: m.staff.includes(id) ? m.staff.filter((s) => s !== id) : [...m.staff, id] })
  const setType = (type) => {
    if (type !== 'Online') return set({ type })
    const platform = m.platform || MEETING_PLATFORMS[0]
    set({ type, platform, link: m.link || meetingLink(platform) })
  }

  const save = () => {
    if (!m.title.trim()) return notify('Add a meeting title')
    if (!m.date || !m.start) return notify('Pick a date and start time')
    if (m.end && m.end <= m.start) return notify('End time must be after the start time')
    if (!m.staff.length) return notify('Assign at least one staff member')
    const online = m.type === 'Online'
    const data = { ...m, title: m.title.trim(), contactId: m.contactId || null, exhibitionId: m.exhibitionId || null,
      platform: online ? m.platform : '', link: online ? (m.link || meetingLink(m.platform)) : '' }
    if (m.id) { meetingsOps.edit(m.id, data); notify('Meeting updated') } else { addMeeting(data); notify(`Meeting scheduled for ${fmtDate(m.date)} at ${m.start}`) }
    onSaved?.(data)
    onClose()
  }
  const remove = () => { meetingsOps.remove(m.id); notify('Meeting deleted'); onClose() }

  return (
    <Modal open title={m.id ? 'Edit meeting' : 'New meeting'} onClose={onClose}
      footer={<>
        {m.id && <button className="btn" style={{ marginRight: 'auto' }} onClick={remove}><Trash2 size={15} /> Delete</button>}
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={save}>{m.id ? 'Save changes' : 'Create meeting'}</button>
      </>}>
      <div className="form-grid">
        <Field label="Title" full><input autoFocus value={m.title} placeholder="e.g. Booth upgrade discussion" onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Date"><input type="date" value={m.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label="Meeting type"><select value={m.type} onChange={(e) => setType(e.target.value)}>{MEETING_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Start time"><input type="time" value={m.start} onChange={(e) => set({ start: e.target.value })} /></Field>
        <Field label="End time"><input type="time" value={m.end} onChange={(e) => set({ end: e.target.value })} /></Field>

        {m.type === 'Online' ? (
          <div className="field full"><span>Video platform</span>
            <div className="platform-pick">
              {MEETING_PLATFORMS.map((p) => (
                <button type="button" key={p} className={m.platform === p ? 'on' : ''} onClick={() => set({ platform: p, link: meetingLink(p) })}>
                  <PlatformIcon platform={p} /> {p}
                </button>
              ))}
            </div>
            <div className="meet-link">
              <input readOnly value={m.link} onFocus={(e) => e.target.select()} />
              <button type="button" className="icon-btn" title="Generate a new link" onClick={() => set({ link: meetingLink(m.platform) })}><RefreshCw size={15} /></button>
              <button type="button" className="icon-btn" title="Copy link" onClick={() => copyLink(m.link, notify)}><Copy size={15} /></button>
            </div>
            <span className="muted small" style={{ fontWeight: 400 }}>Demo link: no real {m.platform} meeting is booked.</span>
          </div>
        ) : (
          <Field label={m.type === 'Phone call' ? 'Phone number' : 'Location'} full>
            <input value={m.location} placeholder={m.type === 'Phone call' ? '+971 …' : 'e.g. Head office – Meeting room 2'} onChange={(e) => set({ location: e.target.value })} />
          </Field>
        )}

        <div className="field full"><span>Assign staff ({m.staff.length})</span>
          <div className="chip-select">{db.staff.filter((s) => s.active).map((s) => (
            <button type="button" key={s.id} className={m.staff.includes(s.id) ? 'on' : ''} onClick={() => toggleStaff(s.id)} title={s.role}>{s.name}</button>
          ))}</div>
        </div>
        <Field label="Client / institution (optional)"><select value={m.contactId} onChange={(e) => set({ contactId: e.target.value })}><option value="">— Internal meeting —</option>{db.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Exhibition (optional)"><select value={m.exhibitionId} onChange={(e) => set({ exhibitionId: e.target.value })}><option value="">—</option>{db.exhibitions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        {m.id && <Field label="Status"><select value={m.status} onChange={(e) => set({ status: e.target.value })}>{MEETING_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>}
        <Field label="Agenda / notes" full><textarea className="textarea" rows={3} value={m.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
      </div>
      {m.id && m.link && m.type === 'Online' && <a className="btn btn-sm" style={{ marginTop: 12 }} href={m.link} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open {m.platform} link</a>}
    </Modal>
  )
}
