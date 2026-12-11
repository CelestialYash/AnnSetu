import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { login, signup, useData } from '../lib/store.js'
import { AREAS, DEMO_ACCOUNTS, DEMO_PASSWORD } from '../lib/seed.js'
import { Avatar, Icon, ROLE } from '../components/ui.jsx'

const ORG_TYPES = {
  provider: ['Restaurant', 'Hostel', 'Canteen', 'College mess', 'Event caterer', 'Hotel', 'Other'],
  ngo: ['Food bank', 'Shelter', 'Community kitchen', 'Community fridge', 'Children’s NGO', 'Other'],
}

const ROLES = {
  provider: { title: 'Food provider', line: 'Restaurant, hostel, canteen or caterer with surplus', after: 'With a valid 14-digit FSSAI licence number you can post straight away.' },
  ngo: { title: 'NGO', line: 'Shelter, food bank or community kitchen', after: 'An admin checks your registration number before you can reserve food. You can browse while you wait.' },
  volunteer: { title: 'Volunteer', line: 'Collect food nobody else could reach', after: 'We verify your ID before your first pickup and keep only its last four digits.' },
}

function SignIn() {
  const nav = useNavigate()
  const data = useData()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async (e, p) => {
    setBusy(true); setError('')
    const res = await login(e, p)
    setBusy(false)
    if (res.error) return setError(res.error)
    nav('/app')
  }
  return (
    <div className="stack" style={{ '--gap': '20px' }}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); go(email, password) }}>
        <label className="field"><span>Email</span>
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field"><span>Password</span>
          <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <div className="divider">or try a demo account</div>
      <div className="demo-accounts">
        {DEMO_ACCOUNTS.map((a) => {
          const u = data.users.find((x) => x.email === a.email)
          return (
            <button key={a.email} className="demo-account" disabled={busy} onClick={() => go(a.email, DEMO_PASSWORD)}>
              <Avatar user={u} size={30} />
              <span className="grow" style={{ minWidth: 0 }}>
                <span className="small strong" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.label}</span>
                <span className="tiny muted">{ROLE[a.role].label}</span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="tiny faint" style={{ textAlign: 'center' }}>Demo accounts use the password {DEMO_PASSWORD}. Each browser tab keeps its own sign-in.</p>
    </div>
  )
}

function Register({ initialRole }) {
  const nav = useNavigate()
  const [role, setRole] = useState(initialRole)
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', org: '', orgType: '', area: 'Shivajinagar', fssai: '', regNo: '', needToday: 30, idType: 'Aadhaar', idNumber: '', vehicle: 'Scooter', radiusKm: 8 })
  const [error, setError] = useState('')
  const [otp, setOtp] = useState(null)
  const [entered, setEntered] = useState(['', '', '', '', '', ''])
  const [geo, setGeo] = useState(null)
  const boxes = useRef([])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const validate = () => {
    if (f.password.length < 8) return 'Use a password with at least 8 characters.'
    if (!/^\d{10}$/.test(f.phone.replace(/\D/g, '').slice(-10))) return 'Enter a 10-digit mobile number.'
    if (role === 'provider' && !/^\d{14}$/.test(f.fssai.replace(/\s/g, ''))) return 'An FSSAI licence number has 14 digits.'
    if (role === 'ngo' && !f.regNo.trim()) return 'Enter your NGO registration number (NGO Darpan ID or trust registration).'
    if (role === 'volunteer') {
      const digits = f.idNumber.replace(/\s/g, '')
      if (f.idType === 'Aadhaar' && !/^\d{12}$/.test(digits)) return 'An Aadhaar number has 12 digits.'
      if (digits.length < 6) return 'Enter your full ID number so we can verify it.'
    }
    return ''
  }

  const submit = (e) => {
    e.preventDefault()
    const v = validate()
    if (v) return setError(v)
    setError('')
    setOtp(String(Math.floor(100000 + Math.random() * 900000)))
    setTimeout(() => boxes.current[0]?.focus(), 50)
  }

  const finish = async () => {
    if (entered.join('') !== otp) return setError('That code doesn’t match. Check the code sent to your phone.')
    const location = geo || { ...AREAS[f.area], area: f.area }
    const base = { role, name: f.name.trim(), email: f.email.trim(), phone: f.phone, password: f.password, location }
    const extra = role === 'provider' ? { org: f.org.trim(), orgType: f.orgType || 'Other', fssai: f.fssai.replace(/\s/g, '') }
      : role === 'ngo' ? { org: f.org.trim(), orgType: f.orgType || 'Other', regNo: f.regNo.trim(), needToday: Number(f.needToday) || 20 }
      : { idType: f.idType, idLast4: f.idNumber.replace(/\s/g, '').slice(-4), vehicle: f.vehicle, radiusKm: Number(f.radiusKm) }
    const res = await signup({ ...base, ...extra })
    if (res.error) { setOtp(null); return setError(res.error) }
    nav('/app')
  }

  const locate = () => navigator.geolocation?.getCurrentPosition(
    (p) => setGeo({ lat: p.coords.latitude, lng: p.coords.longitude, area: 'My location' }),
    () => setError('Location access was blocked. Choose your area from the list instead.'),
  )

  const typeOtp = (i, val) => {
    const d = val.replace(/\D/g, '')
    if (d.length > 1) { setEntered(d.slice(0, 6).split('').concat(Array(6).fill('')).slice(0, 6)); boxes.current[Math.min(5, d.length)]?.focus(); return }
    const next = [...entered]; next[i] = d; setEntered(next)
    if (d && i < 5) boxes.current[i + 1]?.focus()
  }

  if (otp) {
    return (
      <div className="stack" style={{ '--gap': '18px' }}>
        <div>
          <h3>Check your phone</h3>
          <p className="small muted" style={{ marginTop: 4 }}>We sent a 6-digit code to {f.phone}.</p>
        </div>
        <div className="callout tint-butter">
          <Icon name="alert" />
          <p className="small">Demo mode doesn’t send texts. Your code is <span className="num" style={{ letterSpacing: '.1em' }}>{otp}</span>.</p>
        </div>
        <div className="otp" role="group" aria-label="Verification code">
          {entered.map((v, i) => (
            <input key={i} ref={(el) => (boxes.current[i] = el)} className="input" inputMode="numeric" maxLength={6} value={v}
              aria-label={`Digit ${i + 1}`} onChange={(e) => typeOtp(i, e.target.value)}
              onKeyDown={(e) => e.key === 'Backspace' && !v && i > 0 && boxes.current[i - 1]?.focus()} />
          ))}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn btn-primary btn-lg" onClick={finish}>Verify and create account</button>
          <button className="btn btn-quiet" onClick={() => { setOtp(null); setEntered(['', '', '', '', '', '']); setError('') }}>Edit details</button>
        </div>
      </div>
    )
  }

  return (
    <form className="stack" style={{ '--gap': '18px' }} onSubmit={submit}>
      <div className="field">
        <span>I’m joining as</span>
        <div className="role-pick" role="group" aria-label="I am joining as">
          {Object.entries(ROLES).map(([r, info]) => (
            <button key={r} type="button" aria-pressed={role === r} onClick={() => { setRole(r); setError('') }}>
              <span className="ico" style={{ background: `var(--${ROLE[r].tone})`, color: `var(--${ROLE[r].tone}-ink)` }}><Icon name={ROLE[r].icon} size={17} /></span>
              <span className="strong small">{info.title}</span>
              <span className="tiny muted">{info.line}</span>
            </button>
          ))}
        </div>
      </div>

      {role !== 'volunteer' && (
        <div className="form-grid">
          <label className="field"><span>{role === 'provider' ? 'Business name' : 'Organisation name'}</span>
            <input className="input" required value={f.org} onChange={set('org')} placeholder={role === 'provider' ? 'Sahyadri Boys Hostel' : 'Annapurna Food Bank'} />
          </label>
          <label className="field"><span>Type</span>
            <select className="input" required value={f.orgType} onChange={set('orgType')}>
              <option value="" disabled>Choose one</option>
              {ORG_TYPES[role].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
      )}
      <div className="form-grid">
        <label className="field"><span>{role === 'volunteer' ? 'Full name (as on your ID)' : 'Contact person'}</span>
          <input className="input" required autoComplete="name" value={f.name} onChange={set('name')} />
        </label>
        <label className="field"><span>Mobile number</span>
          <input className="input" required type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="98220 12345" />
        </label>
        <label className="field"><span>Email</span>
          <input className="input" required type="email" autoComplete="email" value={f.email} onChange={set('email')} />
        </label>
        <label className="field"><span>Password</span>
          <input className="input" required type="password" autoComplete="new-password" value={f.password} onChange={set('password')} placeholder="At least 8 characters" />
        </label>
      </div>

      {role === 'provider' && (
        <label className="field"><span>FSSAI licence number</span>
          <input className="input" required inputMode="numeric" value={f.fssai} onChange={set('fssai')} placeholder="14 digits" />
          <small>Printed on your food licence or registration certificate.</small>
        </label>
      )}
      {role === 'ngo' && (
        <div className="form-grid">
          <label className="field"><span>Registration number</span>
            <input className="input" required value={f.regNo} onChange={set('regNo')} placeholder="NGO Darpan ID or trust reg. no." />
          </label>
          <label className="field"><span>Meals you need on a typical day</span>
            <input className="input" type="number" min="1" required value={f.needToday} onChange={set('needToday')} />
          </label>
        </div>
      )}
      {role === 'volunteer' && (
        <div className="form-grid">
          <label className="field"><span>ID type</span>
            <select className="input" value={f.idType} onChange={set('idType')}>
              <option>Aadhaar</option><option>Driving licence</option><option>Voter ID</option>
            </select>
          </label>
          <label className="field"><span>ID number</span>
            <input className="input" required value={f.idNumber} onChange={set('idNumber')} autoComplete="off" />
          </label>
          <label className="field"><span>How you’ll travel</span>
            <select className="input" value={f.vehicle} onChange={set('vehicle')}>
              <option>Bike</option><option>Scooter</option><option>Car</option><option>On foot</option>
            </select>
          </label>
          <label className="field"><span>Alert me within {f.radiusKm} km</span>
            <input type="range" min="2" max="20" value={f.radiusKm} onChange={set('radiusKm')} />
          </label>
        </div>
      )}

      <div className="field"><span>Area</span>
        <div className="row nowrap" style={{ '--gap': '8px' }}>
          <select className="input" value={geo ? '' : f.area} onChange={(e) => { setGeo(null); set('area')(e) }} aria-label="Area">
            {geo && <option value="">My current location</option>}
            {Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}
          </select>
          <button type="button" className="btn" onClick={locate}><Icon name="pin" size={16} /> Use my location</button>
        </div>
      </div>

      <div className="callout tint-mint"><Icon name="shield" /><p className="small">{ROLES[role].after}</p></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary btn-lg" type="submit">Send verification code</button>
    </form>
  )
}

function AuthPage({ initial }) {
  const [params] = useSearchParams()
  const [tab, setTab] = useState(initial)
  const role = ['provider', 'ngo', 'volunteer'].includes(params.get('role')) ? params.get('role') : 'provider'
  return (
    <main className="auth-page">
      <div className="auth-head">
        <h1>{tab === 'login' ? 'Welcome back' : 'Join AnnSetu'}</h1>
        <p>{tab === 'login' ? 'Sign in to post surplus food, reserve it for your NGO, or see where a volunteer is needed.' : 'Kitchens, NGOs and volunteers working together so good food doesn’t go to waste.'}</p>
      </div>
      <div className="auth-card">
        <div className="auth-tabs" role="group" aria-label="Account">
          <button aria-pressed={tab === 'login'} onClick={() => setTab('login')}>Sign in</button>
          <button aria-pressed={tab === 'join'} onClick={() => setTab('join')}>Create account</button>
        </div>
        {tab === 'login' ? <SignIn /> : <Register initialRole={role} />}
      </div>
    </main>
  )
}

export const Login = () => <AuthPage initial="login" />
export const Join = () => <AuthPage initial="join" />
