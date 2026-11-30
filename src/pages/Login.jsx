import { useState } from 'react'
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertTriangle } from 'lucide-react'
import { useStore, DEMO_PASSWORD } from '../store'
import { company } from '../data'
import { initials } from '../utils'
import logo from '../assets/midpoint-logo.png'

// Staff sign-in for the CRM (demo: every active staff email + the shared demo password).
export default function Login() {
  const { db, session, login, notify } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const back = loc.state?.from && loc.state.from !== '/login' ? loc.state.from : '/'
  if (session) return <Navigate to={back} replace />

  const submit = (e) => {
    e.preventDefault()
    if (!email.trim() || !password) return setErr('Enter your email and password')
    const error = login(email, password)
    if (error) return setErr(error)
    const st = db.staff.find((s) => s.email.toLowerCase() === email.trim().toLowerCase())
    notify(`Welcome back, ${st.name.split(' ')[0]}`)
    nav(back, { replace: true })
  }
  const pick = (s) => { setEmail(s.email); setPassword(DEMO_PASSWORD); setErr('') }

  return (
    <div className="sl">
      <main className="sl-main">
        <form className="pl-form sl-box" onSubmit={submit}>
          <img src={logo} alt="Midpoint" className="sl-logo" />
          <h2>Staff sign in</h2>
          <p className="muted">Sign in with your work email to open the CRM.</p>
          <label className="pl-input"><Mail size={17} /><input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} placeholder="you@greenstage.ae" autoComplete="username" aria-label="Work email" autoFocus /></label>
          <label className="pl-input"><Lock size={17} />
            <input type={show ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); setErr('') }} placeholder="Password" autoComplete="current-password" aria-label="Password" />
            <button type="button" className="pl-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </label>
          {err && <div className="pl-error"><AlertTriangle size={15} /> {err}</div>}
          <button className="btn btn-primary pl-submit">Sign in <ArrowRight size={16} /></button>
          <div className="pl-divider"><span>Demo staff · password {DEMO_PASSWORD}</span></div>
          <div className="pl-demo">
            {db.staff.filter((s) => s.active).map((s) => (
              <button type="button" key={s.id} className={email === s.email ? 'on' : ''} onClick={() => pick(s)}>
                <span className="pl-demo-av">{initials(s.name)}</span><span className="grow"><b>{s.name}</b><small>{s.role} · {s.email}</small></span>
              </button>
            ))}
          </div>
        </form>
        <div className="sl-foot">© {new Date().getFullYear()} {company.name} · <Link to="/portal">Client portal</Link></div>
      </main>
    </div>
  )
}
