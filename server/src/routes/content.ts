// Editorial content: platform news and field-note articles.
import { Router } from 'express'
import { z } from 'zod'
import { db, type Row } from '../db.ts'
import { article, newsItem } from '../views.ts'

export const newsRouter = Router()
export const articlesRouter = Router()

const newsQuery = z.object({
  topic: z.enum(['Platform', 'Community', 'Field notes', 'Practices']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
})

newsRouter.get('/', (req, res) => {
  const { topic, limit } = newsQuery.parse(req.query)
  const rows = (
    topic
      ? db.prepare('SELECT * FROM news WHERE topic = ? ORDER BY created_at DESC LIMIT ?').all(topic, limit)
      : db.prepare('SELECT * FROM news ORDER BY created_at DESC LIMIT ?').all(limit)
  ) as Row[]
  res.json({ news: rows.map(newsItem) })
})

articlesRouter.get('/', (_req, res) => {
  res.json({ articles: (db.prepare('SELECT * FROM articles ORDER BY created_at DESC').all() as Row[]).map(article) })
})
