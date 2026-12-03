// Fills an empty database with sample data. Run: npm run seed  (add --reset to start over).
// Every sample account uses the password "human-demo".
import { db, ready, resetSchema, type Row } from './db.ts'
import { DEMO_PASSWORD, seedDatabase } from './seed-data.ts'

await ready

if (process.argv.includes('--reset')) {
  await resetSchema()
  console.log('Cleared the database and rebuilt its tables.')
}

const existing = Number((await db.prepare('SELECT COUNT(*) AS c FROM users').get() as Row).c)
if (existing > 0) {
  console.log(`The database already has ${existing} people. Run "npm run seed -- --reset" to start over.`)
  process.exit(0)
}

await seedDatabase()

const count = async (table: string) => Number((await db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as Row).c)
console.log(
  `Seeded ${await count('users')} people, ${await count('requests')} requests, ${await count('proposals')} offers, ${await count('reviews')} reviews, ` +
    `${await count('messages')} messages, ${await count('notifications')} notifications, ${await count('circles')} circles, ${await count('posts')} posts, ` +
    `${await count('practices')} practices, ${await count('practice_logs')} practice logs, ${await count('news')} news items and ${await count('articles')} articles.`,
)
console.log(`Log in as any of them, e.g. maya@humanintelligence.test, with the password "${DEMO_PASSWORD}".`)
