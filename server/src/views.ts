// Turn database rows into the JSON the website receives.
// Never includes password hashes or email addresses of other people.
import { db, type Row } from './db.ts'

/** Runs a view over many rows at once. */
export function each<T>(rows: Row[], view: (r: Row) => Promise<T>): Promise<T[]> {
  return Promise.all(rows.map((r) => view(r)))
}

const s = (v: unknown) => (v === null || v === undefined ? null : String(v))
const n = (v: unknown) => (v === null || v === undefined ? null : Number(v))

const statsFor = db.prepare(`
  SELECT COUNT(*) AS jobs, ROUND(AVG(stars), 1) AS rating,
         SUM(CASE WHEN felt_human = 1 THEN 1 ELSE 0 END) AS felt_human
  FROM reviews WHERE about_id = ?`)
const doneJobs = db.prepare(`SELECT COUNT(*) AS c FROM requests WHERE brain_id = ? AND status = 'completed'`)

/** A person as anyone can see them. */
export function person(r: Row) {
  return {
    id: s(r.id),
    name: s(r.name),
    headline: s(r.headline) ?? '',
    avatarUrl: s(r.avatar_url),
  }
}

/** A full public profile, with stats worked out from real reviews. */
export async function profile(r: Row) {
  const stats = (await statsFor.get(r.id as string)) as Row
  return {
    ...person(r),
    role: s(r.role),
    location: s(r.location) ?? '',
    bio: s(r.bio) ?? '',
    skills: JSON.parse(String(r.skills ?? '[]')) as string[],
    rate: n(r.rate),
    verified: r.verified === 1,
    jobs: Number(((await doneJobs.get(r.id as string)) as Row).c),
    rating: n(stats.rating),
    reviews: Number(stats.jobs),
    joinedAt: s(r.created_at),
  }
}

/** The logged-in user's own account (includes their email and settings). */
export async function account(r: Row) {
  return {
    ...(await profile(r)),
    email: s(r.email),
    interests: JSON.parse(String(r.interests ?? '[]')) as string[],
    habit: s(r.habit),
    prefs: JSON.parse(String(r.prefs ?? '{}')) as { offers?: boolean; messages?: boolean; practice?: boolean },
  }
}

const userById = db.prepare('SELECT * FROM users WHERE id = ?')
const proposalCount = db.prepare(`SELECT COUNT(*) AS c FROM proposals WHERE request_id = ? AND status != 'withdrawn'`)

export async function request(r: Row) {
  const client = (await userById.get(r.client_id as string)) as Row
  const brain = r.brain_id ? ((await userById.get(r.brain_id as string)) as Row) : null
  return {
    id: s(r.id),
    title: s(r.title),
    type: s(r.type),
    brief: s(r.brief),
    budget: n(r.budget),
    format: s(r.format),
    due: s(r.due),
    status: s(r.status),
    stage: n(r.stage),
    client: person(client),
    brain: brain ? person(brain) : null,
    proposals: Number(((await proposalCount.get(r.id as string)) as Row).c),
    createdAt: s(r.created_at),
    updatedAt: s(r.updated_at),
  }
}

export async function proposal(r: Row) {
  return {
    id: s(r.id),
    requestId: s(r.request_id),
    brain: person((await userById.get(r.brain_id as string)) as Row),
    coverNote: s(r.cover_note),
    price: n(r.price),
    days: n(r.days),
    status: s(r.status),
    createdAt: s(r.created_at),
  }
}

export async function review(r: Row) {
  return {
    id: s(r.id),
    requestId: s(r.request_id),
    author: person((await userById.get(r.author_id as string)) as Row),
    stars: n(r.stars),
    text: s(r.text) ?? '',
    feltHuman: r.felt_human === 1,
    createdAt: s(r.created_at),
  }
}

const circleById = db.prepare('SELECT id, name FROM circles WHERE id = ?')
const leafCount = db.prepare('SELECT COUNT(*) AS c FROM post_leaves WHERE post_id = ?')
const leafByMe = db.prepare('SELECT 1 FROM post_leaves WHERE post_id = ? AND user_id = ?')

export async function post(r: Row, viewerId?: string) {
  const c = r.circle_id ? ((await circleById.get(r.circle_id as string)) as Row | undefined) : undefined
  return {
    id: s(r.id),
    author: person((await userById.get(r.author_id as string)) as Row),
    kind: s(r.kind),
    text: s(r.text),
    photoUrl: s(r.photo_url),
    circle: c ? { id: s(c.id), name: s(c.name) } : null,
    proof: s(r.proof),
    leaves: Number(((await leafCount.get(r.id as string)) as Row).c),
    leafedByMe: viewerId ? Boolean(await leafByMe.get(r.id as string, viewerId)) : false,
    createdAt: s(r.created_at),
  }
}

export async function message(r: Row, viewerId: string) {
  return {
    id: s(r.id),
    requestId: s(r.request_id),
    from: person((await userById.get(r.sender_id as string)) as Row),
    mine: r.sender_id === viewerId,
    text: s(r.text),
    read: Boolean(r.read_at),
    createdAt: s(r.created_at),
  }
}

export function notification(r: Row) {
  return {
    id: s(r.id),
    kind: s(r.kind),
    data: JSON.parse(String(r.data ?? '{}')) as Record<string, string | number>,
    href: s(r.href),
    read: Boolean(r.read_at),
    createdAt: s(r.created_at),
  }
}

const memberCount = db.prepare('SELECT COUNT(*) AS c FROM circle_members WHERE circle_id = ?')
const someMembers = db.prepare(`SELECT u.* FROM circle_members m JOIN users u ON u.id = m.user_id WHERE m.circle_id = ? ORDER BY m.joined_at LIMIT 4`)
const isMember = db.prepare('SELECT 1 FROM circle_members WHERE circle_id = ? AND user_id = ?')
// The challenge counts what members added in the last 7 days.
const weekProgress = db.prepare(`SELECT COALESCE(SUM(amount), 0) AS done FROM circle_progress WHERE circle_id = ? AND created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')`)

export async function circle(r: Row, viewerId?: string) {
  const goal = n(r.challenge_goal)
  return {
    id: s(r.id),
    name: s(r.name),
    focus: s(r.focus),
    blurb: s(r.blurb),
    meetup: s(r.meetup),
    members: Number(((await memberCount.get(r.id as string)) as Row).c),
    faces: ((await someMembers.all(r.id as string)) as Row[]).map(person),
    joined: viewerId ? Boolean(await isMember.get(r.id as string, viewerId)) : false,
    challenge:
      r.challenge_title && goal
        ? { title: s(r.challenge_title), goal, unit: s(r.challenge_unit) ?? '', done: Number(((await weekProgress.get(r.id as string)) as Row).done) }
        : null,
  }
}

export function practice(r: Row) {
  return {
    slug: s(r.slug),
    title: s(r.title),
    category: s(r.category),
    minutes: n(r.minutes),
    seeds: n(r.seeds),
    icon: s(r.icon),
    why: s(r.why),
    how: JSON.parse(String(r.how ?? '[]')) as string[],
  }
}

export async function newsItem(r: Row) {
  const who = r.person_id ? ((await userById.get(r.person_id as string)) as Row | undefined) : undefined
  return {
    id: s(r.id),
    topic: s(r.topic),
    title: s(r.title),
    summary: s(r.summary),
    source: s(r.source),
    scene: s(r.scene),
    person: who ? person(who) : null,
    createdAt: s(r.created_at),
  }
}

export function article(r: Row) {
  return { slug: s(r.slug), kind: s(r.kind), title: s(r.title), summary: s(r.summary), minutes: n(r.minutes), scene: s(r.scene), createdAt: s(r.created_at) }
}
