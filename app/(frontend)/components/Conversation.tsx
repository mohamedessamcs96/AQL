import { pn, type Locale } from '../i18n'
import { ago } from '../lib/format'
import type { Message, Person } from '../lib/types'
import { Avatar } from './Avatar'
import { MessageForm } from './MessageForm'

// A conversation about one request, oldest message first, with a reply box.
export function Conversation({ requestId, other, messages, locale: L, to, empty }: { requestId: string; other: Person; messages: Message[]; locale: Locale; to?: string; empty: string }) {
  return (
    <div>
      <ol className="space-y-5 border-t border-line pt-6">
        {messages.length === 0 && <li className="text-muted">{empty}</li>}
        {messages.map((m) => (
          <li key={m.id} className={`flex gap-3 ${m.mine ? 'flex-row-reverse text-end' : ''}`}>
            {!m.mine && <Avatar person={other} size="sm" />}
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.mine ? 'bg-forest text-paper' : 'bg-mist'}`}>
              <p className="whitespace-pre-line">{m.text}</p>
              <p className={`mt-1 text-xs ${m.mine ? 'text-moss' : 'text-muted'}`}>
                {m.mine ? (L === 'ar' ? 'أنت' : 'You') : pn(L, m.from)} · <time dateTime={m.createdAt}>{ago(m.createdAt, L)}</time>
              </p>
            </div>
          </li>
        ))}
      </ol>
      <MessageForm requestId={requestId} to={to} />
    </div>
  )
}
