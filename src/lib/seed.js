import { HOUR, MIN, escalateAt, threadId } from './logic.js'

// Demo city: Pune. Change AREAS and the seed locations to move the demo elsewhere.
export const AREAS = {
  'Aundh': { lat: 18.558, lng: 73.8075 },
  'Baner': { lat: 18.559, lng: 73.7868 },
  'Camp': { lat: 18.5144, lng: 73.8786 },
  'Deccan': { lat: 18.5167, lng: 73.8415 },
  'Hadapsar': { lat: 18.5089, lng: 73.926 },
  'Hinjewadi': { lat: 18.5912, lng: 73.7389 },
  'Koregaon Park': { lat: 18.5362, lng: 73.894 },
  'Kothrud': { lat: 18.5074, lng: 73.8077 },
  'Shivajinagar': { lat: 18.5308, lng: 73.8475 },
  'Swargate': { lat: 18.5018, lng: 73.8636 },
  'Viman Nagar': { lat: 18.5679, lng: 73.9143 },
  'Wakad': { lat: 18.5987, lng: 73.7688 },
  'Yerawada': { lat: 18.5523, lng: 73.8854 },
}
export const CITY_CENTER = { lat: 18.535, lng: 73.85 }

const loc = (area, jitter = 0) => ({ ...AREAS[area], lat: AREAS[area].lat + jitter, area })

export const DEMO_PASSWORD = 'demo1234'
export const DEMO_ACCOUNTS = [
  { email: 'provider@demo.in', role: 'provider', label: 'Sahyadri Boys Hostel' },
  { email: 'ngo@demo.in', role: 'ngo', label: 'Annapurna Food Bank' },
  { email: 'ngo2@demo.in', role: 'ngo', label: 'Sneh Shelter Home' },
  { email: 'volunteer@demo.in', role: 'volunteer', label: 'Meera Patil' },
  { email: 'admin@demo.in', role: 'admin', label: 'Platform admin' },
]

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

export function seedState(now) {
  const u = (o) => ({ password: DEMO_PASSWORD, verified: true, joinedAt: now - 40 * 24 * HOUR, ...o })
  const users = [
    u({ id: 'p1', role: 'provider', email: 'saffron@demo.in', name: 'Rohan Mehta', org: 'Saffron Table Restaurant', orgType: 'Restaurant', phone: '98220 11001', fssai: '11521998000101', location: loc('Koregaon Park') }),
    u({ id: 'p2', role: 'provider', email: 'provider@demo.in', name: 'Sunita Pawar', org: 'Sahyadri Boys Hostel', orgType: 'Hostel', phone: '98220 11002', fssai: '11521998000102', location: loc('Shivajinagar') }),
    u({ id: 'p3', role: 'provider', email: 'techpark@demo.in', name: 'Imran Sayyed', org: 'TechPark Canteen', orgType: 'Canteen', phone: '98220 11003', fssai: '11521998000103', location: loc('Hinjewadi') }),
    u({ id: 'p4', role: 'provider', email: 'shubh@demo.in', name: 'Neha Deshpande', org: 'Shubh Events Catering', orgType: 'Event caterer', phone: '98220 11004', fssai: '11521998000104', location: loc('Baner') }),
    u({ id: 'p5', role: 'provider', email: 'riverside@demo.in', name: 'Prakash Gokhale', org: 'Riverside College Mess', orgType: 'College mess', phone: '98220 11005', fssai: '11521998000105', location: loc('Deccan') }),
    u({ id: 'p6', role: 'provider', email: 'greenleaf@demo.in', name: 'Farah Khan', org: 'Hotel Green Leaf', orgType: 'Hotel', phone: '98220 11006', fssai: '11521998000106', location: loc('Camp') }),

    u({ id: 'n1', role: 'ngo', email: 'ngo@demo.in', name: 'Asha Kulkarni', org: 'Annapurna Food Bank', orgType: 'Food bank', phone: '98220 22001', regNo: 'MH/2015/0042117', needToday: 25, location: loc('Kothrud') }),
    u({ id: 'n2', role: 'ngo', email: 'rotighar@demo.in', name: 'Vikram Jadhav', org: 'Roti Ghar Trust', orgType: 'Community kitchen', phone: '98220 22002', regNo: 'MH/2012/0031870', needToday: 40, location: loc('Hadapsar') }),
    u({ id: 'n3', role: 'ngo', email: 'ngo2@demo.in', name: 'Sister Grace', org: 'Sneh Shelter Home', orgType: 'Shelter', phone: '98220 22003', regNo: 'MH/2009/0012904', needToday: 30, location: loc('Yerawada') }),
    u({ id: 'n4', role: 'ngo', email: 'hope@demo.in', name: 'Daniel Fernandes', org: 'Hope Night Shelter', orgType: 'Shelter', phone: '98220 22004', regNo: 'MH/2018/0055321', needToday: 20, location: loc('Swargate') }),
    u({ id: 'n5', role: 'ngo', email: 'fridge@demo.in', name: 'Ritu Agarwal', org: 'Aundh Community Fridge', orgType: 'Community fridge', phone: '98220 22005', regNo: 'MH/2021/0071002', needToday: 20, location: loc('Aundh') }),
    u({ id: 'n6', role: 'ngo', email: 'udaan@demo.in', name: 'Sameer Bhosale', org: 'Udaan Street Kids', orgType: 'Children’s NGO', phone: '98220 22006', regNo: 'MH/2023/0090117', needToday: 35, location: loc('Viman Nagar', 0.004), verified: false, joinedAt: now - 3 * HOUR }),

    u({ id: 'v1', role: 'volunteer', email: 'volunteer@demo.in', name: 'Meera Patil', phone: '98220 33001', idType: 'Aadhaar', idLast4: '4821', vehicle: 'Scooter', radiusKm: 8, location: loc('Aundh', 0.003) }),
    u({ id: 'v2', role: 'volunteer', email: 'aarav@demo.in', name: 'Aarav Kulkarni', phone: '98220 33002', idType: 'Aadhaar', idLast4: '1937', vehicle: 'Bike', radiusKm: 10, location: loc('Viman Nagar') }),
    u({ id: 'v3', role: 'volunteer', email: 'kabir@demo.in', name: 'Kabir Shaikh', phone: '98220 33003', idType: 'Driving licence', idLast4: '6610', vehicle: 'Car', radiusKm: 15, location: loc('Wakad') }),
    u({ id: 'v4', role: 'volunteer', email: 'tanvi@demo.in', name: 'Tanvi Rao', phone: '98220 33004', idType: 'Aadhaar', idLast4: '7754', vehicle: 'Bike', radiusKm: 6, location: loc('Deccan', 0.004), verified: false, joinedAt: now - 1 * HOUR }),

    u({ id: 'a1', role: 'admin', email: 'admin@demo.in', name: 'Platform admin', org: 'AnnSetu' }),
  ]

  const listings = []
  const claims = []
  let cid = 0
  const code = (r) => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(r() * 31)]).join('')

  // Two weeks of completed rescues, so the impact dashboard and leaderboard have a history.
  const r = rng(42)
  const menu = {
    p1: ['Paneer tikka masala & jeera rice', 'Dal makhani & naan', 'Veg kolhapuri & roti'],
    p2: ['Dal chawal', 'Rajma chawal', 'Poha & chutney', 'Chole & rice'],
    p3: ['Veg pulao & raita', 'Sambar rice', 'Lemon rice & curd'],
    p4: ['Veg biryani & salan', 'Puri bhaji & shrikhand', 'Masala bhaat & kadhi'],
    p5: ['Varan bhaat', 'Usal pav', 'Khichdi & papad'],
    p6: ['Continental buffet trays', 'Mixed veg & paratha'],
  }
  const weight = { p2: 5, p4: 4, p3: 4, p1: 3, p5: 2, p6: 1 }
  const pool = Object.entries(weight).flatMap(([k, w]) => Array(w).fill(k))
  const ngoIds = ['n1', 'n2', 'n3', 'n4', 'n5']
  const vols = ['v1', 'v2', 'v3']
  for (let i = 0; i < 46; i++) {
    const pid = pool[Math.floor(r() * pool.length)]
    const dayAgo = 1 + Math.floor(r() * 13)
    const created = now - dayAgo * 24 * HOUR - Math.floor(r() * 6) * HOUR
    const total = 10 + Math.round(r() * 7) * 5
    const id = `h${i}`
    listings.push({
      id, providerId: pid, title: menu[pid][Math.floor(r() * menu[pid].length)], diet: 'veg', allergens: [],
      totalQty: total, unit: 'plates', photos: [], preparedAt: created - HOUR, storage: 'hot', createdAt: created,
      pickupBy: created + 3 * HOUR, escalateAt: escalateAt(created, created + 3 * HOUR), escalated: false,
      notes: '', status: 'closed',
    })
    let left = total
    while (left > 0) {
      const volunteer = r() < 0.18
      const qty = left <= 10 ? left : Math.min(left, 5 + Math.round(r() * 5) * 5)
      left -= qty
      const t = created + (20 + Math.floor(r() * 60)) * MIN
      claims.push({
        id: `hc${cid++}`, listingId: id, claimerId: volunteer ? vols[Math.floor(r() * 3)] : ngoIds[Math.floor(r() * 5)],
        claimerRole: volunteer ? 'volunteer' : 'ngo', dropoffId: volunteer ? ngoIds[Math.floor(r() * 5)] : null,
        qty, status: 'delivered', code: code(r), reservedAt: t, arriveBy: t + 45 * MIN,
        pickedUpAt: t + 30 * MIN, deliveredAt: t + 70 * MIN, mealsServed: qty, checks: { look: true, smell: true, temp: true, pack: true },
      })
    }
  }

  // Live listings for the demo.
  const live = (o) => {
    const l = { unit: 'plates', allergens: [], diet: 'veg', notes: '', photos: [], status: 'open', escalated: false, ...o }
    l.escalateAt = escalateAt(l.createdAt, l.pickupBy)
    listings.push(l)
    return l
  }
  live({
    id: 'L1', providerId: 'p2', title: 'Dal chawal with jeera aloo', totalQty: 40, storage: 'hot', photos: ['/food/dal-chawal.jpg'],
    preparedAt: now - 30 * MIN, createdAt: now - 4 * MIN, pickupBy: now + 3 * HOUR,
    notes: 'Packed in 4 steel containers of 10 plates each. Bring your own carry bags.',
  })
  live({
    id: 'L2', providerId: 'p1', title: 'Paneer butter masala & butter naan', totalQty: 24, storage: 'hot', allergens: ['Dairy', 'Gluten'], photos: ['/food/paneer.jpg'],
    preparedAt: now - 70 * MIN, createdAt: now - 25 * MIN, pickupBy: now + 150 * MIN,
  })
  claims.push({ id: 'c-live-1', listingId: 'L2', claimerId: 'n3', claimerRole: 'ngo', qty: 10, status: 'reserved', code: 'SNEH42', reservedAt: now - 12 * MIN, arriveBy: now + 33 * MIN })
  live({
    id: 'L3', providerId: 'p3', title: 'Veg pulao & boondi raita', totalQty: 20, unit: 'kg', storage: 'chilled', allergens: ['Dairy'], photos: ['/food/pulao.jpg'],
    preparedAt: now - 3 * HOUR, createdAt: now - 50 * MIN, pickupBy: now + 5 * HOUR,
    notes: 'In 5 kg food-grade tubs. Raita packed separately.',
  })
  claims.push({ id: 'c-live-2', listingId: 'L3', claimerId: 'n2', claimerRole: 'ngo', qty: 10, status: 'picked_up', code: 'ROTI77', reservedAt: now - 40 * MIN, arriveBy: now + 5 * MIN, pickedUpAt: now - 6 * MIN })
  const L4 = live({
    id: 'L4', providerId: 'p4', title: 'Wedding buffet: veg biryani & gulab jamun', totalQty: 80, storage: 'hot', allergens: ['Dairy', 'Nuts'], photos: ['/food/biryani.jpg'],
    preparedAt: now - 2 * HOUR, createdAt: now - 45 * MIN, pickupBy: now + 70 * MIN,
    notes: 'Large aluminium trays. Needs a car or two scooter trips.',
  })
  L4.escalated = true
  L4.escalateAt = now - 25 * MIN
  claims.push({ id: 'c-live-3', listingId: 'L4', claimerId: 'n4', claimerRole: 'ngo', qty: 20, status: 'reserved', code: 'HOPE19', reservedAt: now - 8 * MIN, arriveBy: now + 37 * MIN })

  const notifications = [
    { id: 'nt1', userId: 'v1', at: now - 25 * MIN, read: false, tone: 'lilac', listingId: 'L4', text: 'No NGO has picked up 80 plates of veg biryani at Shubh Events Catering (Baner). Can you help?' },
    { id: 'nt2', userId: 'n1', at: now - 4 * MIN, read: false, tone: 'sky', listingId: 'L1', text: 'New nearby: 40 plates of dal chawal at Sahyadri Boys Hostel, pickup by ' + new Date(now + 3 * HOUR).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + '.' },
    { id: 'nt3', userId: 'p1', at: now - 12 * MIN, read: false, tone: 'sky', listingId: 'L2', text: 'Sneh Shelter Home reserved 10 of 24 plates. 14 plates are still available.' },
  ]

  // Open food requests from NGOs.
  const requests = [
    { id: 'R1', ngoId: 'n2', qty: 50, unit: 'plates', diet: 'veg', neededBy: now + 3 * HOUR, createdAt: now - 35 * MIN, status: 'open',
      note: 'Dinner for 50 at our Hadapsar community kitchen. Any rice or roti meal works.' },
    { id: 'R2', ngoId: 'n4', qty: 8, unit: 'kg', diet: 'any', neededBy: now + 5 * HOUR, createdAt: now - 80 * MIN, status: 'open',
      note: 'Night shelter, about 25 people. Dry items like rice or poha keep best for us.' },
  ]
  notifications.push({ id: 'nt4', userId: 'p2', at: now - 35 * MIN, read: false, tone: 'butter', link: '/app', text: 'Roti Ghar Trust (Hadapsar) is asking for 50 plates by ' + new Date(now + 3 * HOUR).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + '.' })

  // A conversation about a live listing.
  const t1 = threadId('listing', 'L2', 'p1', 'n3')
  const msg = (id, fromId, text, at) => ({ id, threadId: t1, subject: { type: 'listing', id: 'L2' }, members: ['p1', 'n3'], fromId, text, at, readBy: [fromId] })
  const messages = [
    msg('m1', 'n3', 'Hello, we reserved 10 plates. Our van is 15 minutes away. Which gate should we use?', now - 11 * MIN),
    msg('m2', 'p1', 'Use the service entrance on Lane 6. Ask for Rohan at the kitchen.', now - 9 * MIN),
    msg('m3', 'n3', 'Thank you! Does the naan contain egg? A few of our residents avoid it.', now - 3 * MIN),
  ]

  return { version: 3, seededAt: now, clockOffset: 0, users, listings, claims, notifications, requests, messages }
}
