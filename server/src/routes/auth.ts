import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { checkPassword, endSession, hashPassword, me, requireAuth, startSession, type User } from '../auth.ts'
import { db, type Row } from '../db.ts'
import { passwordTries } from '../limits.ts'
import { conflict, HttpError } from '../http.ts'
import { account } from '../views.ts'

export const authRouter = Router()

const signupBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(200),
  password: z.string().min(8, 'Use at least 8 characters').max(200),
  role: z.enum(['client', 'brain', 'both']).default('client'),
})

const loginBody = z.object({ email: z.email(), password: z.string().min(1) })

const byEmail = db.prepare('SELECT * FROM users WHERE email = ?')
const byId = db.prepare('SELECT * FROM users WHERE id = ?')
const insertUser = db.prepare(
  'INSERT INTO users (id, email, password_hash, name, role) VALUES (:id, :email, :hash, :name, :role)',
)

authRouter.post('/signup', passwordTries, async (req, res) => {
  const body = signupBody.parse(req.body)
  if (await byEmail.get(body.email)) throw conflict('An account with this email already exists')
  const id = randomUUID()
  await insertUser.run({ id, email: body.email, hash: await hashPassword(body.password), name: body.name, role: body.role })
  const user: User = { id, email: body.email, name: body.name, role: body.role }
  const token = startSession(res, user)
  // Websites use the cookie; mobile apps keep the token and send it as a Bearer header.
  res.status(201).json({ user: await account(await byId.get(id) as Row), token })
})

authRouter.post('/login', passwordTries, async (req, res) => {
  const body = loginBody.parse(req.body)
  const row = await byEmail.get(body.email) as Row | undefined
  // Same message either way, so the form doesn't reveal which emails exist.
  if (!row || !(await checkPassword(body.password, String(row.password_hash)))) {
    throw new HttpError(401, 'Email or password is wrong')
  }
  const token = startSession(res, { id: String(row.id), email: String(row.email), name: String(row.name), role: row.role as User['role'] })
  res.json({ user: await account(row), token })
})

authRouter.post('/logout', async (req, res) => {
  await endSession(req, res)
  res.status(204).end()
})

authRouter.get('/me', requireAuth, async (req, res) => {
  res.json({ user: await account(await byId.get(me(req).id) as Row) })
})

const profileBody = z
  .object({
    name: z.string().trim().min(2).max(80),
    headline: z.string().trim().max(120),
    location: z.string().trim().max(80),
    bio: z.string().trim().max(1000),
    skills: z.array(z.string().trim().min(1).max(40)).max(12),
    rate: z.number().int().min(1).max(10000).nullable(),
    role: z.enum(['client', 'brain', 'both']),
    interests: z.array(z.string().trim().min(1).max(40)).max(20),
    habit: z.string().trim().max(60).nullable(),
    prefs: z.object({ offers: z.boolean(), messages: z.boolean(), practice: z.boolean() }).partial(),
  })
  .partial()

authRouter.patch('/me', requireAuth, async (req, res) => {
  const body = profileBody.parse(req.body)
  const fields = Object.entries(body).filter(([, v]) => v !== undefined)
  if (fields.length) {
    const sets = fields.map(([k]) => `${k} = :${k}`).join(', ')
    const stored = JSON.parse(String(((await byId.get(me(req).id)) as Row).prefs ?? '{}'))
    const values = Object.fromEntries(fields.map(([k, v]) => [k, k === 'skills' || k === 'interests' ? JSON.stringify(v) : k === 'prefs' ? JSON.stringify({ ...stored, ...(v as object) }) : (v as string | number | null)]))
    await db.prepare(`UPDATE users SET ${sets} WHERE id = :id`).run({ ...values, id: me(req).id })
  }
  res.json({ user: await account(await byId.get(me(req).id) as Row) })
})
