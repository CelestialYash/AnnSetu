import { useState } from 'react'
import { Link } from 'react-router-dom'
import { reserve, updateProfile, useData, useNow, useSessionUser } from '../lib/store.js'
import { matchListing, claimsFor, remaining, minClaim, km, fmtDuration, fmtTime, fmtQty, toMeals, NGO_RADIUS_KM } from '../lib/logic.js'
import { Empty, FoodMedia, Icon, Modal, ShareBar, ShareLegend, Timer, segmentsFor } from '../components/ui.jsx'
import { ListingFacts, ListingTags } from '../components/Listing.jsx'
import { PickupPass } from '../components/Pass.jsx'
import { ContactButtons } from '../components/Chat.jsx'
import MapView from '../components/MapView.jsx'

function ReserveModal({ listing, provider, user, data, now, onClose }) {
  const rem = remaining(listing, data.claims)
  const isVol = user.role === 'volunteer'
  const lo = minClaim(rem, listing.unit)
  const need = Math.ceil((user.needToday || toMeals(rem, listing.unit)) / (toMeals(1, listing.unit)))
  const [qty, setQty] = useState(isVol ? rem : Math.max(lo, Math.min(need, rem)))
  const [drop, setDrop] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const left = Math.round((rem - qty) * 10) / 10
  const dropoffs = data.users
    .filter((u) => u.role === 'ngo' && u.verified)
    .map((u) => ({ u, d: km(u.location, provider.location) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 4)

  const submit = () => {
    const res = reserve(listing.id, user.id, qty, drop || null)
    if (res.error) return setError(res.error)
    setDone({ claim: res.claim, left: res.left })
  }

  if (done) {
    return (
      <Modal title={`Reserved ${fmtQty(done.claim.qty, listing.unit)}`} sub={done.left > 0 ? `The other ${fmtQty(done.left, listing.unit)} is back on offer for other NGOs.` : 'You took the last of it. Nothing goes to waste.'} onClose={onClose}>
        <div className="stack">
          <PickupPass claim={done.claim} listing={listing} provider={provider} now={now} />
          <p className="small muted">Reach {provider.org} by {fmtTime(done.claim.arriveBy)}. After that, your share is released for someone else.</p>
          <div className="row">
            <Link to="/app/pickups" className="btn btn-primary">Go to my pickups</Link>
            <ContactButtons me={user} other={provider} subject={{ type: 'listing', id: listing.id }} label="Message kitchen" size="" />
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title={listing.title} sub={`${provider.org}, ${provider.location.area}`} onClose={onClose} width={600}>
      <div className="stack" style={{ '--gap': '18px' }}>
        {listing.photos?.length > 0 && <div className="gallery">{listing.photos.map((p, i) => <img key={i} src={p} alt={`${listing.title}, photo ${i + 1}`} />)}</div>}
        <div className="field">
          <div className="row between">
            <span className="label">How much will you take?</span>
            <span className="num" style={{ fontSize: '1.6rem' }}>{fmtQty(qty, listing.unit)}</span>
          </div>
          {rem > lo && <input type="range" min={lo} max={rem} step={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label="Amount to reserve" />}
          <ShareBar large total={listing.totalQty} segments={[...segmentsFor(claimsFor(listing.id, data.claims)), { qty, kind: 'preview' }]} label={`You’re taking ${qty} of ${rem} available`} />
          <small>
            {left > 0 ? `${fmtQty(left, listing.unit)} will stay available for other NGOs.` : 'You’re taking everything that’s left.'}
            {!isVol && user.needToday ? ` You need about ${user.needToday} meals today.` : ''}
            {rem > lo && ` Minimum ${fmtQty(lo, listing.unit)}.`}
          </small>
        </div>

        {isVol && (
          <div className="field">
            <span>Where will you drop it?</span>
            <div className="stack" style={{ '--gap': '8px' }}>
              {dropoffs.map(({ u, d }) => (
                <label key={u.id} className="check">
                  <input type="radio" name="drop" checked={drop === u.id} onChange={() => setDrop(u.id)} />
                  <span className="grow">
                    <span className="strong">{u.org}</span>
                    <span className="tiny muted" style={{ display: 'block' }}>{u.orgType}, {u.location.area}, {d.toFixed(1)} km from pickup. Needs about {u.needToday} meals a day.</span>
                  </span>
                </label>
              ))}
            </div>
            <small>Food must go to a verified NGO or community fridge, not handed out directly.</small>
          </div>
        )}

        {listing.notes && <div className="callout tint-butter"><Icon name="pin" /><p className="small">{listing.notes}</p></div>}
        {listing.allergens?.length > 0 && <p className="small"><span className="strong">Allergens:</span> {listing.allergens.join(', ')}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn btn-primary btn-lg" onClick={submit}>Reserve {fmtQty(qty, listing.unit)}</button>
          <button className="btn btn-quiet" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </Modal>
  )
}

function FeedCard({ listing, provider, match, user, data, now, onReserve, locked }) {
  const claims = claimsFor(listing.id, data.claims)
  const mine = claims.find((c) => c.claimerId === user.id && ['reserved', 'picked_up'].includes(c.status))
  const isVol = user.role === 'volunteer'
  const rem = remaining(listing, data.claims)
  return (
    <article className="card listing">
      <FoodMedia listing={listing}>
        <div className="overlay">
          {isVol ? <span className="chip chip-lilac">Needs a volunteer</span> : <span className="score" title="Match: distance, time left and how much of your need it covers"><b>{match.score}</b> match</span>}
          <Timer until={listing.pickupBy} from={listing.createdAt} now={now} />
        </div>
      </FoodMedia>
      <div className="listing-body">
        <div>
          <h3 className="listing-title">{listing.title}</h3>
          <p className="small muted" style={{ marginTop: 3 }}>{provider.org}, {provider.location.area}</p>
        </div>
        <div className="reasons">
          <span className="chip chip-sky"><Icon name="pin" size={12} /> {match.distanceKm.toFixed(1)} km, about {match.etaMin} min</span>
          {!isVol && <span className={`chip ${match.take >= match.need ? 'chip-mint' : 'chip-butter'}`}>{match.take >= match.need ? 'Covers your full need' : `Covers ${fmtQty(match.take, listing.unit)} of your need`}</span>}
          {match.minutesLeft < 60 && <span className="chip chip-rose">Urgent</span>}
        </div>
        <ListingTags listing={listing} />
        <div className="stack" style={{ '--gap': '8px' }}>
          <div className="qty-line"><b>{fmtQty(rem, listing.unit)}</b><span className="small muted">of {fmtQty(listing.totalQty, listing.unit)} available</span></div>
          <ShareBar total={listing.totalQty} segments={segmentsFor(claims)} />
        </div>
        <ListingFacts listing={listing} now={now} />
        <div className="listing-actions">
          {mine ? (
            <Link to="/app/pickups" className="btn btn-sm">You reserved {fmtQty(mine.qty, listing.unit)}. Show pass</Link>
          ) : locked ? (
            <p className="small muted">{locked}</p>
          ) : (
            <button className={`btn btn-sm ${isVol ? 'btn-lilac' : 'btn-primary'}`} onClick={onReserve}>{isVol ? 'I can collect this' : 'Reserve'}</button>
          )}
          <ContactButtons me={user} other={provider} subject={{ type: 'listing', id: listing.id }} />
        </div>
      </div>
    </article>
  )
}

export default function FindFood() {
  const data = useData()
  const user = useSessionUser()
  const now = useNow(1000)
  const [view, setView] = useState('list')
  const [active, setActive] = useState(null)
  const isVol = user.role === 'volunteer'
  const radius = isVol ? user.radiusKm || 8 : NGO_RADIUS_KM
  const providers = Object.fromEntries(data.users.filter((u) => u.role === 'provider').map((u) => [u.id, u]))

  const all = data.listings
    .filter((l) => l.status === 'open' && now <= l.pickupBy)
    .map((l) => ({ l, p: providers[l.providerId], m: matchListing(l, user, providers[l.providerId], data.claims, now) }))
    .filter((x) => x.m && x.m.distanceKm <= radius)

  const reachable = all.filter((x) => x.m.reachable)
  let primary, secondary
  if (isVol) {
    primary = reachable.filter((x) => x.l.escalated).sort((a, b) => a.m.minutesLeft - b.m.minutesLeft)
    secondary = reachable.filter((x) => !x.l.escalated).sort((a, b) => a.l.escalateAt - b.l.escalateAt)
  } else {
    primary = reachable.sort((a, b) => b.m.score - a.m.score)
    secondary = all.filter((x) => !x.m.reachable)
  }
  const activeListing = active && data.listings.find((l) => l.id === active)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isVol ? 'Help needed near you' : 'Food near you'}</h1>
          <p>
            {isVol
              ? `Food within ${radius} km that no NGO reserved in time. Collect it and drop it at a verified NGO nearby.`
              : `Ranked by distance, time left and how much of today’s need each listing covers, within ${radius} km of ${user.location.area}.`}
          </p>
        </div>
        <div className="row">
          {!isVol ? (
            <div className="panel panel-tight row" style={{ '--gap': '10px', padding: '6px 6px 6px 14px' }}>
              <span className="small strong">Meals needed today</span>
              <div className="stepper">
                <button type="button" aria-label="5 fewer" onClick={() => updateProfile(user.id, { needToday: Math.max(5, (user.needToday || 0) - 5) })}>−</button>
                <input readOnly value={user.needToday} aria-label="Meals needed today" style={{ width: 56 }} />
                <button type="button" aria-label="5 more" onClick={() => updateProfile(user.id, { needToday: (user.needToday || 0) + 5 })}>+</button>
              </div>
            </div>
          ) : (
            <label className="panel panel-tight row" style={{ '--gap': '10px', padding: '8px 14px' }}>
              <span className="small strong">Within {radius} km</span>
              <input type="range" min="2" max="20" value={radius} style={{ width: 120 }} onChange={(e) => updateProfile(user.id, { radiusKm: Number(e.target.value) })} aria-label="Alert radius in km" />
            </label>
          )}
          <div className="segmented" role="group" aria-label="View">
            <button aria-pressed={view === 'list'} onClick={() => setView('list')}><Icon name="list" size={15} /> List</button>
            <button aria-pressed={view === 'map'} onClick={() => setView('map')}><Icon name="map" size={15} /> Map</button>
          </div>
        </div>
      </div>

      {!user.verified && (
        <div className="callout tint-peach" style={{ marginBottom: 20 }}>
          <Icon name="alert" />
          <p className="small"><span className="strong">Your account is waiting for verification.</span> You can browse and message kitchens now, and reserve food once an admin approves your {isVol ? 'ID' : 'registration'}.</p>
        </div>
      )}

      {view === 'map' ? (
        <MapView
          center={user.location} radiusKm={radius}
          me={{ ...user.location, tone: isVol ? 'lilac' : 'sky', label: user.org || user.name }}
          points={all.map(({ l, p, m }) => ({
            id: l.id, lat: p.location.lat + (l.id.charCodeAt(l.id.length - 1) % 5) * 0.0012, lng: p.location.lng, tone: isVol && !l.escalated ? 'line-2' : 'butter', label: Math.round(m.rem),
            popup: <div className="stack" style={{ '--gap': '6px', minWidth: 190 }}>
              <span className="strong">{l.title}</span>
              <span className="small">{p.org}, {m.distanceKm.toFixed(1)} km</span>
              <span className="small">{fmtQty(m.rem, l.unit)}, pickup by {fmtTime(l.pickupBy)}</span>
              {(!isVol || l.escalated) && <button className={`btn btn-sm ${isVol ? 'btn-lilac' : 'btn-primary'}`} onClick={() => setActive(l.id)}>{isVol ? 'I can collect this' : 'Reserve'}</button>}
            </div>,
          }))}
        />
      ) : (
        <>
          <div className="section-title">
            <h2>{isVol ? 'No NGO has taken these' : `${primary.length} listing${primary.length === 1 ? '' : 's'} you can reach in time`}</h2>
            {primary.length > 0 && <ShareLegend volunteers={isVol} />}
          </div>
          {primary.length === 0 ? (
            <Empty title={isVol ? 'Nothing needs a volunteer right now' : 'No food nearby right now'}
              action={!isVol && <Link to="/app/requests" className="btn btn-primary">Ask kitchens for food</Link>}>
              {isVol
                ? 'We’ll alert you when food near you goes unclaimed by NGOs.'
                : 'You’ll get an alert as soon as a kitchen nearby posts surplus. You can also post a request for what you need.'}
            </Empty>
          ) : (
            <div className="cards">
              {primary.map(({ l, p, m }) => (
                <FeedCard key={l.id} listing={l} provider={p} match={m} user={user} data={data} now={now} onReserve={() => setActive(l.id)} />
              ))}
            </div>
          )}

          {secondary.length > 0 && (
            <>
              <div className="section-title">
                <h2>{isVol ? 'NGOs get first pick on these' : 'Too far to reach in time'}</h2>
                <p>{isVol ? 'If they’re still unreserved when the timer runs out, they open to you.' : 'Pickup closes before you could get there.'}</p>
              </div>
              <div className="cards">
                {secondary.map(({ l, p, m }) => (
                  <FeedCard key={l.id} listing={l} provider={p} match={m} user={user} data={data} now={now}
                    locked={isVol ? `Opens to volunteers in ${fmtDuration(l.escalateAt - now)} if no NGO reserves it.` : `About ${m.etaMin} min away, but pickup closes in ${fmtDuration(l.pickupBy - now)}.`} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {activeListing && <ReserveModal listing={activeListing} provider={providers[activeListing.providerId]} user={user} data={data} now={now} onClose={() => setActive(null)} />}
    </>
  )
}
