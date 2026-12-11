import { QRCodeSVG } from 'qrcode.react'
import { fmtTime, fmtQty } from '../lib/logic.js'

export function PickupPass({ claim, listing, provider, now }) {
  const late = claim.status === 'reserved' && now > claim.arriveBy
  return (
    <div className="pass">
      <div className="pass-top" style={{ background: claim.claimerRole === 'volunteer' ? 'var(--lilac-soft)' : 'var(--sky-soft)' }}>
        <div className="qr-box">
          <QRCodeSVG value={`ANNSETU:${claim.code}`} size={104} fgColor="#1F2A25" bgColor="#FFFFFF" level="M" />
        </div>
        <div className="stack" style={{ '--gap': '2px' }}>
          <span className="tiny muted">Pickup code</span>
          <span className="pass-code">{claim.code}</span>
          <span className="small muted">Show this at {provider.org}</span>
        </div>
      </div>
      <div className="pass-tear" />
      <div className="pass-bottom">
        <dl className="facts">
          <div><dt>Collect</dt><dd>{fmtQty(claim.qty, listing.unit)} of {listing.title}</dd></div>
          <div><dt>From</dt><dd>{provider.org}, {provider.location.area}</dd></div>
          <div><dt>Arrive by</dt><dd style={late ? { color: 'var(--rose-ink)' } : undefined}>{fmtTime(claim.arriveBy)}</dd></div>
        </dl>
      </div>
    </div>
  )
}
