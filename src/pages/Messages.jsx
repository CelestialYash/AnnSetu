import { useSearchParams } from 'react-router-dom'
import { useData, useNow, useSessionUser } from '../lib/store.js'
import { threadsFor, timeAgo } from '../lib/logic.js'
import { Avatar, Empty, Icon } from '../components/ui.jsx'
import { ChatThread, subjectTitle } from '../components/Chat.jsx'

export default function Messages() {
  const data = useData()
  const me = useSessionUser()
  const now = useNow(30000)
  const [params, setParams] = useSearchParams()
  const threads = threadsFor(me.id, data.messages)
  const activeId = params.get('t')
  const active = threads.find((t) => t.id === activeId)
  const U = (id) => data.users.find((u) => u.id === id)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Messages</h1>
          <p>Talk to the kitchens and NGOs you’re sharing food with. Each conversation is about one listing or request.</p>
        </div>
      </div>
      {threads.length === 0 ? (
        <Empty title="No conversations yet">
          {me.role === 'provider'
            ? 'When an NGO or volunteer messages you about a listing, the conversation appears here.'
            : 'Use the Message button on any listing to ask the kitchen a question before you reserve.'}
        </Empty>
      ) : (
        <div className={`card inbox${active ? ' has-thread' : ''}`}>
          <div className="inbox-list">
            {threads.map((t) => {
              const other = U(t.members.find((m) => m !== me.id))
              return (
                <button key={t.id} className={`thread-item${t.id === activeId ? ' active' : ''}`} onClick={() => setParams({ t: t.id })}>
                  <Avatar user={other} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="row between nowrap" style={{ '--gap': '8px' }}>
                      <span className="strong" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{other.org || other.name}</span>
                      <span className="tiny faint" style={{ flex: 'none' }}>{timeAgo(t.last.at, now)}</span>
                    </div>
                    <div className="tiny muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subjectTitle(data, t.subject)}</div>
                    <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: t.unread ? 'var(--ink)' : 'var(--ink-2)', fontWeight: t.unread ? 600 : 400 }}>
                      {t.last.fromId === me.id ? 'You: ' : ''}{t.last.text}
                    </div>
                  </div>
                  {t.unread > 0 && <span className="chip chip-rose" style={{ alignSelf: 'center' }}>{t.unread}</span>}
                </button>
              )
            })}
          </div>
          {active ? (
            <div style={{ minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <button className="btn btn-quiet btn-sm mobile-only" style={{ margin: 8, alignSelf: 'flex-start' }} onClick={() => setParams({})}>Back to conversations</button>
              <ChatThread me={me} otherId={active.members.find((m) => m !== me.id)} subject={active.subject} />
            </div>
          ) : (
            <div className="chat" style={{ display: 'grid', placeItems: 'center', color: 'var(--ink-2)' }}>
              <div className="stack" style={{ alignItems: 'center', '--gap': '8px' }}>
                <Icon name="chat" size={28} />
                <p className="small">Choose a conversation.</p>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
