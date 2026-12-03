// Things that belong to the logged-in person: conversations, notifications,
// money and their practice streak. Everything here needs a login.
import { Router } from 'express'
import { z } from 'zod'
import { me, requireAuth } from '../auth.ts'
import { db, type Row } from '../db.ts'
import { each, notification, person, request } from '../views.ts'

export const meRouter = Router()
meRouter.use(requireAuth)

/** People keep 90% of every job. We keep 10% (see the Fees page). */
export const HELPER_SHARE = 0.9

// ── Conversations ───────────────────────────────────────────────────────

meRouter.get('/threads', async (req, res) => {
  const id = me(req).id
  // The newest message of each conversation (one request + one other person).
  const rows = await db
    .prepare(
      `WITH mine AS (
         SELECT *, CASE WHEN sender_id = :me THEN recipient_id ELSE sender_id END AS other_id
         FROM messages WHERE sender_id = :me OR recipient_id = :me
       ), ranked AS (
         SELECT *, ROW_NUMBER() OVER (PARTITION BY request_id, other_id ORDER BY created_at DESC) AS n FROM mine
       )
       SELECT r.*, (SELECT COUNT(*) FROM messages m WHERE m.request_id = r.request_id AND m.sender_id = r.other_id AND m.recipient_id = :me AND m.read_at IS NULL) AS unread
       FROM ranked r WHERE n = 1 ORDER BY created_at DESC LIMIT 50`,
    )
    .all({ me: id }) as Row[]
  const user = db.prepare('SELECT * FROM users WHERE id = ?')
  const req_ = db.prepare('SELECT * FROM requests WHERE id = ?')
  res.json({
    threads: await Promise.all(rows.map(async (r) => {
      const rq = await req_.get(r.request_id as string) as Row
      const askerSide = rq.client_id === id
      return {
        requestId: String(r.request_id),
        title: String(rq.title),
        with: person(await user.get(r.other_id as string) as Row),
        last: String(r.text),
        lastIsMine: r.sender_id === id,
        unread: Number(r.unread),
        href: askerSide ? `/account/messages/${r.request_id}?with=${r.other_id}` : `/account/messages/${r.request_id}`,
        at: String(r.created_at),
      }
    })),
  })
})

// ── Notifications ───────────────────────────────────────────────────────

meRouter.get('/notifications', async (req, res) => {
  const id = me(req).id
  const rows = await db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').all(id) as Row[]
  const unread = Number((await db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read_at IS NULL').get(id) as Row).c)
  res.json({ notifications: rows.map(notification), unread })
})

const readBody = z.object({ ids: z.array(z.string().max(80)).max(100).optional() })

// Marks some notifications as read, or all of them when no ids are sent.
meRouter.post('/notifications/read', async (req, res) => {
  const id = me(req).id
  const { ids } = readBody.parse(req.body ?? {})
  const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  if (ids?.length) {
    const one = db.prepare(`UPDATE notifications SET read_at = ${now} WHERE user_id = ? AND id = ? AND read_at IS NULL`)
    for (const n of ids) await one.run(id, n)
  } else {
    await db.prepare(`UPDATE notifications SET read_at = ${now} WHERE user_id = ? AND read_at IS NULL`).run(id)
  }
  res.status(204).end()
})

// ── Money ───────────────────────────────────────────────────────────────
// Worked out from the requests themselves: a price is "held" from the moment
// an offer is accepted, and released to the helper when the asker approves.

meRouter.get('/wallet', async (req, res) => {
  const id = me(req).id
  const rows = await db
    .prepare(
      `SELECT * FROM requests WHERE (client_id = :me OR brain_id = :me)
       AND status IN ('in_progress', 'delivered', 'disputed', 'completed') ORDER BY updated_at DESC`,
    )
    .all({ me: id }) as Row[]
  const monthStart = new Date()
  monthStart.setUTCDate(1)
  monthStart.setUTCHours(0, 0, 0, 0)

  let held = 0
  let earnedThisMonth = 0
  let earnedAllTime = 0
  let comingIn = 0
  const entries = await Promise.all(rows.map(async (r) => {
    const asAsker = r.client_id === id
    const price = Number(r.budget)
    const done = r.status === 'completed'
    if (asAsker && !done) held += price
    if (!asAsker && done) {
      const share = Math.round(price * HELPER_SHARE)
      earnedAllTime += share
      if (String(r.updated_at) >= monthStart.toISOString()) earnedThisMonth += share
    }
    if (!asAsker && !done) comingIn += Math.round(price * HELPER_SHARE)
    return {
      requestId: String(r.id),
      title: String(r.title),
      // paid: you paid a helper. held: waiting for you to approve.
      // earned: a job you did was approved. pending: a job you are doing.
      kind: asAsker ? (done ? 'paid' : 'held') : done ? 'earned' : 'pending',
      amount: asAsker ? -price : Math.round(price * HELPER_SHARE),
      other: person(await db.prepare('SELECT * FROM users WHERE id = ?').get((asAsker ? r.brain_id : r.client_id) as string) as Row),
      at: String(r.updated_at),
    }
  }))
  res.json({ held, earnedThisMonth, earnedAllTime, comingIn, entries })
})

// ── My work, both sides ─────────────────────────────────────────────────

meRouter.get('/work', async (req, res) => {
  const id = me(req).id
  const asked = await db.prepare(`SELECT * FROM requests WHERE client_id = ? ORDER BY updated_at DESC`).all(id) as Row[]
  const doing = await db.prepare(`SELECT * FROM requests WHERE brain_id = ? ORDER BY updated_at DESC`).all(id) as Row[]
  const offers = await db
    .prepare(
      `SELECT r.*, p.id AS proposal_id, p.status AS proposal_status, p.price AS proposal_price
       FROM proposals p JOIN requests r ON r.id = p.request_id
       WHERE p.brain_id = ? AND p.status IN ('pending', 'declined') ORDER BY p.created_at DESC LIMIT 30`,
    )
    .all(id) as Row[]
  res.json({
    asked: await each(asked, request),
    doing: await each(doing, request),
    offers: await Promise.all(offers.map(async (o) => ({ id: String(o.proposal_id), status: String(o.proposal_status), price: Number(o.proposal_price), request: await request(o) }))),
  })
})

// ── Practices: seeds and streak ─────────────────────────────────────────

const rootsQuery = z.object({ today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() })

export async function rootsFor(userId: string, today = new Date().toISOString().slice(0, 10)) {
  const seeds = Number((await db.prepare('SELECT COALESCE(SUM(seeds), 0) AS s FROM practice_logs WHERE user_id = ?').get(userId) as Row).s)
  const days = new Set((await db.prepare('SELECT DISTINCT day FROM practice_logs WHERE user_id = ?').all(userId) as Row[]).map((r) => String(r.day)))
  const shift = (d: string, by: number) => {
    const t = new Date(`${d}T12:00:00Z`)
    t.setUTCDate(t.getUTCDate() + by)
    return t.toISOString().slice(0, 10)
  }
  // A streak still counts if today isn't logged yet, as long as yesterday was.
  let streak = 0
  let day = days.has(today) ? today : shift(today, -1)
  while (days.has(day)) {
    streak++
    day = shift(day, -1)
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = shift(today, i - 6)
    return { day: d, done: days.has(d) }
  })
  const todayDone = (await db.prepare('SELECT slug FROM practice_logs WHERE user_id = ? AND day = ?').all(userId, today) as Row[]).map((r) => String(r.slug))
  return { seeds, streak, week, today: todayDone }
}

meRouter.get('/roots', async (req, res) => {
  res.json(await rootsFor(me(req).id, rootsQuery.parse(req.query).today))
})
