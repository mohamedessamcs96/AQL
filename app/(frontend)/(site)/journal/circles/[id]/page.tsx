import type { Metadata } from 'next'
import { JoinCircle } from '../../../../components/Actions'
import { AvatarStack } from '../../../../components/Avatar'
import { CircleProgress } from '../../../../components/CircleProgress'
import { PostCard } from '../../../../components/PostCard'
import { ButtonLink, Card, Label, Meta } from '../../../../components/ui'
import { getT } from '../../../../i18n-server'
import { apiOrNotFound, getViewer } from '../../../../lib/api'
import type { Circle as CircleT, Post } from '../../../../lib/types'

export const metadata: Metadata = { title: 'Circle' }

export default async function Circle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { tr } = await getT()
  const [{ circle: c, posts }, viewer] = await Promise.all([apiOrNotFound<{ circle: CircleT; posts: Post[] }>(`/circles/${id}`), getViewer()])
  const ch = c.challenge
  const pct = ch ? Math.min(100, Math.round((ch.done / ch.goal) * 100)) : 0

  return (
    <main className="wide-col mx-auto px-5 pb-16 sm:px-8">
      <header className="pb-10 pt-16 sm:pt-24">
        <Meta items={[tr(c.focus), `${c.members} ${tr('members')}`]} />
        <h1 className="mt-3 text-5xl sm:text-6xl">{tr(c.name)}</h1>
        <p className="mt-4 max-w-xl text-lg text-muted">{tr(c.blurb)}</p>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <AvatarStack people={c.faces} size="md" extra={c.members > c.faces.length ? `+${c.members - c.faces.length}` : undefined} />
          {viewer ? <JoinCircle id={c.id} joined={c.joined} /> : <ButtonLink href={`/login?next=/journal/circles/${c.id}`}>{tr('Join this circle')}</ButtonLink>}
        </div>
      </header>
      <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {posts.map((p) => <PostCard key={p.id} p={p} viewerId={viewer?.id} />)}
          {posts.length === 0 && <p className="text-lg text-muted">{tr('Quiet for now. Be the first to share.')}</p>}
          {c.joined && <p className="text-sm text-muted">{tr('To post here, share from the news feed and pick this circle.')}</p>}
        </div>
        <aside className="space-y-6">
          {ch && (
            <Card>
              <Label>{tr('This week')}</Label>
              <p className="mt-1 font-display text-2xl text-forest">{tr(ch.title)}</p>
              <div className="mt-3 h-1.5 bg-mist" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={tr(ch.title)}>
                <div className="h-full bg-forest" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-sm text-muted">{ch.done} / {ch.goal} {tr(ch.unit)}</p>
              {c.joined && <CircleProgress circleId={c.id} unit={ch.unit} />}
            </Card>
          )}
          {c.meetup && <Card><Label>{tr('Meet-ups')}</Label><p className="mt-1">{tr(c.meetup)}</p></Card>}
        </aside>
      </div>
    </main>
  )
}
