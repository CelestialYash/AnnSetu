import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelReservation, confirmDelivery, useData, useNow, useSessionUser } from '../lib/store.js'
import { fmtDay, fmtTime, fmtQty, toMeals, fmtNum } from '../lib/logic.js'
import { Avatar, Empty, Icon, Modal, Steps, Timer } from '../components/ui.jsx'
import { PickupPass } from '../components/Pass.jsx'
import { ContactButtons } from '../components/Chat.jsx'

const CHECKS = [
  ['look', 'Looks fresh', 'No mould, discolouration or separation'],
  ['smell', 'Smells normal', 'No sour or off smell'],
  ['temp', 'Right temperature', 'Hot food is still hot, chilled food is still cold'],
  ['pack', 'Covered and clean', 'Containers are closed and undamaged'],
]

function DeliverModal({ claim, listing, onClose }) {
  const [checks, setChecks] = useState({ look: false, smell: false, temp: false, pack: false })
  const [meals, setMeals] = useState(Math.round(toMeals(claim.qty, listing.unit)))
  const [issue, setIssue] = useState('')
  const [error, setError] = useState('')
  const allOk = Object.values(checks).every(Boolean)
  const submit = (flag) => {
    if (flag && !issue.trim()) return setError('Describe what was wrong so the kitchen can fix it.')
    const res = confirmDelivery(claim.id, { checks, mealsServed: meals, issue: issue.trim() })
    if (res.error) return setError(res.error)
    onClose()
  }
  return (
    <Modal title="Check the food, then confirm" sub={`${fmtQty(claim.qty, listing.unit)} of ${listing.title}`} onClose={onClose}>
      <div className="stack">
        <p className="small muted">Check every item before serving. If anything fails, don’t serve the food. Report it instead.</p>
        {CHECKS.map(([k, label, hint]) => (
          <label key={k} className="check">
            <input type="checkbox" checked={checks[k]} onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })} />
            <span><b style={{ display: 'block' }}>{label}</b><span className="tiny muted">{hint}</span></span>
          </label>
        ))}
        {allOk ? (
          <>
            <label className="field"><span>People served</span>
              <input className="input num" type="number" min="0" value={meals} onChange={(e) => setMeals(e.target.value)} style={{ maxWidth: 140, fontSize: '1.2rem' }} />
              <small>Your best count. It goes on the impact board.</small>
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg" onClick={() => submit(false)}>Mark as delivered</button>
          </>
        ) : (
          <>
            <label className="field"><span>Something wrong? Tell the kitchen</span>
              <textarea className="input" value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="Rice smelled sour, containers were open" />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="row">
              <button className="btn btn-danger" onClick={() => submit(true)}>Report a problem, don’t serve</button>
              <span className="small muted">Tick all four checks to mark it delivered.</span>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

const HISTORY = { delivered: ['Delivered', 'mint'], cancelled: ['Cancelled', 'line'], no_show: ['Expired before pickup', 'peach'], flagged: ['Reported a problem', 'rose'] }

// Opens Google Maps turn-by-turn (the Maps app on Android, the website elsewhere).
function Directions({ to, label = 'Directions' }) {
  if (!to?.location) return null
  const href = `https://www.google.com/maps/dir/?api=1&destination=${to.location.lat},${to.location.lng}&travelmode=driving`
  return <a className="btn btn-sm" href={href} target="_blank" rel="noreferrer"><Icon name="map" size={15} /> {label}</a>
}

export default function MyPickups() {
  const data = useData()
  const user = useSessionUser()
  const now = useNow(1000)
  const [deliver, setDeliver] = useState(null)
  const isVol = user.role === 'volunteer'
  const mine = data.claims.filter((c) => c.claimerId === user.id).sort((a, b) => b.reservedAt - a.reservedAt)
  const active = mine.filter((c) => c.status === 'reserved' || c.status === 'picked_up')
  const history = mine.filter((c) => !active.includes(c))
  const L = (id) => data.listings.find((l) => l.id === id)
  const U = (id) => data.users.find((u) => u.id === id)
  const deliveredMeals = history.filter((c) => c.status === 'delivered').reduce((s, c) => s + toMeals(c.qty, L(c.listingId).unit), 0)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isVol ? 'My runs' : 'My pickups'}</h1>
          <p>Show the pass at the kitchen. Once the food reaches people, check it and mark it delivered.</p>
        </div>
        <div className="panel panel-tight tint-mint"><span className="num" style={{ fontSize: '1.4rem' }}>{fmtNum(deliveredMeals)}</span> <span className="muted small">meals delivered by {isVol ? 'you' : 'your team'}</span></div>
      </div>

      {active.length === 0 ? (
        <Empty title="No pickups in progress" action={<Link to="/app" className={`btn ${isVol ? 'btn-lilac' : 'btn-primary'}`}>{isVol ? 'See where help is needed' : 'Find food nearby'}</Link>}>
          {isVol ? 'Food you agree to collect will appear here with its pickup pass.' : 'Food you reserve will appear here with a pickup pass to show at the kitchen.'}
        </Empty>
      ) : (
        <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 400px), 1fr))' }}>
          {active.map((c) => {
            const l = L(c.listingId), p = U(l.providerId)
            return (
              <article key={c.id} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="row between start">
                  <div>
                    <h3 className="listing-title">{fmtQty(c.qty, l.unit)} of {l.title}</h3>
                    <p className="small muted" style={{ marginTop: 2 }}>{p.org}, {p.location.area}</p>
                  </div>
                  {c.status === 'reserved' && <Timer until={c.arriveBy} from={c.reservedAt} now={now} prefix="arrive within " done="Late" />}
                </div>
                <Steps claim={c} />
                {c.dropoffId && (
                  <div className="callout tint-lilac">
                    <Icon name="bike" />
                    <p className="small">Drop at <span className="strong">{U(c.dropoffId).org}</span>, {U(c.dropoffId).location.area}. Contact {U(c.dropoffId).name}, {U(c.dropoffId).phone}.</p>
                  </div>
                )}
                {c.status === 'reserved' ? (
                  <>
                    <PickupPass claim={c} listing={l} provider={p} now={now} />
                    <div className="row" style={{ '--gap': '6px' }}>
                      <Directions to={p} />
                      <ContactButtons me={user} other={p} subject={{ type: 'listing', id: l.id }} label="Message kitchen" />
                      <div className="grow" />
                      <button className="btn btn-quiet btn-sm" onClick={() => confirm('Cancel this reservation? The food goes back on offer.') && cancelReservation(c.id)}>Cancel reservation</button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="small muted">Picked up from {p.org} at {fmtTime(c.pickedUpAt)}.</p>
                    <div className="row" style={{ '--gap': '6px' }}>
                      <button className="btn btn-primary" onClick={() => setDeliver(c.id)}><Icon name="check" size={16} /> Check food and mark delivered</button>
                      {c.dropoffId && <Directions to={U(c.dropoffId)} label="Directions to drop-off" />}
                      <ContactButtons me={user} other={p} subject={{ type: 'listing', id: l.id }} label="Message kitchen" />
                    </div>
                  </>
                )}
              </article>
            )
          })}
        </div>
      )}

      {history.length > 0 && (
        <>
          <div className="section-title"><h2>History</h2></div>
          <div className="panel" style={{ padding: '4px 20px' }}>
            <div className="board">
              {history.slice(0, 15).map((c) => {
                const l = L(c.listingId), p = U(l.providerId)
                const [label, tone] = HISTORY[c.status]
                return (
                  <div key={c.id} className="board-row">
                    <Avatar user={p} />
                    <div>
                      <span className="strong">{fmtQty(c.qty, l.unit)} of {l.title}</span>
                      <div className="tiny muted">{p.org}, {fmtDay(c.reservedAt)}{c.mealsServed != null && c.status === 'delivered' ? `, ${c.mealsServed} people served` : ''}</div>
                    </div>
                    <span className={`chip chip-${tone}`}>{label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {deliver && (() => {
        const c = data.claims.find((x) => x.id === deliver)
        return <DeliverModal claim={c} listing={L(c.listingId)} onClose={() => setDeliver(null)} />
      })()}
    </>
  )
}
