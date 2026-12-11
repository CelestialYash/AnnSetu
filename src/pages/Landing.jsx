import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData, useNow, useSessionUser } from '../lib/store.js'
import { STORAGE, impact, fmtNum } from '../lib/logic.js'
import { ShareBar, ShareLegend, Avatar, Icon } from '../components/ui.jsx'
import { Leaderboard } from './Impact.jsx'

const STORY = [
  { segs: [], text: 'Sahyadri Boys Hostel posts 40 plates of dal chawal, safe until 9:30 PM.', who: { org: 'Sahyadri Hostel', role: 'provider' } },
  { segs: [{ qty: 25, kind: 'ngo' }], text: 'Annapurna Food Bank needs 25 plates, so it reserves exactly 25.', who: { org: 'Annapurna Food Bank', role: 'ngo' } },
  { segs: [{ qty: 25, kind: 'ngo' }], text: 'The other 15 plates go straight back on offer to nearby NGOs.', who: { org: 'Annapurna Food Bank', role: 'ngo' }, pulse: true },
  { segs: [{ qty: 25, kind: 'ngo' }, { qty: 15, kind: 'volunteer' }], text: 'No NGO claims them in 20 minutes, so volunteer Meera collects them for a community fridge.', who: { name: 'Meera Patil', role: 'volunteer' } },
  { segs: [{ qty: 40, kind: 'delivered' }], text: '40 meals served. Nothing thrown away.', done: true },
]

function Story() {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [step, setStep] = useState(reduce ? STORY.length - 1 : 0)
  const [run, setRun] = useState(0)
  useEffect(() => {
    if (reduce) return
    setStep(0)
    const ids = STORY.slice(1).map((_, i) => setTimeout(() => setStep(i + 1), 1400 + i * 1900))
    return () => ids.forEach(clearTimeout)
  }, [run, reduce])
  const s = STORY[step]
  return (
    <div className="card story" aria-label="Example: how one batch of food is shared">
      <div className="row between" style={{ marginBottom: 16 }}>
        <div>
          <p className="small muted">Tonight at Sahyadri Boys Hostel</p>
          <p className="listing-title">Dal chawal, 40 plates</p>
        </div>
        <span className={`chip ${s.done ? 'chip-mint' : 'chip-butter'}`}>{s.done ? 'Completed' : 'Kept hot'}</span>
      </div>
      <div className="qty-line" style={{ marginBottom: 8 }}>
        <b>{40 - s.segs.reduce((a, b) => a + b.qty, 0)}</b><span className="small muted">of 40 plates still available</span>
      </div>
      <ShareBar large total={40} segments={s.segs} label={`${s.segs.reduce((a, b) => a + b.qty, 0)} of 40 plates taken`} />
      <div style={{ marginTop: 10 }}><ShareLegend /></div>
      <div style={{ marginTop: 18 }}>
        {STORY.slice(1).map((line, i) => (
          <div key={i} className={`story-line${step >= i + 1 ? ' on' : ''}`}>
            {line.done
              ? <span className="avatar" style={{ background: 'var(--mint)' }}><Icon name="check" size={16} /></span>
              : <Avatar user={line.who} />}
            <p className="small">{line.text}</p>
          </div>
        ))}
      </div>
      <button className="btn btn-quiet btn-sm" style={{ marginTop: 6, marginLeft: -10 }} onClick={() => setRun((r) => r + 1)} disabled={reduce}>Replay</button>
    </div>
  )
}

export default function Landing() {
  const data = useData()
  const now = useNow(60000)
  const user = useSessionUser()
  const stats = impact(data, now)
  return (
    <main>
      <section className="wrap hero">
        <div className="hero-copy">
          <h1>Surplus food should reach someone’s plate, not the bin.</h1>
          <p className="lede">
            Kitchens post what’s left over. Nearby NGOs take only what they need, and the rest stays open for others.
            If nobody comes in time, a volunteer picks it up before it stops being safe to eat.
          </p>
          <div className="row">
            {user ? (
              <Link to="/app" className="btn btn-primary btn-lg">Open my dashboard</Link>
            ) : (
              <>
                <Link to="/join?role=provider" className="btn btn-primary btn-lg">Post surplus food</Link>
                <Link to="/join?role=ngo" className="btn btn-lg">Find food for your NGO</Link>
              </>
            )}
          </div>
        </div>
        <Story />
      </section>

      <section className="wrap" aria-label="Impact so far">
        <div className="figures">
          <div className="figure"><b className="num">{fmtNum(stats.meals)}</b><span>meals served</span></div>
          <div className="figure"><b className="num">{fmtNum(stats.kg)} kg</b><span>food kept out of landfill</span></div>
          <div className="figure"><b className="num">{fmtNum(stats.co2)} kg</b><span>CO₂e emissions avoided</span></div>
          <div className="figure"><b className="num">{stats.partners}</b><span>verified NGOs and volunteers</span></div>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>From kitchen to community in under an hour</h2>
        </div>
        <ol className="flow">
          <li style={{ '--c': 'var(--butter)' }}>
            <h3>Post</h3>
            <p className="muted">A kitchen lists the dish, number of plates, when it was cooked and how it’s stored. The app sets a safe pickup deadline.</p>
          </li>
          <li style={{ '--c': 'var(--sky)' }}>
            <h3>Match</h3>
            <p className="muted">Verified NGOs nearby get an alert, ranked by distance, time left and how much they need. Each takes only its share, and can message the kitchen first.</p>
          </li>
          <li style={{ '--c': 'var(--lilac)' }}>
            <h3>Hand over</h3>
            <p className="muted">The collector shows a pickup pass. The kitchen scans its QR code, so food only goes to the person who reserved it.</p>
          </li>
          <li style={{ '--c': 'var(--mint)' }}>
            <h3>Count</h3>
            <p className="muted">After a quick condition check, the NGO confirms how many people ate. Every plate shows up on the impact board.</p>
          </li>
        </ol>
      </section>

      <section className="wrap section split">
        <div>
          <div className="section-head">
            <h2>Safety rules the app enforces</h2>
            <p>Food that has been held too long can’t be posted. The pickup deadline is capped at the end of the safe window, and collectors check the food before serving it.</p>
          </div>
          <div className="card" style={{ padding: '4px 6px' }}>
            <table className="rules">
              <thead><tr><th>How the food is stored</th><th>Safe for</th></tr></thead>
              <tbody>
                {Object.values(STORAGE).map((s) => <tr key={s.label}><td>{s.label}</td><td>{s.hours} hours after cooking</td></tr>)}
              </tbody>
            </table>
          </div>
          <div className="callout tint-mint" style={{ marginTop: 14 }}>
            <Icon name="shield" />
            <p className="small">Providers declare allergens and confirm hygiene for every listing. NGOs and volunteers are approved by an admin before they can reserve anything.</p>
          </div>
        </div>
        <div>
          <div className="section-head">
            <h2>Kitchens giving the most</h2>
            <p>Counted by meals that actually reached people, not food posted.</p>
          </div>
          <div className="panel"><Leaderboard rows={stats.leaderboard.slice(0, 5)} /></div>
          <Link to="/impact" className="btn btn-ghost" style={{ marginTop: 14 }}>See the full impact board</Link>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>Three ways to take part</h2>
        </div>
        <div className="roles">
          <Link to="/join?role=provider" className="role-card tint-butter">
            <h3>Restaurants, hostels, canteens and caterers</h3>
            <ul>
              <li>Post surplus in under a minute</li>
              <li>List in plates, kilograms or packets, with photos</li>
              <li>See how much you’ve rescued over time</li>
            </ul>
            <span className="btn btn-sm" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>Register as a provider</span>
          </Link>
          <Link to="/join?role=ngo" className="role-card tint-sky">
            <h3>NGOs, shelters and community fridges</h3>
            <ul>
              <li>Set how many plates you need today</li>
              <li>Reserve only that much; the rest stays open</li>
              <li>Ask kitchens for food when nothing is listed</li>
            </ul>
            <span className="btn btn-sm" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>Register your NGO</span>
          </Link>
          <Link to="/join?role=volunteer" className="role-card tint-lilac">
            <h3>Volunteers with a bike, scooter or car</h3>
            <ul>
              <li>Get alerted only when no NGO has stepped in</li>
              <li>Pick a nearby NGO to drop the food at</li>
              <li>Choose how far you’re willing to travel</li>
            </ul>
            <span className="btn btn-sm" style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>Sign up to volunteer</span>
          </Link>
        </div>
      </section>

      <footer className="wrap footer row between">
        <span>AnnSetu: a hackathon prototype for food rescue.</span>
        <span>Do not serve redistributed food without a condition check.</span>
      </footer>
    </main>
  )
}
