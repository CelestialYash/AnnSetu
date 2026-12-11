import { useEffect, useState } from 'react'
import { fmtNum, remaining, toMeals } from '../lib/logic.js'
import { Icon } from './ui.jsx'

// Rough, commonly used equivalences. Kept conservative and labelled "about" in the UI.
const MEALS_PER_PERSON_DAY = 3
const CO2_PER_TREE_YEAR = 21 // kg CO₂ a mature tree absorbs in a year
const MILESTONES = [500, 1000, 2000, 5000, 10000, 25000, 50000, 100000]

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Counts up from 0 to `to` once, with an ease-out.
function useCountUp(to, ms = 1600) {
  const [v, setV] = useState(reduceMotion() ? to : 0)
  useEffect(() => {
    if (reduceMotion()) { setV(to); return }
    let raf
    const start = performance.now()
    const step = (t) => {
      const p = Math.min(1, (t - start) / ms)
      setV(to * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return v
}

function Gauge({ value, goal }) {
  const [shown, setShown] = useState(reduceMotion() ? value / goal : 0)
  useEffect(() => {
    const t = setTimeout(() => setShown(Math.min(1, value / goal)), 80)
    return () => clearTimeout(t)
  }, [value, goal])
  const count = useCountUp(value)
  // A 240° arc, open at the bottom.
  const r = 112, cx = 140, cy = 140, sweep = 240
  const len = (2 * Math.PI * r * sweep) / 360
  const polar = (deg) => {
    const a = ((deg - 90) * Math.PI) / 180
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  }
  const [x1, y1] = polar(-sweep / 2), [x2, y2] = polar(sweep / 2)
  const arc = `M ${x1} ${y1} A ${r} ${r} 0 1 1 ${x2} ${y2}`
  const ticks = Array.from({ length: 25 }, (_, i) => -sweep / 2 + (i * sweep) / 24)
  return (
    <div className="gauge">
      <svg viewBox="0 0 280 250" role="img" aria-label={`${fmtNum(value)} meals served, ${Math.round((value / goal) * 100)}% of the way to ${fmtNum(goal)}`}>
        <defs>
          <linearGradient id="gauge-fill" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--mint-mid)" />
            <stop offset=".55" stopColor="var(--sky-mid)" />
            <stop offset="1" stopColor="var(--lilac-mid)" />
          </linearGradient>
        </defs>
        {ticks.map((d, i) => {
          const a = ((d - 90) * Math.PI) / 180
          const inner = r - 24 - (i % 6 === 0 ? 7 : 0)
          return <line key={i} x1={cx + (r - 22) * Math.cos(a)} y1={cy + (r - 22) * Math.sin(a)} x2={cx + inner * Math.cos(a)} y2={cy + inner * Math.sin(a)}
            stroke="var(--line-2)" strokeWidth={i % 6 === 0 ? 2 : 1} strokeLinecap="round" />
        })}
        <path d={arc} fill="none" stroke="var(--line)" strokeWidth="18" strokeLinecap="round" />
        <path d={arc} fill="none" stroke="url(#gauge-fill)" strokeWidth="18" strokeLinecap="round"
          strokeDasharray={len} strokeDashoffset={len * (1 - shown)} className="gauge-arc" />
      </svg>
      <div className="gauge-center">
        <span className="gauge-num">{fmtNum(count)}</span>
        <span className="gauge-label">meals served</span>
      </div>
      <p className="gauge-goal small muted">{Math.round((value / goal) * 100)}% of the way to {fmtNum(goal)} meals</p>
    </div>
  )
}

function Equivalent({ icon, tone, value, unit, children }) {
  const v = useCountUp(value, 1900)
  return (
    <div className={`equiv tint-${tone}`}>
      <span className="equiv-ico" style={{ background: `var(--${tone})`, color: `var(--${tone}-ink)` }}><Icon name={icon} size={18} /></span>
      <div>
        <div className="equiv-num">{fmtNum(v)}{unit && <span> {unit}</span>}</div>
        <p className="small muted">{children}</p>
      </div>
    </div>
  )
}

export default function ImpactMeter({ stats, data, now }) {
  const goal = MILESTONES.find((m) => m > stats.meals) || Math.ceil(stats.meals / 100000 + 1) * 100000
  const live = data.listings.filter((l) => l.status === 'open' && now <= l.pickupBy)
  const liveMeals = live.reduce((s, l) => s + toMeals(Math.max(0, remaining(l, data.claims)), l.unit), 0)
  const kitchens = new Set(live.map((l) => l.providerId)).size

  return (
    <section className="meter card" aria-label="Impact so far">
      <Gauge value={Math.round(stats.meals)} goal={goal} />
      <div className="meter-side">
        <div>
          <h2>Good food that reached people instead of a bin</h2>
          <p className="muted" style={{ marginTop: 8, maxWidth: '52ch' }}>
            Every number here counts only food that was collected, checked and served. Nothing is counted just for being posted.
          </p>
        </div>
        <div className="equivs">
          <Equivalent icon="user" tone="butter" value={stats.meals / MEALS_PER_PERSON_DAY}>people fed for a whole day, at three meals each</Equivalent>
          <Equivalent icon="box" tone="mint" value={stats.kg} unit="kg">of cooked food kept out of landfill</Equivalent>
          <Equivalent icon="leaf" tone="sky" value={stats.co2 / CO2_PER_TREE_YEAR}>trees’ worth of CO₂ absorbed in a year, roughly</Equivalent>
        </div>
        {liveMeals > 0 && (
          <div className="live-strip">
            <span className="live-dot" aria-hidden="true" />
            <p className="small">Right now, <span className="strong">{kitchens} kitchen{kitchens === 1 ? '' : 's'}</span> {kitchens === 1 ? 'has' : 'have'} about <span className="strong">{fmtNum(liveMeals)} meals</span> waiting to be collected.</p>
          </div>
        )}
      </div>
    </section>
  )
}
