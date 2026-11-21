import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { me, optionalAuth, requireAuth } from '../auth.ts'
import { db, type Row } from '../db.ts'
import { forbidden, notFound } from '../http.ts'
import { circle, post } from '../views.ts'

export const circlesRouter = Router()

function load(id: string) {
  const row = db.prepare('SELECT * FROM circles WHERE id = ?').get(id) as Row | undefined
  if (!row) throw notFound('No circle with that id')
  return row
}

circlesRouter.get('/', optionalAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM circles ORDER BY created_at').all() as Row[]
  res.json({ circles: rows.map((r) => circle(r, req.user?.id)).sort((a, b) => b.members - a.members) })
})

circlesRouter.get('/:id', optionalAuth, (req, res) => {
  const row = load(String(req.params.id))
  const posts = db.prepare('SELECT * FROM posts WHERE circle_id = ? ORDER BY created_at DESC LIMIT 30').all(row.id as string) as Row[]
  res.json({ circle: circle(row, req.user?.id), posts: posts.map((p) => post(p, req.user?.id)) })
})

circlesRouter.post('/:id/join', requireAuth, (req, res) => {
  const row = load(String(req.params.id))
  db.prepare('INSERT OR IGNORE INTO circle_members (circle_id, user_id) VALUES (?, ?)').run(row.id as string, me(req).id)
  res.json({ circle: circle(row, me(req).id) })
})

circlesRouter.post('/:id/leave', requireAuth, (req, res) => {
  const row = load(String(req.params.id))
  db.prepare('DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?').run(row.id as string, me(req).id)
  res.json({ circle: circle(row, me(req).id) })
})

const progressBody = z.object({ amount: z.number().int().min(1).max(1000) })

// Members add what they did towards this week's challenge (pages, km, letters...).
circlesRouter.post('/:id/progress', requireAuth, (req, res) => {
  const row = load(String(req.params.id))
  if (!row.challenge_title) throw notFound('This circle has no challenge right now')
  if (!db.prepare('SELECT 1 FROM circle_members WHERE circle_id = ? AND user_id = ?').get(row.id as string, me(req).id)) {
    throw forbidden('Join the circle first')
  }
  const { amount } = progressBody.parse(req.body)
  db.prepare('INSERT INTO circle_progress (id, circle_id, user_id, amount) VALUES (?, ?, ?, ?)').run(randomUUID(), row.id as string, me(req).id, amount)
  res.status(201).json({ circle: circle(row, me(req).id) })
})
