// Pure business rules: no state, no side effects. Easy to unit test and to port to a backend.

export const MIN = 60 * 1000
export const HOUR = 60 * MIN

// Safe-holding windows after cooking. A conservative rule of thumb based on
// common time-temperature guidance (e.g. the "2 hours at room temperature" rule).
export const STORAGE = {
  hot: { label: 'Kept hot (above 60°C)', short: 'Kept hot', hours: 6 },
  room: { label: 'Room temperature', short: 'Room temp', hours: 2 },
  chilled: { label: 'Refrigerated (below 5°C)', short: 'Refrigerated', hours: 24 },
  packaged: { label: 'Sealed and packaged', short: 'Sealed', hours: 48 },
}

// Every quantity converts to meals, so partial claims, matching and the leaderboard
// work the same whether food is listed in plates, kilograms or packets.
export const UNITS = {
  plates: { one: 'plate', many: 'plates', meals: 1, kg: 0.35, min: 5, step: 5 },
  kg: { one: 'kg', many: 'kg', meals: 1 / 0.35, kg: 1, min: 2, step: 1 },
  packets: { one: 'packet', many: 'packets', meals: 1, kg: 0.4, min: 5, step: 5 },
}
export const unitOf = (u) => UNITS[u] || UNITS.plates
export const fmtQty = (n, unit = 'plates') => {
  const u = unitOf(unit)
  const v = Math.round(n * 10) / 10
  return unit === 'kg' ? `${v} kg` : `${v} ${v === 1 ? u.one : u.many}`
}
export const toMeals = (n, unit) => n * unitOf(unit).meals
export const toKg = (n, unit) => n * unitOf(unit).kg
export const convert = (n, from, to) => Math.ceil(toMeals(n, from) / unitOf(to).meals)

export const ALLERGENS = ['Dairy', 'Gluten', 'Nuts', 'Peanuts', 'Soy', 'Egg', 'Shellfish', 'Sesame']
export const DIET = { veg: 'Veg', egg: 'Contains egg', nonveg: 'Non-veg' }

export const ESCALATE_MAX_MIN = 20    // volunteers are alerted after this long with no NGO...
export const ESCALATE_FRACTION = 0.4  // ...or after 40% of the pickup window, whichever is sooner
export const ARRIVE_MIN = 45          // reserved shares must be collected within this time
export const MIN_WINDOW_MIN = 20      // a listing needs at least this long before pickup closes
export const NGO_RADIUS_KM = 12
export const CO2E_PER_KG = 2.5
export const MAX_PHOTOS = 3

export function safety({ preparedAt, storage, now }) {
  const rule = STORAGE[storage]
  if (!rule || !preparedAt) return { ok: false, reason: 'Add when the food was cooked and how it is stored.' }
  const safeUntil = preparedAt + rule.hours * HOUR
  const left = safeUntil - now
  if (preparedAt > now + 5 * MIN) return { ok: false, safeUntil, left, reason: 'The cooking time is in the future.' }
  if (left < 30 * MIN) {
    return {
      ok: false, safeUntil, left,
      reason: left > 0
        ? `${rule.label} food is safe for ${rule.hours} hours after cooking. This batch has only ${fmtDuration(left)} left, which isn’t enough time to collect and serve it.`
        : `${rule.label} food is safe for ${rule.hours} hours after cooking. This batch is past that window, so it can’t be shared.`,
    }
  }
  return { ok: true, safeUntil, left }
}

export function km(a, b) {
  if (!a || !b) return Infinity
  const R = 6371, toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export const ACTIVE = ['reserved', 'picked_up', 'delivered']
export const claimsFor = (listingId, claims) => claims.filter((c) => c.listingId === listingId)
export const activeClaims = (listingId, claims) => claimsFor(listingId, claims).filter((c) => ACTIVE.includes(c.status))

export function remaining(listing, claims) {
  return listing.totalQty - activeClaims(listing.id, claims).reduce((s, c) => s + c.qty, 0)
}

// Smallest share anyone can take, so leftovers stay worth collecting.
export const minClaim = (rem, unit) => Math.min(rem, unitOf(unit).min)

export function listingPhase(listing, claims, now) {
  const rem = remaining(listing, claims)
  const act = activeClaims(listing.id, claims)
  if (listing.status === 'closed' || now > listing.pickupBy) {
    return act.length && act.every((c) => c.status === 'delivered') ? 'completed' : act.length ? 'closing' : 'expired'
  }
  if (rem <= 0) return act.every((c) => c.status === 'delivered') ? 'completed' : 'reserved'
  if (act.length) return 'partial'
  return 'open'
}

export const PHASE_LABEL = {
  open: 'Available',
  partial: 'Partly reserved',
  reserved: 'Fully reserved',
  completed: 'Completed',
  closing: 'Pickup closed',
  expired: 'Expired unclaimed',
}

// Ranks a listing for an NGO. `need` is the NGO's daily need in meals.
export function matchListing(listing, ngo, provider, claims, now) {
  const rem = remaining(listing, claims)
  if (rem <= 0 || listing.status !== 'open' || now > listing.pickupBy) return null
  const distanceKm = km(ngo.location, provider.location)
  const etaMin = Math.round((distanceKm / 18) * 60 + 10) // city traffic + loading
  const minutesLeft = Math.floor((listing.pickupBy - now) / MIN)
  const reachable = etaMin < minutesLeft
  const need = Math.max(1, convert(ngo.needToday || toMeals(rem, listing.unit), 'plates', listing.unit))
  const take = Math.min(need, rem)
  const distScore = Math.max(0, 1 - distanceKm / 15)
  const urgency = 1 - Math.min(1, minutesLeft / 360)
  const fit = take / need
  const score = Math.round((0.4 * distScore + 0.35 * urgency + 0.25 * fit) * 100)
  return { score, distanceKm, etaMin, minutesLeft, reachable, take, need, rem, fit }
}

export function escalateAt(createdAt, pickupBy) {
  return createdAt + Math.min(ESCALATE_MAX_MIN * MIN, ESCALATE_FRACTION * (pickupBy - createdAt))
}

export const BADGES = [['Gold', 400, 'butter'], ['Silver', 180, 'sky'], ['Bronze', 60, 'peach']]
export function badgeFor(meals) {
  const b = BADGES.find(([, n]) => meals >= n)
  return b ? { name: b[0], tone: b[2] } : { name: 'Starter', tone: 'mint' }
}

export function impact(state, now) {
  const delivered = state.claims.filter((c) => c.status === 'delivered')
  const listingById = Object.fromEntries(state.listings.map((l) => [l.id, l]))
  const unitOfClaim = (c) => listingById[c.listingId]?.unit || 'plates'
  const meals = delivered.reduce((s, c) => s + (c.mealsServed ?? toMeals(c.qty, unitOfClaim(c))), 0)
  const kg = delivered.reduce((s, c) => s + toKg(c.qty, unitOfClaim(c)), 0)

  const perProvider = {}
  for (const c of delivered) {
    const l = listingById[c.listingId]
    if (!l) continue
    const p = (perProvider[l.providerId] ||= { meals: 0, kg: 0, listings: new Set() })
    p.meals += toMeals(c.qty, l.unit)
    p.kg += toKg(c.qty, l.unit)
    p.listings.add(l.id)
  }
  const leaderboard = state.users
    .filter((u) => u.role === 'provider')
    .map((u) => ({ user: u, meals: Math.round(perProvider[u.id]?.meals || 0), kg: perProvider[u.id]?.kg || 0, listings: perProvider[u.id]?.listings.size || 0 }))
    .filter((r) => r.meals > 0)
    .sort((a, b) => b.meals - a.meals)
    .map((r, i) => ({ ...r, rank: i + 1, badge: badgeFor(r.meals) }))

  const days = []
  for (let i = 13; i >= 0; i--) {
    const start = startOfDay(now - i * 24 * HOUR)
    const end = start + 24 * HOUR
    const m = delivered.filter((c) => c.deliveredAt >= start && c.deliveredAt < end).reduce((s, c) => s + toMeals(c.qty, unitOfClaim(c)), 0)
    days.push({ start, meals: Math.round(m) })
  }

  const expiredMeals = state.listings.filter((l) => l.status === 'closed').reduce((s, l) => s + toMeals(Math.max(0, remaining(l, state.claims)), l.unit), 0)
  const partners = state.users.filter((u) => (u.role === 'ngo' || u.role === 'volunteer') && u.verified).length
  const byVolunteer = delivered.filter((c) => c.claimerRole === 'volunteer').reduce((s, c) => s + toMeals(c.qty, unitOfClaim(c)), 0)

  return { meals, kg, co2: kg * CO2E_PER_KG, leaderboard, days, expiredMeals, partners, rescues: delivered.length, byVolunteer }
}

export function startOfDay(t) {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function fmtDuration(ms) {
  if (ms <= 0) return '0m'
  const m = Math.round(ms / MIN)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60), r = m % 60
  return r ? `${h}h ${r}m` : `${h}h`
}

export const fmtTime = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
export const fmtDay = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export const fmtNum = (n) => Math.round(n).toLocaleString('en-IN')

export function timeAgo(t, now) {
  const d = now - t
  if (d < MIN) return 'just now'
  if (d < HOUR) return `${Math.round(d / MIN)}m ago`
  if (d < 24 * HOUR) return `${Math.round(d / HOUR)}h ago`
  return fmtDay(t)
}

// Conversation threads: one per (subject, pair of people). Subject is a listing or a food request.
export const threadId = (type, subjectId, a, b) => `${type}:${subjectId}:${[a, b].sort().join('+')}`
export function threadsFor(userId, messages) {
  const map = new Map()
  for (const m of messages) {
    if (!m.members.includes(userId)) continue
    const t = map.get(m.threadId) || { id: m.threadId, subject: m.subject, members: m.members, messages: [], unread: 0 }
    t.messages.push(m)
    if (m.fromId !== userId && !m.readBy?.includes(userId)) t.unread++
    map.set(m.threadId, t)
  }
  return [...map.values()]
    .map((t) => ({ ...t, last: t.messages[t.messages.length - 1] }))
    .sort((a, b) => b.last.at - a.last.at)
}
