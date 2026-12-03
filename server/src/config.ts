import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const isProduction = process.env.NODE_ENV === 'production'

const jwtSecret = process.env.JWT_SECRET
if (isProduction && (!jwtSecret || jwtSecret === 'change-me')) {
  throw new Error('Set a long random JWT_SECRET before running in production.')
}

// DATABASE_URL: a Turso address (libsql://...) in production, or a local file.
// DB_PATH still works for a local file path, and ':memory:' is used by the tests.
const dbPath = process.env.DB_PATH ?? 'data/borrowbrains.sqlite'
// Vercel's Turso integration names them TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.
const dbUrl = process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || (dbPath === ':memory:' ? ':memory:' : `file:${path.resolve(root, dbPath)}`)

export const config = {
  isProduction,
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: jwtSecret ?? 'dev-only-secret-do-not-use-in-production',
  tokenDays: 14,
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',').map((s) => s.trim()),
  dbUrl,
  dbToken: process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined,
  // Photos go to Vercel Blob when this is set; otherwise to the uploads folder.
  blobToken: process.env.BLOB_READ_WRITE_TOKEN || undefined,
  uploadsDir: path.resolve(root, process.env.UPLOADS_DIR ?? 'uploads'),
  // Vercel refuses request bodies over 4.5 MB, so photos stop at 4 MB.
  maxPhotoBytes: 4 * 1024 * 1024,
  // Shared with the website, which sends the visitor's IP address with it (see clientIp in limits.ts).
  proxySecret: process.env.PROXY_SECRET || undefined,
}
