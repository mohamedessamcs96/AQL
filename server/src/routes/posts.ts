import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { newPosts } from '../limits.ts'
import multer from 'multer'
import { z } from 'zod'
import { config } from '../config.ts'
import { me, optionalAuth, requireAuth } from '../auth.ts'
import { db, postKinds, transaction, type Row } from '../db.ts'
import { forbidden, HttpError, notFound } from '../http.ts'
import { notify } from '../notify.ts'
import { looksLikeImage, photoTypes, removePhoto, savePhoto } from '../photos.ts'
import { post } from '../views.ts'

export const postsRouter = Router()

// Photos of things people made. Kept in memory until checked, then saved (see photos.ts).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxPhotoBytes, files: 1 },
  fileFilter: (_req, file, cb) =>
    photoTypes[file.mimetype] ? cb(null, true) : cb(new HttpError(415, 'Photos must be JPEG, PNG, WebP or GIF')),
})

const listQuery = z.object({
  // Comma-separated, e.g. ?kinds=Walk,Question. Empty means every kind.
  kinds: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(',').map((k) => k.trim()).filter(Boolean) : []))
    .pipe(z.array(z.enum(postKinds))),
  before: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

postsRouter.get('/', optionalAuth, async (req, res) => {
  const { kinds, before, limit } = listQuery.parse(req.query)
  const where: string[] = []
  const params: Record<string, string | number> = { limit }
  if (kinds.length) {
    where.push(`kind IN (${kinds.map((_, i) => `:k${i}`).join(', ')})`)
    kinds.forEach((k, i) => (params[`k${i}`] = k))
  }
  if (before) {
    where.push('created_at < :before')
    params.before = before
  }
  const sql = `SELECT * FROM posts ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT :limit`
  const rows = await db.prepare(sql).all(params) as Row[]
  const counts = Object.fromEntries(
    (await db.prepare('SELECT kind, COUNT(*) AS c FROM posts GROUP BY kind').all() as Row[]).map((r) => [r.kind, Number(r.c)]),
  )
  res.json({
    posts: await Promise.all(rows.map((r) => post(r, req.user?.id))),
    counts: Object.fromEntries(postKinds.map((k) => [k, counts[k] ?? 0])),
    // Pass this back as ?before= to load the next page.
    next: rows.length === limit ? rows[rows.length - 1].created_at : null,
  })
})

const postBody = z.object({
  kind: z.enum(postKinds),
  text: z.string().trim().min(1, 'Write something first').max(2000),
  // A circle's id, to share the post in that circle too.
  circle: z.string().trim().max(80).optional(),
})

postsRouter.post('/', requireAuth, newPosts, upload.single('photo'), async (req, res) => {
  const parsed = postBody.safeParse(req.body)
  if (!parsed.success) throw parsed.error
  if (req.file && !looksLikeImage(req.file.buffer)) throw new HttpError(415, 'That file is not a real photo')
  const circleId = parsed.data.circle || null
  if (circleId && !(await db.prepare('SELECT 1 FROM circles WHERE id = ?').get(circleId))) throw notFound('No circle with that id')
  const id = randomUUID()
  const photoUrl = req.file ? await savePhoto(req.file.buffer, req.file.mimetype) : null
  await db.prepare(
    'INSERT INTO posts (id, author_id, kind, text, photo_url, circle_id) VALUES (:id, :author, :kind, :text, :photo, :circle)',
  ).run({ id, author: me(req).id, kind: parsed.data.kind, text: parsed.data.text, photo: photoUrl, circle: circleId })
  res.status(201).json({ post: await post(await db.prepare('SELECT * FROM posts WHERE id = ?').get(id) as Row, me(req).id) })
})

postsRouter.delete('/:id', requireAuth, async (req, res) => {
  const row = await db.prepare('SELECT * FROM posts WHERE id = ?').get(String(req.params.id)) as Row | undefined
  if (!row) throw notFound('No post with that id')
  if (row.author_id !== me(req).id) throw forbidden('You can only delete your own posts')
  await transaction(async () => {
    await db.prepare('DELETE FROM post_leaves WHERE post_id = ?').run(row.id as string)
    await db.prepare('DELETE FROM posts WHERE id = ?').run(row.id as string)
  })
  if (typeof row.photo_url === 'string') await removePhoto(row.photo_url)
  res.status(204).end()
})

// A "leaf" is a like. Calling this again takes it back.
postsRouter.post('/:id/leaf', requireAuth, async (req, res) => {
  const row = await db.prepare('SELECT * FROM posts WHERE id = ?').get(String(req.params.id)) as Row | undefined
  if (!row) throw notFound('No post with that id')
  const user = me(req).id
  await transaction(async () => {
    const had = await db.prepare('DELETE FROM post_leaves WHERE post_id = ? AND user_id = ?').run(row.id as string, user)
    if (Number(had.changes) === 0) {
      await db.prepare('INSERT INTO post_leaves (post_id, user_id) VALUES (?, ?)').run(row.id as string, user)
      if (row.author_id !== user) {
        const name = String((await db.prepare('SELECT name FROM users WHERE id = ?').get(user) as Row).name).split(' ')[0]
        await notify(row.author_id as string, 'leaf', { name, text: String(row.text).slice(0, 60) }, `/news#post-${row.id}`)
      }
    }
  })
  res.json({ post: await post(row, user) })
})
