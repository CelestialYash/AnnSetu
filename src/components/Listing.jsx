import { useEffect, useState } from 'react'
import { STORAGE, DIET, fmtTime, fmtQty, PHASE_LABEL } from '../lib/logic.js'
import { verifyPickup } from '../lib/store.js'
import { Icon, Modal, Timer } from './ui.jsx'

const PHASE_TONE = { open: 'mint', partial: 'sky', reserved: 'butter', completed: 'mint', closing: 'peach', expired: 'rose' }

export function PhaseChip({ phase }) {
  return <span className={`chip chip-${PHASE_TONE[phase]}`}><span className="dot" />{PHASE_LABEL[phase]}</span>
}

export function ListingTags({ listing }) {
  return (
    <div className="listing-meta">
      <span className="chip">{DIET[listing.diet] || 'Veg'}</span>
      {listing.allergens?.length > 0
        ? <span className="chip chip-peach">Contains {listing.allergens.join(', ').toLowerCase()}</span>
        : <span className="chip">No listed allergens</span>}
    </div>
  )
}

export function ListingFacts({ listing, now }) {
  return (
    <dl className="facts">
      <div><dt>Cooked</dt><dd>{fmtTime(listing.preparedAt)}</dd></div>
      <div><dt>Pickup by</dt><dd>{fmtTime(listing.pickupBy)}</dd></div>
      <div><dt>Stored</dt><dd>{STORAGE[listing.storage]?.short}</dd></div>
    </dl>
  )
}

// The provider confirms a handover by scanning the collector's pass or typing its code.
export function VerifyPickup({ providerId, onClose }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const [camera, setCamera] = useState(false)

  const submit = (value) => {
    const res = verifyPickup(providerId, value)
    if (res.error) { setError(res.error); return false }
    setError('')
    setDone(res)
    setCamera(false)
    return true
  }

  useEffect(() => {
    if (!camera) return
    let stopped = false
    let instance
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (stopped) return
      instance = new Html5Qrcode('qr-reader')
      instance.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, (text) => {
        if (submit(text)) instance.stop().catch(() => {})
      }).catch(() => { setError('Couldn’t open the camera. Type the code from their pass instead.'); setCamera(false) })
    })
    return () => { stopped = true; instance?.isScanning && instance.stop().catch(() => {}) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])

  return (
    <Modal title={done ? 'Handover confirmed' : 'Confirm a pickup'} sub={done ? null : 'Scan the QR code on the collector’s pickup pass, or type the 6-character code under it.'} onClose={onClose}>
      {done ? (
        <div className="stack">
          <div className="callout tint-mint">
            <Icon name="check" />
            <div>
              <p className="strong">Hand over {fmtQty(done.claim.qty, done.listing.unit)} of {done.listing.title} to {done.who}.</p>
              <p className="small muted">They’ll check the food’s condition and confirm how many people it served.</p>
            </div>
          </div>
          <div className="row">
            <button className="btn btn-primary" onClick={() => { setDone(null); setCode('') }}>Confirm another pickup</button>
            <button className="btn" onClick={onClose}>Done</button>
          </div>
        </div>
      ) : (
        <div className="stack">
          {camera
            ? <div id="qr-reader" style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line)' }} />
            : <button className="btn btn-lg" onClick={() => setCamera(true)}><Icon name="scan" /> Scan QR code with camera</button>}
          <div className="divider">or</div>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); submit(code) }}>
            <label className="field"><span>Pickup code</span>
              <input className="input num" style={{ fontSize: '1.3rem', letterSpacing: '.2em', textTransform: 'uppercase' }} maxLength={6}
                value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC123" autoComplete="off" />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-lg" disabled={code.length < 6}>Confirm handover</button>
          </form>
        </div>
      )}
    </Modal>
  )
}
