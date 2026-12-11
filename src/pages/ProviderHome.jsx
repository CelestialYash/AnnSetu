import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData, useNow, useSessionUser, closeListing } from '../lib/store.js'
import { claimsFor, remaining, listingPhase, impact, fmtNum, fmtDay, fmtTime, fmtQty, toMeals } from '../lib/logic.js'
import { Avatar, Empty, FoodMedia, Icon, ShareBar, ShareLegend, Timer, segmentsFor } from '../components/ui.jsx'
import { ListingFacts, ListingTags, PhaseChip, VerifyPickup } from '../components/Listing.jsx'
import { ContactButtons } from '../components/Chat.jsx'
import { RequestCard, nearbyRequests } from './Requests.jsx'

const CLAIM_LABEL = {
  reserved: ['On the way', 'sky'], picked_up: ['Picked up', 'butter'], delivered: ['Delivered', 'mint'],
  cancelled: ['Cancelled', 'line'], no_show: ['Didn’t arrive', 'peach'], flagged: ['Reported a problem', 'rose'],
}

function ProviderListing({ listing, data, now, me, onVerify }) {
  const claims = claimsFor(listing.id, data.claims)
  const rem = remaining(listing, data.claims)
  const phase = listingPhase(listing, data.claims, now)
  const user = (id) => data.users.find((u) => u.id === id)
  const waiting = claims.some((c) => c.status === 'reserved')
  return (
    <article className={`card listing${waiting ? ' is-focus' : ''}`}>
      <FoodMedia listing={listing}>
        <div className="overlay"><PhaseChip phase={phase} /><Timer until={listing.pickupBy} from={listing.createdAt} now={now} /></div>
      </FoodMedia>
      <div className="listing-body">
        <div className="stack" style={{ '--gap': '8px' }}>
          <h3 className="listing-title">{listing.title}</h3>
          <ListingTags listing={listing} />
        </div>
        <div className="stack" style={{ '--gap': '8px' }}>
          <div className="qty-line"><b>{fmtQty(rem, listing.unit)}</b><span className="muted small">of {fmtQty(listing.totalQty, listing.unit)} still available</span></div>
          <ShareBar total={listing.totalQty} segments={segmentsFor(claims)} />
          {listing.escalated && rem > 0 && <span className="chip chip-lilac" style={{ alignSelf: 'flex-start' }}><Icon name="bike" size={13} /> Volunteers alerted</span>}
          {listing.requestId && <span className="chip chip-sky" style={{ alignSelf: 'flex-start' }}><Icon name="hand" size={13} /> Posted for an NGO request</span>}
        </div>
        <ListingFacts listing={listing} now={now} />

        {claims.length > 0 && (
          <div className="claims-list">
            {claims.slice().sort((a, b) => a.reservedAt - b.reservedAt).map((c) => {
              const who = user(c.claimerId)
              const [label, tone] = CLAIM_LABEL[c.status]
              return (
                <div key={c.id} className="stack" style={{ '--gap': '6px' }}>
                  <div className="claim-row">
                    <Avatar user={who} />
                    <div className="grow">
                      <span className="strong">{who.org || who.name}</span> <span className="muted">took {fmtQty(c.qty, listing.unit)}</span>
                      {c.dropoffId && <div className="tiny muted">Volunteer, dropping at {user(c.dropoffId)?.org}</div>}
                      {c.status === 'flagged' && <div className="tiny" style={{ color: 'var(--rose-ink)' }}>{c.issue}</div>}
                    </div>
                    {c.status === 'reserved'
                      ? <Timer until={c.arriveBy} from={c.reservedAt} now={now} prefix="due in " done="Late" />
                      : <span className={`chip chip-${tone}`}>{label}</span>}
                  </div>
                  {['reserved', 'picked_up'].includes(c.status) && (
                    <div className="row" style={{ '--gap': '4px', paddingLeft: 44 }}>
                      <ContactButtons me={me} other={who} subject={{ type: 'listing', id: listing.id }} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="listing-actions">
          {waiting && <button className="btn btn-primary btn-sm" onClick={onVerify}><Icon name="scan" size={15} /> Confirm a pickup</button>}
          <button className="btn btn-quiet btn-sm" onClick={() => confirm('Withdraw this listing? Anyone with a reservation will be told.') && closeListing(listing.id)}>Withdraw</button>
        </div>
      </div>
    </article>
  )
}

export default function ProviderHome() {
  const data = useData()
  const user = useSessionUser()
  const now = useNow(1000)
  const [verify, setVerify] = useState(false)
  const mine = data.listings.filter((l) => l.providerId === user.id).sort((a, b) => b.createdAt - a.createdAt)
  const live = mine.filter((l) => l.status === 'open' && now <= l.pickupBy)
  const past = mine.filter((l) => !live.includes(l))
  const stats = impact(data, now)
  const me = stats.leaderboard.find((r) => r.user.id === user.id)
  const waiting = data.claims.filter((c) => c.status === 'reserved' && live.some((l) => l.id === c.listingId)).length
  const requests = nearbyRequests(data, user, now)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{user.org}</h1>
          <p>{waiting > 0 ? `${waiting} collector${waiting > 1 ? 's are' : ' is'} on the way. Check each pickup pass when they arrive.` : 'Post surplus as soon as you know you have it. More time means more NGOs can respond.'}</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => setVerify(true)}><Icon name="scan" size={17} /> Confirm a pickup</button>
          <Link to="/app/new" className="btn btn-primary"><Icon name="plus" size={17} /> Post surplus food</Link>
        </div>
      </div>

      <div className="figures">
        <div className="figure"><b className="num">{fmtNum(me?.meals || 0)}</b><span>meals delivered</span></div>
        <div className="figure"><b className="num">{me ? `#${me.rank}` : '–'}</b><span>rank among kitchens{me ? `, ${me.badge.name}` : ''}</span></div>
        <div className="figure"><b className="num">{live.length}</b><span>live listing{live.length === 1 ? '' : 's'}</span></div>
        <div className="figure"><b className="num">{fmtNum(me?.kg || 0)} kg</b><span>food kept out of landfill</span></div>
      </div>

      {requests.length > 0 && (
        <>
          <div className="section-title">
            <h2>NGOs asking for food nearby</h2>
            <Link to="/app/requests" className="btn btn-quiet btn-sm">See all {requests.length}</Link>
          </div>
          <div className="cards">
            {requests.slice(0, 2).map((r) => <RequestCard key={r.id} request={r} viewer={user} now={now} data={data} />)}
          </div>
        </>
      )}

      <div className="section-title">
        <h2>Live now</h2>
        {live.length > 0 && <ShareLegend />}
      </div>
      {live.length === 0 ? (
        <Empty title="No food listed right now" action={<Link to="/app/new" className="btn btn-primary">Post surplus food</Link>}>
          When you have untouched food left over, post it here and nearby NGOs are alerted straight away.
        </Empty>
      ) : (
        <div className="cards">
          {live.map((l) => <ProviderListing key={l.id} listing={l} data={data} now={now} me={user} onVerify={() => setVerify(true)} />)}
        </div>
      )}

      {past.length > 0 && (
        <>
          <div className="section-title"><h2>Earlier</h2></div>
          <div className="panel" style={{ padding: '4px 20px' }}>
            <div className="board">
              {past.slice(0, 6).map((l) => {
                const delivered = claimsFor(l.id, data.claims).filter((c) => c.status === 'delivered').reduce((s, c) => s + c.qty, 0)
                return (
                  <div key={l.id} className="board-row" style={{ gridTemplateColumns: '1fr auto' }}>
                    <div>
                      <span className="strong">{l.title}</span>
                      <div className="tiny muted">{fmtDay(l.createdAt)}, {fmtTime(l.createdAt)}</div>
                      <div className="bar-track" style={{ maxWidth: 320 }}><div className="bar-fill" style={{ width: `${(delivered / l.totalQty) * 100}%` }} /></div>
                    </div>
                    <span className="small" style={{ textAlign: 'right' }}><span className="strong">{delivered} of {fmtQty(l.totalQty, l.unit)}</span> <span className="muted">delivered</span><div className="tiny faint">about {fmtNum(toMeals(delivered, l.unit))} meals</div></span>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {verify && <VerifyPickup providerId={user.id} onClose={() => setVerify(false)} />}
    </>
  )
}
