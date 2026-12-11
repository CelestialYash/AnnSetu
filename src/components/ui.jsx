import { useEffect, useRef, useState } from 'react'
import { fmtDuration, fmtQty, MAX_PHOTOS } from '../lib/logic.js'

const paths = {
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  pin: 'M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Zm0-9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  shield: 'M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4',
  alert: 'M12 9v4m0 4h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
  check: 'm5 12 5 5L20 7',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10',
  map: 'm9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  bike: 'M5.5 17.5a3.5 3.5 0 1 0 0-.01M18.5 17.5a3.5 3.5 0 1 0 0-.01M5.5 17.5 9 10h6l3.5 7.5M12 10 10 6H7m8 4 2-4h2',
  out: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4m4 4H4',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z',
  phone: 'M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  camera: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm8 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  hand: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1V4.5a1.5 1.5 0 0 1 3 0V12m0-6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.8-2.4L3.3 15a1.5 1.5 0 0 1 2.2-2L8 15',
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-8Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4',
  send: 'm4 12 16-8-6 16-2.5-6.5L4 12Z',
  chart: 'M4 20V10m6 10V4m6 16v-7m4 7H3',
  box: 'M3 8 12 3l9 5v8l-9 5-9-5V8Zm0 0 9 5m0 0 9-5m-9 5v8',
  bowl: 'M3 11h18a9 9 0 0 1-18 0Zm5-4c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
  leaf: 'M5 19c0-8 5-14 15-15-1 10-7 15-15 15Zm0 0 7-7',
}

export function Icon({ name, size = 18, stroke = 1.8, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <path d={paths[name]} />
    </svg>
  )
}

export const ROLE = {
  provider: { label: 'Food provider', tone: 'butter', icon: 'bowl' },
  ngo: { label: 'NGO', tone: 'sky', icon: 'home' },
  volunteer: { label: 'Volunteer', tone: 'lilac', icon: 'bike' },
  admin: { label: 'Admin', tone: 'rose', icon: 'shield' },
}

export function Avatar({ user, size }) {
  const name = user?.org || user?.name || '?'
  const initials = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const tone = ROLE[user?.role]?.tone || 'mint'
  return (
    <span className="avatar" style={{ background: `var(--${tone})`, color: `var(--${tone}-ink)`, ...(size && { width: size, height: size }) }}>
      {initials}
    </span>
  )
}

/* Share bar: one slim bar showing how a batch is split between collectors. */
export function ShareBar({ total, segments = [], large, label }) {
  const pct = (q) => `${Math.max(0, (q / total) * 100)}%`
  return (
    <div className={`share${large ? ' lg' : ''}`}>
      <div className="share-track" role="img" aria-label={label || `${segments.reduce((s, x) => s + x.qty, 0)} of ${total} taken`}>
        {segments.filter((s) => s.qty > 0).map((s, i) => <span key={i} className={`share-seg ${s.kind}`} style={{ flexBasis: pct(s.qty) }} />)}
      </div>
    </div>
  )
}

export function segmentsFor(claims) {
  const order = { delivered: 0, picked_up: 1, reserved: 2 }
  return claims
    .filter((c) => c.status in order)
    .sort((a, b) => order[a.status] - order[b.status])
    .map((c) => ({ qty: c.qty, kind: c.status === 'delivered' ? 'delivered' : c.status === 'picked_up' ? 'picked' : c.claimerRole }))
}

export function ShareLegend({ volunteers = true }) {
  return (
    <div className="legend">
      <span><i style={{ background: 'var(--sky-mid)' }} /> Reserved by NGO</span>
      {volunteers && <span><i style={{ background: 'var(--lilac-mid)' }} /> Reserved by volunteer</span>}
      <span><i style={{ background: 'var(--butter-mid)' }} /> Picked up</span>
      <span><i style={{ background: 'var(--mint-mid)' }} /> Delivered</span>
      <span><i style={{ background: 'var(--line)' }} /> Available</span>
    </div>
  )
}

export function Timer({ until, from, now, prefix = '', done = 'Closed' }) {
  const left = until - now
  const total = Math.max(1, until - (from ?? until - 6 * 3600e3))
  const frac = Math.max(0, Math.min(1, left / total))
  const tone = left < 20 * 60e3 ? 'rose' : left < 60 * 60e3 ? 'peach' : 'mint'
  const c = 2 * Math.PI * 5.5
  return (
    <span className={`timer chip chip-${tone}`}>
      <svg className="ring" viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)} transform="rotate(-90 7 7)" strokeLinecap="round" />
      </svg>
      {left <= 0 ? done : `${prefix}${fmtDuration(left)}`}
    </span>
  )
}

export function Modal({ title, sub, onClose, children, width }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.querySelector('input:not([type=hidden]), textarea, select, button:not(.modal-x)')?.focus()
    const onKey = (e) => e.key === 'Escape' && close.current()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.() }
  }, [])
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref} style={width ? { width: `min(${width}px, 100%)` } : undefined}>
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {sub && <p className="muted small" style={{ marginTop: 4 }}>{sub}</p>}
          </div>
          <button className="btn btn-quiet btn-icon modal-x" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Steps({ claim }) {
  const order = ['reserved', 'picked_up', 'delivered']
  const idx = order.indexOf(claim.status)
  return (
    <ol className="steps">
      {['Reserved', 'Picked up', 'Delivered'].map((l, i) => (
        <li key={l} className={i < idx || claim.status === 'delivered' ? 'done' : i === idx ? 'now' : ''}>{l}</li>
      ))}
    </ol>
  )
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

export const Qty = ({ n, unit }) => <>{fmtQty(n, unit)}</>

/* Food photo, or a quiet placeholder tinted by the dish name. */
const TINTS = ['butter', 'mint', 'sky', 'peach', 'lilac']
export function FoodMedia({ listing, children }) {
  const photo = listing.photos?.[0]
  const tint = TINTS[[...listing.title].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length]
  return (
    <div className="listing-media">
      {photo
        ? <img src={photo} alt={`Photo of ${listing.title}`} />
        : <div className="placeholder" style={{ background: `var(--${tint}-soft)`, color: `var(--${tint}-ink)` }}><Icon name="bowl" size={40} stroke={1.4} /></div>}
      {children}
      {listing.photos?.length > 1 && <span className="chip photo-count"><Icon name="camera" size={13} /> {listing.photos.length}</span>}
    </div>
  )
}

// Shrinks a photo to fit within 1000px and re-encodes it as JPEG, so several fit in browser storage.
function compress(file, max = 1000, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')) }
    img.src = url
  })
}

export function PhotoPicker({ photos, onChange }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const add = async (files) => {
    setError('')
    const room = MAX_PHOTOS - photos.length
    const list = [...files].filter((f) => f.type.startsWith('image/')).slice(0, room)
    if (files.length > room) setError(`You can add up to ${MAX_PHOTOS} photos.`)
    setBusy(true)
    try {
      const out = await Promise.all(list.map((f) => compress(f)))
      onChange([...photos, ...out])
    } catch {
      setError('One of the photos couldn’t be read. Try a JPG or PNG.')
    }
    setBusy(false)
  }
  return (
    <div className="stack" style={{ '--gap': '8px' }}>
      <div className="photos">
        {photos.map((p, i) => (
          <div key={i} className="photo">
            <img src={p} alt={`Food photo ${i + 1}`} />
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(photos.filter((_, j) => j !== i))}><Icon name="close" size={13} /></button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button type="button" className="photo-add" onClick={() => input.current?.click()} disabled={busy}>
            <Icon name="camera" size={22} />
            {busy ? 'Adding…' : 'Add photo'}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      {error && <p className="small" style={{ color: 'var(--rose-ink)' }}>{error}</p>}
    </div>
  )
}
