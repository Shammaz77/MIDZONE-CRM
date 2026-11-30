import { useState, useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom'
import {
  LayoutDashboard, Users, Target, FileText, Ticket, CalendarRange, Wallet, Mail, Zap, Settings,
  Bell, Menu, ShieldCheck, Globe, UserCircle2, ExternalLink, ClipboardCheck, PieChart, LayoutGrid, X, CalendarDays, Video, TicketPercent, UserPlus, LogOut, ChevronDown, Eye,
} from 'lucide-react'
import { useStore, bookingTotals, contactName, actingUser } from '../store'
import { ROLES } from '../data'
import { Avatar } from './ui'
import { money } from '../utils'
import logo from '../assets/midpoint-logo-white.png'
import logoColor from '../assets/midpoint-logo.png'

export const NAV = [
  { group: 'Overview', items: [{ key: 'dashboard', to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'calendar', to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { key: 'meetings', to: '/meetings', label: 'Meetings', icon: Video },
  ] },
  { group: 'CRM & Sales', items: [
    { key: 'leads', to: '/leads', label: 'Leads', icon: UserPlus },
    { key: 'contacts', to: '/contacts', label: 'Institutions & Clients', icon: Users },
    { key: 'sales', to: '/sales', label: 'Sales Pipeline', icon: Target },
    { key: 'quotations', to: '/quotations', label: 'Packages & Quotations', icon: FileText },
    { key: 'coupons', to: '/coupons', label: 'Coupons', icon: TicketPercent },
    { key: 'bookings', to: '/bookings', label: 'Bookings', icon: Ticket },
  ] },
  { group: 'Events', items: [
    { key: 'exhibitions', to: '/exhibitions', label: 'Exhibitions & Booths', icon: CalendarRange },
    { key: 'coordination', to: '/coordination', label: 'Exhibitor Coordination', icon: ClipboardCheck },
  ] },
  { group: 'Finance', items: [
    { key: 'payments', to: '/payments', label: 'Payments & Invoices', icon: Wallet },
    { key: 'accounting', to: '/accounting', label: 'Accounts & Profitability', icon: PieChart },
  ] },
  { group: 'Communication', items: [
    { key: 'inbox', to: '/inbox', label: 'Email & WhatsApp', icon: Mail },
    { key: 'automation', to: '/automation', label: 'Automation', icon: Zap },
  ] },
  { group: 'Admin', items: [{ key: 'settings', to: '/settings', label: 'Settings & Growth', icon: Settings }] },
]


const TAB_PREF = ['dashboard', 'contacts', 'bookings', 'inbox']
const SHORT = { dashboard: 'Home', calendar: 'Calendar', meetings: 'Meetings', coupons: 'Coupons', leads: 'Leads', contacts: 'Clients', sales: 'Sales', quotations: 'Quotes', bookings: 'Bookings', exhibitions: 'Events', coordination: 'Exhibitors', payments: 'Payments', accounting: 'Accounts', inbox: 'Inbox', automation: 'Automation', settings: 'Settings' }

export default function Layout() {
  const { db, role, setRole, can, sessionStaff, logout, notify } = useStore()
  const navigate = useNavigate()
  const [prof, setProf] = useState(false)
  const [open, setOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const [more, setMore] = useState(false)
  const loc = useLocation()
  useEffect(() => { setMore(false); setBell(false); setProf(false) }, [loc.pathname])
  const user = sessionStaff ?? db.staff.find((s) => s.id === actingUser(role))
  const canPreview = sessionStaff?.role === 'Management' // only management may preview other roles
  const previewing = sessionStaff && role !== sessionStaff.role
  const signOut = () => { const n = user.name.split(' ')[0]; logout(); navigate('/login', { replace: true }); notify(`Signed out. See you soon, ${n}`) }
  const unread = db.emails.filter((m) => m.folder === 'Inbox' && !m.read).length + db.whatsapp.filter((w) => w.dir === 'in' && !w.seen).length
  const approvals = db.quotations.filter((q) => q.approval?.status === 'Pending')
  const visas = db.bookings.flatMap((b) => (b.coord?.visa ?? []).filter((v) => v.status === 'Requested').map((v) => ({ b, v })))

  const alerts = [
    ...db.bookings.filter((b) => b.status === 'Pending').map((b) => ({ tone: 'info', to: '/bookings', text: `New booking ${b.id} from ${contactName(db, b.contactId)} awaiting confirmation` })),
    ...db.bookings.filter((b) => b.status !== 'Cancelled').map((b) => [b, bookingTotals(db, b)]).filter(([, t]) => t.overdue > 0)
      .map(([b, t]) => ({ tone: 'danger', to: '/payments', text: `${contactName(db, b.contactId)} – ${money(t.overdue, t.cur)} overdue (${b.id})` })),
    ...(unread ? [{ tone: 'warn', to: '/inbox', text: `${unread} unread client message${unread > 1 ? 's' : ''} (email / WhatsApp)` }] : []),
    ...(role === 'Management' ? approvals.map((q) => ({ tone: 'warn', to: `/quotations?q=${q.id}`, text: `Approval needed: special pricing on ${q.id} (${contactName(db, q.contactId)})` })) : []),
    ...visas.map(({ b, v }) => ({ tone: 'info', to: '/coordination', text: `Visa letter requested for ${v.name} (${contactName(db, b.contactId)})` })),
  ]

  const allowed = NAV.flatMap((g) => g.items).filter((i) => can(i.key))
  const tabs = [...TAB_PREF.map((k) => allowed.find((i) => i.key === k)).filter(Boolean), ...allowed.filter((i) => !TAB_PREF.includes(i.key))].slice(0, 4)
  const isActive = (i) => (i.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(i.to))
  const moreActive = !tabs.some(isActive)

  return (
    <div className={`app ${open ? 'nav-open' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo"><img src={logo} alt="Midpoint" /></div>
          <div className="brand-sub">Exhibitions CRM</div>
        </div>
        <nav onClick={() => setOpen(false)}>
          {NAV.map((g) => {
            const items = g.items.filter((i) => can(i.key))
            if (!items.length) return null
            return (
              <div key={g.group} className="nav-group">
                <div className="nav-group-title">{g.group}</div>
                {items.map(({ key, to, label, icon: Icon }) => (
                  <NavLink key={key} to={to} end={to === '/'} className="nav-link">
                    <Icon size={18} /> <span>{label}</span>
                    {key === 'inbox' && unread > 0 && <b className="nav-count">{unread}</b>}
                  </NavLink>
                ))}
              </div>
            )
          })}
          <div className="nav-group">
            <div className="nav-group-title">Client-facing</div>
            <a className="nav-link" href="#/book" target="_blank" rel="noreferrer"><Globe size={18} /> <span>Online Booking Site</span> <ExternalLink size={13} className="nav-ext" /></a>
            <a className="nav-link" href="#/portal" target="_blank" rel="noreferrer"><UserCircle2 size={18} /> <span>Client Portal</span> <ExternalLink size={13} className="nav-ext" /></a>
          </div>
        </nav>
        <div className="sidebar-foot">
          <ShieldCheck size={14} /> {db.countries.filter((c) => c.active).length} countries · multi-currency
        </div>
      </aside>
      <div className="backdrop-nav" onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={20} /></button>
          <Link to="/" className="topbar-logo"><img src={logoColor} alt="Midpoint" /><span>Midpoint</span></Link>
          <div className="topbar-title">{NAV.flatMap((g) => g.items).find((i) => i.to === loc.pathname || (i.to !== '/' && loc.pathname.startsWith(i.to)))?.label ?? 'Dashboard'}</div>
          <div className="topbar-right">
            {canPreview && <label className="role-switch" title="Preview the CRM as a different role">
              <span>View as</span>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>}
            <div className="bell-wrap">
              <button className="icon-btn" onClick={() => { setBell(!bell); setProf(false) }} aria-label="Notifications">
                <Bell size={19} />{alerts.length > 0 && <span className="dot">{alerts.length}</span>}
              </button>
              {bell && (
                <div className="dropdown">
                  <div className="dropdown-title">Notifications</div>
                  {alerts.length === 0 && <div className="muted small" style={{ padding: 6 }}>You’re all caught up.</div>}
                  {alerts.map((n) => (
                    <Link key={n.text} to={n.to} onClick={() => setBell(false)} className={`notif notif-${n.tone}`}>{n.text}</Link>
                  ))}
                </div>
              )}
            </div>
            <div className="bell-wrap">
              <button className={`user-chip profile-btn ${prof ? 'open' : ''}`} onClick={() => { setProf(!prof); setBell(false) }} aria-haspopup="menu" aria-expanded={prof}>
                <Avatar name={user.name} size={32} />
                <div>
                  <div className="user-name">{user.name}</div>
                  <div className="user-role">{previewing ? `Viewing as ${role}` : role}</div>
                </div>
                <ChevronDown size={15} className="profile-caret" />
              </button>
              {prof && (
                <div className="dropdown profile-menu" role="menu">
                  <div className="profile-menu-head">
                    <Avatar name={user.name} size={42} />
                    <div style={{ minWidth: 0 }}><div className="strong">{user.name}</div><div className="muted small">{user.email}</div><span className="badge badge-gray" style={{ marginTop: 4 }}>{sessionStaff?.role ?? role}</span></div>
                  </div>
                  {previewing && <button className="profile-item" onClick={() => { setRole(sessionStaff.role); setProf(false) }}><Eye size={16} /> Stop previewing ({role})</button>}
                  {can('settings') && <Link className="profile-item" to="/settings" onClick={() => setProf(false)}><Settings size={16} /> Settings</Link>}
                  <a className="profile-item" href="#/portal" target="_blank" rel="noreferrer"><UserCircle2 size={16} /> Client portal</a>
                  <button className="profile-item danger" onClick={signOut}><LogOut size={16} /> Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="content" onClick={() => { if (bell) setBell(false); if (prof) setProf(false) }}>
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Main">
        {tabs.map((i) => {
          const Icon = i.icon
          return (
            <NavLink key={i.key} to={i.to} end={i.to === '/'} className="bn-item" onClick={() => setMore(false)}>
              <span className="bn-icon"><Icon size={21} />{i.key === 'inbox' && unread > 0 && <b className="bn-badge">{unread}</b>}</span>
              <span className="bn-label">{SHORT[i.key] ?? i.label}</span>
            </NavLink>
          )
        })}
        <button className={`bn-item ${more || moreActive ? 'active' : ''}`} onClick={() => setMore(!more)}>
          <span className="bn-icon">{more ? <X size={21} /> : <LayoutGrid size={21} />}</span>
          <span className="bn-label">More</span>
        </button>
      </nav>

      {more && <div className="sheet-backdrop" onClick={() => setMore(false)} />}
      <div className={`more-sheet ${more ? 'open' : ''}`} aria-hidden={!more}>
        <div className="sheet-grip" />
        <div className="sheet-user">
          <Avatar name={user.name} size={40} />
          <div className="grow"><div className="user-name">{user.name}</div><div className="user-role">{role}</div></div>
          {canPreview && <label className="sheet-role">
            <span>View as</span>
            <select value={role} onChange={(e) => setRole(e.target.value)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
          </label>}
        </div>
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(i.key))
          if (!items.length) return null
          return (
            <div key={g.group} className="sheet-group">
              <div className="sheet-group-title">{g.group}</div>
              <div className="sheet-grid">
                {items.map(({ key, to, label, icon: Icon }) => (
                  <NavLink key={key} to={to} end={to === '/'} className="sheet-tile" onClick={() => setMore(false)}>
                    <span className="sheet-tile-icon"><Icon size={20} /></span><span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
        <div className="sheet-group">
          <div className="sheet-group-title">Client-facing</div>
          <div className="sheet-grid">
            <a className="sheet-tile" href="#/book" target="_blank" rel="noreferrer"><span className="sheet-tile-icon"><Globe size={20} /></span><span>Booking site</span></a>
            <a className="sheet-tile" href="#/portal" target="_blank" rel="noreferrer"><span className="sheet-tile-icon"><UserCircle2 size={20} /></span><span>Client portal</span></a>
          </div>
        </div>
        <button className="btn sheet-signout" onClick={signOut}><LogOut size={16} /> Sign out</button>
      </div>
    </div>
  )
}

export function Restricted({ module, children }) {
  const { can, role } = useStore()
  if (can(module)) return children
  return (
    <div className="restricted">
      <ShieldCheck size={42} />
      <h2>Access restricted</h2>
      <p>The <b>{role}</b> role does not have permission to open this module.</p>
    </div>
  )
}
