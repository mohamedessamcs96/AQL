import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { config } from './config.ts'
import { errorHandler, unknownRoute } from './http.ts'
import { db, ready } from './db.ts'
import { changes, everyCall } from './limits.ts'
import { authRouter } from './routes/auth.ts'
import { peopleRouter } from './routes/people.ts'
import { postsRouter } from './routes/posts.ts'
import { circlesRouter } from './routes/circles.ts'
import { articlesRouter, newsRouter } from './routes/content.ts'
import { meRouter } from './routes/me.ts'
import { practicesRouter } from './routes/practices.ts'
import { proposalsRouter, requestsRouter } from './routes/requests.ts'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: config.corsOrigins, credentials: true }))
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  // The first request on a new server waits until the tables exist.
  app.use(async (_req, _res, next) => {
    await ready
    next()
  })

  app.get('/api/health', async (_req, res) => {
    await db.prepare('SELECT 1').get()
    res.json({ ok: true, service: 'human-intelligence-api', time: new Date().toISOString() })
  })

  app.use('/api', everyCall, changes)

  app.use('/api/auth', authRouter)
  app.use('/api/people', peopleRouter)
  app.use('/api/requests', requestsRouter)
  app.use('/api/proposals', proposalsRouter)
  app.use('/api/posts', postsRouter)
  app.use('/api/me', meRouter)
  app.use('/api/practices', practicesRouter)
  app.use('/api/circles', circlesRouter)
  app.use('/api/news', newsRouter)
  app.use('/api/articles', articlesRouter)

  // Photos saved on this machine (local development). On Vercel they live in Vercel Blob.
  app.use(
    '/uploads',
    helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }),
    express.static(config.uploadsDir, { maxAge: '30d', immutable: true, index: false }),
  )

  // The API guide and Postman files (built by "npm run docs").
  const docDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../doc')
  app.use('/doc', express.static(docDir, { index: 'index.html' }))

  app.use(unknownRoute)
  app.use(errorHandler)
  return app
}
