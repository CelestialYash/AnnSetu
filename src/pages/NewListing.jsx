import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createListing, useData, useNow, useSessionUser } from '../lib/store.js'
import { ALLERGENS, DIET, STORAGE, UNITS, safety, fmtTime, fmtDuration, fmtQty, km, NGO_RADIUS_KM, escalateAt, convert, toMeals, MIN, HOUR } from '../lib/logic.js'
import { FoodMedia, Icon, PhotoPicker, ShareBar } from '../components/ui.jsx'

const pad = (n) => String(n).padStart(2, '0')
const toHHMM = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
function fromHHMM(hhmm, now, direction) {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(now); d.setHours(h, m, 0, 0)
  let t = d.getTime()
  if (direction === 'past' && t > now + 5 * MIN) t -= 24 * HOUR
  if (direction === 'future' && t < now) t += 24 * HOUR
  return t
}
const SUGGEST = ['Dal chawal', 'Veg pulao', 'Chapati & mixed sabzi', 'Veg biryani', 'Poha', 'Idli sambar']

export default function NewListing() {
  const data = useData()
  const user = useSessionUser()
  const now = useNow(15000)
  const nav = useNavigate()
  const [params] = useSearchParams()
  const request = data.requests.find((r) => r.id === params.get('request') && r.status === 'open')
  const requester = request && data.users.find((u) => u.id === request.ngoId)

  const [f, setF] = useState(() => ({
    title: '', totalQty: request?.qty ?? 40, unit: request?.unit ?? 'plates', diet: 'veg', allergens: [], storage: 'hot', photos: [],
    cooked: toHHMM(now - 30 * MIN), pickup: toHHMM(request ? Math.min(request.neededBy, now + 3 * HOUR) : now + 3 * HOUR), notes: '', hygiene: false,
  }))
  const [error, setError] = useState('')
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const unit = UNITS[f.unit]
  const qty = Number(f.totalQty) || 0

  const preparedAt = fromHHMM(f.cooked, now, 'past')
  const wantedPickup = fromHHMM(f.pickup, now, 'future')
  const check = safety({ preparedAt, storage: f.storage, now })
  const pickupBy = check.ok ? Math.min(wantedPickup, check.safeUntil) : wantedPickup
  const capped = check.ok && wantedPickup > check.safeUntil
  const nearby = useMemo(() => data.users.filter((u) => u.role === 'ngo' && u.verified && km(u.location, user.location) <= NGO_RADIUS_KM), [data.users, user.location])
  const volunteerAfter = escalateAt(now, pickupBy) - now
  const requestShare = request ? Math.min(qty, convert(request.qty, request.unit, f.unit)) : 0

  const switchUnit = (u) => {
    if (u === f.unit) return
    // Keep roughly the same amount of food when switching units.
    const next = qty ? Math.max(1, Math.round(toMeals(qty, f.unit) / UNITS[u].meals)) : ''
    setF((x) => ({ ...x, unit: u, totalQty: next }))
  }

  const submit = (e) => {
    e.preventDefault()
    if (!f.hygiene) return setError('Confirm the food-safety statement before posting.')
    const res = createListing(user.id, { ...f, preparedAt, pickupBy: wantedPickup, requestId: request?.id })
    if (res.error) return setError(res.error)
    nav('/app')
  }

  const preview = { title: f.title || 'Your dish', photos: f.photos }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Post surplus food</h1>
          <p>Only list food that hasn’t been served or touched. NGOs nearby are alerted as soon as you post.</p>
        </div>
      </div>

      {request && (
        <div className="callout tint-sky" style={{ marginBottom: 22 }}>
          <Icon name="hand" />
          <p className="small">You’re answering <span className="strong">{requester.org}</span>’s request for {fmtQty(request.qty, request.unit)} by {fmtTime(request.neededBy)}.
            Their share is reserved for them as soon as you post. Anything extra stays open to other NGOs.</p>
        </div>
      )}

      <form onSubmit={submit} className="split" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))' }}>
        <div className="stack" style={{ '--gap': '18px' }}>
          <section className="panel stack">
            <h3>What’s available</h3>
            <label className="field"><span>Dish or meal</span>
              <input className="input" required value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Dal chawal with jeera aloo" />
            </label>
            <div className="toggles" aria-label="Suggestions">
              {SUGGEST.map((s) => <button type="button" key={s} className="toggle" onClick={() => set('title', s)}>{s}</button>)}
            </div>
            <div className="field"><span>Quantity</span>
              <div className="row" style={{ '--gap': '10px' }}>
                <div className="stepper">
                  <button type="button" aria-label={`${unit.step} less`} onClick={() => set('totalQty', Math.max(1, qty - unit.step))}>−</button>
                  <input type="number" min="1" max="1000" step="any" required value={f.totalQty} onChange={(e) => set('totalQty', e.target.value)} aria-label="Quantity" />
                  <button type="button" aria-label={`${unit.step} more`} onClick={() => set('totalQty', Math.min(1000, qty + unit.step))}>+</button>
                </div>
                <div className="segmented" role="group" aria-label="Unit">
                  {Object.keys(UNITS).map((u) => <button type="button" key={u} aria-pressed={f.unit === u} onClick={() => switchUnit(u)}>{UNITS[u].many}</button>)}
                </div>
              </div>
              <small>
                {f.unit === 'plates' && 'One plate is one adult meal, roughly 350 g.'}
                {f.unit === 'kg' && `About ${Math.round(toMeals(qty, 'kg'))} meals. Use kg for bulk rice, curries or dry items.`}
                {f.unit === 'packets' && 'Sealed packets or meal boxes, one meal each.'}
              </small>
            </div>
            <div className="field"><span>Photos</span>
              <PhotoPicker photos={f.photos} onChange={(p) => set('photos', p)} />
              <small>A clear photo helps NGOs judge the food. Up to 3, taken on the spot if you can.</small>
            </div>
            <div className="field"><span>Diet</span>
              <div className="segmented" role="group" aria-label="Diet">
                {Object.entries(DIET).map(([k, v]) => <button type="button" key={k} aria-pressed={f.diet === k} onClick={() => set('diet', k)}>{v}</button>)}
              </div>
            </div>
            <div className="field"><span>Allergens</span>
              <div className="toggles">
                {ALLERGENS.map((a) => (
                  <button type="button" key={a} className="toggle" aria-pressed={f.allergens.includes(a)}
                    onClick={() => set('allergens', f.allergens.includes(a) ? f.allergens.filter((x) => x !== a) : [...f.allergens, a])}>{a}</button>
                ))}
              </div>
              <small>Select everything the food contains. NGOs serving children or patients rely on this.</small>
            </div>
          </section>

          <section className="panel stack">
            <h3>Freshness and pickup</h3>
            <div className="form-grid">
              <label className="field"><span>Cooked at</span>
                <input className="input" type="time" required value={f.cooked} onChange={(e) => set('cooked', e.target.value)} />
              </label>
              <label className="field"><span>Collect by</span>
                <input className="input" type="time" required value={f.pickup} onChange={(e) => set('pickup', e.target.value)} />
              </label>
            </div>
            <div className="field"><span>How it’s stored now</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                {Object.entries(STORAGE).map(([k, s]) => (
                  <label key={k} className="check">
                    <input type="radio" name="storage" checked={f.storage === k} onChange={() => set('storage', k)} />
                    <span><span className="strong" style={{ display: 'block' }}>{s.label}</span><span className="tiny muted">Safe for {s.hours} hours after cooking</span></span>
                  </label>
                ))}
              </div>
            </div>
            <label className="field"><span>Notes for the collector</span>
              <textarea className="input" value={f.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Which gate to use, containers, who to ask for" />
            </label>
          </section>

          <label className="check">
            <input type="checkbox" checked={f.hygiene} onChange={(e) => set('hygiene', e.target.checked)} />
            <span className="small">I confirm this food hasn’t been served or touched, was cooked and stored hygienically, and is covered. I’ve listed every allergen I know of.</span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="btn btn-primary btn-lg" type="submit" disabled={!check.ok}>{request ? `Post and reserve for ${requester.org}` : 'Post and alert NGOs'}</button>
            <button className="btn btn-quiet" type="button" onClick={() => nav(-1)}>Cancel</button>
          </div>
        </div>

        <aside className="stack" style={{ position: 'sticky', top: 84, '--gap': '14px' }}>
          {check.ok ? (
            <div className="callout tint-mint">
              <Icon name="shield" />
              <div className="stack" style={{ '--gap': '3px' }}>
                <span className="strong">Safe to share until {fmtTime(check.safeUntil)}</span>
                <p className="small">{STORAGE[f.storage].label} food is good for {STORAGE[f.storage].hours} hours after cooking.
                  {capped ? ` We’ve moved your pickup deadline to ${fmtTime(pickupBy)} to stay inside that window.` : ` Pickup closes at ${fmtTime(pickupBy)}.`}</p>
              </div>
            </div>
          ) : (
            <div className="callout tint-rose" role="alert">
              <Icon name="alert" />
              <div className="stack" style={{ '--gap': '3px' }}>
                <span className="strong">This food can’t be posted</span>
                <p className="small">{check.reason}</p>
              </div>
            </div>
          )}

          <div className="card listing">
            <FoodMedia listing={preview}>
              <div className="overlay"><span className="chip">Preview</span></div>
            </FoodMedia>
            <div className="listing-body">
              <h3 className="listing-title">{preview.title}</h3>
              <div className="qty-line"><b>{fmtQty(qty, f.unit)}</b><span className="small muted">available</span></div>
              <ShareBar total={Math.max(1, qty)} segments={requestShare ? [{ qty: requestShare, kind: 'ngo' }] : []} />
              <p className="small muted">
                {request
                  ? `${fmtQty(requestShare, f.unit)} reserved for ${requester.org}. ${qty - requestShare > 0 ? `${fmtQty(qty - requestShare, f.unit)} open to others.` : ''}`
                  : 'NGOs can each take a share. Whatever’s left stays open to others.'}
              </p>
            </div>
          </div>

          <div className="panel panel-tight stack" style={{ '--gap': '10px' }}>
            <h4>What happens next</h4>
            <div className="row nowrap start"><span className="chip chip-sky">Now</span><p className="small">{nearby.length} verified NGO{nearby.length === 1 ? '' : 's'} within {NGO_RADIUS_KM} km get an alert.</p></div>
            <div className="row nowrap start"><span className="chip chip-lilac">{check.ok ? `+${fmtDuration(volunteerAfter)}` : 'Later'}</span><p className="small">If food is still unreserved, nearby volunteers are asked to step in.</p></div>
            <div className="row nowrap start"><span className="chip chip-mint">Pickup</span><p className="small">Check each collector’s pass code before handing food over.</p></div>
          </div>
        </aside>
      </form>
    </>
  )
}
