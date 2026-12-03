import { AsyncLocalStorage } from 'node:async_hooks'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import type { InArgs, Transaction } from '@libsql/client'
import { config } from './config.ts'

export const postKinds = ['Made by hand', 'Book note', 'Walk', 'Question', 'Milestone'] as const
export const formats = ['Written', 'Handwritten scan', 'Voice note', 'Video call'] as const
export const requestStatuses = ['open', 'in_progress', 'delivered', 'disputed', 'completed', 'cancelled'] as const

// Locally the data lives in a SQLite file. On Vercel it lives in Turso (hosted
// SQLite), because a serverless function has no disk that lasts.
if (config.dbUrl.startsWith('file:')) mkdirSync(path.dirname(config.dbUrl.slice(5)), { recursive: true })

// A remote database only needs the fetch-based client, which has no native parts
// (simpler on serverless). Local files need the full Node client.
const remote = /^(libsql|https?|wss?):/.test(config.dbUrl)
const { createClient } = remote ? await import('@libsql/client/web') : await import('@libsql/client')
const client = createClient({ url: config.dbUrl, authToken: config.dbToken })

// Inside transaction(), queries run on that transaction instead of the client.
const inTransaction = new AsyncLocalStorage<Transaction>()
const runner = () => inTransaction.getStore() ?? client

type Arg = string | number | bigint | null | Uint8Array | boolean
type Args = Arg[] | [Record<string, Arg | undefined>]

function argsOf(args: Args): InArgs {
  if (args.length === 1 && args[0] !== null && typeof args[0] === 'object' && !(args[0] instanceof Uint8Array)) {
    const named: Record<string, Arg> = {}
    for (const [k, v] of Object.entries(args[0] as Record<string, Arg | undefined>)) named[k] = v === undefined ? null : v
    return named
  }
  return (args as Arg[]).map((v) => (v === undefined ? null : v))
}

/** A query you can run again with different values: .get() one row, .all() rows, .run() for changes. */
export type Statement = {
  get(...args: Args): Promise<Row | undefined>
  all(...args: Args): Promise<Row[]>
  run(...args: Args): Promise<{ changes: number }>
}

export const db = {
  prepare(sql: string): Statement {
    const execute = (args: Args) => runner().execute({ sql, args: argsOf(args) })
    return {
      async get(...args) {
        return (await execute(args)).rows[0] as unknown as Row | undefined
      },
      async all(...args) {
        return (await execute(args)).rows as unknown as Row[]
      },
      async run(...args) {
        return { changes: (await execute(args)).rowsAffected }
      },
    }
  },
  /** Runs several statements separated by semicolons. */
  async exec(sql: string) {
    await client.executeMultiple(sql)
  },
  close() {
    client.close()
  },
}

const list = (values: readonly string[]) => values.map((v) => `'${v.replace(/'/g, "''")}'`).join(', ')

export const tables = [
  'notifications', 'messages', 'practice_logs', 'practices', 'circle_progress', 'circle_members', 'news', 'articles',
  'post_leaves', 'posts', 'circles', 'reviews', 'proposals', 'requests', 'revoked_tokens', 'users',
] as const

/** Creates any missing tables. Safe to run every start. */
export async function createSchema() {
await db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'brain', 'both')),
  headline      TEXT NOT NULL DEFAULT '',
  location      TEXT NOT NULL DEFAULT '',
  bio           TEXT NOT NULL DEFAULT '',
  skills        TEXT NOT NULL DEFAULT '[]',
  interests     TEXT NOT NULL DEFAULT '[]',
  habit         TEXT,
  prefs         TEXT NOT NULL DEFAULT '{"offers":true,"messages":true,"practice":true}',
  rate          INTEGER,
  avatar_url    TEXT,
  verified      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS requests (
  id             TEXT PRIMARY KEY,
  title          TEXT NOT NULL,
  type           TEXT NOT NULL,
  brief          TEXT NOT NULL,
  budget         INTEGER NOT NULL CHECK (budget > 0),
  format         TEXT NOT NULL CHECK (format IN (${list(formats)})),
  due            TEXT NOT NULL,
  client_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brain_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
  status         TEXT NOT NULL DEFAULT 'open' CHECK (status IN (${list(requestStatuses)})),
  stage          INTEGER NOT NULL DEFAULT 0,
  delivery       TEXT,
  dispute_reason TEXT,
  dispute_text   TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS requests_status ON requests(status, created_at);

CREATE TABLE IF NOT EXISTS proposals (
  id          TEXT PRIMARY KEY,
  request_id  TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  brain_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cover_note  TEXT NOT NULL,
  price       INTEGER NOT NULL CHECK (price > 0),
  days        INTEGER NOT NULL CHECK (days > 0),
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (request_id, brain_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id          TEXT PRIMARY KEY,
  request_id  TEXT NOT NULL UNIQUE REFERENCES requests(id) ON DELETE CASCADE,
  author_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  about_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  text        TEXT NOT NULL DEFAULT '',
  felt_human  INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Messages between the asker and a helper, about one request.
CREATE TABLE IF NOT EXISTS messages (
  id            TEXT PRIMARY KEY,
  request_id    TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  sender_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text          TEXT NOT NULL,
  read_at       TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS messages_thread ON messages(request_id, created_at);
CREATE INDEX IF NOT EXISTS messages_recipient ON messages(recipient_id, read_at);

-- kind + data are turned into a sentence by the website, in the reader's language.
CREATE TABLE IF NOT EXISTS notifications (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  data        TEXT NOT NULL DEFAULT '{}',
  href        TEXT NOT NULL,
  read_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id, created_at);

CREATE TABLE IF NOT EXISTS circles (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  focus           TEXT NOT NULL,
  blurb           TEXT NOT NULL,
  meetup          TEXT,
  challenge_title TEXT,
  challenge_goal  INTEGER,
  challenge_unit  TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS circle_members (
  circle_id  TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (circle_id, user_id)
);

-- What members add towards the circle's challenge (pages read, km walked, ...).
CREATE TABLE IF NOT EXISTS circle_progress (
  id          TEXT PRIMARY KEY,
  circle_id   TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount      INTEGER NOT NULL CHECK (amount > 0),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS posts (
  id          TEXT PRIMARY KEY,
  author_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN (${list(postKinds)})),
  text        TEXT NOT NULL,
  photo_url   TEXT,
  circle_id   TEXT REFERENCES circles(id) ON DELETE SET NULL,
  proof       TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS posts_created ON posts(created_at);

CREATE TABLE IF NOT EXISTS post_leaves (
  post_id  TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS practices (
  slug      TEXT PRIMARY KEY,
  title     TEXT NOT NULL,
  category  TEXT NOT NULL CHECK (category IN ('Mind', 'Body', 'Nature & people')),
  minutes   INTEGER NOT NULL,
  seeds     INTEGER NOT NULL,
  icon      TEXT NOT NULL,
  why       TEXT NOT NULL,
  how       TEXT NOT NULL DEFAULT '[]',
  sort      INTEGER NOT NULL DEFAULT 0
);

-- One row per practice per day. day is the person's local date (YYYY-MM-DD).
CREATE TABLE IF NOT EXISTS practice_logs (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug        TEXT NOT NULL REFERENCES practices(slug) ON DELETE CASCADE,
  day         TEXT NOT NULL,
  seeds       INTEGER NOT NULL,
  note        TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (user_id, slug, day)
);
CREATE INDEX IF NOT EXISTS practice_logs_user ON practice_logs(user_id, day);

CREATE TABLE IF NOT EXISTS news (
  id          TEXT PRIMARY KEY,
  topic       TEXT NOT NULL CHECK (topic IN ('Platform', 'Community', 'Field notes', 'Practices')),
  title       TEXT NOT NULL,
  summary     TEXT NOT NULL,
  source      TEXT NOT NULL,
  scene       TEXT NOT NULL,
  person_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS articles (
  slug        TEXT PRIMARY KEY,
  kind        TEXT NOT NULL,
  title       TEXT NOT NULL,
  summary     TEXT NOT NULL,
  minutes     INTEGER NOT NULL,
  scene       TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti         TEXT PRIMARY KEY,
  expires_at  INTEGER NOT NULL
);
`)
}

/** Drops every table and builds them again, empty. Used by "npm run seed -- --reset". */
export async function resetSchema() {
  await db.exec(`PRAGMA foreign_keys = OFF; ${tables.map((t) => `DROP TABLE IF EXISTS ${t};`).join(' ')} PRAGMA foreign_keys = ON;`)
  await createSchema()
}

/** Resolves once the tables exist. The app waits for it before the first request. */
export const ready = createSchema()
ready.catch((error) => console.error('Could not create the database tables:', error))

/** Run several statements as one unit: all succeed or none do. */
export async function transaction<T>(fn: () => Promise<T>): Promise<T> {
  if (inTransaction.getStore()) return fn()
  const tx = await client.transaction('write')
  try {
    const result = await inTransaction.run(tx, fn)
    await tx.commit()
    return result
  } catch (error) {
    await tx.rollback().catch(() => {})
    throw error
  } finally {
    tx.close()
  }
}

export type Row = Record<string, string | number | null>
