import { Zap, Play, BellRing, FileText, Mail, Wallet, AlertTriangle, CheckCircle2, Clock } from 'lucide-react'
import { useStore, contactName } from '../store'
import { PageHeader, Card, Badge, Stat } from '../components/ui'
import { sum } from '../utils'

const ICONS = { R1: CheckCircle2, R2: FileText, R3: BellRing, R4: Wallet, R5: AlertTriangle, R6: Mail, R7: Clock }

export default function Automation() {
  const { db, toggleRule, runAutomations, pendingReminders } = useStore()
  const pending = pendingReminders()
  const ruleName = (id) => db.automations.find((r) => r.id === id)?.name

  return (
    <>
      <PageHeader title="Sales Automation" subtitle="Reminders, follow-ups, quotations, booking confirmations and payment notifications run automatically"
        actions={<button className="btn btn-primary" onClick={() => runAutomations()}><Play size={16} /> Run now ({pending.length} due)</button>} />
      <div className="stats-grid three">
        <Stat label="Active rules" value={`${db.automations.filter((r) => r.active).length} / ${db.automations.length}`} icon={Zap} />
        <Stat label="Actions performed" value={sum(db.automations, (r) => r.runs)} sub="all time" icon={CheckCircle2} tone="teal" />
        <Stat label="Waiting to run" value={pending.length} sub="checked daily at 08:00" icon={Clock} tone="lime" />
      </div>

      <div className="grid-2-1">
        <Card title="Automation rules">
          <div className="rule-list">
            {db.automations.map((r) => {
              const Icon = ICONS[r.id] ?? Zap
              return (
                <div key={r.id} className={`rule ${r.active ? '' : 'off'}`}>
                  <div className="icon-tile"><Icon size={16} /></div>
                  <div className="grow">
                    <div className="strong">{r.name}</div>
                    <div className="small"><span className="muted">When</span> {r.trigger} <span className="muted">→</span> {r.action}</div>
                    <div className="muted small">{r.runs} runs</div>
                  </div>
                  <label className="switch"><input type="checkbox" checked={r.active} onChange={() => toggleRule(r.id)} /><span /></label>
                </div>
              )
            })}
          </div>
        </Card>
        <div>
          <Card title="Due now">
            {pending.length === 0 && <p className="muted">Nothing waiting — every reminder for today has been sent.</p>}
            <ul className="list compact">
              {pending.map((p) => (
                <li key={p.key}><Badge tone="amber">{ruleName(p.rule)}</Badge><span className="grow small">{contactName(db, p.contactId)} — {p.subject}</span></li>
              ))}
            </ul>
          </Card>
          <Card title="Activity log">
            <ul className="timeline">
              {db.automationLog.slice(0, 25).map((l, i) => (
                <li key={i}><div className="icon-tile">{(() => { const I = ICONS[l.rule] ?? Zap; return <I size={14} /> })()}</div>
                  <div><div className="small">{l.text}</div><div className="muted small">{l.date} · {ruleName(l.rule)}</div></div></li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}
