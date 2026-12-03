import { createApp } from './app.ts'
import { config } from './config.ts'
import { db } from './db.ts'

const server = createApp().listen(config.port, () => {
  console.log(`Human Intelligence API on http://localhost:${config.port} (website allowed from ${config.corsOrigins.join(', ')})`)
  if (!process.env.JWT_SECRET) console.warn('Using a development JWT secret. Set JWT_SECRET in server/.env before going live.')
})

// Finish open requests and close the database cleanly on Ctrl+C or a deploy.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      db.close()
      process.exit(0)
    })
  })
}
