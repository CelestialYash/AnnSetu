import { useData, useNow, useSessionUser } from '../lib/store.js'
import { impact, fmtNum, fmtDay, fmtQty, timeAgo, badgeFor, BADGES, CO2E_PER_KG } from '../lib/logic.js'
import { Avatar, Empty } from '../components/ui.jsx'
import ImpactMeter from '../components/ImpactMeter.jsx'

export function Leaderboard({ rows, highlight }) {
  if (!rows.length) return <Empty title="No deliveries yet">Kitchens appear here once their food reaches people.</Empty>
  const top = rows[0].meals
  return (
    <div className="board">
      {rows.map((r) => (
        <div key={r.user.id} className="board-row" style={r.user.id === highlight ? { background: 'var(--butter-soft)', borderRadius: 10, paddingInline: 8 } : undefined}>
          <span className="rank">{r.rank}</span>
          <div style={{ minWidth: 0 }}>
            <div className="row" style={{ '--gap': '8px' }}>
              <span className="strong">{r.user.org}</span>
              <span className={`chip chip-${r.badge.tone}`}>{r.badge.name}</span>
            </div>
            <div className="tiny muted">{r.user.orgType}, {r.user.location.area}</div>
            <div className="bar-track"><div className="bar-fill" style={{ width: `${(r.meals / top) * 100}%` }} /></div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="num" style={{ fontSize: '1.2rem' }}>{fmtNum(r.meals)}</span>
            <div className="tiny muted">meals</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function Bars({ days }) {
  const W = 640, H = 190, pad = 26, gap = 8
  const max = Math.max(10, ...days.map((d) => d.meals))
  const bw = (W - gap * (days.length - 1)) / days.length
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H + pad}`} role="img" aria-label="Meals delivered per day over the last 14 days">
      {[0.5, 1].map((f) => (
        <g key={f}>
          <line x1="0" x2={W} y1={H - (H - 14) * f} y2={H - (H - 14) * f} stroke="var(--line)" strokeDasharray="3 4" />
          <text x="0" y={H - (H - 14) * f - 4}>{Math.round(max * f)}</text>
        </g>
      ))}
      {days.map((d, i) => {
        const h = d.meals ? Math.max(4, ((H - 14) * d.meals) / max) : 0
        const x = i * (bw + gap)
        const today = i === days.length - 1
        return (
          <g key={d.start}>
            <title>{fmtDay(d.start)}: {d.meals} meals</title>
            {h > 0 && <rect x={x} y={H - h} width={bw} height={h} rx="5" fill={today ? 'var(--butter-mid)' : 'var(--mint-mid)'} />}
            {(i % 2 === 1 || today) && <text x={x + bw / 2} y={H + 18} textAnchor="middle">{today ? 'Today' : fmtDay(d.start)}</text>}
          </g>
        )
      })}
    </svg>
  )
}

export default function Impact() {
  const data = useData()
  const now = useNow(30000)
  const user = useSessionUser()
  const s = impact(data, now)
  const me = user?.role === 'provider' ? s.leaderboard.find((r) => r.user.id === user.id) : null
  const myMeals = me?.meals || 0
  const next = [...BADGES].reverse().find(([, n]) => myMeals < n)
  const recent = data.claims.filter((c) => c.status === 'delivered').sort((a, b) => b.deliveredAt - a.deliveredAt).slice(0, 7)
  const U = (id) => data.users.find((u) => u.id === id)
  const Lst = (id) => data.listings.find((l) => l.id === id)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Impact</h1>
          <p>Only food that reached people counts. Amounts in plates, kilograms and packets are all converted to meals.</p>
        </div>
      </div>

      {user?.role === 'provider' && (
        <section className="panel tint-butter" style={{ marginBottom: 22 }}>
          <div className="row between start">
            <div>
              <h3>{user.org}</h3>
              <p className="small muted" style={{ marginTop: 3 }}>{me ? `Ranked #${me.rank} of ${s.leaderboard.length} kitchens.` : 'Your first delivered listing puts you on the board.'}</p>
            </div>
            <span className={`chip chip-${badgeFor(myMeals).tone}`}>{badgeFor(myMeals).name} donor</span>
          </div>
          <div className="row" style={{ marginTop: 16, '--gap': '36px' }}>
            <div><span className="num" style={{ fontSize: '2rem' }}>{fmtNum(myMeals)}</span><div className="small muted">meals delivered</div></div>
            <div><span className="num" style={{ fontSize: '2rem' }}>{fmtNum(me?.kg || 0)} kg</span><div className="small muted">food saved</div></div>
            <div><span className="num" style={{ fontSize: '2rem' }}>{fmtNum((me?.kg || 0) * CO2E_PER_KG)} kg</span><div className="small muted">CO₂e avoided</div></div>
          </div>
          {next && (
            <div style={{ marginTop: 16, maxWidth: 440 }}>
              <p className="small">{fmtNum(next[1] - myMeals)} more meals to reach {next[0]}.</p>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(myMeals / next[1]) * 100}%`, background: 'var(--butter-mid)' }} /></div>
            </div>
          )}
        </section>
      )}

      {!user && <ImpactMeter stats={s} data={data} now={now} />}

      {user && <div className="figures" style={{ marginBottom: 22 }}>
        <div className="figure"><b className="num">{fmtNum(s.meals)}</b><span>meals served</span></div>
        <div className="figure"><b className="num">{fmtNum(s.kg)} kg</b><span>food saved</span></div>
        <div className="figure"><b className="num">{fmtNum(s.co2)} kg</b><span>CO₂e avoided</span></div>
        <div className="figure"><b className="num">{fmtNum(s.byVolunteer)}</b><span>meals carried by volunteers</span></div>
      </div>}

      <div className="split">
        <section className="stack">
          <div className="panel stack">
            <div className="row between">
              <h3>Meals delivered, last 14 days</h3>
              <span className="small muted">{s.rescues} pickups in total</span>
            </div>
            <Bars days={s.days} />
            {s.expiredMeals > 0 && <p className="small muted">About {fmtNum(s.expiredMeals)} meals expired without being claimed. Posting earlier gives NGOs more time.</p>}
          </div>
          {/* Recent deliveries name NGOs and volunteers, so they're shown to signed-in users only. */}
          {user && <div className="panel">
            <h3 style={{ marginBottom: 6 }}>Recent deliveries</h3>
            <div className="board">
              {recent.map((c) => {
                const l = Lst(c.listingId), p = U(l.providerId), to = U(c.dropoffId || c.claimerId)
                return (
                  <div key={c.id} className="board-row">
                    <Avatar user={p} />
                    <div style={{ minWidth: 0 }}>
                      <span className="strong">{fmtQty(c.qty, l.unit)} of {l.title}</span>
                      <div className="tiny muted">{p.org} to {to.org}{c.claimerRole === 'volunteer' ? `, carried by ${U(c.claimerId).name}` : ''}</div>
                    </div>
                    <span className="tiny faint">{timeAgo(c.deliveredAt, now)}</span>
                  </div>
                )
              })}
            </div>
          </div>}
        </section>
        <section className="panel">
          <h3>Top kitchens</h3>
          <p className="small muted" style={{ margin: '4px 0 8px' }}>Ranked by meals that reached people. Badges at {BADGES.map((b) => b[1]).reverse().join(', ')} meals.</p>
          <Leaderboard rows={s.leaderboard.slice(0, 10)} highlight={user?.id} />
        </section>
      </div>
    </>
  )
}
