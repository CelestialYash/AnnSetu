// Local-first data layer. Shared state lives in localStorage so every tab sees the same data,
// and the signed-in user lives in sessionStorage so each tab can be a different person.
// Every action goes through commit(); swapping to Firebase means re-implementing this file only.
import { useSyncExternalStore, useEffect, useState } from 'react'
import { seedState } from './seed.js'
import * as R from './logic.js'

const KEY = 'annsetu:data:v3'
const SESSION = 'annsetu:session'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* fall through to seed */ }
  const s = seedState(Date.now())
  localStorage.setItem(KEY, JSON.stringify(s))
  return s
}

let state = load()
let sessionId = sessionStorage.getItem(SESSION)
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

window.addEventListener('storage', (e) => {
  if (e.key === KEY) { state = load(); emit() }
})

const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn))
export const useData = () => useSyncExternalStore(subscribe, () => state)
export function useSessionUser() {
  const s = useData()
  const id = useSyncExternalStore(subscribe, () => sessionId)
  return (id && s.users.find((u) => u.id === id)) || null
}
export const nowOf = (s) => Date.now() + (s.clockOffset || 0)

export function useNow(interval = 1000) {
  const s = useData()
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), interval)
    return () => clearInterval(t)
  }, [interval])
  return nowOf(s)
}

function commit(fn) {
  const draft = load()
  const result = fn(draft, nowOf(draft)) || {}
  if (result.error || result.skip) return result
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    return { error: 'This browser’s storage is full, usually because of photos. Use fewer photos, or reset the demo data.' }
  }
  state = draft
  emit()
  return { ok: true, ...result }
}

const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const pickupCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('')
const fail = (error) => ({ error })
const byId = (d, id) => d.users.find((u) => u.id === id)
const nameOf = (u) => u?.org || u?.name || 'Someone'
const Q = R.fmtQty

function notify(d, userId, text, extra = {}) {
  d.notifications.push({ id: uid('nt'), userId, text, at: nowOf(d), read: false, ...extra })
}

/* ---------- session ---------- */

export function login(email, password) {
  const u = state.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
  if (!u || u.password !== password) return fail('That email and password don’t match an account.')
  sessionId = u.id
  sessionStorage.setItem(SESSION, u.id)
  emit()
  return { ok: true, user: u }
}

export function logout() {
  sessionId = null
  sessionStorage.removeItem(SESSION)
  emit()
}

export function signup(data) {
  const res = commit((d, now) => {
    if (d.users.some((u) => u.email.toLowerCase() === data.email.toLowerCase())) return fail('An account with this email already exists. Sign in instead.')
    const user = {
      id: uid(data.role[0]), joinedAt: now, ...data,
      // Providers with a valid 14-digit FSSAI licence number are verified at once; NGOs and volunteers wait for an admin.
      verified: data.role === 'provider' && /^\d{14}$/.test(data.fssai || ''),
    }
    d.users.push(user)
    if (user.role !== 'provider') {
      d.users.filter((u) => u.role === 'admin').forEach((a) =>
        notify(d, a.id, `${nameOf(user)} signed up as ${user.role === 'ngo' ? 'an NGO' : 'a volunteer'} and is waiting for verification.`, { tone: 'rose', link: '/app' }))
    }
    return { user }
  })
  if (res.ok) { sessionId = res.user.id; sessionStorage.setItem(SESSION, res.user.id); emit() }
  return res
}

export const updateProfile = (userId, patch) => commit((d) => { Object.assign(byId(d, userId), patch) })

export const approveUser = (userId, approve = true) => commit((d) => {
  const u = byId(d, userId)
  if (approve) {
    u.verified = true
    notify(d, u.id, 'Your account is verified. You can now reserve food.', { tone: 'mint' })
  } else {
    u.rejected = true
    notify(d, u.id, 'Your verification was declined. Check your registration details and contact support.', { tone: 'rose' })
  }
})

export const markAllRead = (userId) => commit((d) => {
  if (!d.notifications.some((n) => n.userId === userId && !n.read)) return { skip: true }
  d.notifications.forEach((n) => { if (n.userId === userId) n.read = true })
})

/* ---------- listings ---------- */

function alertNearbyNgos(d, provider, listing, exceptIds = []) {
  const nearby = d.users.filter((u) => u.role === 'ngo' && u.verified && !exceptIds.includes(u.id) && R.km(u.location, provider.location) <= R.NGO_RADIUS_KM)
  nearby.forEach((n) => notify(d, n.id,
    `New nearby: ${Q(listing.totalQty, listing.unit)} of ${listing.title} at ${provider.org}, ${R.km(n.location, provider.location).toFixed(1)} km away. Pickup by ${R.fmtTime(listing.pickupBy)}.`,
    { tone: 'sky', listingId: listing.id, link: '/app' }))
  return nearby.length
}

export function createListing(providerId, input) {
  return commit((d, now) => {
    const provider = byId(d, providerId)
    const unit = R.UNITS[input.unit] ? input.unit : 'plates'
    const qty = Math.round(Number(input.totalQty) * 10) / 10
    if (!input.title?.trim()) return fail('Add a name for the food, for example “Dal chawal”.')
    if (!(qty > 0)) return fail(`Enter how much food is available, in ${R.unitOf(unit).many}.`)
    const check = R.safety({ preparedAt: input.preparedAt, storage: input.storage, now })
    if (!check.ok) return fail(check.reason)
    const pickupBy = Math.min(input.pickupBy, check.safeUntil)
    if (pickupBy - now < R.MIN_WINDOW_MIN * R.MIN) return fail(`Leave at least ${R.MIN_WINDOW_MIN} minutes for pickup.`)

    const listing = {
      id: uid('L'), providerId, title: input.title.trim(), diet: input.diet, allergens: input.allergens || [],
      totalQty: qty, unit, preparedAt: input.preparedAt, storage: input.storage, notes: input.notes?.trim() || '',
      photos: (input.photos || []).slice(0, R.MAX_PHOTOS),
      createdAt: now, pickupBy, escalateAt: R.escalateAt(now, pickupBy), escalated: false, status: 'open',
      safetyConfirmed: true, requestId: null,
    }
    d.listings.push(listing)

    // Posted in answer to an NGO's request: reserve their share for them straight away.
    let forRequest = null
    const req = input.requestId && d.requests.find((r) => r.id === input.requestId)
    if (req && req.status === 'open') {
      const ngo = byId(d, req.ngoId)
      const share = Math.min(qty, R.convert(req.qty, req.unit, unit))
      const claim = {
        id: uid('c'), listingId: listing.id, claimerId: ngo.id, claimerRole: 'ngo', dropoffId: null, qty: share, status: 'reserved',
        code: pickupCode(), reservedAt: now, arriveBy: Math.min(now + 2 * R.ARRIVE_MIN * R.MIN, pickupBy), fromRequest: req.id,
      }
      d.claims.push(claim)
      listing.requestId = req.id
      req.status = 'matched'
      req.listingId = listing.id
      req.providerId = providerId
      req.matchedAt = now
      notify(d, ngo.id, `${provider.org} answered your request: ${Q(share, unit)} of ${listing.title} is reserved for you. Your pickup pass is ready.`,
        { tone: 'mint', listingId: listing.id, link: '/app/pickups' })
      forRequest = { ngo: nameOf(ngo), share }
    }

    const left = qty - (forRequest?.share || 0)
    const alerted = left > 0 ? alertNearbyNgos(d, provider, listing, req ? [req.ngoId] : []) : 0
    return { listing, alerted, forRequest }
  })
}

export const closeListing = (listingId) => commit((d) => {
  const l = d.listings.find((x) => x.id === listingId)
  l.status = 'closed'
  d.claims.filter((c) => c.listingId === listingId && c.status === 'reserved').forEach((c) => {
    c.status = 'cancelled'
    notify(d, c.claimerId, `${byId(d, l.providerId).org} withdrew “${l.title}”. Your reservation was cancelled.`, { tone: 'rose', listingId })
  })
})

/* ---------- claims ---------- */

export function reserve(listingId, userId, qtyIn, dropoffId) {
  return commit((d, now) => {
    const l = d.listings.find((x) => x.id === listingId)
    const u = byId(d, userId)
    const provider = byId(d, l.providerId)
    if (!u.verified) return fail('Your account is waiting for verification. You can reserve food once an admin approves it.')
    if (l.status !== 'open' || now > l.pickupBy) return fail('Pickup for this listing has closed.')
    if (u.role === 'volunteer' && !l.escalated) return fail('NGOs get first pick on this listing. It opens to volunteers if nobody reserves it in time.')
    const rem = R.remaining(l, d.claims)
    const qty = Math.round(Number(qtyIn) * 10) / 10
    if (rem <= 0) return fail('Someone reserved the last of it a moment ago.')
    if (qty > rem) return fail(`Only ${Q(rem, l.unit)} left. Lower your amount and try again.`)
    if (!(qty >= R.minClaim(rem, l.unit))) return fail(`Reserve at least ${Q(R.minClaim(rem, l.unit), l.unit)}, so the rest stays worth collecting.`)
    if (R.activeClaims(l.id, d.claims).some((c) => c.claimerId === userId && c.status === 'reserved')) return fail('You already have a reservation on this listing.')
    if (u.role === 'volunteer' && !dropoffId) return fail('Choose the NGO or community fridge you’ll drop the food at.')

    const claim = {
      id: uid('c'), listingId, claimerId: userId, claimerRole: u.role, dropoffId: dropoffId || null, qty, status: 'reserved',
      code: pickupCode(), reservedAt: now, arriveBy: Math.min(now + R.ARRIVE_MIN * R.MIN, l.pickupBy),
    }
    d.claims.push(claim)
    const left = Math.round((rem - qty) * 10) / 10
    notify(d, provider.id, left > 0
      ? `${nameOf(u)} reserved ${Q(qty, l.unit)} of ${l.title}. ${Q(left, l.unit)} is still available to others.`
      : `${nameOf(u)} reserved the last ${Q(qty, l.unit)} of ${l.title}. Everything is spoken for.`,
      { tone: u.role === 'volunteer' ? 'lilac' : 'sky', listingId, link: '/app' })
    if (dropoffId) notify(d, dropoffId, `${u.name} (volunteer) is bringing ${Q(qty, l.unit)} of ${l.title} to you from ${provider.org}.`, { tone: 'lilac', listingId })

    // The rest of the batch goes live again for other NGOs nearby.
    if (left > 0) {
      d.users
        .filter((n) => n.role === 'ngo' && n.verified && n.id !== userId && R.km(n.location, provider.location) <= R.NGO_RADIUS_KM)
        .filter((n) => !R.activeClaims(l.id, d.claims).some((c) => c.claimerId === n.id))
        .forEach((n) => notify(d, n.id, `${Q(left, l.unit)} of ${l.title} is still available at ${provider.org}.`, { tone: 'sky', listingId, link: '/app' }))
    }
    return { claim, left }
  })
}

export const cancelReservation = (claimId) => commit((d) => {
  const c = d.claims.find((x) => x.id === claimId)
  if (c.status !== 'reserved') return fail('Only reservations that haven’t been picked up can be cancelled.')
  c.status = 'cancelled'
  const l = d.listings.find((x) => x.id === c.listingId)
  notify(d, l.providerId, `${nameOf(byId(d, c.claimerId))} cancelled ${Q(c.qty, l.unit)}. It’s available again.`, { tone: 'peach', listingId: l.id, link: '/app' })
})

// The provider checks the claimer's pickup pass (QR or typed code) at handover.
export function verifyPickup(providerId, rawCode) {
  return commit((d, now) => {
    const code = rawCode.trim().toUpperCase().replace(/^ANNSETU:/, '')
    const c = d.claims.find((x) => x.code === code)
    const l = c && d.listings.find((x) => x.id === c.listingId)
    if (!c || l.providerId !== providerId) return fail(`No reservation for your food matches code ${code || '(empty)'}. Check the code on their pickup pass.`)
    if (c.status === 'picked_up' || c.status === 'delivered') return fail('This pass was already used for a pickup.')
    if (c.status !== 'reserved') return fail('This reservation was cancelled or expired. Ask them to reserve again if food is left.')
    c.status = 'picked_up'
    c.pickedUpAt = now
    notify(d, c.claimerId, `Handover confirmed: ${Q(c.qty, l.unit)} of ${l.title}. Mark it delivered once the food reaches people.`, { tone: 'mint', listingId: l.id, link: '/app/pickups' })
    return { claim: c, who: nameOf(byId(d, c.claimerId)), listing: l }
  })
}

export function confirmDelivery(claimId, { checks, mealsServed, issue }) {
  return commit((d, now) => {
    const c = d.claims.find((x) => x.id === claimId)
    const l = d.listings.find((x) => x.id === c.listingId)
    const provider = byId(d, l.providerId)
    const who = byId(d, c.claimerId)
    if (c.status !== 'picked_up') return fail('Confirm the handover with the provider first.')
    const allOk = Object.values(checks).every(Boolean)
    if (!allOk) {
      c.status = 'flagged'
      c.checks = checks
      c.issue = issue || 'Failed the condition check at pickup.'
      c.flaggedAt = now
      notify(d, provider.id, `${nameOf(who)} flagged ${l.title}: ${c.issue} The food was not served.`, { tone: 'rose', listingId: l.id })
      d.users.filter((u) => u.role === 'admin').forEach((a) => notify(d, a.id, `Food-safety report on ${l.title} from ${provider.org}.`, { tone: 'rose', listingId: l.id, link: '/app' }))
      return { flagged: true }
    }
    c.status = 'delivered'
    c.deliveredAt = now
    c.checks = checks
    c.mealsServed = Math.max(0, Math.floor(Number(mealsServed) || R.toMeals(c.qty, l.unit)))
    notify(d, provider.id, `${c.mealsServed} people were fed with your ${l.title}, through ${nameOf(byId(d, c.dropoffId || c.claimerId))}.`, { tone: 'mint', listingId: l.id, link: '/app/impact' })
    if (c.dropoffId) notify(d, c.dropoffId, `${who.name} delivered ${Q(c.qty, l.unit)} of ${l.title} to you.`, { tone: 'mint', listingId: l.id })
    if (c.fromRequest) {
      const req = d.requests.find((r) => r.id === c.fromRequest)
      if (req) req.status = 'fulfilled'
    }
  })
}

/* ---------- food requests from NGOs ---------- */

export function createRequest(ngoId, input) {
  return commit((d, now) => {
    const ngo = byId(d, ngoId)
    if (!ngo.verified) return fail('Your account is waiting for verification. You can post requests once an admin approves it.')
    const qty = Math.round(Number(input.qty) * 10) / 10
    if (!(qty > 0)) return fail('Enter how much food you need.')
    if (input.neededBy - now < 30 * R.MIN) return fail('Give kitchens at least 30 minutes to respond.')
    if (d.requests.some((r) => r.ngoId === ngoId && r.status === 'open')) return fail('You already have an open request. Edit or cancel it before posting another.')
    const req = { id: uid('R'), ngoId, qty, unit: input.unit, diet: input.diet, neededBy: input.neededBy, note: input.note?.trim() || '', createdAt: now, status: 'open' }
    d.requests.push(req)
    const providers = d.users.filter((u) => u.role === 'provider' && u.verified && R.km(u.location, ngo.location) <= R.NGO_RADIUS_KM)
    providers.forEach((p) => notify(d, p.id,
      `${ngo.org} (${ngo.location.area}) is asking for ${Q(qty, input.unit)} by ${R.fmtTime(input.neededBy)}. Can you help?`,
      { tone: 'butter', link: '/app' }))
    return { request: req, alerted: providers.length }
  })
}

export const cancelRequest = (requestId) => commit((d) => {
  const r = d.requests.find((x) => x.id === requestId)
  if (r.status !== 'open') return fail('Only open requests can be cancelled.')
  r.status = 'cancelled'
})

/* ---------- messages ---------- */

// subject: { type: 'listing' | 'request', id }
export function sendMessage({ subject, fromId, toId, text }) {
  return commit((d, now) => {
    const body = text.trim()
    if (!body) return { skip: true }
    const from = byId(d, fromId)
    const id = R.threadId(subject.type, subject.id, fromId, toId)
    d.messages.push({ id: uid('m'), threadId: id, subject, members: [fromId, toId], fromId, text: body.slice(0, 1000), at: now, readBy: [fromId] })
    // One notification per burst of messages, so the bell doesn't fill up.
    const recent = d.notifications.find((n) => n.userId === toId && n.threadId === id && !n.read)
    const text2 = `${nameOf(from)}: ${body.length > 80 ? body.slice(0, 80) + '…' : body}`
    if (recent) { recent.text = text2; recent.at = now } else notify(d, toId, text2, { tone: 'sky', threadId: id, link: `/app/messages?t=${encodeURIComponent(id)}` })
    return { threadId: id }
  })
}

export const markThreadRead = (threadId, userId) => commit((d) => {
  let changed = false
  d.messages.forEach((m) => { if (m.threadId === threadId && !m.readBy.includes(userId)) { m.readBy.push(userId); changed = true } })
  d.notifications.forEach((n) => { if (n.threadId === threadId && n.userId === userId && !n.read) { n.read = true; changed = true } })
  return changed ? {} : { skip: true }
})

/* ---------- timers: no-shows, escalation to volunteers, expiry ---------- */

export function runMaintenance() {
  return commit((d, now) => {
    let changed = false
    for (const c of d.claims) {
      if (c.status === 'reserved' && now > c.arriveBy) {
        c.status = 'no_show'
        changed = true
        const l = d.listings.find((x) => x.id === c.listingId)
        notify(d, c.claimerId, `Your reservation of ${Q(c.qty, l.unit)} of ${l.title} expired before pickup, so it was released.`, { tone: 'peach', listingId: l.id })
        notify(d, l.providerId, `${nameOf(byId(d, c.claimerId))} didn’t arrive in time. ${Q(c.qty, l.unit)} is available again.`, { tone: 'peach', listingId: l.id, link: '/app' })
        if (c.fromRequest) { const r = d.requests.find((x) => x.id === c.fromRequest); if (r) r.status = 'expired' }
      }
    }
    for (const l of d.listings) {
      if (l.status !== 'open') continue
      const provider = byId(d, l.providerId)
      const rem = R.remaining(l, d.claims)
      if (now > l.pickupBy) {
        l.status = 'closed'
        changed = true
        if (rem > 0) notify(d, l.providerId, `Pickup closed for ${l.title}. ${Q(rem, l.unit)} went unclaimed. Posting earlier gives NGOs more time.`, { tone: 'peach', listingId: l.id })
      } else if (!l.escalated && rem > 0 && now >= l.escalateAt) {
        l.escalated = true
        changed = true
        const vols = d.users.filter((v) => v.role === 'volunteer' && v.verified && R.km(v.location, provider.location) <= (v.radiusKm || 8))
        vols.forEach((v) => notify(d, v.id,
          `No NGO has picked up ${Q(rem, l.unit)} of ${l.title} at ${provider.org} (${provider.location.area}). Can you collect it before ${R.fmtTime(l.pickupBy)}?`,
          { tone: 'lilac', listingId: l.id, link: '/app' }))
        notify(d, l.providerId, vols.length
          ? `No NGO reserved the remaining ${Q(rem, l.unit)} yet, so we alerted ${vols.length} volunteer${vols.length === 1 ? '' : 's'} nearby.`
          : `No NGO reserved the remaining ${Q(rem, l.unit)} yet, and no volunteers are in range.`, { tone: 'lilac', listingId: l.id })
      }
    }
    for (const r of d.requests) {
      if (r.status === 'open' && now > r.neededBy) {
        r.status = 'expired'
        changed = true
        notify(d, r.ngoId, `Your request for ${Q(r.qty, r.unit)} expired without a match. Try posting it earlier next time.`, { tone: 'peach', link: '/app/requests' })
      }
    }
    return changed ? {} : { skip: true }
  })
}

/* ---------- demo controls ---------- */

export const advanceClock = (minutes) => commit((d) => { d.clockOffset = (d.clockOffset || 0) + minutes * R.MIN })
export function resetDemo() {
  localStorage.setItem(KEY, JSON.stringify(seedState(Date.now())))
  state = load()
  emit()
}
export function switchUser(userId) {
  sessionId = userId
  sessionStorage.setItem(SESSION, userId)
  emit()
}
