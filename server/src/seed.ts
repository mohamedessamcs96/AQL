// Fills an empty database with sample data. Run: npm run seed  (add --reset to start over).
// Every sample account uses the password "aql-demo".
import { db, resetSchema, type Row } from './db.ts'
import { DEMO_PASSWORD, seedDatabase } from './seed-data.ts'

if (process.argv.includes('--reset')) {
  resetSchema()
  console.log('Cleared the database and rebuilt its tables.')
}

const existing = Number((db.prepare('SELECT COUNT(*) AS c FROM users').get() as Row).c)
if (existing > 0) {
  console.log(`The database already has ${existing} people. Run "npm run seed -- --reset" to start over.`)
  process.exit(0)
}

await seedDatabase()

const count = (table: string) => Number((db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as Row).c)
console.log(
  `Seeded ${count('users')} people, ${count('requests')} requests, ${count('proposals')} offers, ${count('reviews')} reviews, ` +
    `${count('messages')} messages, ${count('notifications')} notifications, ${count('circles')} circles, ${count('posts')} posts, ` +
    `${count('practices')} practices, ${count('practice_logs')} practice logs, ${count('news')} news items and ${count('articles')} articles.`,
)
console.log(`Log in as any of them, e.g. maya@aql.test, with the password "${DEMO_PASSWORD}".`)
