import { useState } from 'react'
import { ClipboardCheck, Plane, LogIn, Star, Mail, Sofa, Undo2 } from 'lucide-react'
import { useStore, coordOf, coordChecklist, contactName, contactOf, exhibitionOf, fillTemplate, actingUser } from '../store'
import { TODAY } from '../data'
import { PageHeader, Card, Badge, Table, Modal, Stat, Tabs, Checks, Progress } from '../components/ui'
import CoordPanel, { eventDays } from '../components/CoordPanel'
import { fmtDate, fmtRange, sum } from '../utils'

export default function Coordination() {
  const { db, sendEmail, checkIn, updateCoord, role, notify } = useStore()
  const me = actingUser(role)
  const upcoming = db.exhibitions.filter((e) => e.end >= TODAY).sort((a, b) => a.start.localeCompare(b.start))
  const [exId, setExId] = useState(upcoming[0]?.id ?? db.exhibitions[0].id)
  const [open, setOpen] = useState(null)
  const ex = exhibitionOf(db, exId)
  const days = eventDays(ex)
  const [day, setDay] = useState(days.includes(TODAY) ? TODAY : days[0])
  const exhibitors = db.bookings.filter((b) => b.exhibitionId === exId && b.status === 'Confirmed')
  const rows = exhibitors.map((b) => {
    const checks = coordChecklist(db, b)
    const req = checks.filter((x) => !x.na)
    return { id: b.id, b, c: coordOf(b), checks, pct: req.length ? Math.round(req.filter((x) => x.done).length / req.length * 100) : 0 }
  })
  const visas = rows.flatMap((r) => r.c.visa.map((v) => ({ ...v, key: `${r.id}-${v.id}`, b: r.b })))
  const reps = rows.flatMap((r) => r.c.reps.map((p) => ({ ...p, key: `${r.id}-${p.id}`, b: r.b })))
  const feedback = rows.filter((r) => r.c.feedback)
  const avg = feedback.length ? sum(feedback, (r) => r.c.feedback.rating) / feedback.length : 0
  const nps = feedback.length ? Math.round((feedback.filter((r) => r.c.feedback.nps >= 9).length - feedback.filter((r) => r.c.feedback.nps <= 6).length) / feedback.length * 100) : null
  const furniture = Object.entries(rows.flatMap((r) => r.c.furniture).reduce((m, f) => ({ ...m, [f.item]: (m[f.item] ?? 0) + f.qty }), {}))

  const remindKit = () => {
    const todo = rows.filter((r) => r.pct < 100 && !r.c.feedback)
    const tpl = db.templates.find((t) => t.id === 'T4')
    todo.forEach((r) => { const ct = contactOf(db, r.b.contactId); sendEmail({ to: ct.email, contactId: ct.id, track: true, template: 'T4', subject: fillTemplate(db, tpl.subject, ct.id, exId, me), body: fillTemplate(db, tpl.body, ct.id, exId, me) }) })
    notify(todo.length ? `Exhibitor kit reminder sent to ${todo.length} exhibitors` : 'All exhibitors are complete')
  }
  const askFeedback = () => {
    const todo = rows.filter((r) => !r.c.feedback)
    const tpl = db.templates.find((t) => t.id === 'T5')
    todo.forEach((r) => { const ct = contactOf(db, r.b.contactId); sendEmail({ to: ct.email, contactId: ct.id, track: true, template: 'T5', subject: fillTemplate(db, tpl.subject, ct.id, exId, me), body: fillTemplate(db, tpl.body, ct.id, exId, me) }) })
    notify(`Feedback request sent to ${todo.length} exhibitors`)
  }
  const openB = open && db.bookings.find((b) => b.id === open.id)

  return (
    <>
      <PageHeader title="Exhibitor Coordination" subtitle="After a university confirms: logo & profile, representatives, booth branding, furniture & electrical, visa letters, manuals, check-in and feedback"
        actions={<>
          <select className="select" value={exId} onChange={(e) => { setExId(e.target.value); const d = eventDays(exhibitionOf(db, e.target.value)); setDay(d[0]) }}>
            {[...db.exhibitions].sort((a, b) => a.start.localeCompare(b.start)).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
          <button className="btn" onClick={remindKit}><Mail size={16} /> Remind incomplete</button>
          <button className="btn" onClick={askFeedback}><Star size={16} /> Request feedback</button>
        </>} />
      <p className="muted" style={{ marginTop: -8 }}>{ex.venue} · {fmtRange(ex.start, ex.end)}</p>
      <div className="stats-grid five">
        <Stat label="Confirmed exhibitors" value={rows.length} icon={ClipboardCheck} />
        <Stat label="Kits complete" value={`${rows.filter((r) => r.pct === 100).length} / ${rows.length}`} sub={`avg ${rows.length ? Math.round(sum(rows, (r) => r.pct) / rows.length) : 0}% done`} icon={ClipboardCheck} tone="teal" />
        <Stat label="Visa letters open" value={visas.filter((v) => ['Requested', 'In progress'].includes(v.status)).length} sub={`${visas.filter((v) => v.status === 'Letter issued').length} issued`} icon={Plane} tone="lime" />
        <Stat label="Representatives checked in" value={`${reps.filter((r) => Object.keys(r.checkins || {}).length).length} / ${reps.length}`} icon={LogIn} tone="dark" />
        <Stat label="Feedback" value={feedback.length ? `${avg.toFixed(1)} ★` : '—'} sub={feedback.length ? `${feedback.length} responses · NPS ${nps}` : 'none yet'} icon={Star} />
      </div>

      <Card>
        <Tabs tabs={['Exhibitor checklist', 'Visa letters', 'Furniture & electrical', 'Check-in', 'Feedback']}>
          {(tab) => <div className="tab-body">
            {tab === 'Exhibitor checklist' && <Table rows={rows} onRowClick={(r) => setOpen({ id: r.id, sec: 'profile' })} empty="No confirmed exhibitors yet" columns={[
              { key: 'org', label: 'Exhibitor', render: (r) => <div className="row-flex">{r.c.profile.logo ? <img src={r.c.profile.logo.url} alt="" style={{ width: 32, height: 32, objectFit: 'contain', borderRadius: 6, border: '1px solid var(--border)' }} /> : <div className="icon-tile" />}<div><div className="strong">{contactName(db, r.b.contactId)}</div><div className="muted small">{r.b.id} · {r.b.boothId ?? 'Sponsor'}</div></div></div> },
              { key: 'reps', label: 'Reps', align: 'center', render: (r) => r.c.reps.length },
              { key: 'art', label: 'Branding', render: (r) => <Badge>{r.c.branding.artworkStatus}</Badge> },
              { key: 'checks', label: 'Logo · Reps · Branding · Furn/Elec · Visa · Manuals · Check-in · Feedback', render: (r) => <Checks items={r.checks} /> },
              { key: 'pct', label: 'Complete', render: (r) => <div style={{ minWidth: 100 }}><div className="small strong">{r.pct}%</div><Progress value={r.pct} tone={r.pct === 100 ? 'green' : r.pct > 50 ? 'teal' : 'amber'} /></div> },
            ]} />}

            {tab === 'Visa letters' && <Table rows={visas.map((v) => ({ ...v, id: v.key }))} empty="No visa invitation letter requests" onRowClick={(v) => setOpen({ id: v.b.id, sec: 'visa' })} columns={[
              { key: 'name', label: 'Representative', render: (v) => <span className="strong">{v.name}</span> },
              { key: 'org', label: 'Exhibitor', render: (v) => contactName(db, v.b.contactId) },
              { key: 'nat', label: 'Nationality' }, { key: 'passport', label: 'Passport' },
              { key: 'arr', label: 'Arrival', render: (v) => fmtDate(v.arrival) },
              { key: 'req', label: 'Requested', render: (v) => fmtDate(v.requestedAt) },
              { key: 'st', label: 'Status', render: (v) => <Badge>{v.status}</Badge> },
            ]} />}

            {tab === 'Furniture & electrical' && <div className="grid-2">
              <div><h4><Sofa size={14} /> Furniture order (all exhibitors)</h4>
                <Table rows={furniture.map(([item, qty]) => ({ id: item, item, qty }))} empty="No furniture requested" columns={[{ key: 'item', label: 'Item' }, { key: 'qty', label: 'Total qty', align: 'center' }]} />
                <h4 style={{ marginTop: 16 }}>Electrical totals</h4>
                <dl className="kv">{[['Power sockets', sum(rows, (r) => r.c.electrical.sockets || 0)], ['Total load', `${sum(rows, (r) => r.c.electrical.powerKw || 0)} kW`], ['Submitted', `${rows.filter((r) => r.c.requirementsSubmitted).length} / ${rows.length} exhibitors`]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              </div>
              <div><h4>By exhibitor</h4>
                <Table rows={rows} onRowClick={(r) => setOpen({ id: r.id, sec: 'requirements' })} columns={[
                  { key: 'o', label: 'Exhibitor', render: (r) => <div><div className="strong small">{contactName(db, r.b.contactId)}</div><div className="muted small">{r.b.boothId}</div></div> },
                  { key: 'f', label: 'Furniture', render: (r) => <span className="small">{r.c.furniture.map((f) => `${f.qty}× ${f.item}`).join(', ') || '—'}</span> },
                  { key: 'e', label: 'Electrical', render: (r) => <span className="small">{r.c.electrical.sockets} sockets · {r.c.electrical.powerKw} kW{r.c.electrical.notes ? ` · ${r.c.electrical.notes}` : ''}</span> },
                  { key: 's', label: '', render: (r) => <Badge>{r.c.requirementsSubmitted ? 'Submitted' : 'Pending'}</Badge> },
                ]} />
              </div>
            </div>}

            {tab === 'Check-in' && <>
              <div className="toolbar"><div className="seg">{days.map((d, i) => <button key={d} className={day === d ? 'active' : ''} onClick={() => setDay(d)}>Day {i + 1} · {fmtDate(d).slice(0, -5)}</button>)}</div>
                <span className="chip">{reps.filter((r) => r.checkins?.[day]).length} of {reps.length} representatives · {rows.filter((r) => r.c.reps.some((p) => p.checkins?.[day])).length} of {rows.length} booths staffed</span></div>
              <Table rows={reps.map((r) => ({ ...r, id: r.key }))} empty="No representatives registered" columns={[
                { key: 'name', label: 'Representative', render: (r) => <div><div className="strong">{r.name}</div><div className="muted small">{r.title}</div></div> },
                { key: 'org', label: 'Exhibitor', render: (r) => contactName(db, r.b.contactId) },
                { key: 'booth', label: 'Booth', render: (r) => r.b.boothId ?? '—' },
                { key: 'badge', label: 'Badge', render: (r) => <Badge>{r.badge ? 'Done' : 'Pending'}</Badge> },
                { key: 'in', label: 'Status', render: (r) => r.checkins?.[day] ? <Badge>{`Checked in ${r.checkins[day]}`}</Badge> : <span className="muted small">Not checked in</span> },
                { key: 'act', label: '', render: (r) => r.checkins?.[day]
                  ? <button className="icon-btn" title="Undo" onClick={() => checkIn(r.b.id, r.id, day, true)}><Undo2 size={14} /></button>
                  : <button className="btn btn-sm btn-primary" onClick={() => { checkIn(r.b.id, r.id, day); notify(`${r.name} checked in`) }}><LogIn size={14} /> Check in</button> },
              ]} />
            </>}

            {tab === 'Feedback' && <>
              <Table rows={rows} onRowClick={(r) => setOpen({ id: r.id, sec: 'feedback' })} columns={[
                { key: 'o', label: 'Exhibitor', render: (r) => <span className="strong">{contactName(db, r.b.contactId)}</span> },
                { key: 'r', label: 'Rating', render: (r) => r.c.feedback ? <span className="rating">{'★'.repeat(r.c.feedback.rating)}<span className="off">{'★'.repeat(5 - r.c.feedback.rating)}</span></span> : <span className="muted small">Not submitted</span> },
                { key: 'n', label: 'NPS', align: 'center', render: (r) => r.c.feedback?.nps ?? '—' },
                { key: 'l', label: 'Leads', align: 'center', render: (r) => r.c.feedback?.leads ?? '—' },
                { key: 'b', label: 'Rebook?', render: (r) => r.c.feedback ? <Badge tone={r.c.feedback.rebook ? 'green' : 'red'}>{r.c.feedback.rebook ? 'Yes' : 'No'}</Badge> : '—' },
                { key: 'c', label: 'Comments', render: (r) => <span className="small">{r.c.feedback?.comments ?? ''}</span> },
              ]} />
            </>}
          </div>}
        </Tabs>
      </Card>

      <Modal open={!!openB} wide title={openB ? `${contactName(db, openB.contactId)} · ${openB.id} · Booth ${openB.boothId ?? '—'}` : ''} onClose={() => setOpen(null)}>
        {openB && <CoordPanel key={open.id + open.sec} booking={openB} mode="staff" initial={open.sec} />}
      </Modal>
    </>
  )
}
