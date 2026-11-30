import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, UserPlus, GraduationCap, Briefcase, Stethoscope, BookOpen, Landmark, Languages, School, Award, Building2, Users, ArrowRightCircle, CheckCircle2, Mail, Phone, Globe, Download, CalendarClock, Trash2 } from 'lucide-react'
import { useStore, staffName, exhibitionOf, countryOf, exCurrency, actingUser } from '../store'
import { INSTITUTION_TYPES, SOURCES, LEAD_STATUSES, CONTACT_TYPES, COMM_TYPES, TODAY } from '../data'
import { PageHeader, Card, Badge, Table, SearchBox, Field, Modal, Stat } from '../components/ui'
import { fmtDate, addDays, money, downloadCSV } from '../utils'

export const INST_ICON = {
  University: GraduationCap, 'Business School': Briefcase, 'Medical School': Stethoscope, College: BookOpen, Institute: Landmark,
  'Language School': Languages, School, 'Scholarship Body': Award, Company: Building2, Association: Users,
}
const STATUS_TONE = { New: 'blue', Contacted: 'amber', Qualified: 'green', Unqualified: 'gray', Converted: 'green' }

// tile picker for the institution type: University, Business School, Medical School…
export function InstitutionTypePicker({ value, onChange }) {
  return (
    <div className="inst-picker">
      {INSTITUTION_TYPES.map((t) => {
        const I = INST_ICON[t] ?? Building2
        return <button type="button" key={t} className={value === t ? 'on' : ''} onClick={() => onChange(t)}><span><I size={18} /></span>{t}</button>
      })}
    </div>
  )
}

const blankLead = (owner) => ({ name: '', instType: 'University', country: 'AE', city: '', website: '', person: '', title: '', email: '', phone: '', source: 'Website', exhibitionId: '', owner, followUp: addDays(TODAY, 2) })

export default function Leads() {
  const { db, addLead, role, notify } = useStore()
  const me = actingUser(role)
  const [status, setStatus] = useState('')
  const [inst, setInst] = useState('')
  const [owner, setOwner] = useState('')
  const [q, setQ] = useState('')
  const [form, setForm] = useState(null)
  const [selId, setSelId] = useState(null)
  const leads = db.leads ?? []
  const sales = db.staff.filter((s) => s.active && ['Sales Executive', 'Management'].includes(s.role))

  const rows = leads
    .filter((l) => !status || l.status === status)
    .filter((l) => !inst || l.instType === inst)
    .filter((l) => !owner || l.owner === owner)
    .filter((l) => !q || `${l.id} ${l.name} ${l.person} ${l.email} ${l.city}`.toLowerCase().includes(q.toLowerCase()))
  const open = leads.filter((l) => !['Converted', 'Unqualified'].includes(l.status))
  const conversion = leads.length ? Math.round(leads.filter((l) => l.status === 'Converted').length / leads.length * 100) : 0

  const save = () => {
    if (!form.name.trim()) return notify('Enter the institution name')
    if (!form.person.trim()) return notify('Enter the contact person')
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) return notify('Enter a valid email')
    if (!form.email && !form.phone) return notify('Add an email or phone number')
    const id = addLead({ ...form, name: form.name.trim(), exhibitionId: form.exhibitionId || null })
    setForm(null); notify(`Lead ${id} created`)
  }

  return (
    <>
      <PageHeader title="Leads" subtitle="New enquiries from universities, business schools and other institutions. Qualify them, then convert to a client."
        actions={<>
          <button className="btn" onClick={() => downloadCSV('leads.csv', rows.map((l) => ({ id: l.id, institution: l.name, type: l.instType, contact: l.person, title: l.title, email: l.email, phone: l.phone, country: countryOf(db, l.country).name, city: l.city, source: l.source, interest: l.exhibitionId ? exhibitionOf(db, l.exhibitionId)?.name : '', owner: staffName(db, l.owner), status: l.status, created: l.created })))}><Download size={16} /> Export</button>
          <button className="btn btn-primary" onClick={() => setForm(blankLead(sales.some((s) => s.id === me) ? me : sales[0]?.id))}><Plus size={16} /> New Lead</button>
        </>} />

      <div className="stats-grid">
        <Stat label="Open leads" value={open.length} sub={`${leads.filter((l) => l.status === 'New').length} new`} icon={UserPlus} tone="green" />
        <Stat label="Qualified" value={leads.filter((l) => l.status === 'Qualified').length} sub="ready to convert" icon={CheckCircle2} tone="teal" />
        <Stat label="Follow-ups due" value={open.filter((l) => l.followUp && l.followUp !== '—' && l.followUp <= TODAY).length} sub="today or overdue" icon={CalendarClock} tone="lime" />
        <Stat label="Conversion rate" value={`${conversion}%`} sub={`${leads.filter((l) => l.status === 'Converted').length} converted to clients`} icon={ArrowRightCircle} tone="dark" />
      </div>

      <div className="status-strip" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
        {['', ...LEAD_STATUSES].map((s) => (
          <button key={s} className={`status-tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
            <b>{leads.filter((l) => !s || l.status === s).length}</b><span>{s || 'All'}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search institution, contact, email…" />
        <select className="select" value={inst} onChange={(e) => setInst(e.target.value)}><option value="">All institution types</option>{INSTITUTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <select className="select" value={owner} onChange={(e) => setOwner(e.target.value)}><option value="">All owners</option>{sales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>

      <Card pad={false}>
        <Table rows={rows} onRowClick={(l) => setSelId(l.id)} empty="No leads found" columns={[
          { key: 'name', label: 'Lead', render: (l) => { const I = INST_ICON[l.instType] ?? Building2; return <div className="row-flex" style={{ gap: 10 }}><span className="icon-tile"><I size={16} /></span><div><div className="strong">{l.name}</div><div className="muted small">{l.id} · {l.instType}</div></div></div> } },
          { key: 'person', label: 'Contact', render: (l) => <div><div>{l.person}</div><div className="muted small">{l.title || l.email}</div></div> },
          { key: 'loc', label: 'Location', render: (l) => <span className="small">{l.city ? `${l.city}, ` : ''}{countryOf(db, l.country).name}</span> },
          { key: 'source', label: 'Source', render: (l) => <span className="small">{l.source}</span> },
          { key: 'ex', label: 'Interested in', render: (l) => <span className="small">{l.exhibitionId ? exhibitionOf(db, l.exhibitionId)?.name : <span className="muted">—</span>}</span> },
          { key: 'owner', label: 'Owner', render: (l) => <span className="small">{staffName(db, l.owner)}</span> },
          { key: 'fu', label: 'Follow-up', render: (l) => l.status === 'Converted' ? <span className="muted small">—</span> : <span className={`small ${l.followUp !== '—' && l.followUp <= TODAY ? 'text-red' : ''}`}>{fmtDate(l.followUp)}</span> },
          { key: 'status', label: 'Status', render: (l) => <Badge tone={STATUS_TONE[l.status]}>{l.status}</Badge> },
        ]} />
      </Card>

      <Modal open={!!form} wide title="New lead" onClose={() => setForm(null)}
        footer={<><button className="btn" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Create lead</button></>}>
        {form && <LeadFields form={form} setForm={setForm} sales={sales} />}
      </Modal>

      {selId && <LeadModal id={selId} sales={sales} onClose={() => setSelId(null)} />}
    </>
  )
}

function LeadFields({ form, setForm, sales }) {
  const { db } = useStore()
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <div className="form-grid">
      <div className="field full"><span>Institution type</span><InstitutionTypePicker value={form.instType} onChange={(t) => setForm({ ...form, instType: t })} /></div>
      <Field label={`${form.instType} name *`} full><input autoFocus value={form.name} onChange={set('name')} placeholder={form.instType === 'Business School' ? 'e.g. Westbrook Business School' : form.instType === 'University' ? 'e.g. Lakeshore University' : ''} /></Field>
      <Field label="Country"><select value={form.country} onChange={set('country')}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
      <Field label="City"><input value={form.city} onChange={set('city')} /></Field>
      <Field label="Website"><input value={form.website} onChange={set('website')} placeholder="example.edu" /></Field>
      <Field label="Lead source"><select value={form.source} onChange={set('source')}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></Field>
      <h4 className="full" style={{ marginTop: 6 }}>Contact person</h4>
      <Field label="Full name *"><input value={form.person} onChange={set('person')} /></Field>
      <Field label="Job title"><input value={form.title} onChange={set('title')} placeholder="e.g. Admissions Manager" /></Field>
      <Field label="Email"><input type="email" value={form.email} onChange={set('email')} /></Field>
      <Field label="Phone / WhatsApp"><input value={form.phone} onChange={set('phone')} /></Field>
      <h4 className="full" style={{ marginTop: 6 }}>Interest & follow-up</h4>
      <Field label="Interested in exhibition"><select value={form.exhibitionId ?? ''} onChange={set('exhibitionId')}><option value="">Not decided</option>{db.exhibitions.filter((e) => e.status !== 'Completed').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
      <Field label="Lead owner"><select value={form.owner} onChange={set('owner')}>{sales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
      <Field label="Next follow-up"><input type="date" value={form.followUp === '—' ? '' : form.followUp} onChange={set('followUp')} /></Field>
    </div>
  )
}

function LeadModal({ id, sales, onClose }) {
  const { db, leadsOps, convertLead, role, notify } = useStore()
  const lead = (db.leads ?? []).find((l) => l.id === id)
  const [note, setNote] = useState({ type: 'Call', text: '' })
  const [conv, setConv] = useState(null)
  if (!lead) return null
  const done = lead.status === 'Converted'
  const edit = (patch) => leadsOps.edit(id, patch)
  const setForm = (next) => edit(next)
  const I = INST_ICON[lead.instType] ?? Building2
  const addNote = () => {
    if (!note.text.trim()) return
    edit({ notes: [{ date: TODAY, by: actingUser(role), ...note, text: note.text.trim() }, ...lead.notes], status: lead.status === 'New' ? 'Contacted' : lead.status })
    setNote({ ...note, text: '' }); notify('Activity logged')
  }
  const startConvert = () => {
    const ex = lead.exhibitionId ? exhibitionOf(db, lead.exhibitionId) : null
    setConv({ crmType: 'Client', createOpp: !!ex, exhibitionId: ex?.id ?? '', packageId: ex?.packages[0]?.id ?? '' })
  }
  const doConvert = () => {
    const r = convertLead(id, { crmType: conv.crmType, exhibitionId: conv.createOpp ? conv.exhibitionId || null : null, packageId: conv.packageId })
    setConv(null)
    notify(r.existing ? `Linked to existing client ${r.contactId}${r.oppId ? ` · opportunity ${r.oppId}` : ''}` : `Converted to client ${r.contactId}${r.oppId ? ` · opportunity ${r.oppId} added to pipeline` : ''}`)
  }
  const remove = () => { leadsOps.remove(id); notify(`Lead ${id} deleted`); onClose() }
  const convEx = conv?.exhibitionId ? exhibitionOf(db, conv.exhibitionId) : null

  return (
    <Modal open wide title={`${lead.id} · ${lead.name}`} onClose={onClose}
      footer={<>
        {!done && <button className="btn" style={{ marginRight: 'auto' }} onClick={remove}><Trash2 size={15} /> Delete</button>}
        <button className="btn" onClick={onClose}>Close</button>
        {!done && <button className="btn btn-primary" onClick={startConvert}><ArrowRightCircle size={16} /> Convert to client</button>}
      </>}>
      <div className="lead-head">
        <span className="lead-icon"><I size={22} /></span>
        <div className="grow"><div className="strong">{lead.name}</div><div className="muted small">{lead.instType} · {lead.city ? `${lead.city}, ` : ''}{countryOf(db, lead.country).name} · created {fmtDate(lead.created)}</div>
          <div className="row-flex small" style={{ gap: 12, marginTop: 4, flexWrap: 'wrap' }}>
            {lead.email && <a href={`mailto:${lead.email}`}><Mail size={13} /> {lead.email}</a>}
            {lead.phone && <a href={`tel:${lead.phone}`}><Phone size={13} /> {lead.phone}</a>}
            {lead.website && <a href={`https://${lead.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer"><Globe size={13} /> {lead.website}</a>}
          </div>
        </div>
        {done ? <Badge tone="green">Converted</Badge>
          : <select className="select" value={lead.status} onChange={(e) => { edit({ status: e.target.value }); notify(`Status: ${e.target.value}`) }}>{LEAD_STATUSES.filter((s) => s !== 'Converted').map((s) => <option key={s}>{s}</option>)}</select>}
      </div>

      {done && <div className="note-box" style={{ marginBottom: 14 }}>
        <CheckCircle2 size={14} className="text-green" /> Converted on {fmtDate(lead.converted.date)} to client <b>{lead.converted.contactId}</b>{lead.converted.oppId && <> with pipeline opportunity <b>{lead.converted.oppId}</b></>}.
        <div className="row-flex" style={{ marginTop: 8, gap: 6 }}><Link className="btn btn-sm" to={`/contacts?id=${lead.converted.contactId}`}>Open client</Link>{lead.converted.oppId && <Link className="btn btn-sm" to="/sales">Open pipeline</Link>}</div>
      </div>}

      {conv && <div className="convert-box">
        <h4><ArrowRightCircle size={15} /> Convert {lead.name} to a client</h4>
        <div className="form-grid">
          <Field label="CRM type"><select value={conv.crmType} onChange={(e) => setConv({ ...conv, crmType: e.target.value })}>{CONTACT_TYPES.filter((t) => t !== 'Prospect').map((t) => <option key={t}>{t}</option>)}</select></Field>
          <label className="toggle" style={{ alignSelf: 'end' }}><input type="checkbox" checked={conv.createOpp} onChange={(e) => setConv({ ...conv, createOpp: e.target.checked })} /> Also create a sales opportunity</label>
          {conv.createOpp && <>
            <Field label="Exhibition"><select value={conv.exhibitionId} onChange={(e) => { const x = exhibitionOf(db, e.target.value); setConv({ ...conv, exhibitionId: e.target.value, packageId: x?.packages[0]?.id ?? '' }) }}><option value="">Choose…</option>{db.exhibitions.filter((e) => e.status !== 'Completed').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
            <Field label="Package">{convEx ? <select value={conv.packageId} onChange={(e) => setConv({ ...conv, packageId: e.target.value })}>{convEx.packages.map((p) => <option key={p.id} value={p.id}>{p.name} – {money(p.price, exCurrency(db, convEx))}</option>)}</select> : <input disabled placeholder="Choose an exhibition" />}</Field>
          </>}
        </div>
        <p className="muted small">Creates the {lead.instType.toLowerCase()} under Institutions & Clients with {lead.person} as primary contact. Notes from this lead are copied to the client. If a client with the same email exists, the lead is linked to it instead.</p>
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={() => setConv(null)}>Cancel</button><button className="btn btn-primary" disabled={conv.createOpp && !conv.exhibitionId} onClick={doConvert}><CheckCircle2 size={16} /> Convert</button></div>
      </div>}

      <div className="detail-grid">
        <div>
          {done ? <dl className="kv">{[['Contact', `${lead.person}${lead.title ? ` · ${lead.title}` : ''}`], ['Source', lead.source], ['Interested in', lead.exhibitionId ? exhibitionOf(db, lead.exhibitionId)?.name : '—'], ['Owner', staffName(db, lead.owner)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            : <LeadFields form={lead} setForm={setForm} sales={sales} />}
        </div>
        <div>
          <h4>Activity</h4>
          {!done && <div className="note-input">
            <select value={note.type} onChange={(e) => setNote({ ...note, type: e.target.value })}>{COMM_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            <input placeholder="Log a call, email or note…" value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addNote()} />
            <button className="btn btn-primary" onClick={addNote}>Add</button>
          </div>}
          {lead.notes.length === 0 && <p className="muted small">No activity yet.</p>}
          <ul className="list compact">{lead.notes.map((n, i) => (
            <li key={i}><div className="grow"><div className="small"><Badge tone="gray">{n.type}</Badge> {n.text}</div><div className="muted small">{fmtDate(n.date)} · {staffName(db, n.by)}</div></div></li>
          ))}</ul>
        </div>
      </div>
    </Modal>
  )
}
