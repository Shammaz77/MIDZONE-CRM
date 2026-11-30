import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Inbox as InboxIcon, Send, Zap, PenSquare, Reply, Eye, MousePointerClick, Link2, RefreshCw, MessageCircle, Mail, FileText, BarChart3, Plus, Trash2, Check, CheckCheck, ExternalLink, Users } from 'lucide-react'
import { useStore, contactOf, fillTemplate, responseTo, staffName, actingUser } from '../store'
import { CONTACT_TYPES, INSTITUTION_TYPES } from '../data'
import { Card, Badge, Modal, Field, PageHeader, SearchBox, Table, Stat, Avatar } from '../components/ui'
import { fmtDate, daysFromToday, waLink, nowStamp } from '../utils'

const INCOMING = [
  { from: 'jess@studyabroadmedia.com', contactId: 'C-111', subject: 'Re: Booking received – B-5007', body: 'Hi,\n\nThanks for the confirmation. We will transfer the deposit this week. Could you send the bank details again?\n\nJessica' },
  { from: 'lina.farouk@riverside.edu.sa', contactId: 'C-114', subject: 'Pavilion budget approved', body: 'Dear Nora,\n\nGood news — the pavilion budget has been approved. Please send the formal quotation.\n\nDr. Lina' },
  { from: 'r.haddad@aasc.edu.jo', contactId: 'C-118', subject: 'Re: Invitation to exhibit at Jordan Study Abroad Expo 2027', body: 'Dear Sara,\n\nThank you for the invitation. We are interested in a standard booth — please share the price list.\n\nRana' },
]
const WA_REPLIES = ['Thank you, noted 👍', 'Can you share the floor plan please?', 'We will confirm by end of week.', 'Please send the invoice to our finance team.']

export default function Inbox() {
  const [params] = useSearchParams()
  const [channel, setChannel] = useState(params.get('channel') === 'whatsapp' ? 'WhatsApp' : 'Email')
  const { db } = useStore()
  const unreadWa = db.whatsapp.filter((w) => w.dir === 'in' && !w.seen).length
  return (
    <>
      <PageHeader title="Communications" subtitle="Email and WhatsApp Business in one place — templates, automated follow-ups and response tracking, all logged on each institution"
        actions={<div className="seg">
          {[['Email', Mail], ['WhatsApp', MessageCircle], ['Templates', FileText], ['Tracking', BarChart3]].map(([k, I]) => (
            <button key={k} className={channel === k ? 'active' : ''} onClick={() => setChannel(k)}><I size={16} /> {k}{k === 'WhatsApp' && unreadWa > 0 ? ` (${unreadWa})` : ''}</button>
          ))}
        </div>} />
      {channel === 'Email' && <EmailView />}
      {channel === 'WhatsApp' && <WhatsAppView />}
      {channel === 'Templates' && <TemplatesView />}
      {channel === 'Tracking' && <TrackingView />}
    </>
  )
}

// ---------------- email ----------------
function EmailView() {
  const { db, update, sendEmail, updateEmail, logComm, role, notify } = useStore()
  const me = actingUser(role)
  const [params, setParams] = useSearchParams()
  const [folder, setFolder] = useState('Inbox')
  const [q, setQ] = useState('')
  const [compose, setCompose] = useState(null)
  const selId = params.get('m')

  const lists = {
    Inbox: db.emails.filter((m) => m.folder === 'Inbox'),
    Sent: db.emails.filter((m) => m.folder === 'Sent' && !m.auto),
    Automated: db.emails.filter((m) => m.auto),
  }
  const rows = lists[folder].filter((m) => !q || `${m.subject} ${m.from} ${m.to} ${contactOf(db, m.contactId)?.name ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  const sel = db.emails.find((m) => m.id === selId)
  const selContact = sel && contactOf(db, sel.contactId)
  const emailTpls = db.templates.filter((t) => t.channel === 'Email')
  const openEx = db.exhibitions.filter((e) => e.status !== 'Completed')

  const startCompose = (init = {}) => setCompose({ mode: 'single', contactIds: [init.contactId ?? db.contacts[0].id], to: '', templateId: '', exhibitionId: openEx[0]?.id, subject: '', body: '', filterType: 'University', filterInst: '', filterCountry: '', ...init })
  useEffect(() => {
    const c = params.get('compose')
    if (c) { startCompose({ contactId: c, contactIds: [c], to: params.get('to') ?? '' }); setParams({}) }
  }, [])

  const openMail = (m) => { setParams({ m: m.id }); if (!m.read) updateEmail(m.id, { read: true }) }
  const bulkList = compose && db.contacts.filter((c) => (!compose.filterType || c.type === compose.filterType) && (!compose.filterInst || c.instType === compose.filterInst) && (!compose.filterCountry || c.country === compose.filterCountry))
  const recipients = compose ? (compose.mode === 'bulk' ? bulkList.filter((c) => compose.contactIds.includes(c.id)) : compose.contactIds.map((id) => contactOf(db, id)).filter(Boolean)) : []
  const applyTemplate = (id, exId = compose.exhibitionId) => {
    const t = db.templates.find((x) => x.id === id)
    setCompose({ ...compose, templateId: id, exhibitionId: exId, subject: t?.subject ?? '', body: t?.body ?? '' })
  }
  const send = () => {
    if (!compose.subject) return notify('Add a subject')
    if (!recipients.length) return notify('Choose at least one recipient')
    recipients.forEach((ct) => {
      const to = compose.mode === 'single' && compose.to ? compose.to : ct.email
      sendEmail({ from: db.staff.find((s) => s.id === me)?.email, to, contactId: ct.id, template: compose.templateId || undefined, track: true,
        subject: fillTemplate(db, compose.subject, ct.id, compose.exhibitionId, me), body: fillTemplate(db, compose.body, ct.id, compose.exhibitionId, me) })
    })
    setCompose(null); setFolder('Sent')
    notify(recipients.length > 1 ? `${recipients.length} personalised emails sent and logged` : `Email sent to ${recipients[0].email} — logged on ${recipients[0].name}`)
  }
  const sync = () => {
    const next = INCOMING.find((m) => !db.emails.some((e) => e.subject === m.subject))
    if (!next) return notify('Mailbox is up to date')
    update((d) => ({ emails: [{ ...next, id: `M-${d.emails.length + 100}`, folder: 'Inbox', to: 'sales@greenstage.ae', date: nowStamp(), read: false }, ...d.emails] }))
    setFolder('Inbox'); notify('1 new email synced and matched to the institution')
  }
  const preview = recipients[0] && compose ? { subject: fillTemplate(db, compose.subject, recipients[0].id, compose.exhibitionId, me), body: fillTemplate(db, compose.body, recipients[0].id, compose.exhibitionId, me) } : null

  return (
    <>
      <div className="toolbar">
        <span className="chip"><Link2 size={14} /> Connected mailbox: sales@greenstage.ae (IMAP/SMTP)</span>
        <span className="grow" />
        <button className="btn" onClick={sync}><RefreshCw size={16} /> Sync</button>
        <button className="btn" onClick={() => startCompose({ mode: 'bulk', contactIds: [], templateId: '' })}><Users size={16} /> Bulk invitation</button>
        <button className="btn btn-primary" onClick={() => startCompose()}><PenSquare size={16} /> Compose</button>
      </div>
      <div className="mail">
        <div className="mail-folders">
          {[['Inbox', InboxIcon], ['Sent', Send], ['Automated', Zap]].map(([f, Icon]) => (
            <button key={f} className={`folder ${folder === f ? 'active' : ''}`} onClick={() => setFolder(f)}>
              <Icon size={16} /> {f} <b>{f === 'Inbox' ? lists.Inbox.filter((m) => !m.read).length || '' : lists[f].length}</b>
            </button>
          ))}
          <div className="muted small" style={{ padding: '14px 10px' }}>Opens, clicks and replies are tracked on outgoing emails.</div>
        </div>
        <Card className="mail-list" pad={false}>
          <div style={{ padding: 10 }}><SearchBox value={q} onChange={setQ} placeholder="Search mail…" /></div>
          {rows.length === 0 && <div className="muted center" style={{ padding: 30 }}>No emails</div>}
          {rows.map((m) => (
            <button key={m.id} className={`mail-item ${!m.read ? 'unread' : ''} ${selId === m.id ? 'active' : ''}`} onClick={() => openMail(m)}>
              <div className="flex-between"><span className="strong small">{contactOf(db, m.contactId)?.name ?? (m.folder === 'Inbox' ? m.from : m.to)}</span><span className="muted small">{m.date.slice(5, 10).replace('-', '/')}</span></div>
              <div className="small">{m.subject}</div>
              {m.folder === 'Sent' && <div className="mail-track"><span><Eye size={12} /> {m.opens ?? 0}</span><span><MousePointerClick size={12} /> {m.clicks ?? 0}</span>{responseTo(db, m) ? <Badge>Responded</Badge> : m.track ? <Badge>Awaiting reply</Badge> : null}{m.auto && <Badge tone="blue">auto</Badge>}</div>}
            </button>
          ))}
        </Card>
        <Card className="mail-read">
          {!sel ? <div className="muted center" style={{ padding: 60 }}>Select an email to read</div> : <>
            <div className="flex-between" style={{ alignItems: 'flex-start' }}>
              <div>
                <h3>{sel.subject}</h3>
                <div className="muted small">From {sel.from} · To {sel.to} · {fmtDate(sel.date)} {sel.date.slice(11)}</div>
              </div>
              {sel.folder === 'Inbox' && <button className="btn" onClick={() => startCompose({ contactId: sel.contactId, contactIds: [sel.contactId], to: sel.from, subject: `Re: ${sel.subject}`, body: `\n\n---\n${sel.body}` })}><Reply size={16} /> Reply</button>}
            </div>
            {selContact && <div className="chip" style={{ margin: '12px 0' }}><Link2 size={13} /> Logged on {selContact.name} ({selContact.instType})</div>}
            {sel.folder === 'Sent' && <div className="mail-track big"><span><Eye size={14} /> Opened {sel.opens ?? 0}×</span><span><MousePointerClick size={14} /> {sel.clicks ?? 0} link clicks</span>
              {(() => { const r = responseTo(db, sel); return r ? <span className="text-green"><CheckCheck size={14} /> Client responded {fmtDate(r.date)}</span> : <span className="muted">No reply yet{sel.followedUp ? ' · follow-up sent' : ''}</span> })()}</div>}
            <pre className="mail-body">{sel.body}</pre>
            {sel.folder === 'Inbox' && selContact && <button className="btn btn-sm" onClick={() => { logComm(selContact.id, { type: 'Note', text: `Action from email “${sel.subject}”`, by: me }); notify('Noted on institution timeline') }}>Log as follow-up action</button>}
          </>}
        </Card>
      </div>

      <Modal open={!!compose} wide title={compose?.mode === 'bulk' ? 'Bulk invitation / offer' : 'New email'} onClose={() => setCompose(null)}
        footer={<><button className="btn" onClick={() => setCompose(null)}>Discard</button><button className="btn btn-primary" onClick={send}><Send size={16} /> Send{recipients.length > 1 ? ` to ${recipients.length}` : ''}</button></>}>
        {compose && <div className="detail-grid">
          <div className="form-grid one">
            {compose.mode === 'single'
              ? <>
                <Field label="Institution"><select value={compose.contactIds[0]} onChange={(e) => setCompose({ ...compose, contactIds: [e.target.value], to: '' })}>{db.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
                <Field label="To"><select value={compose.to || contactOf(db, compose.contactIds[0])?.email} onChange={(e) => setCompose({ ...compose, to: e.target.value })}>{(contactOf(db, compose.contactIds[0])?.people ?? []).map((p) => <option key={p.id} value={p.email}>{p.name} — {p.email}</option>)}</select></Field>
              </>
              : <>
                <div className="form-grid">
                  <Field label="CRM type"><select value={compose.filterType} onChange={(e) => setCompose({ ...compose, filterType: e.target.value, contactIds: [] })}><option value="">All</option>{CONTACT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
                  <Field label="Institution type"><select value={compose.filterInst} onChange={(e) => setCompose({ ...compose, filterInst: e.target.value, contactIds: [] })}><option value="">All</option>{INSTITUTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
                  <Field label="Country" full><select value={compose.filterCountry} onChange={(e) => setCompose({ ...compose, filterCountry: e.target.value, contactIds: [] })}><option value="">All</option>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
                </div>
                <Field label={`Recipients (${compose.contactIds.length} of ${bulkList.length})`}>
                  <div className="row-flex" style={{ marginBottom: 6 }}><button type="button" className="btn btn-sm" onClick={() => setCompose({ ...compose, contactIds: bulkList.map((c) => c.id) })}>Select all</button><button type="button" className="btn btn-sm" onClick={() => setCompose({ ...compose, contactIds: [] })}>Clear</button></div>
                  <div className="chip-select" style={{ maxHeight: 130, overflowY: 'auto' }}>{bulkList.map((c) => <button key={c.id} type="button" className={compose.contactIds.includes(c.id) ? 'on' : ''} onClick={() => setCompose({ ...compose, contactIds: compose.contactIds.includes(c.id) ? compose.contactIds.filter((x) => x !== c.id) : [...compose.contactIds, c.id] })}>{c.name}</button>)}</div>
                </Field>
              </>}
            <Field label="Template"><select value={compose.templateId} onChange={(e) => applyTemplate(e.target.value)}><option value="">Blank</option>{emailTpls.map((t) => <option key={t.id} value={t.id}>{t.purpose} — {t.name}</option>)}</select></Field>
            <Field label="Exhibition (fills {{event}}, {{venue}}, {{dates}})"><select value={compose.exhibitionId} onChange={(e) => setCompose({ ...compose, exhibitionId: e.target.value })}>{openEx.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field>
            <Field label="Subject"><input value={compose.subject} onChange={(e) => setCompose({ ...compose, subject: e.target.value })} /></Field>
            <Field label="Message"><textarea rows={9} className="textarea" value={compose.body} onChange={(e) => setCompose({ ...compose, body: e.target.value })} /></Field>
          </div>
          <div>
            <h4>Preview {recipients[0] ? `for ${recipients[0].name}` : ''}</h4>
            {preview ? <div className="note-box"><div className="strong">{preview.subject || '(no subject)'}</div><pre className="mail-body" style={{ marginTop: 8 }}>{preview.body}</pre></div> : <p className="muted">Pick recipients to preview the personalised email.</p>}
            <p className="muted small">Each email is personalised and logged on the institution's communication history. Replies are matched automatically; unanswered invitations get an automatic follow-up after 5 days.</p>
          </div>
        </div>}
      </Modal>
    </>
  )
}

// ---------------- WhatsApp ----------------
function WhatsAppView() {
  const { db, sendWhatsApp, receiveWhatsApp, update, role, notify } = useStore()
  const me = actingUser(role)
  const [params] = useSearchParams()
  const [cid, setCid] = useState(params.get('c') ?? db.whatsapp[db.whatsapp.length - 1]?.contactId)
  const [q, setQ] = useState('')
  const [text, setText] = useState('')
  const [tpl, setTpl] = useState('')
  const [exId, setExId] = useState(db.exhibitions.find((e) => e.status === 'Open for Booking')?.id)
  const threads = [...new Set([...db.whatsapp.map((w) => w.contactId), ...(cid ? [cid] : [])])].map((id) => ({ ct: contactOf(db, id), msgs: db.whatsapp.filter((w) => w.contactId === id) }))
    .filter((t) => t.ct).sort((a, b) => (b.msgs[b.msgs.length - 1]?.date ?? '9').localeCompare(a.msgs[a.msgs.length - 1]?.date ?? '9'))
  const search = q ? db.contacts.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) && !threads.some((t) => t.ct.id === c.id)) : []
  const ct = contactOf(db, cid)
  const msgs = db.whatsapp.filter((w) => w.contactId === cid)
  const waNumber = ct?.people?.find((p) => p.primary)?.whatsapp || ct?.phone
  const waTpls = db.templates.filter((t) => t.channel === 'WhatsApp')

  useEffect(() => { if (cid && msgs.some((w) => w.dir === 'in' && !w.seen)) update((d) => ({ whatsapp: d.whatsapp.map((w) => (w.contactId === cid ? { ...w, seen: true } : w)) })) }, [cid, msgs.length])

  const send = () => {
    if (!text.trim()) return
    sendWhatsApp({ contactId: cid, text: text.trim(), by: me }); setText(''); setTpl('')
  }
  const Tick = ({ s }) => s === 'sent' ? <Check size={12} /> : <CheckCheck size={12} className={s === 'read' ? 'read' : ''} />

  return (
    <>
      <div className="toolbar">
        <span className="chip"><MessageCircle size={14} /> WhatsApp Business API · {db.staff.find((s) => s.id === me)?.name} · +971 4 555 0192</span>
        <span className="muted small">Delivery and read receipts update automatically. Every message is logged on the institution.</span>
      </div>
      <div className="wa">
        <Card pad={false} className="wa-list">
          <div style={{ padding: 10 }}><SearchBox value={q} onChange={setQ} placeholder="Search or start new chat…" /></div>
          {search.map((c) => <button key={c.id} className="wa-item" onClick={() => { setCid(c.id); setQ('') }}><Avatar name={c.name} size={34} /><div className="grow"><div className="strong small">{c.name}</div><div className="muted small">Start new conversation</div></div><Plus size={14} /></button>)}
          {threads.map(({ ct: c, msgs: m }) => {
            const last = m[m.length - 1]
            const unread = m.filter((w) => w.dir === 'in' && !w.seen).length
            return (
              <button key={c.id} className={`wa-item ${cid === c.id ? 'active' : ''}`} onClick={() => setCid(c.id)}>
                <Avatar name={c.name} size={34} />
                <div className="grow"><div className="flex-between"><span className="strong small">{c.name}</span><span className="muted small">{last?.date.slice(5, 10).replace('-', '/')}</span></div>
                  <div className="muted small" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{last ? `${last.dir === 'out' ? 'You: ' : ''}${last.text}` : 'No messages yet'}</div></div>
                {unread > 0 && <b className="nav-count">{unread}</b>}
              </button>
            )
          })}
        </Card>
        {ct ? <div className="wa-chat">
          <div className="wa-chat-head"><Avatar name={ct.name} size={34} /><div className="grow"><div className="strong">{ct.name}</div><div className="small" style={{ opacity: 0.8 }}>{ct.person} · {waNumber}</div></div>
            <a className="btn btn-sm" href={waLink(waNumber, text)} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Open in WhatsApp</a>
            <button className="btn btn-sm" title="Demo: simulate an incoming reply" onClick={() => { receiveWhatsApp(cid, WA_REPLIES[msgs.length % WA_REPLIES.length]); notify('Incoming WhatsApp message received') }}><RefreshCw size={13} /></button></div>
          <div className="wa-msgs">
            {msgs.length === 0 && <div className="muted center small">No messages yet — pick a template below to start.</div>}
            {msgs.map((w) => <div key={w.id} className={`wa-msg ${w.dir}`}>{w.text}<div className="wa-meta">{w.auto ? 'auto · ' : ''}{w.dir === 'out' && w.by ? `${staffName(db, w.by).split(' ')[0]} · ` : ''}{w.date.slice(11)} {w.dir === 'out' && <Tick s={w.status} />}</div></div>)}
          </div>
          <div className="wa-compose">
            <select className="select" value={tpl} onChange={(e) => { setTpl(e.target.value); const t = db.templates.find((x) => x.id === e.target.value); if (t) setText(fillTemplate(db, t.body, cid, exId, me)) }}><option value="">Template…</option>{waTpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            <select className="select" value={exId} onChange={(e) => setExId(e.target.value)}>{db.exhibitions.filter((e) => e.status !== 'Completed').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
            <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
            <button className="btn btn-primary" onClick={send}><Send size={16} /></button>
          </div>
        </div> : <Card><div className="muted center" style={{ padding: 60 }}>Select a conversation</div></Card>}
      </div>
    </>
  )
}

// ---------------- templates ----------------
function TemplatesView() {
  const { db, templatesOps, notify } = useStore()
  const [sel, setSel] = useState(null)
  const sample = db.contacts[0]
  const sampleEx = db.exhibitions.find((e) => e.status === 'Open for Booking')
  return (
    <>
      <div className="toolbar"><span className="muted small">Placeholders: {'{{person}} {{institution}} {{event}} {{venue}} {{dates}} {{city}} {{sender}}'}</span><span className="grow" />
        <button className="btn btn-primary" onClick={() => setSel({ channel: 'Email', purpose: 'Invitation', name: '', subject: '', body: '' })}><Plus size={16} /> New template</button></div>
      <Card pad={false}>
        <Table rows={db.templates} onRowClick={setSel} columns={[
          { key: 'name', label: 'Template', render: (t) => <span className="strong">{t.name}</span> },
          { key: 'channel', label: 'Channel', render: (t) => <Badge>{t.channel}</Badge> },
          { key: 'purpose', label: 'Purpose', render: (t) => <Badge tone="gray">{t.purpose}</Badge> },
          { key: 'subject', label: 'Subject / preview', render: (t) => <span className="small muted">{t.subject || t.body.slice(0, 80) + '…'}</span> },
          { key: 'used', label: 'Sent', align: 'center', render: (t) => db.emails.filter((m) => m.template === t.id).length || '—' },
        ]} />
      </Card>
      <Modal open={!!sel} wide title={sel?.id ? `Edit template · ${sel.name}` : 'New template'} onClose={() => setSel(null)}
        footer={<>{sel?.id && <button className="btn" onClick={() => { templatesOps.remove(sel.id); setSel(null); notify('Template deleted') }}><Trash2 size={16} /> Delete</button>}<span className="grow" />
          <button className="btn" onClick={() => setSel(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={() => { if (!sel.name || !sel.body) return notify('Name and message are required'); if (sel.id) templatesOps.edit(sel.id, sel); else templatesOps.add(sel); setSel(null); notify('Template saved') }}>Save</button></>}>
        {sel && <div className="detail-grid">
          <div className="form-grid">
            <Field label="Name" full><input value={sel.name} onChange={(e) => setSel({ ...sel, name: e.target.value })} /></Field>
            <Field label="Channel"><select value={sel.channel} onChange={(e) => setSel({ ...sel, channel: e.target.value })}><option>Email</option><option>WhatsApp</option></select></Field>
            <Field label="Purpose"><select value={sel.purpose} onChange={(e) => setSel({ ...sel, purpose: e.target.value })}>{['Invitation', 'Participation offer', 'Follow-up', 'Payment', 'Exhibitor', 'Feedback', 'Other'].map((p) => <option key={p}>{p}</option>)}</select></Field>
            {sel.channel === 'Email' && <Field label="Subject" full><input value={sel.subject} onChange={(e) => setSel({ ...sel, subject: e.target.value })} /></Field>}
            <Field label="Message" full><textarea className="textarea" rows={10} value={sel.body} onChange={(e) => setSel({ ...sel, body: e.target.value })} /></Field>
          </div>
          <div><h4>Preview · {sample.name} · {sampleEx?.name}</h4>
            <div className="note-box">{sel.channel === 'Email' && <div className="strong" style={{ marginBottom: 6 }}>{fillTemplate(db, sel.subject, sample.id, sampleEx?.id)}</div>}<pre className="mail-body">{fillTemplate(db, sel.body, sample.id, sampleEx?.id)}</pre></div></div>
        </div>}
      </Modal>
    </>
  )
}

// ---------------- tracking ----------------
function TrackingView() {
  const { db } = useStore()
  const sent = db.emails.filter((m) => m.folder === 'Sent').map((m) => {
    const r = responseTo(db, m)
    const age = -daysFromToday(m.date)
    return { ...m, resp: r, state: r ? 'Responded' : m.auto && !m.track ? 'Automated' : age >= 5 ? 'No response' : 'Awaiting reply' }
  }).sort((a, b) => b.date.localeCompare(a.date))
  const tracked = sent.filter((m) => m.state !== 'Automated')
  const opened = tracked.filter((m) => (m.opens ?? 0) > 0).length
  const responded = tracked.filter((m) => m.resp).length
  const waOut = db.whatsapp.filter((w) => w.dir === 'out')
  const waReplied = waOut.filter((w) => db.whatsapp.some((x) => x.dir === 'in' && x.contactId === w.contactId && x.date > w.date)).length
  const byTpl = db.templates.filter((t) => t.channel === 'Email').map((t) => {
    const list = tracked.filter((m) => m.template === t.id)
    return { id: t.id, name: t.name, sent: list.length, opened: list.filter((m) => m.opens).length, responded: list.filter((m) => m.resp).length }
  }).filter((x) => x.sent)
  const pct = (a, b) => (b ? `${Math.round(a / b * 100)}%` : '—')

  return (
    <>
      <div className="stats-grid five">
        <Stat label="Emails sent" value={sent.length} sub={`${sent.length - tracked.length} automated`} icon={Send} />
        <Stat label="Open rate" value={pct(opened, tracked.length)} sub={`${opened} opened`} icon={Eye} tone="teal" />
        <Stat label="Response rate" value={pct(responded, tracked.length)} sub={`${responded} replied`} icon={Reply} tone="lime" />
        <Stat label="No response (5+ days)" value={tracked.filter((m) => m.state === 'No response').length} sub="auto follow-up rule R8" icon={Zap} tone="red" />
        <Stat label="WhatsApp sent" value={waOut.length} sub={`${pct(waReplied, waOut.length)} replied · ${waOut.filter((w) => w.status === 'read').length} read`} icon={MessageCircle} tone="dark" />
      </div>
      <div className="grid-2-1">
        <Card title="Sent emails & client responses" pad={false}>
          <Table rows={sent} columns={[
            { key: 'date', label: 'Sent', render: (m) => <span className="small">{fmtDate(m.date)}</span> },
            { key: 'c', label: 'Institution', render: (m) => <div><div className="strong small">{contactOf(db, m.contactId)?.name}</div><div className="muted small">{m.to}</div></div> },
            { key: 'subject', label: 'Subject', render: (m) => <span className="small">{m.subject}</span> },
            { key: 'o', label: 'Opens', align: 'center', render: (m) => m.opens ?? 0 },
            { key: 'k', label: 'Clicks', align: 'center', render: (m) => m.clicks ?? 0 },
            { key: 'st', label: 'Response', render: (m) => <div><Badge tone={m.state === 'Automated' ? 'gray' : undefined}>{m.state}</Badge>{m.resp && <div className="muted small">{fmtDate(m.resp.date)}</div>}{m.followedUp && <div className="muted small">follow-up sent</div>}</div> },
          ]} />
        </Card>
        <Card title="Template performance">
          {byTpl.length === 0 && <p className="muted">No template emails sent yet.</p>}
          <Table rows={byTpl} columns={[{ key: 'name', label: 'Template' }, { key: 'sent', label: 'Sent', align: 'center' }, { key: 'o', label: 'Opened', align: 'center', render: (r) => pct(r.opened, r.sent) }, { key: 'r', label: 'Replied', align: 'center', render: (r) => pct(r.responded, r.sent) }]} />
        </Card>
      </div>
    </>
  )
}
