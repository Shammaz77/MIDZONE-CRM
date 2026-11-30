import { useState } from 'react'
import { Plus, Check, Minus, RotateCcw, Globe, Users, Package } from 'lucide-react'
import { useStore } from '../store'
import { ROLES, ROLE_ACCESS, MODULES, company, APPROVAL, SUPPORTED_CURRENCIES } from '../data'
import { PageHeader, Card, Table, Tabs, Field, Modal, Badge, Stat, KV } from '../components/ui'

export default function Settings() {
  const { db, countriesOps, currenciesOps, staffOps, servicesOps, resetDemo, notify } = useStore()
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({})
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const Toggle = ({ on, onChange }) => <label className="switch"><input type="checkbox" checked={on} onChange={onChange} /><span /></label>

  const open = (kind) => {
    setModal(kind)
    setForm({
      country: { code: '', name: '', currency: 'USD', vat: 0 },
      currency: { code: '', name: '', rate: 1 },
      staff: { name: '', email: '', role: 'Sales Executive', country: 'AE', target: 300000, commission: 5 },
      service: { name: '', category: 'Add-on', price: 0, unit: 'per event' },
    }[kind])
  }
  const save = () => {
    if (modal === 'country') {
      if (!form.code || !form.name || !form.currency) return notify('Code, name and currency are required')
      if (db.countries.some((c) => c.code === form.code.toUpperCase())) return notify('Country already exists')
      countriesOps.add({ ...form, code: form.code.toUpperCase(), currency: form.currency.toUpperCase(), vat: Number(form.vat), active: true })
    }
    if (modal === 'currency') {
      if (!form.code || !(Number(form.rate) > 0)) return notify('Code and rate are required')
      if (db.currencies.some((c) => c.code === form.code.toUpperCase())) return notify('Currency already exists')
      currenciesOps.add({ code: form.code.toUpperCase(), name: form.name, rate: Number(form.rate) })
    }
    if (modal === 'staff') { if (!form.name) return notify('Name required'); staffOps.add({ ...form, target: Number(form.target), commission: Number(form.commission), active: true }) }
    if (modal === 'service') { if (!form.name) return notify('Name required'); servicesOps.add({ ...form, price: Number(form.price), active: true }) }
    setModal(null); notify('Saved')
  }

  return (
    <>
      <PageHeader title="Settings & Growth" subtitle="Add countries, currencies, sales staff and new business services as the company expands" />
      <div className="stats-grid three">
        <Stat label="Active countries" value={db.countries.filter((c) => c.active).length} sub={`${db.countries.length} configured`} icon={Globe} />
        <Stat label="Sales employees" value={db.staff.filter((s) => s.role === 'Sales Executive' && s.active).length} sub={`${db.staff.length} users total`} icon={Users} tone="teal" />
        <Stat label="Services offered" value={db.services.filter((s) => s.active).length} icon={Package} tone="lime" />
      </div>
      <Card>
        <Tabs tabs={['Countries & currencies', 'Team & sales targets', 'Services catalogue', 'Roles & permissions', 'Company']}>
          {(tab) => <div className="tab-body">
            {tab === 'Countries & currencies' && <>
              <div className="flex-between" style={{ marginBottom: 12 }}><p className="muted small" style={{ margin: 0 }}>Countries you run exhibitions in. Each exhibition can be priced in any supported currency (default: the country’s).</p><button className="btn btn-primary" onClick={() => open('country')}><Plus size={16} /> Add country</button></div>
              <Table rows={db.countries.map((c) => ({ ...c, id: c.code }))} columns={[
                { key: 'name', label: 'Country', render: (c) => <span className="strong">{c.name} <span className="muted">({c.code})</span></span> },
                { key: 'currency', label: 'Default currency', render: (c) => <select className="select" value={c.currency} onChange={(e) => countriesOps.edit(c.code, { currency: e.target.value })}>{db.currencies.map((x) => <option key={x.code}>{x.code}</option>)}</select> },
                { key: 'vat', label: 'VAT %', render: (c) => <input type="number" className="inline-input" style={{ width: 70 }} value={c.vat} onChange={(e) => countriesOps.edit(c.code, { vat: Number(e.target.value) })} /> },
                { key: 'ex', label: 'Exhibitions', align: 'center', render: (c) => db.exhibitions.filter((e) => e.country === c.code).length },
                { key: 'active', label: 'Active', render: (c) => <Toggle on={c.active} onChange={() => countriesOps.edit(c.code, { active: !c.active })} /> },
              ]} />
              <div className="flex-between" style={{ margin: '22px 0 12px' }}><div><h4 style={{ margin: 0 }}>Currencies &amp; exchange rates</h4><p className="muted small" style={{ margin: 0 }}>Supported: {SUPPORTED_CURRENCIES.join(', ')}. Reports convert to AED using these rates.</p></div><button className="btn" onClick={() => open('currency')}><Plus size={16} /> Add currency</button></div>
              <Table rows={db.currencies.map((c) => ({ ...c, id: c.code }))} columns={[
                { key: 'code', label: 'Code', render: (c) => <span className="strong">{c.code}</span> },
                { key: 'name', label: 'Currency' },
                { key: 'rate', label: '1 unit = AED', render: (c) => c.code === 'AED' ? <span className="muted">1 (reporting)</span> : <input type="number" step="0.0001" className="inline-input" style={{ width: 100 }} value={c.rate} onChange={(e) => currenciesOps.edit(c.code, { rate: Number(e.target.value) })} /> },
                { key: 'sup', label: '', render: (c) => SUPPORTED_CURRENCIES.includes(c.code) && <Badge>Active</Badge> },
                { key: 'ex', label: 'Exhibitions', align: 'center', render: (c) => db.exhibitions.filter((e) => (e.currency || db.countries.find((x) => x.code === e.country)?.currency) === c.code).length },
              ]} />
            </>}
            {tab === 'Team & sales targets' && <>
              <div className="flex-between" style={{ marginBottom: 12 }}><p className="muted small" style={{ margin: 0 }}>Annual targets (AED) drive the dashboard’s employee performance view.</p><button className="btn btn-primary" onClick={() => open('staff')}><Plus size={16} /> Add employee</button></div>
              <Table rows={db.staff} columns={[
                { key: 'name', label: 'Name', render: (s) => <div><div className="strong">{s.name}</div><div className="muted small">{s.email}</div></div> },
                { key: 'role', label: 'Role', render: (s) => <select className="select" value={s.role} onChange={(e) => staffOps.edit(s.id, { role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select> },
                { key: 'country', label: 'Territory', render: (s) => <select className="select" value={s.country} onChange={(e) => staffOps.edit(s.id, { country: e.target.value })}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select> },
                { key: 'target', label: 'Annual target', render: (s) => s.role === 'Sales Executive' ? <input type="number" className="inline-input" style={{ width: 120 }} value={s.target} onChange={(e) => staffOps.edit(s.id, { target: Number(e.target.value) })} /> : <span className="muted">—</span> },
                { key: 'commission', label: 'Commission %', render: (s) => s.role === 'Sales Executive' ? <input type="number" step="0.5" className="inline-input" style={{ width: 70 }} value={s.commission ?? 0} onChange={(e) => staffOps.edit(s.id, { commission: Number(e.target.value) })} /> : <span className="muted">—</span> },
                { key: 'events', label: 'Assigned events', render: (s) => <span className="small">{db.exhibitions.filter((e) => (e.team ?? []).includes(s.id)).map((e) => e.city).join(', ') || '—'}</span> },
                { key: 'active', label: 'Active', render: (s) => <Toggle on={s.active} onChange={() => staffOps.edit(s.id, { active: !s.active })} /> },
              ]} />
            </>}
            {tab === 'Services catalogue' && <>
              <div className="flex-between" style={{ marginBottom: 12 }}><p className="muted small" style={{ margin: 0 }}>Active add-ons appear on the booking site, in quotations and in the client portal. Prices in AED.</p><button className="btn btn-primary" onClick={() => open('service')}><Plus size={16} /> Add service</button></div>
              <Table rows={db.services} columns={[
                { key: 'name', label: 'Service', render: (s) => <input className="inline-input" value={s.name} onChange={(e) => servicesOps.edit(s.id, { name: e.target.value })} /> },
                { key: 'category', label: 'Type', render: (s) => <Badge tone={s.category === 'Core' ? 'green' : 'blue'}>{s.category}</Badge> },
                { key: 'unit', label: 'Unit' },
                { key: 'price', label: 'Price', render: (s) => s.category === 'Core' ? <span className="muted small">{s.note}</span> : <input type="number" className="inline-input" style={{ width: 100 }} value={s.price} onChange={(e) => servicesOps.edit(s.id, { price: Number(e.target.value) })} /> },
                { key: 'active', label: 'Active', render: (s) => <Toggle on={s.active} onChange={() => servicesOps.edit(s.id, { active: !s.active })} /> },
              ]} />
            </>}
            {tab === 'Roles & permissions' && <Table rows={MODULES.map(([k, label]) => ({ id: k, label }))} columns={[
              { key: 'label', label: 'Module' },
              ...ROLES.map((r) => ({ key: r, label: r, align: 'center', render: (m) => ROLE_ACCESS[r].includes(m.id) ? <span className="perm-yes"><Check size={14} /></span> : <span className="perm-no"><Minus size={14} /></span> })),
            ]} />}
            {tab === 'Company' && <div className="grid-2">
              <KV items={[['Company', company.name], ['TRN', company.trn], ['Address', company.address], ['Phone', company.phone], ['Sales email', company.email], ['Reporting currency', 'AED'], ['Discount approval', `Above ${APPROVAL.discountLimit}% or any complimentary item → Management`], ['WhatsApp Business', '+971 4 555 0192 (connected)'], ['Mailbox', 'sales@greenstage.ae (connected)']]} />
              <div>
                <h4>Demo data</h4>
                <p className="muted small">All changes are saved in this browser. Reset to restore the original sample data.</p>
                <button className="btn" onClick={resetDemo}><RotateCcw size={16} /> Reset demo data</button>
              </div>
            </div>}
          </div>}
        </Tabs>
      </Card>

      <Modal open={!!modal} title={{ country: 'Add country', currency: 'Add currency', staff: 'Add employee', service: 'Add service' }[modal]} onClose={() => setModal(null)}
        footer={<><button className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}>
        {modal === 'country' && <div className="form-grid">
          <Field label="ISO code"><input value={form.code} onChange={set('code')} maxLength={2} placeholder="KW" /></Field>
          <Field label="Country name"><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Default currency"><select value={form.currency} onChange={set('currency')}>{db.currencies.map((c) => <option key={c.code}>{c.code}</option>)}</select></Field>
          <Field label="VAT %"><input type="number" value={form.vat} onChange={set('vat')} /></Field>
        </div>}
        {modal === 'staff' && <div className="form-grid">
          <Field label="Full name"><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Email"><input value={form.email} onChange={set('email')} /></Field>
          <Field label="Role"><select value={form.role} onChange={set('role')}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
          <Field label="Territory"><select value={form.country} onChange={set('country')}>{db.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></Field>
          <Field label="Annual target (AED)"><input type="number" value={form.target} onChange={set('target')} /></Field>
          <Field label="Commission % (on collections)"><input type="number" value={form.commission} onChange={set('commission')} /></Field>
        </div>}
        {modal === 'currency' && <div className="form-grid">
          <Field label="ISO code"><input value={form.code} onChange={set('code')} maxLength={3} placeholder="GBP" /></Field>
          <Field label="Name"><input value={form.name} onChange={set('name')} /></Field>
          <Field label="Rate (1 unit in AED)"><input type="number" value={form.rate} onChange={set('rate')} /></Field>
        </div>}
        {modal === 'service' && <div className="form-grid">
          <Field label="Service name" full><input value={form.name} onChange={set('name')} placeholder="e.g. Virtual Fair Listing" /></Field>
          <Field label="Price (AED)"><input type="number" value={form.price} onChange={set('price')} /></Field>
          <Field label="Unit"><input value={form.unit} onChange={set('unit')} /></Field>
        </div>}
      </Modal>
    </>
  )
}
