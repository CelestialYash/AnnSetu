import { useEffect, useRef, useState } from 'react'
import { markThreadRead, sendMessage, useData, useNow } from '../lib/store.js'
import { threadId, fmtTime, fmtQty, timeAgo } from '../lib/logic.js'
import { Avatar, Icon, Modal, ROLE } from './ui.jsx'

const QUICK = {
  provider: ['The food is packed and ready.', 'Please use the side gate.', 'Bring your own containers, please.', 'Running 10 minutes late with packing.'],
  ngo: ['We’re on our way.', 'Is the food still hot?', 'Which gate should we use?', 'Can you hold it 15 more minutes?'],
  volunteer: ['I’m on my way.', 'Which gate should I use?', 'Is it packed in containers?'],
}

export function subjectTitle(data, subject) {
  if (subject.type === 'listing') return data.listings.find((l) => l.id === subject.id)?.title || 'Listing'
  const r = data.requests.find((x) => x.id === subject.id)
  return r ? `Request for ${fmtQty(r.qty, r.unit)}` : 'Food request'
}

export function ChatThread({ me, otherId, subject }) {
  const data = useData()
  const now = useNow(30000)
  const [text, setText] = useState('')
  const body = useRef(null)
  const other = data.users.find((u) => u.id === otherId)
  const id = threadId(subject.type, subject.id, me.id, otherId)
  const messages = data.messages.filter((m) => m.threadId === id)
  const unread = messages.some((m) => m.fromId !== me.id && !m.readBy.includes(me.id))

  useEffect(() => { if (unread) markThreadRead(id, me.id) }, [id, unread, me.id])
  useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight }) }, [messages.length, id])

  const send = (t) => {
    if (!t.trim()) return
    sendMessage({ subject, fromId: me.id, toId: otherId, text: t })
    setText('')
  }

  return (
    <div className="chat">
      <div className="chat-head">
        <Avatar user={other} />
        <div className="grow">
          <div className="strong">{other.org || other.name}</div>
          <div className="tiny muted">{ROLE[other.role].label}{other.org ? `, ${other.name}` : ''}. About {subjectTitle(data, subject)}</div>
        </div>
        {other.phone && <a className="btn btn-sm" href={`tel:${other.phone.replace(/\s/g, '')}`}><Icon name="phone" size={15} /> Call</a>}
      </div>
      <div className="chat-body" ref={body} aria-live="polite">
        {messages.length === 0 && <p className="small muted" style={{ textAlign: 'center', margin: 'auto' }}>No messages yet. Ask about the food, timing or where to collect it.</p>}
        {messages.map((m, i) => {
          const showDay = i === 0 || m.at - messages[i - 1].at > 3600e3
          return (
            <div key={m.id} style={{ display: 'contents' }}>
              {showDay && <p className="tiny faint" style={{ textAlign: 'center', margin: '6px 0' }}>{timeAgo(m.at, now)}</p>}
              <div className={`bubble${m.fromId === me.id ? ' mine' : ''}`}>
                {m.text}
                <time>{fmtTime(m.at)}</time>
              </div>
            </div>
          )
        })}
      </div>
      <div className="quick-replies">
        {(QUICK[me.role] || []).map((q) => <button key={q} type="button" className="toggle" onClick={() => send(q)}>{q}</button>)}
      </div>
      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(text) }}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${other.org || other.name}`} aria-label="Message" maxLength={1000} />
        <button className="btn btn-primary" disabled={!text.trim()}><Icon name="send" size={16} /> Send</button>
      </form>
    </div>
  )
}

// "Message" + "Call" pair, used on listings, pickups and requests.
export function ContactButtons({ me, other, subject, size = 'btn-sm', label = 'Message' }) {
  const data = useData()
  const [open, setOpen] = useState(false)
  if (!me || !other || me.id === other.id) return null
  const id = threadId(subject.type, subject.id, me.id, other.id)
  const unread = data.messages.filter((m) => m.threadId === id && m.fromId !== me.id && !m.readBy.includes(me.id)).length
  return (
    <>
      <button className={`btn ${size}`} onClick={() => setOpen(true)}>
        <Icon name="chat" size={15} /> {label}{unread > 0 && <span className="chip chip-rose" style={{ padding: '0 6px' }}>{unread}</span>}
      </button>
      {other.phone && <a className={`btn ${size} btn-icon`} style={size === 'btn-sm' ? { width: 32 } : undefined} href={`tel:${other.phone.replace(/\s/g, '')}`} aria-label={`Call ${other.org || other.name}, ${other.phone}`} title={`Call ${other.phone}`}><Icon name="phone" size={15} /></a>}
      {open && (
        <Modal title={other.org || other.name} sub={subjectTitle(data, subject)} onClose={() => setOpen(false)} width={560}>
          <ChatThread me={me} otherId={other.id} subject={subject} />
        </Modal>
      )}
    </>
  )
}
