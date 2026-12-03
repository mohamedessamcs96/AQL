// Saves a notification for one person. The website turns kind + data into a
// sentence in the reader's language, e.g. kind "offer" → "Maya sent an offer on …".
import { randomUUID } from 'node:crypto'
import { db } from './db.ts'

export type NotificationKind =
  | 'offer' // someone sent an offer on your request
  | 'accepted' // your offer was accepted
  | 'declined' // your offer was not chosen
  | 'stage' // the helper moved your job to a new stage
  | 'delivered' // the helper delivered your job
  | 'approved' // the asker approved your work and released payment
  | 'disputed' // the asker opened a dispute
  | 'message' // a new message
  | 'leaf' // someone gave your post a leaf

const insert = db.prepare('INSERT INTO notifications (id, user_id, kind, data, href) VALUES (?, ?, ?, ?, ?)')

export async function notify(userId: string, kind: NotificationKind, data: Record<string, string | number>, href: string) {
  await insert.run(randomUUID(), userId, kind, JSON.stringify(data), href)
}
