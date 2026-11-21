import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const isProduction = process.env.NODE_ENV === 'production'

const jwtSecret = process.env.JWT_SECRET
if (isProduction && (!jwtSecret || jwtSecret === 'change-me')) {
  throw new Error('Set a long random JWT_SECRET before running in production.')
}

const dbPath = process.env.DB_PATH ?? 'data/borrowbrains.sqlite'

export const config = {
  isProduction,
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: jwtSecret ?? 'dev-only-secret-do-not-use-in-production',
  tokenDays: 14,
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',').map((s) => s.trim()),
  dbPath: dbPath === ':memory:' ? dbPath : path.resolve(root, dbPath),
  uploadsDir: path.resolve(root, process.env.UPLOADS_DIR ?? 'uploads'),
  maxPhotoBytes: 5 * 1024 * 1024,
}
