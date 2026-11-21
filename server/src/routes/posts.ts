import { randomUUID } from 'node:crypto'
import { open, unlink } from 'node:fs/promises'
import path from 'node:path'
import { Router } from 'express'
import { newPosts } from '../limits.ts'
import multer from 'multer'
import { z } from 'zod'
import { config } from '../config.ts'
import { me, optionalAuth, requireAuth } from '../auth.ts'
import { db, postKinds, transaction, type Row } from '../db.ts'
import { forbidden, HttpError, notFound } from '../http.ts'
import { notify } from '../notify.ts'
import { post } from '../views.ts'

export const postsRouter = Router()

const extFor: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }

// Photos of things people made. Saved with a random name, never the original one.
const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadsDir,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${extFor[file.mimetype]}`),
  }),
  limits: { fileSize: config.maxPhotoBytes, files: 1 },
  fileFilter: (_req, file, cb) =>
    extFor[file.mimetype] ? cb(null, true) : cb(new HttpError(415, 'Photos must be JPEG, PNG, WebP or GIF')),
})

// The browser's stated file type can be faked, so check the file's first bytes too.
async function looksLikeImage(file: string): Promise<boolean> {
  const handle = await open(file, 'r')
  try {
    const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0)
    const hex = buffer.toString('hex')
    return (
      hex.startsWith('ffd8ff') || // JPEG
      hex.startsWith('89504e470d0a1a0a') || // PNG
      hex.startsWith('47494638') || // GIF
      (hex.startsWith('52494646') && buffer.subarray(8, 12).toString('ascii') === 'WEBP') // WebP
    )
  } finally {
    await handle.close()
  }
}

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

postsRouter.get('/', optionalAuth, (req, res) => {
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
  const rows = db.prepare(sql).all(params) as Row[]
  const counts = Object.fromEntries(
    (db.prepare('SELECT kind, COUNT(*) AS c FROM posts GROUP BY kind').all() as Row[]).map((r) => [r.kind, Number(r.c)]),
  )
  res.json({
    posts: rows.map((r) => post(r, req.user?.id)),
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
  if (!parsed.success) {
    if (req.file) await unlink(req.file.path).catch(() => {})
    throw parsed.error
  }
  if (req.file && !(await looksLikeImage(req.file.path))) {
    await unlink(req.file.path).catch(() => {})
    throw new HttpError(415, 'That file is not a real photo')
  }
  const circleId = parsed.data.circle || null
  if (circleId && !db.prepare('SELECT 1 FROM circles WHERE id = ?').get(circleId)) {
    if (req.file) await unlink(req.file.path).catch(() => {})
    throw notFound('No circle with that id')
  }
  const id = randomUUID()
  const photoUrl = req.file ? `/uploads/${path.basename(req.file.path)}` : null
  db.prepare(
    'INSERT INTO posts (id, author_id, kind, text, photo_url, circle_id) VALUES (:id, :author, :kind, :text, :photo, :circle)',
  ).run({ id, author: me(req).id, kind: parsed.data.kind, text: parsed.data.text, photo: photoUrl, circle: circleId })
  res.status(201).json({ post: post(db.prepare('SELECT * FROM posts WHERE id = ?').get(id) as Row, me(req).id) })
})

postsRouter.delete('/:id', requireAuth, async (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(String(req.params.id)) as Row | undefined
  if (!row) throw notFound('No post with that id')
  if (row.author_id !== me(req).id) throw forbidden('You can only delete your own posts')
  db.prepare('DELETE FROM posts WHERE id = ?').run(row.id as string)
  if (typeof row.photo_url === 'string' && row.photo_url.startsWith('/uploads/')) {
    await unlink(path.join(config.uploadsDir, path.basename(row.photo_url))).catch(() => {})
  }
  res.status(204).end()
})

// A "leaf" is a like. Calling this again takes it back.
postsRouter.post('/:id/leaf', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(String(req.params.id)) as Row | undefined
  if (!row) throw notFound('No post with that id')
  const user = me(req).id
  transaction(() => {
    const had = db.prepare('DELETE FROM post_leaves WHERE post_id = ? AND user_id = ?').run(row.id as string, user)
    if (Number(had.changes) === 0) {
      db.prepare('INSERT INTO post_leaves (post_id, user_id) VALUES (?, ?)').run(row.id as string, user)
      if (row.author_id !== user) {
        const name = String((db.prepare('SELECT name FROM users WHERE id = ?').get(user) as Row).name).split(' ')[0]
        notify(row.author_id as string, 'leaf', { name, text: String(row.text).slice(0, 60) }, `/news#post-${row.id}`)
      }
    }
  })
  res.json({ post: post(row, user) })
})
