import path from 'path'
import { buildConfig } from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { Users } from './collections/Users'
import { Groups, FeedPosts, Messages } from './collections/Community'
import { Requests, Disputes } from './collections/Work'
import { Proposals, Reviews } from './collections/Market'
import { Practices, RootsLogs } from './collections/Roots'
import { Comments, Articles } from './collections/Grove'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Admins.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en: adminLanguage },
  },
  collections: [
    Admins,
    Users,
    Requests,
    Proposals,
    Reviews,
    Disputes,
    Practices,
    RootsLogs,
    FeedPosts,
    Comments,
    Articles,
    Groups,
    Messages,
    Media,
    Folders,
    Tags,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  // Locally a SQLite file. On Vercel a Turso database (libsql://...), separate
  // from the API's, because both have a "users" table.
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || 'file:./borrow-brain.db',
      authToken: process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    // In production the tables are built by these migrations on first start.
    // Make a new one after changing a collection: npx payload migrate:create
    prodMigrations: migrations,
  }),
  // Uploads in the admin go to Vercel Blob when its token is set (on Vercel the disk is read-only).
  storage: [
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
    }),
  ],
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
