import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { me, optionalAuth, requireAuth } from '../auth.ts'
import { db, type Row } from '../db.ts'
import { conflict, notFound } from '../http.ts'
import { practice } from '../views.ts'
import { rootsFor } from './me.ts'

export const practicesRouter = Router()

const all = db.prepare('SELECT * FROM practices ORDER BY sort, slug')
const one = db.prepare('SELECT * FROM practices WHERE slug = ?')
const doneBy = db.prepare('SELECT COUNT(DISTINCT user_id) AS c FROM practice_logs WHERE slug = ? AND day >= ?')

practicesRouter.get('/', async (_req, res) => {
  res.json({ practices: (await all.all() as Row[]).map(practice) })
})

practicesRouter.get('/:slug', optionalAuth, async (req, res) => {
  const row = await one.get(String(req.params.slug)) as Row | undefined
  if (!row) throw notFound('No practice with that name')
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)
  res.json({
    practice: practice(row),
    // How many different people did it in the last 7 days.
    peopleThisWeek: Number((await doneBy.get(row.slug as string, weekAgo) as Row).c),
    doneToday: req.user ? (await rootsFor(req.user.id)).today.includes(String(row.slug)) : false,
  })
})

const logBody = z.object({
  note: z.string().trim().max(1000).default(''),
  // The person's own date, so "today" matches their time zone.
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

// Logging a practice plants its seeds. Once per practice per day.
practicesRouter.post('/:slug/log', requireAuth, async (req, res) => {
  const row = await one.get(String(req.params.slug)) as Row | undefined
  if (!row) throw notFound('No practice with that name')
  const body = logBody.parse(req.body ?? {})
  const day = body.day ?? new Date().toISOString().slice(0, 10)
  const user = me(req).id
  if (await db.prepare('SELECT 1 FROM practice_logs WHERE user_id = ? AND slug = ? AND day = ?').get(user, row.slug as string, day)) {
    throw conflict('You already logged this today. See you tomorrow.')
  }
  await db.prepare('INSERT INTO practice_logs (id, user_id, slug, day, seeds, note) VALUES (?, ?, ?, ?, ?, ?)').run(randomUUID(), user, row.slug as string, day, Number(row.seeds), body.note)
  res.status(201).json({ seeds: Number(row.seeds), roots: await rootsFor(user, day) })
})
