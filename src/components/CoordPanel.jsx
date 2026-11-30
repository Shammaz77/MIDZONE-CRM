import { useState } from 'react'
import { Upload, Plus, Trash2, CheckCircle2, Circle, FileText, Download, LogIn, Undo2, Star, FileDown } from 'lucide-react'
import { useStore, coordOf, coordChecklist, exhibitionOf, contactOf, ROLE_USER } from '../store'
import { FURNITURE_ITEMS, ARTWORK_STATUSES, VISA_STATUSES, TODAY } from '../data'
import { Field, Badge, Table, Modal, FileButton, printDoc } from './ui'
import { VisaLetter } from './Docs'
import { fmtDate, readFile, addDays } from '../utils'

export const eventDays = (ex) => {
  const out = []
  for (let d = ex.start; d <= ex.end; d = addDays(d, 1)) out.push(d)
  return out
}

const SECTIONS = [
  ['profile', 'Logo & profile'], ['reps', 'Representatives'], ['branding', 'Booth design & branding'], ['requirements', 'Furniture & electrical'],
  ['visa', 'Visa invitation letters'], ['manuals', 'Manuals & instructions'], ['checkin', 'Attendance & check-in'], ['feedback', 'Post-event feedback'],
]

// Exhibitor coordination after a booking is confirmed. mode: 'staff' (CRM) or 'portal' (the exhibitor themselves)
export default function CoordPanel({ booking, mode = 'staff', initial = 'profile' }) {
  const { db, updateCoord, checkIn, role, notify } = useStore()
  const [sec, setSec] = useState(initial)
  const [rep, setRep] = useState(null)
  const [visa, setVisa] = useState(null)
  const [letter, setLetter] = useState(null)
  const c = coordOf(booking)
  const ex = exhibitionOf(db, booking.exhibitionId)
  const ct = contactOf(db, booking.contactId)
  const checks = coordChecklist(db, booking)
  const staff = mode === 'staff'
  const set = (patch) => updateCoord(booking.id, patch)
  const setIn = (key, patch) => set({ [key]: { ...c[key], ...patch } })
  const days = eventDays(ex)
  const started = TODAY >= ex.start

  const upload = async (f, key, field, max, extra = {}) => {
    try { const file = await readFile(f, max); set((cur) => ({ [key]: { ...cur[key], [field]: file, ...extra } })); notify('Uploaded') } catch (e) { notify(e.message || 'Upload failed') }
  }
  const saveRep = () => {
    if (!rep.name) return notify('Name required')
    const list = rep.id ? c.reps.map((r) => (r.id === rep.id ? rep : r)) : [...c.reps, { ...rep, id: `R${Date.now() % 100000}`, checkins: {} }]
    set({ reps: list }); setRep(null); notify('Representative saved')
  }
  const saveVisa = () => {
    const r = c.reps.find((x) => x.id === visa.repId)
    if (!r || !visa.passport || !visa.nationality) return notify('Representative, nationality and passport are required')
    set({ visa: [...c.visa, { ...visa, id: `V${c.visa.length + 1}`, name: r.name, status: 'Requested', requestedAt: TODAY, issuedAt: null }] })
    setVisa(null); notify('Visa invitation letter requested')
  }
  const setVisaStatus = (id, status) => set({ visa: c.visa.map((v) => (v.id === id ? { ...v, status, issuedAt: status === 'Letter issued' ? TODAY : v.issuedAt } : v)) })

  return (
    <div className="grid-1-3">
      <div className="kit-steps">
        {SECTIONS.map(([k, l]) => { const ck = checks.find((x) => x.key === k); return (
          <button key={k} className={sec === k ? 'active' : ''} onClick={() => setSec(k)}>
            <span>{l}</span>{ck?.na ? <span className="muted small">n/a</span> : ck?.done ? <CheckCircle2 size={16} className="text-green" /> : <Circle size={16} className="muted" />}
          </button>) })}
        <div className="muted small" style={{ marginTop: 6 }}>{checks.filter((x) => x.done && !x.na).length} of {checks.filter((x) => !x.na).length} complete</div>
      </div>

      <div>
        {sec === 'profile' && <>
          <div className="row-flex" style={{ alignItems: 'flex-start', gap: 16, marginBottom: 14 }}>
            <div className="logo-box">{c.profile.logo ? <img src={c.profile.logo.url} alt="logo" /> : 'No logo yet'}</div>
            <div>
              <FileButton onFile={(f) => upload(f, 'profile', 'logo', 500)}><Upload size={16} /> Upload logo</FileButton>
              <p className="muted small">PNG/JPG, used on the floor plan, fair guide and website.</p>
              {c.profile.logo && <a className="link" href={c.profile.logo.url} download={c.profile.logo.name}>Download logo</a>}
            </div>
          </div>
          <div className="form-grid">
            <Field label="Profile for fair guide / website" full><textarea className="textarea" rows={4} value={c.profile.description} onChange={(e) => setIn('profile', { description: e.target.value })} /></Field>
            <Field label="Website"><input value={c.profile.website} onChange={(e) => setIn('profile', { website: e.target.value })} /></Field>
            <Field label="Programmes / services offered"><input value={c.profile.programmes} onChange={(e) => setIn('profile', { programmes: e.target.value })} /></Field>
          </div>
          <div className="row-flex" style={{ marginTop: 12 }}>
            {c.profile.submitted ? <span className="text-green small">✓ Submitted {fmtDate(c.profile.submitted)}</span> : <button className="btn btn-primary" onClick={() => { if (!c.profile.description) return notify('Add a short profile'); setIn('profile', { submitted: TODAY }); notify('Profile submitted') }}>Submit profile</button>}
          </div>
        </>}

        {sec === 'reps' && <>
          <div className="flex-between" style={{ marginBottom: 10 }}><p className="muted small" style={{ margin: 0 }}>Staff attending the booth — used for badges, visa letters and check-in.</p>
            <button className="btn btn-primary" onClick={() => setRep({ name: '', title: '', email: '', phone: '', nationality: '', passport: '', badge: true })}><Plus size={16} /> Add representative</button></div>
          <Table rows={c.reps} empty="No representatives yet" columns={[
            { key: 'name', label: 'Name', render: (r) => <div><div className="strong">{r.name}</div><div className="muted small">{r.title}</div></div> },
            { key: 'contact', label: 'Contact', render: (r) => <div className="small">{r.email}<div className="muted">{r.phone}</div></div> },
            { key: 'nat', label: 'Nationality', render: (r) => r.nationality || '—' },
            { key: 'badge', label: 'Badge', render: (r) => <Badge>{r.badge ? 'Done' : 'Pending'}</Badge> },
            { key: 'act', label: '', render: (r) => <div className="row-flex"><button className="btn btn-sm" onClick={() => setRep(r)}>Edit</button><button className="icon-btn" onClick={() => set({ reps: c.reps.filter((x) => x.id !== r.id) })}><Trash2 size={14} /></button></div> },
          ]} />
        </>}

        {sec === 'branding' && <>
          <div className="form-grid">
            <Field label="Fascia name (booth sign)"><input value={c.branding.fascia} onChange={(e) => setIn('branding', { fascia: e.target.value })} placeholder={ct.name.toUpperCase()} /></Field>
            <Field label="Brand colours"><input value={c.branding.colors} onChange={(e) => setIn('branding', { colors: e.target.value })} placeholder="e.g. Navy #1B2A4A" /></Field>
            <Field label="Booth design & branding requirements" full><textarea className="textarea" rows={3} value={c.branding.notes} onChange={(e) => setIn('branding', { notes: e.target.value })} placeholder="Graphics panels, custom stand, own contractor, hanging banner…" /></Field>
          </div>
          <div className="row-flex" style={{ marginTop: 12, flexWrap: 'wrap' }}>
            <FileButton accept="image/*,application/pdf" onFile={(f) => upload(f, 'branding', 'artwork', 1600, staff ? {} : { artworkStatus: 'Submitted' })}><Upload size={16} /> Upload artwork / stand design</FileButton>
            {c.branding.artwork && <a className="link" href={c.branding.artwork.url} download={c.branding.artwork.name}><Download size={13} /> {c.branding.artwork.name}</a>}
            <span className="grow" />
            <span className="small">Artwork status</span>
            {staff
              ? <select className="select" value={c.branding.artworkStatus} onChange={(e) => { setIn('branding', { artworkStatus: e.target.value }); notify(`Artwork: ${e.target.value}`) }}>{ARTWORK_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              : <>{<Badge>{c.branding.artworkStatus}</Badge>}{['Not started', 'Changes requested'].includes(c.branding.artworkStatus) && <button className="btn btn-primary btn-sm" onClick={() => { setIn('branding', { artworkStatus: 'Submitted' }); notify('Sent to the organiser for approval') }}>Submit for approval</button>}</>}
          </div>
          {c.branding.artwork?.type?.startsWith('image/') && <img src={c.branding.artwork.url} alt="artwork" className="floorplan-img" style={{ marginTop: 12, maxHeight: 260 }} />}
        </>}

        {sec === 'requirements' && <>
          <h4>Furniture</h4>
          {c.furniture.map((f, i) => (
            <div key={i} className="req-row">
              <select value={f.item} onChange={(e) => set({ furniture: c.furniture.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)) })}>{FURNITURE_ITEMS.map((x) => <option key={x}>{x}</option>)}</select>
              <input type="number" min="1" style={{ width: 70 }} value={f.qty} onChange={(e) => set({ furniture: c.furniture.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)) })} />
              <button className="icon-btn" onClick={() => set({ furniture: c.furniture.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
            </div>
          ))}
          <button className="btn btn-sm" onClick={() => set({ furniture: [...c.furniture, { item: FURNITURE_ITEMS[0], qty: 1 }] })}><Plus size={14} /> Add furniture item</button>
          <h4 style={{ marginTop: 16 }}>Electrical</h4>
          <div className="form-grid">
            <Field label="Power sockets"><input type="number" value={c.electrical.sockets} onChange={(e) => setIn('electrical', { sockets: Number(e.target.value) })} /></Field>
            <Field label="Power load (kW)"><input type="number" value={c.electrical.powerKw} onChange={(e) => setIn('electrical', { powerKw: Number(e.target.value) })} /></Field>
            <Field label="Lighting"><input value={c.electrical.lighting} onChange={(e) => setIn('electrical', { lighting: e.target.value })} /></Field>
            <Field label="Other (24h power, internet, water…)"><input value={c.electrical.notes} onChange={(e) => setIn('electrical', { notes: e.target.value })} /></Field>
          </div>
          <div style={{ marginTop: 12 }}>{c.requirementsSubmitted ? <span className="text-green small">✓ Submitted {fmtDate(c.requirementsSubmitted)}{staff ? ' — forwarded to the stand contractor' : ''}</span> : <button className="btn btn-primary" onClick={() => { set({ requirementsSubmitted: TODAY }); notify('Requirements submitted') }}>Submit requirements</button>}</div>
        </>}

        {sec === 'visa' && <>
          <div className="flex-between" style={{ marginBottom: 10 }}><p className="muted small" style={{ margin: 0 }}>Request an official invitation letter for representatives who need an entry visa for {ex.city}.</p>
            <button className="btn btn-primary" disabled={!c.reps.length} title={c.reps.length ? '' : 'Add representatives first'} onClick={() => { const r = c.reps[0]; setVisa({ repId: r.id, nationality: r.nationality, passport: r.passport, arrival: addDays(ex.start, -2) }) }}><Plus size={16} /> Request letter</button></div>
          <Table rows={c.visa} empty="No visa letter requests" columns={[
            { key: 'name', label: 'Representative', render: (v) => <span className="strong">{v.name}</span> },
            { key: 'nat', label: 'Nationality' }, { key: 'passport', label: 'Passport' },
            { key: 'arr', label: 'Arrival', render: (v) => fmtDate(v.arrival) },
            { key: 'req', label: 'Requested', render: (v) => fmtDate(v.requestedAt) },
            { key: 'st', label: 'Status', render: (v) => staff
              ? <select className="select" value={v.status} onChange={(e) => { setVisaStatus(v.id, e.target.value); notify(`Visa letter: ${e.target.value}`) }}>{VISA_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              : <Badge>{v.status}</Badge> },
            { key: 'act', label: '', render: (v) => (staff || v.status === 'Letter issued') && <button className="btn btn-sm" onClick={() => setLetter(v)}><FileText size={14} /> {v.status === 'Letter issued' ? 'Letter' : 'Draft'}</button> },
          ]} />
        </>}

        {sec === 'manuals' && <>
          {(ex.manuals ?? []).length === 0 && <p className="muted">No manuals published for this exhibition yet.</p>}
          <ul className="list">{(ex.manuals ?? []).map((m) => (
            <li key={m.id} style={{ alignItems: 'flex-start' }}>
              <div className="icon-tile"><FileText size={16} /></div>
              <div className="grow"><div className="strong">{m.title} <Badge tone="gray">{m.type}</Badge></div><div className="small muted" style={{ whiteSpace: 'pre-wrap' }}>{m.desc}</div>
                {m.file && <a className="link" href={m.file.url} download={m.file.name}><Download size={12} /> {m.file.name}</a>}</div>
              {c.manualsAck.includes(m.id)
                ? <span className="small text-green">✓ Read</span>
                : !staff ? <button className="btn btn-sm" onClick={() => set({ manualsAck: [...c.manualsAck, m.id] })}>Mark as read</button> : <span className="small muted">Not read</span>}
            </li>
          ))}</ul>
        </>}

        {sec === 'checkin' && <>
          <p className="muted small">{ex.name} runs {fmtDate(ex.start)} – {fmtDate(ex.end)}. {staff ? 'Check representatives in at the exhibitor desk.' : 'Your team is checked in at the exhibitor desk each morning.'}</p>
          <Table rows={c.reps} empty="Add representatives to enable check-in" columns={[
            { key: 'name', label: 'Representative', render: (r) => <span className="strong">{r.name}</span> },
            ...days.map((d, i) => ({ key: d, label: `Day ${i + 1} · ${fmtDate(d).slice(0, -5)}`, align: 'center', render: (r) => r.checkins?.[d]
              ? <span className="row-flex" style={{ justifyContent: 'center' }}><Badge>{`Checked in ${r.checkins[d]}`}</Badge>{staff && <button className="icon-btn" title="Undo" onClick={() => checkIn(booking.id, r.id, d, true)}><Undo2 size={13} /></button>}</span>
              : staff ? <button className="btn btn-sm" onClick={() => { checkIn(booking.id, r.id, d); notify(`${r.name} checked in`) }}><LogIn size={13} /> Check in</button> : <span className="muted small">—</span> })),
          ]} />
        </>}

        {sec === 'feedback' && <FeedbackForm c={c} set={set} started={started} staff={staff} notify={notify} />}
      </div>

      <Modal open={!!rep} title={rep?.id ? 'Edit representative' : 'Add representative'} onClose={() => setRep(null)}
        footer={<><button className="btn" onClick={() => setRep(null)}>Cancel</button><button className="btn btn-primary" onClick={saveRep}>Save</button></>}>
        {rep && <div className="form-grid">
          {[['name', 'Full name'], ['title', 'Job title'], ['email', 'Email'], ['phone', 'Mobile'], ['nationality', 'Nationality'], ['passport', 'Passport no. (for visa letters)']].map(([k, l]) => (
            <Field key={k} label={l}><input value={rep[k] ?? ''} onChange={(e) => setRep({ ...rep, [k]: e.target.value })} /></Field>
          ))}
          <label className="toggle full"><input type="checkbox" checked={rep.badge} onChange={(e) => setRep({ ...rep, badge: e.target.checked })} /> Print exhibitor badge</label>
        </div>}
      </Modal>

      <Modal open={!!visa} title="Request visa invitation letter" onClose={() => setVisa(null)}
        footer={<><button className="btn" onClick={() => setVisa(null)}>Cancel</button><button className="btn btn-primary" onClick={saveVisa}>Submit request</button></>}>
        {visa && <div className="form-grid">
          <Field label="Representative" full><select value={visa.repId} onChange={(e) => { const r = c.reps.find((x) => x.id === e.target.value); setVisa({ ...visa, repId: r.id, nationality: r.nationality, passport: r.passport }) }}>{c.reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
          <Field label="Nationality"><input value={visa.nationality} onChange={(e) => setVisa({ ...visa, nationality: e.target.value })} /></Field>
          <Field label="Passport number"><input value={visa.passport} onChange={(e) => setVisa({ ...visa, passport: e.target.value })} /></Field>
          <Field label="Expected arrival"><input type="date" value={visa.arrival} onChange={(e) => setVisa({ ...visa, arrival: e.target.value })} /></Field>
        </div>}
      </Modal>

      <Modal open={!!letter} wide title="Visa invitation letter" onClose={() => setLetter(null)}
        footer={<>{staff && letter?.status !== 'Letter issued' && <button className="btn" onClick={() => { setVisaStatus(letter.id, 'Letter issued'); setLetter({ ...letter, status: 'Letter issued', issuedAt: TODAY }); notify('Letter issued — visible in the exhibitor portal') }}><CheckCircle2 size={16} /> Issue letter</button>}
          <button className="btn btn-primary" onClick={printDoc}><FileDown size={16} /> Download PDF / Print</button></>}>
        {letter && <VisaLetter db={db} booking={booking} visa={c.visa.find((v) => v.id === letter.id) ?? letter} />}
      </Modal>
    </div>
  )
}

function FeedbackForm({ c, set, started, staff, notify }) {
  const [f, setF] = useState(c.feedback ?? { rating: 0, nps: 8, leads: '', comments: '', rebook: true })
  if (c.feedback && !staff) return (
    <div className="note-box">
      <div className="rating">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={18} fill={i <= c.feedback.rating ? 'currentColor' : 'none'} />)}</div>
      <p>Thank you for your feedback (submitted {fmtDate(c.feedback.at)}).</p><p className="small">“{c.feedback.comments}”</p>
    </div>
  )
  return <>
    {!started && !staff && <p className="muted small">Feedback opens once the exhibition starts.</p>}
    <div className="form-grid">
      <Field label="Overall rating"><div className="rating">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" className={i <= f.rating ? '' : 'off'} onClick={() => setF({ ...f, rating: i })}>★</button>)}</div></Field>
      <Field label="How likely to recommend us (0–10)"><input type="number" min="0" max="10" value={f.nps} onChange={(e) => setF({ ...f, nps: Number(e.target.value) })} /></Field>
      <Field label="Leads / student enquiries collected"><input type="number" value={f.leads} onChange={(e) => setF({ ...f, leads: e.target.value })} /></Field>
      <Field label="Would you exhibit again?"><select value={f.rebook ? 'yes' : 'no'} onChange={(e) => setF({ ...f, rebook: e.target.value === 'yes' })}><option value="yes">Yes</option><option value="no">No / not sure</option></select></Field>
      <Field label="Comments" full><textarea className="textarea" rows={3} value={f.comments} onChange={(e) => setF({ ...f, comments: e.target.value })} /></Field>
    </div>
    <button className="btn btn-primary" style={{ marginTop: 12 }} disabled={(!started && !staff) || !f.rating} onClick={() => { set({ feedback: { ...f, leads: Number(f.leads) || 0, at: TODAY } }); notify('Feedback saved — thank you') }}>{c.feedback ? 'Update feedback' : 'Submit feedback'}</button>
  </>
}
