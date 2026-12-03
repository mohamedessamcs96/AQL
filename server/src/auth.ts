import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { Request, RequestHandler, Response } from 'express'
import { config } from './config.ts'
import { db } from './db.ts'
import { HttpError } from './http.ts'

export const COOKIE = 'bb_token'

export type User = {
  id: string
  email: string
  name: string
  role: 'client' | 'brain' | 'both'
}

declare global {
  namespace Express {
    interface Request {
      user?: User
    }
  }
}

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12)
export const checkPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash)

export function startSession(res: Response, user: User) {
  // Each login gets its own id (jti), so logging out can cancel exactly that token.
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: `${config.tokenDays}d`, jwtid: randomUUID() })
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    maxAge: config.tokenDays * 24 * 60 * 60 * 1000,
    path: '/',
  })
  return token
}

const revoke = db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)')
const forgetExpired = db.prepare('DELETE FROM revoked_tokens WHERE expires_at < ?')
const isRevoked = db.prepare('SELECT 1 FROM revoked_tokens WHERE jti = ?')

/** Clears the cookie and cancels the token, so a copy of it stops working right away. */
export async function endSession(req: Request, res: Response) {
  const session = await sessionFrom(req)
  if (session) {
    const now = Math.floor(Date.now() / 1000)
    await revoke.run(session.jti, session.exp)
    await forgetExpired.run(now)
  }
  res.clearCookie(COOKIE, { path: '/' })
}

function tokenFrom(req: Request): string | undefined {
  const header = req.get('authorization')
  if (header?.startsWith('Bearer ')) return header.slice(7)
  return req.cookies?.[COOKIE]
}

const findUser = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?')

type Session = { sub: string; jti: string; exp: number }

/** The signed-in session on this request, if its token is valid and hasn't been logged out. */
export async function sessionFrom(req: Request): Promise<Session | undefined> {
  const token = tokenFrom(req)
  if (!token) return undefined
  try {
    const claims = jwt.verify(token, config.jwtSecret) as Partial<Session>
    if (!claims.sub || !claims.jti || !claims.exp) return undefined
    if (await isRevoked.get(claims.jti)) return undefined
    return claims as Session
  } catch {
    return undefined
  }
}

async function userFrom(req: Request): Promise<User | undefined> {
  const session = await sessionFrom(req)
  return session ? ((await findUser.get(session.sub)) as User | undefined) : undefined
}

/** Adds req.user when a valid session is present; never blocks. */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  req.user = await userFrom(req)
  next()
}

/** Blocks with 401 unless the visitor is logged in. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  req.user = await userFrom(req)
  if (!req.user) return next(new HttpError(401, 'Please log in first'))
  next()
}

export function me(req: Request): User {
  if (!req.user) throw new HttpError(401, 'Please log in first')
  return req.user
}
