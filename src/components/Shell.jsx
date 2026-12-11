import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useData, useSessionUser, useNow, logout, markAllRead, advanceClock, resetDemo, switchUser, onSyncError } from '../lib/store.js'
import { timeAgo, fmtDuration, threadsFor } from '../lib/logic.js'
import { Avatar, Icon, ROLE } from './ui.jsx'

export function Logo() {
  return (
    <Link to="/" className="brand" aria-label="AnnSetu home">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--brand)" />
        <path d="M8 17h16a8 8 0 0 1-16 0Z" fill="var(--butter)" />
        <path d="M12 13c0-1.6 1.2-2 1.2-3.6M17 13c0-1.6 1.2-2 1.2-3.6" stroke="var(--mint)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
      AnnSetu
    </Link>
  )
}

const NAV = {
  provider: [['/app', 'Dashboard', 'home'], ['/app/new', 'Post food', 'plus'], ['/app/requests', 'NGO requests', 'hand'], ['/app/messages', 'Messages', 'chat'], ['/app/impact', 'Impact', 'chart']],
  ngo: [['/app', 'Find food', 'search'], ['/app/pickups', 'My pickups', 'box'], ['/app/requests', 'My requests', 'hand'], ['/app/messages', 'Messages', 'chat'], ['/app/impact', 'Impact', 'chart']],
  volunteer: [['/app', 'Help needed', 'bike'], ['/app/pickups', 'My runs', 'box'], ['/app/messages', 'Messages', 'chat'], ['/app/impact', 'Impact', 'chart']],
  admin: [['/app', 'Verification', 'shield'], ['/app/impact', 'Impact', 'chart']],
}

const SHORT = { 'Find food': 'Find', 'My pickups': 'Pickups', 'My requests': 'Requests', 'My runs': 'Runs', 'Help needed': 'Help', 'NGO requests': 'Requests', 'Post food': 'Post', Dashboard: 'Home', Verification: 'Verify' }

export function PublicTopBar() {
  const user = useSessionUser()
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <Logo />
        <nav className="toplinks hide-mobile" aria-label="Main">
          <NavLink to="/impact">Impact</NavLink>
        </nav>
        <div className="grow" />
        {user ? (
          <Link to="/app" className="btn btn-primary btn-sm">Open dashboard</Link>
        ) : (
          <>
            <Link to="/login" className="btn btn-quiet btn-sm">Sign in</Link>
            <Link to="/join" className="btn btn-primary btn-sm">Create account</Link>
          </>
        )}
      </div>
    </header>
  )
}

export function AppShell({ children }) {
  const user = useSessionUser()
  const data = useData()
  const nav = useNavigate()
  const links = NAV[user.role]
  const unreadMsgs = threadsFor(user.id, data.messages).reduce((s, t) => s + t.unread, 0)
  const counts = { '/app/messages': unreadMsgs }
  return (
    <div className="app">
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Main">
          <div className="side-nav">
            {links.map(([to, label, icon]) => (
              <NavLink key={to} to={to} end>
                <Icon name={icon} /> {label}
                {counts[to] > 0 && <span className="count">{counts[to]}</span>}
              </NavLink>
            ))}
          </div>
        </nav>
        <DemoTools />
        <div className="side-user">
          <Avatar user={user} />
          <div className="grow" style={{ lineHeight: 1.25, minWidth: 0 }}>
            <div className="strong small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.org || user.name}</div>
            <div className="tiny muted">{ROLE[user.role].label}{!user.verified && ', pending'}</div>
          </div>
          <button className="btn btn-quiet btn-icon btn-sm" onClick={async () => { await logout(); nav('/') }} aria-label="Sign out" title="Sign out"><Icon name="out" size={16} /></button>
        </div>
      </aside>
      <div className="main">
        <header className="main-head">
          <span className="mobile-only"><Logo /></span>
          <div className="grow" />
          <span className={`chip chip-${ROLE[user.role].tone} hide-mobile`}><Icon name={ROLE[user.role].icon} size={13} /> {ROLE[user.role].label}</span>
          <Bell user={user} />
          <button className="btn btn-quiet btn-icon mobile-only" onClick={async () => { await logout(); nav('/') }} aria-label="Sign out"><Icon name="out" /></button>
        </header>
        <main className="content">{children}</main>
      </div>
      <div className="mobile-only"><DemoTools /></div>
      <nav className="mobile-nav mobile-only" aria-label="Main">
        {links.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end>
            <Icon name={icon} size={20} /> {SHORT[label] || label}
            {counts[to] > 0 && <span className="bell-count" style={{ top: 2, right: '22%' }}>{counts[to]}</span>}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function Bell({ user }) {
  const data = useData()
  const now = useNow(30000)
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const mine = data.notifications.filter((n) => n.userId === user.id).sort((a, b) => b.at - a.at)
  const unread = mine.filter((n) => !n.read).length
  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  return (
    <div className="bell" ref={ref}>
      <button className="btn btn-quiet btn-icon" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" size={20} />
      </button>
      {unread > 0 && <span className="bell-count">{unread}</span>}
      {open && (
        <div className="popover" role="region" aria-label="Notifications">
          <div className="row between" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
            <h4>Notifications</h4>
            {unread > 0 && <button className="btn btn-quiet btn-sm" onClick={() => markAllRead(user.id)}>Mark all read</button>}
          </div>
          {mine.length === 0 && <p className="muted small" style={{ padding: 16 }}>Nothing yet. Alerts about food near you show up here.</p>}
          {mine.slice(0, 30).map((n) => (
            <button key={n.id} className={`notif${n.read ? '' : ' unread'}`} onClick={() => { if (n.link) nav(n.link); setOpen(false) }}>
              <span className="notif-dot" style={{ background: `var(--${n.tone || 'mint'}-ink, var(--brand))` }} />
              <span>
                <span className="small" style={{ display: 'block' }}>{n.text}</span>
                <span className="tiny faint">{timeAgo(n.at, now)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Shows a toast for each notification that arrives while this tab is open.
export function Toasts() {
  const data = useData()
  const user = useSessionUser()
  const nav = useNavigate()
  const seen = useRef(null)
  const [items, setItems] = useState([])
  useEffect(() => { seen.current = null }, [user?.id])
  // A change that Firestore rejected (usually someone else got there first) shows as a toast.
  useEffect(() => onSyncError((text) => {
    const id = `err${Date.now()}`
    setItems((x) => [...x, { id, text, tone: 'rose' }].slice(-4))
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 9000)
  }), [])
  useEffect(() => {
    if (!user) return
    const mine = data.notifications.filter((n) => n.userId === user.id)
    if (!seen.current) { seen.current = new Set(mine.map((n) => n.id)); return }
    const fresh = mine.filter((n) => !seen.current.has(n.id) && !n.read)
    mine.forEach((n) => seen.current.add(n.id))
    if (!fresh.length) return
    setItems((x) => [...x, ...fresh].slice(-4))
    fresh.forEach((n) => setTimeout(() => setItems((x) => x.filter((i) => i.id !== n.id)), 7000))
  }, [data, user])
  return (
    <div className="toasts" aria-live="polite">
      {items.map((n) => (
        <div key={n.id} className="toast">
          <span className="notif-dot" style={{ background: `var(--${n.tone || 'mint'}-ink, var(--brand))` }} />
          <div className="grow">
            <p className="small">{n.text}</p>
            {n.link && <button className="btn btn-quiet btn-sm" style={{ padding: 0, marginTop: 4, color: 'var(--brand)' }} onClick={() => { nav(n.link); setItems((x) => x.filter((i) => i.id !== n.id)) }}>{n.threadId ? 'Reply' : 'View'}</button>}
          </div>
          <button className="btn btn-quiet btn-icon btn-sm" aria-label="Dismiss" onClick={() => setItems((x) => x.filter((i) => i.id !== n.id))}><Icon name="close" size={14} /></button>
        </div>
      ))}
    </div>
  )
}

// Hackathon demo helpers: jump the shared clock forward, switch persona, reset data.
export function DemoTools() {
  const data = useData()
  const user = useSessionUser()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState('')
  const run = async (label, fn) => {
    setBusy(label)
    const res = await fn()
    setBusy('')
    if (res?.error) alert(res.error)
    return res
  }
  return (
    <div className="demo-fab">
      {open && (
        <div className="demo-panel">
          <div className="row between">
            <h4>Demo tools</h4>
            <span className="chip chip-line">Clock {data.clockOffset ? `+${fmtDuration(data.clockOffset)}` : 'live'}</span>
          </div>
          <p className="tiny muted">Open a second tab and sign in as someone else to watch changes sync live.</p>
          <div className="field">
            <span className="small">Skip time ahead</span>
            <div className="row" style={{ '--gap': '6px' }}>
              {[10, 20, 45].map((m) => <button key={m} className="btn btn-sm" onClick={() => { const r = advanceClock(m); if (r.error) alert(r.error) }}>+{m} min</button>)}
            </div>
            <small>Triggers volunteer alerts, no-shows and expiry.</small>
          </div>
          <label className="field">
            <span className="small">Act as</span>
            <select className="input" value={user?.id || ''} disabled={!!busy} onChange={async (e) => { const r = await run('switch', () => switchUser(e.target.value)); if (r?.ok) nav('/app') }}>
              <option value="" disabled>Choose a person</option>
              {['provider', 'ngo', 'volunteer', 'admin'].map((g) => (
                <optgroup key={g} label={ROLE[g].label}>
                  {data.users.filter((u) => u.role === g).map((u) => <option key={u.id} value={u.id}>{u.org || u.name}{u.verified ? '' : ' (unverified)'}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <button className="btn btn-danger btn-sm" disabled={!!busy} onClick={() => { if (confirm('Reset all demo data for everyone to the starting state?')) run('reset', resetDemo) }}>{busy === 'reset' ? 'Resetting…' : 'Reset demo data'}</button>
        </div>
      )}
      <button className="btn btn-sm" onClick={() => setOpen(!open)} aria-expanded={open} style={{ width: '100%' }}>
        <Icon name="sliders" size={15} /> Demo tools
      </button>
    </div>
  )
}
