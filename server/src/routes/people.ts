import { Router } from 'express'
import { z } from 'zod'
import { db, type Row } from '../db.ts'
import { notFound } from '../http.ts'
import { profile, request, review } from '../views.ts'

export const peopleRouter = Router()

const query = z.object({
  q: z.string().trim().max(80).optional(),
  skill: z.string().trim().max(40).optional(),
})

// People who take on work ("brains").
peopleRouter.get('/', (req, res) => {
  const { q, skill } = query.parse(req.query)
  const where = [`role IN ('brain', 'both')`]
  const params: Record<string, string> = {}
  if (q) {
    where.push('(name LIKE :q OR headline LIKE :q OR bio LIKE :q)')
    params.q = `%${q}%`
  }
  if (skill) {
    where.push('skills LIKE :skill')
    params.skill = `%"${skill}"%`
  }
  const rows = db.prepare(`SELECT * FROM users WHERE ${where.join(' AND ')} ORDER BY created_at`).all(params) as Row[]
  res.json({ people: rows.map(profile) })
})

peopleRouter.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(String(req.params.id)) as Row | undefined
  if (!row) throw notFound('No one with that id')
  const reviews = db.prepare('SELECT * FROM reviews WHERE about_id = ? ORDER BY created_at DESC LIMIT 20').all(String(req.params.id)) as Row[]
  // Finished jobs, newest first, with the asker's stars when there is a review.
  const work = db
    .prepare(`SELECT r.*, v.stars AS review_stars FROM requests r LEFT JOIN reviews v ON v.request_id = r.id WHERE r.brain_id = ? AND r.status = 'completed' ORDER BY r.updated_at DESC LIMIT 12`)
    .all(String(req.params.id)) as Row[]
  res.json({
    person: profile(row),
    reviews: reviews.map(review),
    work: work.map((w) => ({ ...request(w), stars: w.review_stars === null ? null : Number(w.review_stars) })),
  })
})
