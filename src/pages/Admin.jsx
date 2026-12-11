import { approveUser, useData, useNow } from '../lib/store.js'
import { remaining, listingPhase, timeAgo, fmtTime, fmtQty } from '../lib/logic.js'
import { CITY_CENTER } from '../lib/seed.js'
import { Avatar, Empty, Icon, ROLE, Timer } from '../components/ui.jsx'
import { PhaseChip } from '../components/Listing.jsx'
import MapView from '../components/MapView.jsx'

export default function Admin() {
  const data = useData()
  const now = useNow(1000)
  const queue = data.users.filter((u) => (u.role === 'ngo' || u.role === 'volunteer') && !u.verified && !u.rejected)
  const flagged = data.claims.filter((c) => c.status === 'flagged')
  const live = data.listings.filter((l) => l.status === 'open' && now <= l.pickupBy)
  const U = (id) => data.users.find((u) => u.id === id)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Verification and oversight</h1>
          <p>Approve NGOs and volunteers before they can reserve food, and follow up on any food-safety reports.</p>
        </div>
      </div>

      <div className="split">
        <section className="stack">
          <h2>Waiting for approval</h2>
          {queue.length === 0 ? (
            <Empty title="Queue is clear">New NGO and volunteer sign-ups will appear here.</Empty>
          ) : queue.map((u) => (
            <article key={u.id} className={`panel stack tint-${ROLE[u.role].tone}`} style={{ '--gap': '12px' }}>
              <div className="row">
                <Avatar user={u} />
                <div className="grow">
                  <span className="strong">{u.org || u.name}</span>
                  <div className="tiny muted">{ROLE[u.role].label}, signed up {timeAgo(u.joinedAt, now)}</div>
                </div>
              </div>
              <dl className="facts">
                <div><dt>Contact</dt><dd>{u.name}, {u.phone}</dd></div>
                <div><dt>Area</dt><dd>{u.location.area}</dd></div>
                {u.role === 'ngo'
                  ? <div><dt>Registration no.</dt><dd>{u.regNo}</dd></div>
                  : <div><dt>ID on record</dt><dd>{u.idType} ending {u.idLast4}</dd></div>}
                {u.role === 'ngo' ? <div><dt>Daily need</dt><dd>{u.needToday} meals</dd></div> : <div><dt>Travels by</dt><dd>{u.vehicle}, up to {u.radiusKm} km</dd></div>}
              </dl>
              <div className="row">
                <button className="btn btn-primary btn-sm" onClick={() => approveUser(u.id, true)}><Icon name="check" size={16} /> Approve</button>
                <button className="btn btn-ghost btn-sm" onClick={() => approveUser(u.id, false)}>Decline</button>
              </div>
            </article>
          ))}

          <h2 style={{ marginTop: 24 }}>Food-safety reports</h2>
          {flagged.length === 0 ? (
            <Empty title="No reports">If a collector reports a problem with food, it shows up here.</Empty>
          ) : flagged.map((c) => {
            const l = data.listings.find((x) => x.id === c.listingId)
            return (
              <div key={c.id} className="callout tint-rose">
                <Icon name="alert" />
                <div>
                  <span className="strong">{l.title} from {U(l.providerId).org}</span>
                  <p className="small">{c.issue}</p>
                  <p className="tiny muted">Reported by {U(c.claimerId).org || U(c.claimerId).name}, {timeAgo(c.flaggedAt, now)}</p>
                </div>
              </div>
            )
          })}
        </section>

        <section className="stack">
          <h2>Live right now</h2>
          <MapView center={CITY_CENTER} height={320}
            points={live.map((l) => {
              const p = U(l.providerId)
              return { id: l.id, lat: p.location.lat, lng: p.location.lng, tone: l.escalated ? 'lilac' : 'butter', label: Math.round(remaining(l, data.claims)),
                popup: <span><strong>{l.title}</strong><br />{p.org}, pickup by {fmtTime(l.pickupBy)}</span> }
            })} />
          <div className="panel" style={{ padding: '6px 20px' }}>
            <div className="board">
              {live.length === 0 && <p className="muted" style={{ padding: 14 }}>No live listings.</p>}
              {live.map((l) => (
                <div key={l.id} className="board-row" style={{ gridTemplateColumns: '1fr auto' }}>
                  <div>
                    <span className="strong">{l.title}</span>
                    <div className="tiny muted">{U(l.providerId).org}, {fmtQty(remaining(l, data.claims), l.unit)} of {fmtQty(l.totalQty, l.unit)} left{l.escalated ? ', volunteers alerted' : ''}</div>
                  </div>
                  <div className="row" style={{ '--gap': '6px' }}>
                    <PhaseChip phase={listingPhase(l, data.claims, now)} />
                    <Timer until={l.pickupBy} from={l.createdAt} now={now} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
