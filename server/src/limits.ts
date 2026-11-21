// Rate limits. Logged-in people are counted by account (so a shared office
// network isn't punished for one person), everyone else by IP address.
import type { Request } from 'express'
import { ipKeyGenerator, rateLimit, type Options } from 'express-rate-limit'
import { sessionFrom } from './auth.ts'

const minutes = (n: number) => n * 60 * 1000

function who(req: Request) {
  const session = sessionFrom(req)
  return session ? `user:${session.sub}` : `ip:${ipKeyGenerator(req.ip ?? '')}`
}

function limiter(windowMs: number, limit: number, message: string, extra: Partial<Options> = {}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: who,
    handler: (_req, res, _next, options) => {
      res.status(options.statusCode).json({ error: message })
    },
    ...extra,
  })
}

/** Every API call: stops floods and scrapers. 600 per 15 minutes. */
export const everyCall = limiter(minutes(15), 600, 'Too many requests. Please wait a few minutes and try again.')

/** Anything that changes data (POST, PATCH, DELETE): 100 per 15 minutes. */
export const changes = limiter(minutes(15), 100, 'You are doing that too often. Please wait a few minutes.', {
  skip: (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
})

/** Login and signup: slows down password guessing. 20 tries per 15 minutes per address. */
export const passwordTries = limiter(minutes(15), 20, 'Too many tries. Please wait 15 minutes and try again.', {
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
})

/** New feed posts (they may carry a photo): 20 per hour. Checked before the file is saved. */
export const newPosts = limiter(minutes(60), 20, 'You have shared a lot this hour. Please try again later.')
