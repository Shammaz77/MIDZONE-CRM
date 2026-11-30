import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Phone, Mail, MapPin, Download, Globe2, Star, Trash2, MessageCircle, StickyNote, History, UserPlus } from 'lucide-react'
import { useStore, bookingTotals, staffName, countryOf, exhibitionOf, currencyOf, toAED, quoteTotals, receiptNo, actingUser } from '../store'
import { CONTACT_TYPES, INSTITUTION_TYPES, DEPARTMENTS, COMM_TYPES, TODAY } from '../data'
import { PageHeader, Card, Badge, Table, Modal, SearchBox, Select, Field, KV, Tabs, Stat } from '../components/ui'
import { fmtDate, money, aed, sum, downloadCSV, waLink } from '../utils'

const blank = { name: '', type: 'University', instType: 'University', department: 'International Admissions', website: '', country: 'AE', city: '', person: '', title: '', email: '', phone: '', owner: 'U2', industry: 'Higher Education' }
const blankPerson = { name: '', title: '', department: 'International Admissions', email: '', phone: '', whatsapp: '' }

export default function Contacts() {
  const { db, addContact, notify } = useStore()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [inst, setInst] = useState('')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')
  const [dept, setDept] = useState('')
  const [owner, setOwner] = useState('')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank)
  const [selId, setSelId] = useState(null)
  const [params] = useSearchParams()
  useEffect(() => { const id = params.get('id'); if (id) setSelId(id) }, [params]) // opened from a link, e.g. a converted lead

  const cities = [...new Set(db.contacts.filter((c) => !country || c.country === country).map((c) => c.city))].sort()
  const rows = db.contacts.filter((c) =>
    (!q || `${c.name} ${c.id} ${c.city} ${(c.people ?? []).map((p) => `${p.name} ${p.email}`).join(' ')}`.toLowerCase().includes(q.toLowerCase())) &&
    (!type || c.type === type) && (!inst || c.instType === inst) && (!country || c.country === country) && (!city || c.city === city) &&
    (!dept || c.department === dept || (c.people ?? []).some((p) => p.department === dept)) && (!owner || c.owner === owner))
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const salesStaff = db.staff.filter((s) => ['Sales Executive', 'Management'].includes(s.role))
  const lifetime = (c) => sum(db.bookings.filter((b) => b.contactId === c.id && b.status !== 'Cancelled'), (b) => { const t = bookingTotals(db, b); return toAED(db, t.total, t.cur) })
  const participations = (c) => new Set(db.bookings.filter((b) => b.contactId === c.id && b.status !== 'Cancelled').map((b) => b.exhibitionId)).size + (c.history?.length ?? 0)

  const save = () => {
    if (!form.name || !form.email) return notify('Institution name and email are required')
    if (db.contacts.some((c) => c.email.toLowerCase() === form.email.toLowerCase())) return notify('A contact with this email already exists')
    const id = addContact(form)
    setAdding(false); setForm(blank); setSelId(id); notify(`${form.name} added (${id})`)
  }

  return (
    <>
      <PageHeader title="Institutions & Clients" subtitle="Universities, colleges and education institutions — with all their contacts, participation, bookings, payments and communication"
        actions={<>
          <button className="btn" onClick={() => downloadCSV('institutions.csv', rows.map((c) => ({ id: c.id, name: c.name, crmType: c.type, institutionType: c.instType, department: c.department, country: countryOf(db, c.country).name, city: c.city, primaryContact: c.person, email: c.email, phone: c.phone, contacts: c.people?.length ?? 1, participations: participations(c), lifetimeAED: Math.round(lifetime(c)), owner: staffName(db, c.owner) })))}><Download size={16} /> Export</button>
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> New Institution</button>
        </>} />

      <div className="type-strip">
        <button className={!type ? 'active' : ''} onClick={() => setType('')}><b>{db.contacts.length}</b><span>All</span></button>
        {CONTACT_TYPES.map((t) => (
          <button key={t} className={type === t ? 'active' : ''} onClick={() => setType(t)}>
            <b>{db.contacts.filter((c) => c.type === t).length}</b><span>{t === 'University' ? 'Universities' : t + 's'}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search institution, person, email, city…" />
        <Select value={inst} onChange={setInst} options={INSTITUTION_TYPES} all="All institution types" />
        <select className="select" value={country} onChange={(e) => { setCountry(e.target.value); setCity('') }}><option value="">All countries</option>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select>
        <Select value={city} onChange={setCity} options={cities} all="All cities" />
        <Select value={dept} onChange={setDept} options={DEPARTMENTS} all="All departments" />
        <select className="select" value={owner} onChange={(e) => setOwner(e.target.value)}><option value="">All owners</option>{salesStaff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>

      <Card pad={false}>
        <Table onRowClick={(c) => setSelId(c.id)} rows={rows} columns={[
          { key: 'name', label: 'Institution', render: (c) => <div><div className="strong">{c.name}</div><div className="muted small">{c.id} · {c.instType}</div></div> },
          { key: 'type', label: 'CRM type', render: (c) => <Badge>{c.type}</Badge> },
          { key: 'person', label: 'Primary contact', render: (c) => <div><div>{c.person}</div><div className="muted small">{c.email}</div></div> },
          { key: 'people', label: 'Contacts', align: 'center', render: (c) => c.people?.length ?? 1 },
          { key: 'country', label: 'Location', render: (c) => `${c.city}, ${countryOf(db, c.country).name}` },
          { key: 'dept', label: 'Department', render: (c) => <span className="small">{c.department || '—'}</span> },
          { key: 'part', label: 'Participations', align: 'center', render: (c) => participations(c) || <span className="muted">0</span> },
          { key: 'rev', label: 'Lifetime value', align: 'right', render: (c) => { const v = lifetime(c); return v ? aed(v) : <span className="muted">—</span> } },
          { key: 'owner', label: 'Owner', render: (c) => staffName(db, c.owner) },
        ]} />
      </Card>

      <Modal open={adding} wide title="New Institution / Client" onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}>
        <div className="form-grid">
          <Field label="Institution / organisation name *" full><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Institution type"><select value={form.instType} onChange={set('instType')}>{INSTITUTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="CRM type"><select value={form.type} onChange={set('type')}>{CONTACT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Country"><select value={form.country} onChange={set('country')}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
          <Field label="City"><input value={form.city} onChange={set('city')} /></Field>
          <Field label="Main department"><select value={form.department} onChange={set('department')}>{DEPARTMENTS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Website"><input value={form.website} onChange={set('website')} /></Field>
          <Field label="Sector"><input value={form.industry} onChange={set('industry')} placeholder="e.g. Higher Education" /></Field>
          <Field label="Account owner"><select value={form.owner} onChange={set('owner')}>{salesStaff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <h4 className="full" style={{ marginTop: 6 }}>Primary contact person</h4>
          <Field label="Full name"><input value={form.person} onChange={set('person')} /></Field>
          <Field label="Job title"><input value={form.title} onChange={set('title')} /></Field>
          <Field label="Email *"><input value={form.email} onChange={set('email')} /></Field>
          <Field label="Phone / WhatsApp"><input value={form.phone} onChange={set('phone')} /></Field>
        </div>
      </Modal>

      {selId && <InstitutionModal id={selId} onClose={() => setSelId(null)} />}
    </>
  )
}

function InstitutionModal({ id, onClose }) {
  const { db, updateContact, logComm, role, notify } = useStore()
  const sel = db.contacts.find((c) => c.id === id)
  const [person, setPerson] = useState(null)
  const [note, setNote] = useState({ type: 'Call', text: '', personId: '' })
  const [past, setPast] = useState(null)
  const [chan, setChan] = useState('')
  if (!sel) return null
  const people = sel.people ?? []
  const salesStaff = db.staff.filter((s) => ['Sales Executive', 'Management'].includes(s.role))
  const bks = db.bookings.filter((b) => b.contactId === sel.id)
  const pays = db.payments.filter((p) => bks.some((b) => b.id === p.bookingId))
  const totals = bks.filter((b) => b.status !== 'Cancelled').map((b) => ({ b, t: bookingTotals(db, b) }))
  const me = actingUser(role)

  const savePerson = () => {
    if (!person.name || !person.email) return notify('Name and email are required')
    const exists = people.some((p) => p.id === person.id)
    const list = exists ? people.map((p) => (p.id === person.id ? person : p)) : [...people, { ...person, id: `${sel.id}-P${people.length + 1}${Date.now() % 1000}`, primary: people.length === 0 }]
    updateContact(sel.id, { people: list }); setPerson(null); notify(exists ? 'Contact updated' : 'Contact added')
  }
  const makePrimary = (pid) => updateContact(sel.id, { people: people.map((p) => ({ ...p, primary: p.id === pid })) })
  const removePerson = (pid) => { if (people.length < 2) return notify('An institution needs at least one contact'); const list = people.filter((p) => p.id !== pid); if (!list.some((p) => p.primary)) list[0] = { ...list[0], primary: true }; updateContact(sel.id, { people: list }) }
  const addNote = () => {
    if (!note.text) return
    const p = people.find((x) => x.id === note.personId)
    logComm(sel.id, { type: note.type, text: note.text, by: me, with: p?.name })
    setNote({ ...note, text: '' })
  }

  // complete communication history: notes, opportunity notes, emails, WhatsApp
  const comms = [
    ...sel.notes.map((n) => ({ kind: n.type === 'WhatsApp' ? 'wa' : n.type === 'Email' ? 'email' : 'note', date: n.date, title: `${n.type}${n.with ? ` with ${n.with}` : ''}`, text: n.text, by: staffName(db, n.by) })),
    ...db.opportunities.filter((o) => o.contactId === sel.id).flatMap((o) => o.notes.map((n) => ({ kind: n.type === 'WhatsApp' ? 'wa' : 'note', date: n.date, title: `${n.type} · ${o.id}`, text: n.text, by: staffName(db, n.by) }))),
    ...db.emails.filter((m) => m.contactId === sel.id).map((m) => ({ kind: 'email', date: m.date, title: `${m.folder === 'Inbox' ? 'Email received' : m.auto ? 'Automated email sent' : 'Email sent'}`, text: m.subject, link: `/inbox?m=${m.id}`, by: m.folder === 'Inbox' ? m.from : m.from })),
    ...db.whatsapp.filter((w) => w.contactId === sel.id).map((w) => ({ kind: 'wa', date: w.date, title: w.dir === 'in' ? 'WhatsApp received' : `WhatsApp sent${w.auto ? ' (auto)' : ''}`, text: w.text, by: w.dir === 'in' ? sel.person : staffName(db, w.by) })),
  ].filter((c) => !chan || c.kind === chan).sort((a, b) => b.date.localeCompare(a.date))
  const ChanIcon = ({ kind }) => <span className={`chan chan-${kind === 'wa' ? 'wa' : kind === 'email' ? 'email' : 'note'}`}>{kind === 'wa' ? <MessageCircle size={14} /> : kind === 'email' ? <Mail size={14} /> : <StickyNote size={14} />}</span>

  const participation = [
    ...bks.map((b) => { const t = bookingTotals(db, b); return { id: b.id, year: t.ex.start.slice(0, 4), event: t.ex.name, pkg: t.pkg.name + (b.boothId ? ` · ${b.boothId}` : ''), amount: money(t.total, t.cur), status: b.status, feedback: b.coord?.feedback, src: 'CRM' } }),
    ...(sel.history ?? []).map((h, i) => ({ id: `H${i}`, year: String(h.year), event: h.event, pkg: h.package, amount: h.amount, status: 'Participated', notes: h.notes, src: 'Historical' })),
  ].sort((a, b) => b.year.localeCompare(a.year))

  return (
    <Modal open wide title={`${sel.name} · ${sel.id}`} onClose={onClose}>
      <Tabs tabs={['Overview', 'Contacts', 'Participation', 'Bookings & payments', 'Communication', 'Opportunities & quotes']}>
        {(tab) => <div className="tab-body">
          {tab === 'Overview' && <div className="detail-grid">
            <div>
              <div className="contact-lines">
                <span><Phone size={14} /> {sel.phone}</span><span><Mail size={14} /> {sel.email}</span>
                <span><MapPin size={14} /> {sel.city}, {countryOf(db, sel.country).name}</span>{sel.website && <span><Globe2 size={14} /> {sel.website}</span>}
              </div>
              <div className="form-grid">
                <Field label="Institution type"><select value={sel.instType} onChange={(e) => updateContact(sel.id, { instType: e.target.value })}>{INSTITUTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
                <Field label="CRM type"><select value={sel.type} onChange={(e) => updateContact(sel.id, { type: e.target.value })}>{CONTACT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Country"><select value={sel.country} onChange={(e) => updateContact(sel.id, { country: e.target.value })}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
                <Field label="City"><input value={sel.city} onChange={(e) => updateContact(sel.id, { city: e.target.value })} /></Field>
                <Field label="Main department"><select value={sel.department} onChange={(e) => updateContact(sel.id, { department: e.target.value })}>{DEPARTMENTS.map((t) => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Account owner"><select value={sel.owner} onChange={(e) => updateContact(sel.id, { owner: e.target.value })}>{salesStaff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
                <Field label="Website"><input value={sel.website ?? ''} onChange={(e) => updateContact(sel.id, { website: e.target.value })} /></Field>
                <Field label="Tags (comma separated)"><input value={sel.tags.join(', ')} onChange={(e) => updateContact(sel.id, { tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></Field>
              </div>
            </div>
            <div>
              <div className="stats-grid two">
                <Stat label="Participations" value={participation.filter((p) => p.status !== 'Cancelled').length} />
                <Stat label="Lifetime value" value={aed(sum(totals, ({ t }) => toAED(db, t.total, t.cur)))} tone="teal" />
                <Stat label="Paid" value={aed(sum(totals, ({ t }) => toAED(db, t.paid, t.cur)))} tone="lime" />
                <Stat label="Outstanding" value={aed(sum(totals, ({ t }) => toAED(db, t.balance, t.cur)))} tone="red" />
              </div>
              <KV items={[['Contacts', people.length], ['Customer since', fmtDate(sel.created)], ['Last activity', comms[0] ? `${comms[0].title} · ${fmtDate(comms[0].date)}` : '—'],
                ['Portal access', bks.length || db.quotations.some((x) => x.contactId === sel.id && x.status !== 'Draft') ? 'Enabled' : 'Not yet']]} />
            </div>
          </div>}

          {tab === 'Contacts' && <>
            <div className="flex-between" style={{ marginBottom: 12 }}><p className="muted small" style={{ margin: 0 }}>Everyone you deal with at {sel.name}. The primary contact receives quotations, invoices and automated emails.</p>
              <button className="btn btn-primary" onClick={() => setPerson({ ...blankPerson })}><UserPlus size={16} /> Add contact</button></div>
            <div className="people-grid">{people.map((p) => (
              <div key={p.id} className={`person-card ${p.primary ? 'primary' : ''}`}>
                <div className="flex-between"><span className="strong">{p.name}</span>{p.primary && <Badge>Primary</Badge>}</div>
                <div>{p.title}</div><div className="muted">{p.department}</div>
                <div className="muted"><Mail size={12} /> {p.email}</div><div className="muted"><Phone size={12} /> {p.phone}</div>
                <div className="person-actions">
                  <Link className="btn btn-sm" to={`/inbox?compose=${sel.id}&to=${encodeURIComponent(p.email)}`}><Mail size={13} /> Email</Link>
                  <Link className="btn btn-sm" to={`/inbox?channel=whatsapp&c=${sel.id}`}><MessageCircle size={13} /> WhatsApp</Link>
                  <button className="btn btn-sm" onClick={() => setPerson(p)}>Edit</button>
                  {!p.primary && <button className="btn btn-sm" onClick={() => makePrimary(p.id)}><Star size={13} /> Primary</button>}
                  {!p.primary && <button className="icon-btn" onClick={() => removePerson(p.id)}><Trash2 size={14} /></button>}
                </div>
              </div>
            ))}</div>
          </>}

          {tab === 'Participation' && <>
            <div className="flex-between" style={{ marginBottom: 12 }}><p className="muted small" style={{ margin: 0 }}>Every exhibition {sel.name} has taken part in — bookings in the CRM plus earlier records.</p>
              <button className="btn" onClick={() => setPast({ year: new Date(TODAY).getFullYear() - 1, event: '', package: '', amount: '', notes: '' })}><History size={16} /> Add past record</button></div>
            <Table rows={participation} empty="No participation yet" columns={[
              { key: 'year', label: 'Year' }, { key: 'event', label: 'Exhibition', render: (p) => <span className="strong">{p.event}</span> },
              { key: 'pkg', label: 'Package' }, { key: 'amount', label: 'Value', align: 'right' },
              { key: 'status', label: 'Status', render: (p) => <Badge>{p.status}</Badge> },
              { key: 'fb', label: 'Feedback', render: (p) => p.feedback ? <span className="rating">{'★'.repeat(p.feedback.rating)}<span className="off">{'★'.repeat(5 - p.feedback.rating)}</span></span> : <span className="muted small">{p.notes || '—'}</span> },
              { key: 'src', label: 'Source', render: (p) => <span className="muted small">{p.src}</span> },
            ]} />
          </>}

          {tab === 'Bookings & payments' && <>
            <h4>Bookings</h4>
            <Table rows={bks} empty="No bookings" columns={[
              { key: 'id', label: 'Booking', render: (b) => <Link className="link" to="/bookings">{b.id}</Link> },
              { key: 'ex', label: 'Exhibition', render: (b) => exhibitionOf(db, b.exhibitionId).name },
              { key: 'booth', label: 'Booth', render: (b) => b.boothId ?? 'Sponsor' },
              { key: 'status', label: 'Status', render: (b) => <Badge>{b.status}</Badge> },
              { key: 'pay', label: 'Payment', render: (b) => <Badge>{bookingTotals(db, b).payStatus}</Badge> },
              { key: 'total', label: 'Total', align: 'right', render: (b) => { const t = bookingTotals(db, b); return money(t.total, t.cur) } },
              { key: 'bal', label: 'Balance', align: 'right', render: (b) => { const t = bookingTotals(db, b); return <b className={t.overdue ? 'text-red' : ''}>{money(t.balance, t.cur)}</b> } },
            ]} />
            <h4 style={{ marginTop: 18 }}>Payment history</h4>
            <Table rows={pays} empty="No payments yet" columns={[
              { key: 'id', label: 'Receipt', render: (p) => receiptNo(p) }, { key: 'date', label: 'Date', render: (p) => fmtDate(p.date) },
              { key: 'bk', label: 'Booking', render: (p) => p.bookingId }, { key: 'method', label: 'Method' }, { key: 'ref', label: 'Reference' },
              { key: 'amount', label: 'Amount', align: 'right', render: (p) => <b className="text-green">{money(p.amount, currencyOf(db, db.bookings.find((b) => b.id === p.bookingId).exhibitionId))}</b> },
            ]} />
          </>}

          {tab === 'Communication' && <>
            <div className="note-input">
              <select value={note.type} onChange={(e) => setNote({ ...note, type: e.target.value })}>{COMM_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
              <select value={note.personId} onChange={(e) => setNote({ ...note, personId: e.target.value })}><option value="">Any contact</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <input placeholder="Log a call, meeting, visit or note…" value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addNote()} />
              <button className="btn btn-primary" onClick={addNote}>Log</button>
            </div>
            <div className="row-flex" style={{ marginBottom: 10 }}>
              <div className="seg">{[['', 'All'], ['email', 'Email'], ['wa', 'WhatsApp'], ['note', 'Calls & notes']].map(([k, l]) => <button key={k} className={chan === k ? 'active' : ''} onClick={() => setChan(k)}>{l}</button>)}</div>
              <span className="muted small">{comms.length} records</span>
              <span className="grow" />
              <Link className="btn btn-sm" to={`/inbox?compose=${sel.id}`}><Mail size={13} /> New email</Link>
              <Link className="btn btn-sm" to={`/inbox?channel=whatsapp&c=${sel.id}`}><MessageCircle size={13} /> WhatsApp</Link>
            </div>
            <ul className="timeline">
              {comms.length === 0 && <li className="muted">No communication yet.</li>}
              {comms.map((n, i) => <li key={i}><ChanIcon kind={n.kind} /><div className="grow"><div className="small strong">{n.title}</div><div>{n.link ? <Link className="link" to={n.link}>{n.text}</Link> : n.text}</div><div className="muted small">{n.by} · {fmtDate(n.date)} {n.date.slice(11)}</div></div></li>)}
            </ul>
          </>}

          {tab === 'Opportunities & quotes' && <>
            <Table rows={db.opportunities.filter((o) => o.contactId === sel.id)} empty="No opportunities" columns={[
              { key: 'id', label: 'ID' }, { key: 'ex', label: 'Exhibition', render: (o) => exhibitionOf(db, o.exhibitionId).name },
              { key: 'stage', label: 'Stage', render: (o) => <Badge>{o.stage}</Badge> },
              { key: 'value', label: 'Value', align: 'right', render: (o) => money(o.value, currencyOf(db, o.exhibitionId)) },
            ]} />
            <h4 style={{ marginTop: 18 }}>Quotations</h4>
            <Table rows={db.quotations.filter((x) => x.contactId === sel.id)} empty="No quotations" columns={[
              { key: 'id', label: 'Quotation', render: (x) => <Link className="link" to={`/quotations?q=${x.id}`}>{x.id}</Link> },
              { key: 'ex', label: 'Exhibition', render: (x) => exhibitionOf(db, x.exhibitionId).name },
              { key: 'status', label: 'Status', render: (x) => <Badge>{x.status}</Badge> },
              { key: 'total', label: 'Total', align: 'right', render: (x) => { const t = quoteTotals(db, x); return money(t.total, t.cur) } },
            ]} />
          </>}
        </div>}
      </Tabs>

      <Modal open={!!person} title={person?.id ? 'Edit contact person' : 'Add contact person'} onClose={() => setPerson(null)}
        footer={<><button className="btn" onClick={() => setPerson(null)}>Cancel</button><button className="btn btn-primary" onClick={savePerson}>Save</button></>}>
        {person && <div className="form-grid">
          <Field label="Full name *"><input value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} /></Field>
          <Field label="Job title"><input value={person.title} onChange={(e) => setPerson({ ...person, title: e.target.value })} /></Field>
          <Field label="Department"><select value={person.department} onChange={(e) => setPerson({ ...person, department: e.target.value })}>{DEPARTMENTS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Email *"><input value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} /></Field>
          <Field label="Phone"><input value={person.phone} onChange={(e) => setPerson({ ...person, phone: e.target.value })} /></Field>
          <Field label="WhatsApp"><input value={person.whatsapp} onChange={(e) => setPerson({ ...person, whatsapp: e.target.value })} />{person.whatsapp && <a className="link" href={waLink(person.whatsapp)} target="_blank" rel="noreferrer">Open in WhatsApp</a>}</Field>
        </div>}
      </Modal>

      <Modal open={!!past} title="Add past participation" onClose={() => setPast(null)}
        footer={<><button className="btn" onClick={() => setPast(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { if (!past.event) return notify('Exhibition name required'); updateContact(sel.id, { history: [...(sel.history ?? []), { ...past, year: Number(past.year) }] }); setPast(null); notify('Participation record added') }}>Save</button></>}>
        {past && <div className="form-grid">
          <Field label="Year"><input type="number" value={past.year} onChange={(e) => setPast({ ...past, year: e.target.value })} /></Field>
          <Field label="Exhibition"><input value={past.event} onChange={(e) => setPast({ ...past, event: e.target.value })} /></Field>
          <Field label="Package"><input value={past.package} onChange={(e) => setPast({ ...past, package: e.target.value })} /></Field>
          <Field label="Amount"><input value={past.amount} onChange={(e) => setPast({ ...past, amount: e.target.value })} placeholder="AED 15,000" /></Field>
          <Field label="Notes" full><input value={past.notes} onChange={(e) => setPast({ ...past, notes: e.target.value })} /></Field>
        </div>}
      </Modal>
    </Modal>
  )
}
