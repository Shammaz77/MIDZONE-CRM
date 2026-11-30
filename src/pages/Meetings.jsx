import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, CalendarDays, Video, MapPin, Phone, Copy, ExternalLink, CalendarClock, CheckCircle2, Users } from 'lucide-react'
import { useStore, contactName, exhibitionOf, staffName, actingUser } from '../store'
import { TODAY, MEETING_PLATFORMS } from '../data'
import { PageHeader, Card, Badge, Table, SearchBox, Stat, Avatar } from '../components/ui'
import MeetingModal, { blankMeeting, editableMeeting, copyLink, PlatformIcon } from '../components/MeetingModal'
import { fmtDate, addDays } from '../utils'

const VIEWS = ['Upcoming', 'Today', 'Past', 'All']
const TYPE_ICON = { 'In person': MapPin, Online: Video, 'Phone call': Phone }

export default function Meetings() {
  const { db, role, notify } = useStore()
  const me = actingUser(role)
  const [view, setView] = useState('Upcoming')
  const [q, setQ] = useState('')
  const [staff, setStaff] = useState('')
  const [platform, setPlatform] = useState('')
  const [date, setDate] = useState('')
  const [edit, setEdit] = useState(null)

  const all = db.meetings ?? []
  const when = (m) => `${m.date} ${m.start}`
  const inView = (m) => view === 'All' || (view === 'Today' ? m.date === TODAY : view === 'Past' ? m.date < TODAY || m.status !== 'Scheduled' : m.date >= TODAY && m.status === 'Scheduled')
  const rows = all
    .filter((m) => (date ? m.date === date : inView(m)))
    .filter((m) => !staff || m.staff.includes(staff))
    .filter((m) => !platform || (platform === 'offline' ? m.type !== 'Online' : m.type === 'Online' && m.platform === platform))
    .filter((m) => !q || `${m.title} ${contactName(db, m.contactId)} ${m.staff.map((s) => staffName(db, s)).join(' ')}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (view === 'Past' ? when(b).localeCompare(when(a)) : when(a).localeCompare(when(b))))

  const upcoming = all.filter((m) => m.status === 'Scheduled' && m.date >= TODAY)
  const week = upcoming.filter((m) => m.date <= addDays(TODAY, 6))
  const online = upcoming.filter((m) => m.type === 'Online')

  return (
    <>
      <PageHeader title="Meetings" subtitle="Schedule client and team meetings, assign staff and share Google Meet or Zoom links. Every meeting also appears on the calendar."
        actions={<>
          <Link className="btn" to="/calendar"><CalendarDays size={16} /> Calendar view</Link>
          <button className="btn btn-primary" onClick={() => setEdit(blankMeeting(date || TODAY, me))}><Plus size={16} /> New Meeting</button>
        </>} />

      <div className="stats-grid">
        <Stat label="Today" value={all.filter((m) => m.date === TODAY && m.status === 'Scheduled').length} sub={fmtDate(TODAY)} icon={CalendarClock} tone="green" />
        <Stat label="Next 7 days" value={week.length} sub={`${upcoming.length} upcoming in total`} icon={CalendarDays} tone="teal" />
        <Stat label="Online (upcoming)" value={online.length} sub={MEETING_PLATFORMS.map((p) => `${online.filter((m) => m.platform === p).length} ${p}`).join(' · ')} icon={Video} tone="lime" />
        <Stat label="My upcoming meetings" value={upcoming.filter((m) => m.staff.includes(me)).length} sub={staffName(db, me)} icon={Users} tone="dark" />
      </div>

      <div className="toolbar">
        <div className="seg">{VIEWS.map((v) => <button key={v} className={view === v && !date ? 'active' : ''} onClick={() => { setView(v); setDate('') }}>{v}</button>)}</div>
        <input type="date" className="select" value={date} title="Show one date" onChange={(e) => setDate(e.target.value)} />
        <select className="select" value={staff} onChange={(e) => setStaff(e.target.value)}>
          <option value="">All staff</option>
          {db.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="select" value={platform} onChange={(e) => setPlatform(e.target.value)}>
          <option value="">All platforms</option>
          {MEETING_PLATFORMS.map((p) => <option key={p}>{p}</option>)}
          <option value="offline">In person / phone</option>
        </select>
        <SearchBox value={q} onChange={setQ} placeholder="Search title, client or staff…" />
      </div>

      <Card pad={false}>
        <Table rows={rows} onRowClick={(m) => setEdit(editableMeeting(m))} empty={date ? `No meetings on ${fmtDate(date)}` : 'No meetings found'} columns={[
          { key: 'when', label: 'Date & time', render: (m) => <div><div className="strong">{fmtDate(m.date)}</div><div className="muted small">{m.start}{m.end && `–${m.end}`}</div></div> },
          { key: 'title', label: 'Meeting', render: (m) => <div><div className="strong">{m.title}</div><div className="muted small">{m.contactId ? contactName(db, m.contactId) : 'Internal'}{m.exhibitionId && ` · ${exhibitionOf(db, m.exhibitionId)?.name}`}</div></div> },
          { key: 'where', label: 'Where', render: (m) => {
            if (m.type !== 'Online') { const I = TYPE_ICON[m.type] ?? MapPin; return <span className="row-flex small" style={{ gap: 5 }}><I size={14} /> {m.location || m.type}</span> }
            return (
              <div className="row-flex" style={{ gap: 6 }} onClick={(e) => e.stopPropagation()}>
                <PlatformIcon platform={m.platform} /><span className="small strong">{m.platform || 'Online'}</span>
                {m.link && <>
                  <a className="icon-btn" href={m.link} target="_blank" rel="noreferrer" title={`Join: ${m.link}`}><ExternalLink size={14} /></a>
                  <button className="icon-btn" title="Copy link" onClick={() => copyLink(m.link, notify)}><Copy size={14} /></button>
                </>}
              </div>
            )
          } },
          { key: 'staff', label: 'Staff', render: (m) => <div className="avatar-stack">{m.staff.map((s) => <Avatar key={s} name={staffName(db, s)} size={26} />)}</div> },
          { key: 'status', label: 'Status', render: (m) => <Badge tone={m.status === 'Completed' ? 'green' : m.status === 'Cancelled' ? 'gray' : m.date === TODAY ? 'amber' : 'blue'}>{m.status === 'Scheduled' && m.date === TODAY ? 'Today' : m.status}</Badge> },
        ]} />
      </Card>
      {rows.length > 0 && view === 'Upcoming' && !date && <p className="muted small" style={{ marginTop: 10 }}><CheckCircle2 size={13} /> Click a meeting to edit it, reassign staff, change the platform or mark it completed.</p>}

      {edit && <MeetingModal key={edit.id ?? 'new'} meeting={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
