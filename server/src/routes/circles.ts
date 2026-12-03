import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { me, optionalAuth, requireAuth } from '../auth.ts'
import { db, type Row } from '../db.ts'
import { forbidden, notFound } from '../http.ts'
import { circle, post } from '../views.ts'

export const circlesRouter = Router()

async function load(id: string) {
  const row = await db.prepare('SELECT * FROM circles WHERE id = ?').get(id) as Row | undefined
  if (!row) throw notFound('No circle with that id')
  return row
}

circlesRouter.get('/', optionalAuth, async (req, res) => {
  const rows = await db.prepare('SELECT * FROM circles ORDER BY created_at').all() as Row[]
  res.json({ circles: (await Promise.all(rows.map((r) => circle(r, req.user?.id)))).sort((a, b) => b.members - a.members) })
})

circlesRouter.get('/:id', optionalAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  const posts = await db.prepare('SELECT * FROM posts WHERE circle_id = ? ORDER BY created_at DESC LIMIT 30').all(row.id as string) as Row[]
  res.json({ circle: await circle(row, req.user?.id), posts: await Promise.all(posts.map((p) => post(p, req.user?.id))) })
})

circlesRouter.post('/:id/join', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  await db.prepare('INSERT OR IGNORE INTO circle_members (circle_id, user_id) VALUES (?, ?)').run(row.id as string, me(req).id)
  res.json({ circle: await circle(row, me(req).id) })
})

circlesRouter.post('/:id/leave', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  await db.prepare('DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?').run(row.id as string, me(req).id)
  res.json({ circle: await circle(row, me(req).id) })
})

const progressBody = z.object({ amount: z.number().int().min(1).max(1000) })

// Members add what they did towards this week's challenge (pages, km, letters...).
circlesRouter.post('/:id/progress', requireAuth, async (req, res) => {
  const row = await load(String(req.params.id))
  if (!row.challenge_title) throw notFound('This circle has no challenge right now')
  if (!await db.prepare('SELECT 1 FROM circle_members WHERE circle_id = ? AND user_id = ?').get(row.id as string, me(req).id)) {
    throw forbidden('Join the circle first')
  }
  const { amount } = progressBody.parse(req.body)
  await db.prepare('INSERT INTO circle_progress (id, circle_id, user_id, amount) VALUES (?, ?, ?, ?)').run(randomUUID(), row.id as string, me(req).id, amount)
  res.status(201).json({ circle: await circle(row, me(req).id) })
})
