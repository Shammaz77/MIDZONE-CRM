import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, LayoutGrid, List, BellRing, FileText, Zap } from 'lucide-react'
import { useStore, contactName, staffName, exhibitionOf, countryOf, packageOf, toAED, currencyOf } from '../store'
import { STAGES, SOURCES, TODAY } from '../data'
import { PageHeader, Card, Badge, Table, Modal, SearchBox, Select, Field, Avatar, KV } from '../components/ui'
import { aed, money, fmtDate, sum, addDays } from '../utils'

export default function Sales() {
  const { db, addOpportunity, updateOpportunity, generateQuote, notify } = useStore()
  const nav = useNavigate()
  const [view, setView] = useState('board')
  const [q, setQ] = useState('')
  const [ex, setEx] = useState('')
  const [owner, setOwner] = useState('')
  const [adding, setAdding] = useState(false)
  const [selId, setSelId] = useState(null)
  const [dragId, setDragId] = useState(null)
  const [note, setNote] = useState({ type: 'Call', text: '' })
  const openExs = db.exhibitions.filter((e) => e.status !== 'Completed')
  const [form, setForm] = useState({ contactId: db.contacts[0].id, exhibitionId: openExs[0].id, packageId: 'P1', owner: 'U2', source: 'Website', followUp: addDays(TODAY, 3) })

  const cur = (o) => currencyOf(db, o.exhibitionId)
  const rows = db.opportunities.filter((o) =>
    (!q || `${o.id} ${contactName(db, o.contactId)}`.toLowerCase().includes(q.toLowerCase())) &&
    (!ex || o.exhibitionId === ex) && (!owner || o.owner === owner))
  const sel = db.opportunities.find((o) => o.id === selId)
  const selQuote = sel && db.quotations.find((x) => x.oppId === sel.id)
  const followUps = db.opportunities.filter((o) => !['Won', 'Lost'].includes(o.stage) && o.followUp !== '—').sort((a, b) => a.followUp.localeCompare(b.followUp))
  const sales = db.staff.filter((s) => ['Sales Executive', 'Management'].includes(s.role))

  const move = (id, stage) => { updateOpportunity(id, { stage, ...(['Won', 'Lost'].includes(stage) ? { followUp: '—' } : {}) }); notify(`Moved to ${stage}`) }
  const save = () => {
    const e = exhibitionOf(db, form.exhibitionId)
    addOpportunity({ ...form, value: packageOf(e, form.packageId)?.price ?? 0 })
    setAdding(false); notify('Opportunity created')
  }
  const addNote = () => {
    if (!note.text) return
    updateOpportunity(sel.id, { notes: [{ date: TODAY, by: sel.owner, ...note }, ...sel.notes] })
    setNote({ type: 'Call', text: '' })
  }
  const formEx = exhibitionOf(db, form.exhibitionId)

  return (
    <>
      <PageHeader title="Sales Pipeline" subtitle={`Open pipeline ${aed(sum(rows.filter((o) => !['Won', 'Lost'].includes(o.stage)), (o) => toAED(db, o.value, cur(o))))} · ${followUps.filter((o) => o.followUp <= TODAY).length} follow-ups due`}
        actions={<>
          <div className="seg">
            <button className={view === 'board' ? 'active' : ''} onClick={() => setView('board')}><LayoutGrid size={16} /> Pipeline</button>
            <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><List size={16} /> List</button>
            <button className={view === 'follow' ? 'active' : ''} onClick={() => setView('follow')}><BellRing size={16} /> Follow-ups</button>
          </div>
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> New Inquiry</button>
        </>} />

      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search client or ID…" />
        <select className="select" value={ex} onChange={(e) => setEx(e.target.value)}><option value="">All exhibitions</option>{db.exhibitions.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        <select className="select" value={owner} onChange={(e) => setOwner(e.target.value)}><option value="">All owners</option>{sales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <span className="chip"><Zap size={14} /> Moving to “Proposal Sent” auto-generates a quotation</span>
      </div>

      {view === 'board' && (
        <div className="kanban">
          {STAGES.map((stage) => {
            const items = rows.filter((o) => o.stage === stage)
            return (
              <div key={stage} className="kanban-col" onDragOver={(e) => e.preventDefault()} onDrop={() => dragId && move(dragId, stage)}>
                <div className="kanban-head"><span>{stage}</span><b>{items.length}</b></div>
                <div className="kanban-sum">{aed(sum(items, (o) => toAED(db, o.value, cur(o))))}</div>
                {items.map((o) => (
                  <div key={o.id} className={`kanban-card ${o.followUp !== '—' && o.followUp < TODAY ? 'overdue' : ''}`} draggable onDragStart={() => setDragId(o.id)} onClick={() => setSelId(o.id)}>
                    <div className="flex-between"><span className="muted small">{o.id}</span><span className="tag">{o.source}</span></div>
                    <div className="strong">{contactName(db, o.contactId)}</div>
                    <div className="muted small">{exhibitionOf(db, o.exhibitionId).name}</div>
                    <div className="flex-between kc-foot"><span className="small">{money(o.value, cur(o))}</span><Avatar name={staffName(db, o.owner)} size={22} /></div>
                    {o.followUp !== '—' && <div className={`small ${o.followUp < TODAY ? 'text-red' : o.followUp === TODAY ? 'text-amber' : 'muted'}`}>Follow-up {fmtDate(o.followUp)}</div>}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}

      {view === 'list' && (
        <Card pad={false}>
          <Table onRowClick={(o) => setSelId(o.id)} rows={rows} columns={[
            { key: 'id', label: 'ID' },
            { key: 'c', label: 'Client', render: (o) => <span className="strong">{contactName(db, o.contactId)}</span> },
            { key: 'ex', label: 'Exhibition', render: (o) => exhibitionOf(db, o.exhibitionId).name },
            { key: 'p', label: 'Package', render: (o) => packageOf(exhibitionOf(db, o.exhibitionId), o.packageId)?.name },
            { key: 'source', label: 'Source' },
            { key: 'owner', label: 'Owner', render: (o) => staffName(db, o.owner) },
            { key: 'followUp', label: 'Follow-up', render: (o) => fmtDate(o.followUp) },
            { key: 'stage', label: 'Stage', render: (o) => <Badge>{o.stage}</Badge> },
            { key: 'value', label: 'Value', align: 'right', render: (o) => money(o.value, cur(o)) },
          ]} />
        </Card>
      )}

      {view === 'follow' && (
        <Card title="Follow-up schedule" pad={false}>
          <Table onRowClick={(o) => setSelId(o.id)} rows={followUps} empty="No follow-ups scheduled" columns={[
            { key: 'followUp', label: 'Due', render: (o) => <span className={o.followUp < TODAY ? 'text-red strong' : o.followUp === TODAY ? 'text-amber strong' : ''}>{fmtDate(o.followUp)}{o.followUp < TODAY ? ' · overdue' : o.followUp === TODAY ? ' · today' : ''}</span> },
            { key: 'c', label: 'Client', render: (o) => contactName(db, o.contactId) },
            { key: 'ex', label: 'Exhibition', render: (o) => exhibitionOf(db, o.exhibitionId).name },
            { key: 'stage', label: 'Stage', render: (o) => <Badge>{o.stage}</Badge> },
            { key: 'owner', label: 'Owner', render: (o) => staffName(db, o.owner) },
            { key: 'last', label: 'Last note', render: (o) => <span className="muted small">{o.notes[0]?.text ?? '—'}</span> },
          ]} />
        </Card>
      )}

      <Modal open={adding} title="New Inquiry / Opportunity" onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" onClick={save}>Create</button></>}>
        <div className="form-grid">
          <Field label="Client / prospect" full><select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })}>{db.contacts.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}</select></Field>
          <Field label="Exhibition"><select value={form.exhibitionId} onChange={(e) => setForm({ ...form, exhibitionId: e.target.value, packageId: exhibitionOf(db, e.target.value).packages[0].id })}>{openExs.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
          <Field label="Interested package"><select value={form.packageId} onChange={(e) => setForm({ ...form, packageId: e.target.value })}>{formEx.packages.map((p) => <option key={p.id} value={p.id}>{p.name} – {money(p.price, currencyOf(db, formEx.id))}</option>)}</select></Field>
          <Field label="Source"><select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Owner"><select value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })}>{sales.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="First follow-up"><input type="date" value={form.followUp} onChange={(e) => setForm({ ...form, followUp: e.target.value })} /></Field>
        </div>
      </Modal>

      <Modal open={!!sel} wide title={sel ? `${contactName(db, sel.contactId)} · ${sel.id}` : ''} onClose={() => setSelId(null)}>
        {sel && (
          <div className="detail-grid">
            <div>
              <KV items={[
                ['Exhibition', exhibitionOf(db, sel.exhibitionId).name],
                ['Package', packageOf(exhibitionOf(db, sel.exhibitionId), sel.packageId)?.name], ['Value', money(sel.value, cur(sel))],
                ['Source', sel.source], ['Owner', staffName(db, sel.owner)], ['Created', fmtDate(sel.created)],
              ]} />
              <div className="form-grid" style={{ marginTop: 14 }}>
                <Field label="Package"><select value={sel.packageId} onChange={(e) => { const p = packageOf(exhibitionOf(db, sel.exhibitionId), e.target.value); updateOpportunity(sel.id, { packageId: p.id, value: p.price }) }}>
                  {exhibitionOf(db, sel.exhibitionId).packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
                <Field label="Next follow-up"><input type="date" value={sel.followUp === '—' ? '' : sel.followUp} onChange={(e) => updateOpportunity(sel.id, { followUp: e.target.value || '—' })} /></Field>
              </div>
              <div className="field" style={{ marginTop: 14 }}>
                <span>Stage</span>
                <div className="stage-steps">{STAGES.map((s) => <button key={s} className={s === sel.stage ? 'active' : ''} onClick={() => move(sel.id, s)}>{s}</button>)}</div>
              </div>
              <div className="row-flex" style={{ marginTop: 16 }}>
                {selQuote
                  ? <button className="btn" onClick={() => nav(`/quotations?q=${selQuote.id}`)}><FileText size={16} /> Open {selQuote.id} <Badge>{selQuote.status}</Badge></button>
                  : <button className="btn btn-primary" onClick={() => { const id = generateQuote(sel.id); nav(`/quotations?q=${id}`) }}><FileText size={16} /> Generate quotation</button>}
              </div>
            </div>
            <div>
              <h4>Follow-up history</h4>
              <div className="note-input">
                <select value={note.type} onChange={(e) => setNote({ ...note, type: e.target.value })}>{['Call', 'Meeting', 'Email', 'WhatsApp'].map((t) => <option key={t}>{t}</option>)}</select>
                <input placeholder="What happened?" value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addNote()} />
                <button className="btn btn-primary" onClick={addNote}>Add</button>
              </div>
              <ul className="timeline">
                {sel.notes.length === 0 && <li className="muted">No notes yet.</li>}
                {sel.notes.map((n, i) => <li key={i}><Badge tone="gray">{n.type}</Badge><div><div>{n.text}</div><div className="muted small">{staffName(db, n.by)} · {fmtDate(n.date)}</div></div></li>)}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
