import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Video, Phone, MapPin, Clock, CalendarDays, Users, List } from 'lucide-react'
import { useStore, contactName, exhibitionOf, staffName, actingUser } from '../store'
import { TODAY } from '../data'
import { PageHeader, Card, Badge } from '../components/ui'
import MeetingModal, { blankMeeting, editableMeeting } from '../components/MeetingModal'
import { fmtDate, addDays } from '../utils'

const COLORS = { Meeting: '#330505', Exhibition: '#b45309', Completed: '#15803d', Cancelled: '#a8a29e' }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const TYPE_ICON = { 'In person': MapPin, Online: Video, 'Phone call': Phone }

// dates are kept as 'YYYY-MM-DD' strings (UTC maths) so they match the rest of the app
const weekday = (d) => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7 // Mon = 0
const monthOf = (d) => d.slice(0, 7)
const shiftMonth = (d, n) => {
  const [y, m] = d.split('-').map(Number)
  const x = new Date(Date.UTC(y, m - 1 + n, 1))
  return x.toISOString().slice(0, 10)
}


export default function CalendarPage() {
  const { db, role } = useStore()
  const me = actingUser(role)
  const [view, setView] = useState('Month')
  const [cursor, setCursor] = useState(TODAY)
  const [show, setShow] = useState({ Meeting: true, Exhibition: true })
  const [mine, setMine] = useState(false)
  const [edit, setEdit] = useState(null) // meeting form being created / edited

  const meetings = (db.meetings ?? []).filter((m) => !mine || m.staff.includes(me))
  const items = [
    ...(show.Meeting ? meetings.map((m) => ({ key: m.id, date: m.date, time: m.start, end: m.end, title: m.title, kind: 'Meeting', color: COLORS[m.status === 'Scheduled' ? 'Meeting' : m.status], meeting: m })) : []),
    ...(show.Exhibition ? db.exhibitions.flatMap((e) => {
      const out = []
      for (let d = e.start; d <= e.end; d = addDays(d, 1)) out.push({ key: `${e.id}-${d}`, date: d, title: e.name, kind: 'Exhibition', color: COLORS.Exhibition, sub: e.venue })
      return out
    }) : []),
  ]
  const byDate = (d) => items.filter((i) => i.date === d).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))

  const shift = (dir) => setCursor(view === 'Month' ? shiftMonth(cursor, dir) : addDays(cursor, dir * (view === 'Week' ? 7 : 1)))
  const monthStart = `${monthOf(cursor)}-01`
  const gridStart = addDays(monthStart, -weekday(monthStart))
  const weekStart = addDays(cursor, -weekday(cursor))
  const [cy, cm] = cursor.split('-').map(Number)
  const label = view === 'Month' ? `${MONTHS[cm - 1]} ${cy}` : view === 'Week' ? `${fmtDate(weekStart)} – ${fmtDate(addDays(weekStart, 6))}` : fmtDate(cursor)

  const openNew = (date = cursor) => setEdit(blankMeeting(date, me))
  const open = (it, e) => { e?.stopPropagation(); if (it.meeting) setEdit(editableMeeting(it.meeting)) }

  const upcoming = (db.meetings ?? []).filter((m) => m.status === 'Scheduled' && m.date >= TODAY).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)).slice(0, 6)
  const todayCount = (db.meetings ?? []).filter((m) => m.date === TODAY && m.status === 'Scheduled').length

  return (
    <>
      <PageHeader title="Calendar" subtitle={`Client and team meetings alongside exhibition dates · ${todayCount} meeting${todayCount === 1 ? '' : 's'} today`}
        actions={<>
          <div className="seg">{['Month', 'Week', 'Day'].map((v) => <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>{v}</button>)}</div>
          <Link className="btn" to="/meetings"><List size={16} /> All meetings</Link>
          <button className="btn btn-primary" onClick={() => openNew()}><Plus size={16} /> New Meeting</button>
        </>} />

      <div className="cal-layout">
        <Card>
          <div className="cal-toolbar">
            <div className="row-flex">
              <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
              <h3>{label}</h3>
              <button className="icon-btn" onClick={() => shift(1)} aria-label="Next"><ChevronRight size={18} /></button>
              <button className="btn btn-sm" onClick={() => setCursor(TODAY)}>Today</button>
            </div>
            <div className="cal-legend">
              {['Meeting', 'Exhibition'].map((k) => (
                <button key={k} className={show[k] ? 'on' : ''} onClick={() => setShow({ ...show, [k]: !show[k] })}><i style={{ background: COLORS[k] }} />{k}s</button>
              ))}
              <button className={mine ? 'on' : ''} onClick={() => setMine(!mine)}><Users size={12} /> My meetings</button>
            </div>
          </div>

          {view === 'Month' && (
            <div className="cal-grid">
              {DAYS.map((d) => <div key={d} className="cal-dow">{d}</div>)}
              {Array.from({ length: 42 }, (_, i) => {
                const key = addDays(gridStart, i), list = byDate(key)
                return (
                  <div key={key} className={`cal-cell ${monthOf(key) !== monthOf(cursor) ? 'out' : ''} ${key === TODAY ? 'today' : ''}`}
                    title="Click to add a meeting" onClick={() => openNew(key)}>
                    <button className="cal-num" title="Open day" onClick={(e) => { e.stopPropagation(); setCursor(key); setView('Day') }}>{Number(key.slice(8))}</button>
                    {list.slice(0, 3).map((it) => (
                      <div key={it.key} className="cal-item" style={{ background: it.color }} title={`${it.time ? `${it.time} ` : ''}${it.title}`} onClick={(e) => (it.meeting ? open(it, e) : e.stopPropagation())}>
                        {it.time && <b>{it.time} </b>}{it.title}
                      </div>
                    ))}
                    {list.length > 3 && <button className="cal-more" onClick={(e) => { e.stopPropagation(); setCursor(key); setView('Day') }}>+{list.length - 3} more</button>}
                  </div>
                )
              })}
            </div>
          )}

          {view === 'Week' && (
            <div className="week-grid">
              {Array.from({ length: 7 }, (_, i) => {
                const key = addDays(weekStart, i)
                return (
                  <div key={key} className={`week-col ${key === TODAY ? 'today' : ''}`}>
                    <div className="week-head flex-between">
                      <span>{DAYS[i]} <b>{Number(key.slice(8))}</b></span>
                      <button className="icon-btn" title="Add meeting" onClick={() => openNew(key)}><Plus size={14} /></button>
                    </div>
                    {byDate(key).map((it) => (
                      <div key={it.key} className={`week-item ${it.meeting ? 'clickable' : ''}`} style={{ borderLeftColor: it.color }} onClick={(e) => open(it, e)}>
                        <div className="small muted">{it.time ? `${it.time}${it.end ? `–${it.end}` : ''}` : 'All day'}</div>
                        <div className="small strong">{it.title}</div>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          )}

          {view === 'Day' && (
            <div className="day-list">
              {byDate(cursor).length === 0 && <p className="muted">Nothing scheduled. <button className="btn btn-sm" onClick={() => openNew()}><Plus size={14} /> Add a meeting</button></p>}
              {byDate(cursor).map((it) => {
                const m = it.meeting, Icon = m ? TYPE_ICON[m.type] ?? MapPin : CalendarDays
                return (
                  <div key={it.key} className={`day-item ${m ? 'clickable' : ''}`} style={{ borderLeftColor: it.color }} onClick={(e) => open(it, e)}>
                    <div className="day-time">{it.time ? <>{it.time}{it.end && <div className="small muted">to {it.end}</div>}</> : 'All day'}</div>
                    <div className="grow">
                      <div className="strong">{it.title}</div>
                      <div className="muted small row-flex" style={{ gap: 10, flexWrap: 'wrap' }}>
                        <span className="row-flex" style={{ gap: 4 }}><Icon size={13} /> {m ? (m.type === 'Online' ? m.platform || 'Online' : m.location || m.type) : it.sub}</span>
                        {m?.link && m.type === 'Online' && <a href={m.link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Join link</a>}
                        {m?.contactId && <span>{contactName(db, m.contactId)}</span>}
                        {m?.exhibitionId && <span>{exhibitionOf(db, m.exhibitionId)?.name}</span>}
                        {m?.staff.length > 0 && <span>{m.staff.map((s) => staffName(db, s)).join(', ')}</span>}
                      </div>
                    </div>
                    <Badge tone="gray">{m ? m.status : it.kind}</Badge>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card title="Upcoming meetings">
          {upcoming.length === 0 && <p className="muted small">No upcoming meetings.</p>}
          <ul className="list">
            {upcoming.map((m) => {
              const Icon = TYPE_ICON[m.type] ?? MapPin
              return (
                <li key={m.id} className="clickable" onClick={() => setEdit(editableMeeting(m))}>
                  <div className="date-tile"><b>{Number(m.date.slice(8))}</b><span>{MONTHS[Number(m.date.slice(5, 7)) - 1].slice(0, 3)}</span></div>
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="strong small">{m.title}</div>
                    <div className="muted small row-flex" style={{ gap: 4 }}><Clock size={12} /> {m.start}{m.end && `–${m.end}`} · <Icon size={12} /> {m.type === 'Online' ? m.platform || 'Online' : m.type}</div>
                    {m.contactId && <div className="muted small">{contactName(db, m.contactId)}</div>}
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      {edit && <MeetingModal key={edit.id ?? `new-${edit.date}`} meeting={edit} onClose={() => setEdit(null)} onSaved={(m) => setCursor(m.date)} />}
    </>
  )
}
