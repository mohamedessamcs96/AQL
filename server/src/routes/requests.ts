import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { me, optionalAuth, requireAuth } from '../auth.ts'
import { db, formats, requestStatuses, transaction, type Row } from '../db.ts'
import { conflict, forbidden, HttpError, notFound } from '../http.ts'
import { notify } from '../notify.ts'
import { each, message, proposal, request, review } from '../views.ts'

// The life of a request:
//   open ──accept an offer──▶ in_progress ──brain delivers──▶ delivered ──client approves──▶ completed
//   open ──client cancels──▶ cancelled
//   in_progress / delivered ──client opens a dispute──▶ disputed (a person on the team looks at it)

export const requestsRouter = Router()
export const proposalsRouter = Router()

const findRequest = db.prepare('SELECT * FROM requests WHERE id = ?')
const findProposal = db.prepare('SELECT * FROM proposals WHERE id = ?')
const nameOf = db.prepare('SELECT name FROM users WHERE id = ?')
const firstName = async (id: string) => String((await nameOf.get(id) as Row | undefined)?.name ?? 'Someone').split(' ')[0]
const touch = db.prepare(`UPDATE requests SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)

async function load(id: string) {
  const row = await findRequest.get(id) as Row | undefined
  if (!row) throw notFound('No request with that id')
  return row
}

const listQuery = z.object({
  status: z.enum(requestStatuses).optional(),
  type: z.string().trim().max(60).optional(),
  q: z.string().trim().max(80).optional(),
  mine: z.enum(['asked', 'working']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
})

requestsRouter.get('/', optionalAuth, async (req, res) => {
  const { status, type, q, mine, limit } = listQuery.parse(req.query)
  const where: string[] = []
  const params: Record<string, string | number> = { limit }
  if (mine) {
    params.me = me(req).id
    where.push(mine === 'asked' ? 'client_id = :me' : 'brain_id = :me')
  } else {
    // The public market only shows what is open, unless a status is asked for.
    where.push('status = :status')
    params.status = status ?? 'open'
  }
  if (mine && status) {
    where.push('status = :status')
    params.status = status
  }
  if (type) {
    where.push('type = :type')
    params.type = type
  }
  if (q) {
    where.push('(title LIKE :q OR brief LIKE :q)')
    params.q = `%${q}%`
  }
  const rows = await db.prepare(`SELECT * FROM requests WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT :limit`).all(params) as Row[]
  res.json({ requests: await each(rows, request) })
})

// Also tells a logged-in viewer how they relate to the request, and shows their own offer.
requestsRouter.get('/:id', optionalAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  let viewer = null
  if (req.user) {
    const mine = await db.prepare('SELECT * FROM proposals WHERE request_id = ? AND brain_id = ?').get(row.id as string, req.user.id) as Row | undefined
    const role = row.client_id === req.user.id ? 'asker' : row.brain_id === req.user.id ? 'helper' : mine ? 'offered' : null
    viewer = { role, proposal: mine ? await proposal(mine) : null }
  }
  res.json({ request: await request(row), viewer })
})

const requestBody = z.object({
  title: z.string().trim().min(5).max(120),
  type: z.string().trim().min(2).max(60),
  brief: z.string().trim().min(20, 'Tell people a little more (20 characters or more)').max(4000),
  budget: z.number().int().min(5).max(100000),
  format: z.enum(formats),
  due: z.string().trim().min(2).max(60),
})

requestsRouter.post('/', requireAuth, async (req, res) => {
  const body = requestBody.parse(req.body)
  const id = randomUUID()
  await db.prepare(
    `INSERT INTO requests (id, title, type, brief, budget, format, due, client_id)
     VALUES (:id, :title, :type, :brief, :budget, :format, :due, :client)`,
  ).run({ id, ...body, client: me(req).id })
  res.status(201).json({ request: await request(await load(id)) })
})

requestsRouter.patch('/:id', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  if (row.client_id !== me(req).id) throw forbidden('Only the person who posted this can edit it')
  if (row.status !== 'open') throw conflict('Requests can only be edited while they are open')
  const body = requestBody.partial().parse(req.body)
  const fields = Object.entries(body).filter(([, v]) => v !== undefined)
  if (fields.length) {
    await db.prepare(`UPDATE requests SET ${fields.map(([k]) => `${k} = :${k}`).join(', ')} WHERE id = :id`).run({
      ...(Object.fromEntries(fields) as Record<string, string | number>),
      id: row.id as string,
    })
    await touch.run(row.id as string)
  }
  res.json({ request: await request(await load(String(req.params.id))) })
})

requestsRouter.post('/:id/cancel', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  if (row.client_id !== me(req).id) throw forbidden('Only the person who posted this can cancel it')
  if (row.status !== 'open') throw conflict('Only open requests can be cancelled')
  await transaction(async () => {
    await db.prepare(`UPDATE requests SET status = 'cancelled' WHERE id = ?`).run(row.id as string)
    await db.prepare(`UPDATE proposals SET status = 'declined' WHERE request_id = ? AND status = 'pending'`).run(row.id as string)
    await touch.run(row.id as string)
  })
  res.json({ request: await request(await load(String(req.params.id))) })
})

// ── Offers ────────────────────────────────────────────────────────────────

requestsRouter.get('/:id/proposals', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  const user = me(req)
  // The client sees every offer; a brain sees only their own.
  const rows = (
    row.client_id === user.id
      ? await db.prepare('SELECT * FROM proposals WHERE request_id = ? ORDER BY created_at').all(row.id as string)
      : await db.prepare('SELECT * FROM proposals WHERE request_id = ? AND brain_id = ?').all(row.id as string, user.id)
  ) as Row[]
  res.json({ proposals: await each(rows, proposal) })
})

const proposalBody = z.object({
  coverNote: z.string().trim().min(20, 'Say a little about how you would do it (20 characters or more)').max(2000),
  price: z.number().int().min(5).max(100000),
  days: z.number().int().min(1).max(365),
})

requestsRouter.post('/:id/proposals', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  const user = me(req)
  if (row.client_id === user.id) throw forbidden('You can’t send an offer on your own request')
  if (row.status !== 'open') throw conflict('This request is no longer taking offers')
  const body = proposalBody.parse(req.body)
  if (await db.prepare('SELECT 1 FROM proposals WHERE request_id = ? AND brain_id = ?').get(row.id as string, user.id)) {
    throw conflict('You already sent an offer on this request')
  }
  const id = randomUUID()
  await db.prepare(
    `INSERT INTO proposals (id, request_id, brain_id, cover_note, price, days) VALUES (:id, :request, :brain, :note, :price, :days)`,
  ).run({ id, request: row.id as string, brain: user.id, note: body.coverNote, price: body.price, days: body.days })
  await notify(row.client_id as string, 'offer', { name: await firstName(user.id), title: String(row.title), price: body.price }, `/requests/${row.id}`)
  res.status(201).json({ proposal: await proposal(await findProposal.get(id) as Row) })
})

proposalsRouter.post('/:id/accept', requireAuth, async (req, res) => {
  const p = await findProposal.get(String(req.params.id)) as Row | undefined
  if (!p) throw notFound('No offer with that id')
  const row = await load(p.request_id as string)
  if (row.client_id !== me(req).id) throw forbidden('Only the person who posted the request can accept offers')
  if (row.status !== 'open' || p.status !== 'pending') throw conflict('This offer can no longer be accepted')
  await transaction(async () => {
    const others = await db.prepare(`SELECT brain_id FROM proposals WHERE request_id = ? AND id != ? AND status = 'pending'`).all(row.id as string, p.id as string) as Row[]
    await db.prepare(`UPDATE proposals SET status = 'accepted' WHERE id = ?`).run(p.id as string)
    await db.prepare(`UPDATE proposals SET status = 'declined' WHERE request_id = ? AND id != ? AND status = 'pending'`).run(row.id as string, p.id as string)
    await notify(p.brain_id as string, 'accepted', { name: await firstName(me(req).id), title: String(row.title), price: Number(p.price) }, `/account/work/${row.id}`)
    for (const o of others) await notify(o.brain_id as string, 'declined', { title: String(row.title) }, `/requests/${row.id}`)
    await db.prepare(`UPDATE requests SET status = 'in_progress', brain_id = ?, budget = ?, stage = 0 WHERE id = ?`).run(p.brain_id as string, p.price as number, row.id as string)
    await touch.run(row.id as string)
  })
  res.json({ request: await request(await load(row.id as string)), proposal: await proposal(await findProposal.get(p.id as string) as Row) })
})

proposalsRouter.post('/:id/withdraw', requireAuth, async (req, res) => {
  const p = await findProposal.get(String(req.params.id)) as Row | undefined
  if (!p) throw notFound('No offer with that id')
  if (p.brain_id !== me(req).id) throw forbidden('Only the person who sent this offer can withdraw it')
  if (p.status !== 'pending') throw conflict('Only waiting offers can be withdrawn')
  await db.prepare(`UPDATE proposals SET status = 'withdrawn' WHERE id = ?`).run(p.id as string)
  res.json({ proposal: await proposal(await findProposal.get(p.id as string) as Row) })
})

// ── Doing the work ──────────────────────────────────────────────────────

const stageBody = z.object({ stage: z.number().int().min(0).max(3) })

// Matched → Thinking → Polishing → Delivered (stages 0-3), shown to the client.
requestsRouter.post('/:id/stage', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  if (row.brain_id !== me(req).id) throw forbidden('Only the person doing this work can update it')
  if (row.status !== 'in_progress') throw conflict('This work is not in progress')
  const { stage } = stageBody.parse(req.body)
  await db.prepare('UPDATE requests SET stage = ? WHERE id = ?').run(stage, row.id as string)
  await touch.run(row.id as string)
  if (stage !== Number(row.stage)) await notify(row.client_id as string, 'stage', { name: await firstName(me(req).id), title: String(row.title), stage }, `/account/work/${row.id}`)
  res.json({ request: await request(await load(row.id as string)) })
})

const deliverBody = z.object({ delivery: z.string().trim().min(10).max(20000) })

requestsRouter.post('/:id/deliver', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  if (row.brain_id !== me(req).id) throw forbidden('Only the person doing this work can deliver it')
  if (row.status !== 'in_progress') throw conflict('This work is not in progress')
  const { delivery } = deliverBody.parse(req.body)
  await db.prepare(`UPDATE requests SET status = 'delivered', stage = 3, delivery = ? WHERE id = ?`).run(delivery, row.id as string)
  await touch.run(row.id as string)
  await notify(row.client_id as string, 'delivered', { name: await firstName(me(req).id), title: String(row.title) }, `/account/work/${row.id}`)
  res.json({ request: await request(await load(row.id as string)) })
})

// The client can read the delivery; so can the brain who wrote it.
requestsRouter.get('/:id/delivery', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  const user = me(req)
  if (row.client_id !== user.id && row.brain_id !== user.id) throw forbidden('Only the two people on this job can read it')
  res.json({ delivery: row.delivery ?? null })
})

const completeBody = z.object({
  stars: z.number().int().min(1).max(5),
  text: z.string().trim().max(2000).default(''),
  feltHuman: z.boolean(),
})

// The client approves the work: payment is released and a review is saved.
requestsRouter.post('/:id/complete', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  if (row.client_id !== me(req).id) throw forbidden('Only the person who posted this can approve it')
  if (row.status !== 'delivered') throw conflict('There is nothing delivered to approve yet')
  const body = completeBody.parse(req.body)
  const reviewId = randomUUID()
  await transaction(async () => {
    await db.prepare(`UPDATE requests SET status = 'completed' WHERE id = ?`).run(row.id as string)
    await db.prepare(
      `INSERT INTO reviews (id, request_id, author_id, about_id, stars, text, felt_human) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(reviewId, row.id as string, me(req).id, row.brain_id as string, body.stars, body.text, body.feltHuman ? 1 : 0)
    await touch.run(row.id as string)
    await notify(row.brain_id as string, 'approved', { name: await firstName(me(req).id), title: String(row.title), amount: Math.round(Number(row.budget) * 0.9), stars: body.stars }, `/account/work/${row.id}`)
  })
  res.json({
    request: await request(await load(row.id as string)),
    review: await review(await db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId) as Row),
  })
})

// ── Something went wrong ────────────────────────────────────────────────

const disputeBody = z.object({
  reason: z.enum(['not-human', 'not-what-i-asked', 'late', 'other']),
  text: z.string().trim().min(20, 'Tell us a little more (20 characters or more)').max(4000),
})

// The asker can open a dispute while the work is underway or delivered.
// The payment stays held until a person on the team has looked at it.
requestsRouter.post('/:id/dispute', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  if (row.client_id !== me(req).id) throw forbidden('Only the person who posted this can open a dispute')
  if (row.status !== 'in_progress' && row.status !== 'delivered') throw conflict('A dispute can only be opened while the work is underway or delivered')
  const body = disputeBody.parse(req.body)
  await db.prepare(`UPDATE requests SET status = 'disputed', dispute_reason = ?, dispute_text = ? WHERE id = ?`).run(body.reason, body.text, row.id as string)
  await touch.run(row.id as string)
  await notify(row.brain_id as string, 'disputed', { name: await firstName(me(req).id), title: String(row.title) }, `/account/work/${row.id}`)
  res.json({ request: await request(await load(row.id as string)) })
})

// ── Messages ────────────────────────────────────────────────────────────
// The asker can talk with anyone who sent an offer, and with the helper once
// the work has started. A helper always talks with the asker.

const helpersOn = db.prepare(`SELECT brain_id FROM proposals WHERE request_id = ? AND status != 'withdrawn'`)

/** Works out who the other person in this conversation is, or refuses. */
async function counterpart(row: Row, userId: string, withId?: string): Promise<string> {
  const helpers = new Set((await helpersOn.all(row.id as string) as Row[]).map((r) => String(r.brain_id)))
  if (row.brain_id) helpers.add(String(row.brain_id))
  if (row.client_id === userId) {
    const other = withId ?? (row.brain_id ? String(row.brain_id) : undefined)
    if (!other) throw new HttpError(400, 'Say who the message is for (with)')
    if (!helpers.has(other)) throw forbidden('You can only message people who sent an offer on this request')
    return other
  }
  if (helpers.has(userId)) return String(row.client_id)
  throw forbidden('Only the asker and people who sent an offer can message about this request')
}

const threadQuery = z.object({ with: z.string().max(80).optional() })

requestsRouter.get('/:id/messages', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  const user = me(req)
  const other = await counterpart(row, user.id, threadQuery.parse(req.query).with)
  const rows = await db
    .prepare(
      `SELECT * FROM messages WHERE request_id = :r AND ((sender_id = :a AND recipient_id = :b) OR (sender_id = :b AND recipient_id = :a)) ORDER BY created_at`,
    )
    .all({ r: row.id as string, a: user.id, b: other }) as Row[]
  // Reading the thread marks what was sent to you as read.
  await db.prepare(`UPDATE messages SET read_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE request_id = ? AND recipient_id = ? AND sender_id = ? AND read_at IS NULL`).run(row.id as string, user.id, other)
  const who = await db.prepare('SELECT * FROM users WHERE id = ?').get(other) as Row
  res.json({ with: { id: who.id, name: who.name, headline: who.headline, avatarUrl: who.avatar_url }, messages: await Promise.all(rows.map((m) => message(m, user.id))) })
})

const messageBody = z.object({
  text: z.string().trim().min(1, 'Write something first').max(4000),
  with: z.string().max(80).optional(),
})

requestsRouter.post('/:id/messages', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  const user = me(req)
  const body = messageBody.parse(req.body)
  const other = await counterpart(row, user.id, body.with)
  const id = randomUUID()
  await db.prepare('INSERT INTO messages (id, request_id, sender_id, recipient_id, text) VALUES (?, ?, ?, ?, ?)').run(id, row.id as string, user.id, other, body.text)
  // One reminder per conversation until it is read, not one per message.
  const waiting = db.prepare(`SELECT 1 FROM notifications WHERE user_id = ? AND kind = 'message' AND read_at IS NULL AND href = ?`)
  const href = other === row.client_id ? `/account/messages/${row.id}?with=${user.id}` : `/account/messages/${row.id}`
  if (!await waiting.get(other, href)) await notify(other, 'message', { name: await firstName(user.id), title: String(row.title) }, href)
  res.status(201).json({ message: await message(await db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as Row, user.id) })
})
