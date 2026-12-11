import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelRequest, createRequest, useData, useNow, useSessionUser } from '../lib/store.js'
import { km, fmtQty, fmtTime, fmtDay, timeAgo, UNITS, NGO_RADIUS_KM, HOUR } from '../lib/logic.js'
import { Avatar, Empty, Icon, Timer } from '../components/ui.jsx'
import { ContactButtons } from '../components/Chat.jsx'

export function nearbyRequests(data, provider, now) {
  return data.requests
    .filter((r) => r.status === 'open' && now <= r.neededBy)
    .map((r) => ({ ...r, ngo: data.users.find((u) => u.id === r.ngoId) }))
    .filter((r) => km(r.ngo.location, provider.location) <= NGO_RADIUS_KM)
    .sort((a, b) => a.neededBy - b.neededBy)
}

const STATUS = {
  open: ['Waiting for a kitchen', 'butter'], matched: ['Matched', 'sky'], fulfilled: ['Fulfilled', 'mint'],
  expired: ['Expired', 'peach'], cancelled: ['Cancelled', 'line'],
}

export function RequestCard({ request: r, viewer, now, data }) {
  const ngo = data.users.find((u) => u.id === r.ngoId)
  const isProvider = viewer.role === 'provider'
  const provider = r.providerId && data.users.find((u) => u.id === r.providerId)
  const [label, tone] = STATUS[r.status]
  return (
    <article className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="row nowrap start">
        <Avatar user={ngo} />
        <div className="grow">
          <div className="strong">{ngo.org}</div>
          <div className="tiny muted">{ngo.orgType}, {ngo.location.area}{isProvider ? `, ${km(ngo.location, viewer.location).toFixed(1)} km away` : ''}</div>
        </div>
        {r.status !== 'open' && <span className={`chip chip-${tone}`}>{label}</span>}
      </div>
      <div className="row between">
        <div className="qty-line"><b>{fmtQty(r.qty, r.unit)}</b><span className="small muted">by {fmtTime(r.neededBy)}{r.diet === 'veg' ? ', veg only' : ''}</span></div>
        {r.status === 'open' && <Timer until={r.neededBy} from={r.createdAt} now={now} />}
      </div>
      {r.note && <p className="small muted">{r.note}</p>}
      {provider && <p className="small">Answered by <span className="strong">{provider.org}</span>.</p>}
      <div className="listing-actions">
        {isProvider && r.status === 'open' && (
          <>
            <Link to={`/app/new?request=${r.id}`} className="btn btn-primary btn-sm"><Icon name="plus" size={15} /> Offer food</Link>
            <ContactButtons me={viewer} other={ngo} subject={{ type: 'request', id: r.id }} />
          </>
        )}
        {!isProvider && r.status === 'open' && <button className="btn btn-quiet btn-sm" onClick={() => confirm('Cancel this request?') && cancelRequest(r.id)}>Cancel request</button>}
        {!isProvider && r.status === 'matched' && <Link to="/app/pickups" className="btn btn-sky btn-sm">See pickup pass</Link>}
        {!isProvider && provider && ['matched', 'fulfilled'].includes(r.status) && <ContactButtons me={viewer} other={provider} subject={{ type: 'listing', id: r.listingId }} />}
      </div>
    </article>
  )
}

function NewRequest({ user, now }) {
  const pad = (n) => String(n).padStart(2, '0')
  const inThree = new Date(now + 3 * HOUR)
  const [f, setF] = useState({ qty: user.needToday || 30, unit: 'plates', diet: 'veg', by: `${pad(inThree.getHours())}:${pad(inThree.getMinutes())}`, note: '' })
  const [error, setError] = useState('')
  const [ok, setOk] = useState(null)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const submit = (e) => {
    e.preventDefault()
    const [h, m] = f.by.split(':').map(Number)
    const d = new Date(now); d.setHours(h, m, 0, 0)
    let neededBy = d.getTime()
    if (neededBy < now) neededBy += 24 * HOUR
    const res = createRequest(user.id, { qty: f.qty, unit: f.unit, diet: f.diet, neededBy, note: f.note })
    if (res.error) return setError(res.error)
    setError('')
    setOk(res.alerted)
  }
  return (
    <form className="panel stack" onSubmit={submit}>
      <div>
        <h3>Ask kitchens for food</h3>
        <p className="small muted" style={{ marginTop: 4 }}>Kitchens within {NGO_RADIUS_KM} km are alerted. When one offers food, your share is reserved for you automatically.</p>
      </div>
      <div className="form-grid">
        <div className="field"><span>How much</span>
          <div className="row nowrap" style={{ '--gap': '8px' }}>
            <input className="input num" type="number" min="1" step="any" required value={f.qty} onChange={(e) => set('qty', e.target.value)} style={{ maxWidth: 110 }} />
            <div className="segmented" role="group" aria-label="Unit">
              {Object.keys(UNITS).map((u) => <button type="button" key={u} aria-pressed={f.unit === u} onClick={() => set('unit', u)}>{UNITS[u].many}</button>)}
            </div>
          </div>
        </div>
        <label className="field"><span>Needed by</span>
          <input className="input" type="time" required value={f.by} onChange={(e) => set('by', e.target.value)} />
        </label>
      </div>
      <div className="field"><span>Diet</span>
        <div className="segmented" role="group" aria-label="Diet">
          <button type="button" aria-pressed={f.diet === 'veg'} onClick={() => set('diet', 'veg')}>Veg only</button>
          <button type="button" aria-pressed={f.diet === 'any'} onClick={() => set('diet', 'any')}>Veg or non-veg</button>
        </div>
      </div>
      <label className="field"><span>Note for kitchens</span>
        <textarea className="input" value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="Who it’s for, food that works best, any allergies to avoid" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {ok != null && <div className="callout tint-mint"><Icon name="check" /><p className="small">Request posted. {ok} kitchen{ok === 1 ? '' : 's'} nearby {ok === 1 ? 'was' : 'were'} alerted.</p></div>}
      <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Post request</button>
    </form>
  )
}

export default function Requests() {
  const data = useData()
  const user = useSessionUser()
  const now = useNow(1000)

  if (user.role === 'provider') {
    const list = nearbyRequests(data, user, now)
    return (
      <>
        <div className="page-head">
          <div>
            <h1>NGO requests</h1>
            <p>NGOs within {NGO_RADIUS_KM} km asking for food. Offer some, and their share is reserved for them the moment you post. Anything extra stays open to others.</p>
          </div>
        </div>
        {list.length === 0
          ? <Empty title="No open requests near you">When an NGO nearby asks for food, you’ll get an alert and it will show up here.</Empty>
          : <div className="cards">{list.map((r) => <RequestCard key={r.id} request={r} viewer={user} now={now} data={data} />)}</div>}
      </>
    )
  }

  const mine = data.requests.filter((r) => r.ngoId === user.id).sort((a, b) => b.createdAt - a.createdAt)
  const open = mine.find((r) => r.status === 'open')
  return (
    <>
      <div className="page-head">
        <div>
          <h1>My requests</h1>
          <p>Need food that nobody has listed yet? Ask the kitchens near you.</p>
        </div>
      </div>
      <div className="split">
        {open ? (
          <div className="stack">
            <h3>Open request</h3>
            <RequestCard request={open} viewer={user} now={now} data={data} />
            <p className="small muted">You can have one open request at a time. Cancel it to post a different one.</p>
          </div>
        ) : user.verified ? <NewRequest user={user} now={now} /> : (
          <div className="callout tint-peach"><Icon name="alert" /><p className="small">You can post requests once an admin verifies your NGO.</p></div>
        )}
        <div className="stack">
          <h3>History</h3>
          {mine.filter((r) => r !== open).length === 0 && <p className="small muted">Your past requests will appear here.</p>}
          {mine.filter((r) => r !== open).map((r) => (
            <div key={r.id} className="panel panel-tight row between">
              <div>
                <span className="strong">{fmtQty(r.qty, r.unit)}</span>
                <div className="tiny muted">{fmtDay(r.createdAt)}, posted {timeAgo(r.createdAt, now)}</div>
              </div>
              <div className="row" style={{ '--gap': '6px' }}>
                {r.status === 'matched' && <Link to="/app/pickups" className="btn btn-sm">Pickup pass</Link>}
                <span className={`chip chip-${STATUS[r.status][1]}`}>{STATUS[r.status][0]}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
