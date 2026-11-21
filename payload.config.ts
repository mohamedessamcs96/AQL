import path from 'path'
import { buildConfig } from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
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
  db: sqliteAdapter({
    client: { url: process.env.DATABASE_URL || 'file:./borrow-brain.db' },
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
