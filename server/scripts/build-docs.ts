// Builds /doc from the real API: runs every endpoint against a throwaway copy
// of the sample data, records each request and response, then writes
//   doc/index.html                                   the guide (also served at /doc)
//   doc/Human-Intelligence-API.postman_collection.json     with the real responses as examples
//   doc/Human-Intelligence-Local.postman_environment.json
// Run: npm run docs   (npm run docs:screens refreshes the phone screenshots first)
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Server } from 'node:http'

const here = path.dirname(fileURLToPath(import.meta.url))
const docDir = path.resolve(here, '../../doc')
const uploads = mkdtempSync(path.join(tmpdir(), 'bb-doc-uploads-'))
process.env.DB_PATH = ':memory:'
process.env.UPLOADS_DIR = uploads

const { createApp } = await import('../src/app.ts')
const { seedDatabase, DEMO_PASSWORD } = await import('../src/seed-data.ts')
await seedDatabase()

const server: Server = createApp().listen(0)
await new Promise((r) => server.once('listening', r))
const port = (server.address() as { port: number }).port
const live = `http://localhost:${port}`
const today = new Date().toISOString().slice(0, 10)

// ── Recording ───────────────────────────────────────────────────────────

type Persona = 'guest' | 'asker' | 'brain' | 'other' | 'newcomer'
const personaInfo: Record<Persona, { label: string; tokenVar?: string }> = {
  guest: { label: 'Anyone (no login)' },
  asker: { label: 'Nora, who asks for help', tokenVar: 'askerToken' },
  brain: { label: 'Maya, a helper', tokenVar: 'brainToken' },
  other: { label: 'Yusuf, another helper', tokenVar: 'otherToken' },
  newcomer: { label: 'A new member', tokenVar: 'newcomerToken' },
}
const tokens: Partial<Record<Persona, string>> = {}
const vars: Record<string, string> = {}

type Field = [name: string, type: string, rule: string]
type Call = {
  section: string
  name: string
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  /** Path with {{variables}}, as Postman shows it. */
  tpl: string
  as: Persona
  body?: Record<string, unknown>
  form?: Record<string, string>
  photo?: string
  fields?: Field[]
  notes?: string[]
  /** Postman test script lines that save ids for the next requests. */
  save?: string[]
  hidden?: boolean
  status?: number
  response?: unknown
  path?: string
}
const calls: Call[] = []

const fill = (tpl: string) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`)

async function call(c: Call): Promise<any> {
  c.path = fill(c.tpl)
  const headers: Record<string, string> = {}
  const token = tokens[c.as]
  if (token) headers.authorization = `Bearer ${token}`
  let body: BodyInit | undefined
  if (c.form) {
    const fd = new FormData()
    for (const [k, v] of Object.entries(c.form)) fd.append(k, v)
    if (c.photo) fd.append('photo', new Blob([readFileSync(c.photo)], { type: c.photo.endsWith('.txt') ? 'image/jpeg' : 'image/jpeg' }), path.basename(c.photo))
    body = fd
  } else if (c.body) {
    headers['content-type'] = 'application/json'
    body = JSON.stringify(c.body)
  }
  const res = await fetch(live + c.path, { method: c.method, headers, body })
  const text = await res.text()
  c.status = res.status
  c.response = text ? JSON.parse(text) : null
  calls.push(c)
  return c.response
}

const S = {
  overview: '0',
  accounts: '1',
  people: '2',
  browse: '3',
  post: '4',
  offers: '5',
  work: '6',
  feed: '7',
  talk: '8',
  practices: '9',
  circles: '10',
  content: '11',
  errors: '12',
}

// ── 0. Overview ─────────────────────────────────────────────────────────
await call({ section: S.overview, name: 'Check the API is up', method: 'GET', tpl: '/api/health', as: 'guest' })

// ── 1. Accounts ─────────────────────────────────────────────────────────
let r = await call({
  section: S.accounts, name: 'Sign up', method: 'POST', tpl: '/api/auth/signup', as: 'guest',
  body: { name: 'Lina Haddad', email: 'lina@example.com', password: 'a-long-password', role: 'client' },
  fields: [
    ['name', 'string', '2–80 characters'],
    ['email', 'string', 'a valid email, unique'],
    ['password', 'string', '8 characters or more'],
    ['role', 'string', 'client, brain or both (default client)'],
  ],
  notes: ['Sets the bb_token cookie for the website and returns token for apps.', 'Responds 409 if the email is already used.'],
  save: ["pm.collectionVariables.set('newcomerToken', pm.response.json().token)"],
})
tokens.newcomer = r.token

for (const [who, email, label] of [['asker', 'nora', 'Log in (Nora, asks for help)'], ['brain', 'maya', 'Log in (Maya, a helper)'], ['other', 'yusuf', 'Log in (Yusuf, another helper)']] as const) {
  r = await call({
    section: S.accounts, name: label, method: 'POST', tpl: '/api/auth/login', as: 'guest',
    body: { email: `${email}@humanintelligence.test`, password: DEMO_PASSWORD },
    fields: who === 'asker' ? [['email', 'string', 'required'], ['password', 'string', 'required']] : undefined,
    notes: who === 'asker' ? ['A wrong email and a wrong password get the same 401 answer, so the form never reveals who has an account.', 'Limited to 20 tries per 15 minutes per address (then 429).'] : undefined,
    save: [`pm.collectionVariables.set('${personaInfo[who].tokenVar}', pm.response.json().token)`],
    hidden: who !== 'asker',
  })
  tokens[who] = r.token
}
await call({ section: S.accounts, name: 'My account', method: 'GET', tpl: '/api/auth/me', as: 'asker', notes: ['The only place an email address is returned.'] })
await call({
  section: S.accounts, name: 'Edit my profile', method: 'PATCH', tpl: '/api/auth/me', as: 'brain',
  body: { headline: 'Ex-editor · book summaries by hand', rate: 30, skills: ['Book summaries', 'Editing', 'Reading'] },
  fields: [['name, headline, location, bio', 'string', 'optional'], ['skills', 'string[]', 'up to 12'], ['rate', 'number | null', 'per hour'], ['role', 'string', 'client, brain or both']],
  notes: ['Send only the fields that change.'],
})
await call({ section: S.accounts, name: 'Log out', method: 'POST', tpl: '/api/auth/logout', as: 'newcomer', notes: ['Clears the cookie and cancels this token on the server, so a copied token stops working at once.', 'Send it with the token (cookie or Bearer) you want to cancel.'] })

// ── 2. People ───────────────────────────────────────────────────────────
await call({ section: S.people, name: 'List helpers', method: 'GET', tpl: '/api/people', as: 'guest', notes: ['Query: q (name, headline or bio) and skill.', 'jobs and rating come from real completed work and reviews.'] })
await call({ section: S.people, name: 'Filter helpers by skill', method: 'GET', tpl: '/api/people?skill=Editing', as: 'guest', hidden: true })
await call({ section: S.people, name: 'A helper’s profile', method: 'GET', tpl: '/api/people/maya', as: 'guest', notes: ['Includes their latest 20 reviews and up to 12 finished jobs (work).'] })

// ── 3. Browsing requests ────────────────────────────────────────────────
await call({ section: S.browse, name: 'The market (open requests)', method: 'GET', tpl: '/api/requests', as: 'guest', notes: ['Query: status, type, q, limit (default 30, max 100).', 'Without status, only open requests are listed.'] })
await call({ section: S.browse, name: 'Filter by type', method: 'GET', tpl: '/api/requests?type=Decision%20help', as: 'guest' })
await call({ section: S.browse, name: 'One request', method: 'GET', tpl: '/api/requests/wedding-speech', as: 'other', notes: ['With a login, viewer says how you relate to it (asker, helper, offered or null) and includes your own offer.'] })
await call({ section: S.browse, name: 'Requests I asked for', method: 'GET', tpl: '/api/requests?mine=asked', as: 'asker', notes: ['mine=asked lists what you posted; mine=working lists what you are doing. Both need a login and show every status.'] })

// ── 4. Posting a request ────────────────────────────────────────────────
r = await call({
  section: S.post, name: 'Post a request', method: 'POST', tpl: '/api/requests', as: 'asker',
  body: { title: 'Plan my reading year', type: 'A plan', brief: 'I want twelve books for next year, one a month, and a short reason for each one.', budget: 40, format: 'Written', due: '2027-01-15' },
  fields: [
    ['title', 'string', '5–120 characters'],
    ['type', 'string', 'e.g. A plan, Book summary, Decision help'],
    ['brief', 'string', '20–4000 characters'],
    ['budget', 'integer', 'euros, 5 or more'],
    ['format', 'string', 'Written, Handwritten scan, Voice note or Video call'],
    ['due', 'string', 'a date (YYYY-MM-DD) or “Flexible”'],
  ],
  save: ["pm.collectionVariables.set('requestId', pm.response.json().request.id)"],
})
vars.requestId = r.request.id
await call({
  section: S.post, name: 'Edit a request', method: 'PATCH', tpl: '/api/requests/{{requestId}}', as: 'asker',
  body: { budget: 50, due: '2027-01-31' }, notes: ['Only the asker, and only while it is open. Send only what changes.'],
})
r = await call({ section: S.post, name: 'Post a second request', method: 'POST', tpl: '/api/requests', as: 'asker', body: { title: 'Name my pottery shop', type: 'Ideas & strategy', brief: 'I need five possible names for a small pottery shop in Alexandria.', budget: 30, format: 'Voice note', due: 'Friday' }, hidden: true, save: ["pm.collectionVariables.set('spareRequestId', pm.response.json().request.id)"] })
vars.spareRequestId = r.request.id
await call({ section: S.post, name: 'Cancel a request', method: 'POST', tpl: '/api/requests/{{spareRequestId}}/cancel', as: 'asker', notes: ['Only while open. Any waiting offers are declined.'] })

// ── 5. Offers ───────────────────────────────────────────────────────────
r = await call({
  section: S.offers, name: 'Send an offer', method: 'POST', tpl: '/api/requests/{{requestId}}/proposals', as: 'brain',
  body: { coverNote: 'I keep a reading notebook. I will choose each book by hand and write why it fits your year.', price: 45, days: 5 },
  fields: [['coverNote', 'string', '20–2000 characters'], ['price', 'integer', 'euros'], ['days', 'integer', '1–365']],
  notes: ['Not on your own request, only while it is open, and one offer per helper.'],
  save: ["pm.collectionVariables.set('proposalId', pm.response.json().proposal.id)"],
})
vars.proposalId = r.proposal.id
r = await call({ section: S.offers, name: 'A second helper sends an offer', method: 'POST', tpl: '/api/requests/{{requestId}}/proposals', as: 'other', body: { coverNote: 'I read about sixty books a year and can mix fiction with practical ones.', price: 40, days: 3 }, hidden: true, save: ["pm.collectionVariables.set('otherProposalId', pm.response.json().proposal.id)"] })
vars.otherProposalId = r.proposal.id
await call({ section: S.offers, name: 'Offers, as the asker', method: 'GET', tpl: '/api/requests/{{requestId}}/proposals', as: 'asker', notes: ['The asker sees every offer.'] })
await call({ section: S.offers, name: 'Offers, as a helper', method: 'GET', tpl: '/api/requests/{{requestId}}/proposals', as: 'brain', notes: ['A helper sees only their own offer.'] })
await call({ section: S.offers, name: 'Withdraw an offer', method: 'POST', tpl: '/api/proposals/{{otherProposalId}}/withdraw', as: 'other', notes: ['Only the helper who sent it, while it is still waiting.'] })
await call({ section: S.offers, name: 'Accept an offer', method: 'POST', tpl: '/api/proposals/{{proposalId}}/accept', as: 'asker', notes: ['The request moves to in_progress, the helper is assigned, the price becomes the offer’s price, and other waiting offers are declined.'] })

// ── 6. Doing the work ───────────────────────────────────────────────────
await call({ section: S.work, name: 'Update progress', method: 'POST', tpl: '/api/requests/{{requestId}}/stage', as: 'brain', body: { stage: 1 }, fields: [['stage', 'integer', '0 Matched, 1 Thinking, 2 Polishing, 3 Delivered']], notes: ['Only the assigned helper, while in progress.'] })
await call({ section: S.work, name: 'Deliver the work', method: 'POST', tpl: '/api/requests/{{requestId}}/deliver', as: 'brain', body: { delivery: 'Twelve books, one a month, with a handwritten note on each. Scans are attached.' }, fields: [['delivery', 'string', '10–20000 characters']], notes: ['Moves the request to delivered and the stage to 3.'] })
await call({ section: S.work, name: 'Read the delivery', method: 'GET', tpl: '/api/requests/{{requestId}}/delivery', as: 'asker', notes: ['Only the asker and the helper can read it.'] })
await call({
  section: S.work, name: 'Approve and review', method: 'POST', tpl: '/api/requests/{{requestId}}/complete', as: 'asker',
  body: { stars: 5, text: 'Thoughtful, and clearly chosen by a person.', feltHuman: true },
  fields: [['stars', 'integer', '1–5'], ['text', 'string', 'optional, up to 2000'], ['feltHuman', 'boolean', 'did it feel made by a person?']],
  notes: ['Only after delivery. Releases the payment (a status for now) and saves the review, which updates the helper’s jobs and rating.'],
})

// ── 7. Community feed ───────────────────────────────────────────────────
await call({ section: S.feed, name: 'Read the feed, some kinds only', method: 'GET', tpl: '/api/posts?kinds=Walk,Book%20note', as: 'asker', notes: ['kinds is a comma-separated list; leave it out for every kind.', 'counts gives the number of posts per kind for the filter.', 'next is the time to pass back as before= for the next page.'] })
r = await call({
  section: S.feed, name: 'Share a post with a photo', method: 'POST', tpl: '/api/posts', as: 'brain',
  form: { kind: 'Made by hand', text: 'Sketched a pricing plan for a pottery shop on the back of a calendar page.' },
  photo: path.resolve(here, '../../public/images/made/p8.jpg'),
  fields: [['kind', 'string', 'Made by hand, Book note, Walk, Question or Milestone'], ['text', 'string', '1–2000 characters'], ['circle', 'string', 'optional circle id, to share it in that circle too'], ['photo', 'file', 'optional; JPEG, PNG, WebP or GIF, up to 4 MB']],
  notes: ['Send as multipart/form-data. The photo is checked by its content, not just its name.'],
  save: ["pm.collectionVariables.set('postId', pm.response.json().post.id)"],
})
vars.postId = r.post.id
await call({ section: S.feed, name: 'Leaf a post (like)', method: 'POST', tpl: '/api/posts/{{postId}}/leaf', as: 'asker', notes: ['Call again to take the leaf back.'] })
await call({ section: S.feed, name: 'Delete my post', method: 'DELETE', tpl: '/api/posts/{{postId}}', as: 'brain', notes: ['Only the author. The photo file is deleted too.'] })

// ── 8. Messages, notifications and money ────────────────────────────────
await call({
  section: S.talk, name: 'Send a message', method: 'POST', tpl: '/api/requests/{{requestId}}/messages', as: 'brain',
  body: { text: 'Thank you for the kind review! Enjoy the reading year.' },
  fields: [['text', 'string', '1–4000 characters'], ['with', 'string', 'the asker sends this: the helper’s id']],
  notes: ['The asker can write to anyone who sent an offer, and to the helper once work starts. A helper always writes to the asker.', 'The other person gets one notification per conversation until they read it.'],
})
await call({ section: S.talk, name: 'Read a conversation', method: 'GET', tpl: '/api/requests/{{requestId}}/messages?with=maya', as: 'asker', notes: ['Oldest first. Reading it marks the messages sent to you as read.', 'with is needed by the asker (which helper); a helper leaves it out.'] })
await call({ section: S.talk, name: 'My conversations', method: 'GET', tpl: '/api/me/threads', as: 'asker', notes: ['The newest message of each conversation, with how many are unread and the website link to open it.'] })
await call({ section: S.talk, name: 'My notifications', method: 'GET', tpl: '/api/me/notifications', as: 'asker', notes: ['kind is one of offer, accepted, declined, stage, delivered, approved, disputed, message or leaf. data holds the names and titles; the website turns it into a sentence in the reader’s language.'] })
await call({ section: S.talk, name: 'Mark notifications as read', method: 'POST', tpl: '/api/me/notifications/read', as: 'asker', body: {}, fields: [['ids', 'string[]', 'optional; leave out to mark all']] })
await call({ section: S.talk, name: 'My money', method: 'GET', tpl: '/api/me/wallet', as: 'brain', notes: ['Worked out from the requests: a price is held from the moment an offer is accepted and released when the asker approves.', 'Helpers keep 90%. kind is paid, held, earned or pending.'] })
await call({ section: S.talk, name: 'My work, both sides', method: 'GET', tpl: '/api/me/work', as: 'brain', notes: ['asked: what you posted. doing: jobs you are the helper on. offers: your offers that are still waiting or were not chosen.'] })
await call({
  section: S.talk, name: 'Open a dispute', method: 'POST', tpl: '/api/requests/ceramics-launch/dispute', as: 'asker',
  body: { reason: 'late', text: 'We agreed on a first plan last week and nothing has arrived yet.' },
  fields: [['reason', 'string', 'not-human, not-what-i-asked, late or other'], ['text', 'string', '20–4000 characters']],
  notes: ['Only the asker, while the work is in progress or delivered. The request becomes disputed, the payment stays held and the helper is told.'],
})

// ── 9. Practices ────────────────────────────────────────────────────────
await call({ section: S.practices, name: 'All practices', method: 'GET', tpl: '/api/practices', as: 'guest' })
await call({ section: S.practices, name: 'One practice', method: 'GET', tpl: '/api/practices/read-paper', as: 'asker', notes: ['peopleThisWeek counts different people who logged it in the last 7 days. doneToday needs a login.'] })
await call({
  section: S.practices, name: 'Log a practice', method: 'POST', tpl: '/api/practices/walk-no-phones/log', as: 'asker',
  body: { note: 'Around the harbour, no headphones.', day: today },
  fields: [['note', 'string', 'optional, up to 1000'], ['day', 'string', 'YYYY-MM-DD in the person’s own time zone (default: today in UTC)']],
  notes: ['Plants the practice’s seeds. Once per practice per day; a second try gets 409.'],
})
await call({ section: S.practices, name: 'My seeds and streak', method: 'GET', tpl: `/api/me/roots?today=${today}`, as: 'asker', notes: ['streak counts days in a row up to today (or yesterday, if today is not logged yet). week is the last 7 days.'] })

// ── 10. Circles ─────────────────────────────────────────────────────────
await call({ section: S.circles, name: 'All circles', method: 'GET', tpl: '/api/circles', as: 'asker', notes: ['Biggest first. members, faces and the challenge progress are counted from real members and what they logged in the last 7 days.'] })
await call({ section: S.circles, name: 'One circle and its posts', method: 'GET', tpl: '/api/circles/miles-minds', as: 'guest' })
await call({ section: S.circles, name: 'Join a circle', method: 'POST', tpl: '/api/circles/miles-minds/join', as: 'asker', notes: ['POST /api/circles/:id/leave leaves it again.'] })
await call({ section: S.circles, name: 'Add to the challenge', method: 'POST', tpl: '/api/circles/miles-minds/progress', as: 'asker', body: { amount: 4 }, fields: [['amount', 'integer', '1–1000, in the challenge’s unit (km, pages, letters)']], notes: ['Members only.'] })

// ── 11. News and articles ───────────────────────────────────────────────
await call({ section: S.content, name: 'News', method: 'GET', tpl: '/api/news?topic=Community', as: 'guest', notes: ['topic is optional: Platform, Community, Field notes or Practices.'] })
await call({ section: S.content, name: 'Articles', method: 'GET', tpl: '/api/articles', as: 'guest' })

// ── 12. Errors ───────────────────────────────────────────────────────────
await call({ section: S.errors, name: '400: fields need fixing', method: 'POST', tpl: '/api/auth/signup', as: 'guest', body: { name: 'L', email: 'not-an-email', password: '123' } })
await call({ section: S.errors, name: '401: not logged in', method: 'POST', tpl: '/api/requests', as: 'guest', body: {} })
await call({ section: S.errors, name: '403: not allowed', method: 'POST', tpl: '/api/requests/wedding-speech/proposals', as: 'brain', body: { coverNote: 'Placeholder offer so the next call can repeat it.', price: 80, days: 4 }, hidden: true })
await call({ section: S.errors, name: '403: not allowed', method: 'POST', tpl: '/api/requests/{{requestId}}/proposals', as: 'asker', body: { coverNote: 'An offer on my own request should not work.', price: 10, days: 1 } })
await call({ section: S.errors, name: '404: not found', method: 'GET', tpl: '/api/requests/does-not-exist', as: 'guest' })
await call({ section: S.errors, name: '409: already done', method: 'POST', tpl: '/api/requests/wedding-speech/proposals', as: 'brain', body: { coverNote: 'Placeholder offer so the next call can repeat it.', price: 80, days: 4 } })
// Wear out the login limit quietly (not recorded), then record the real 429 answer.
for (let i = 0; i < 25; i++) {
  await fetch(live + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'nobody@example.com', password: 'wrong-password' }) })
}
await call({ section: S.errors, name: '429: too many tries', method: 'POST', tpl: '/api/auth/login', as: 'guest', body: { email: 'nobody@example.com', password: 'wrong-password' }, notes: ['Limits: 600 calls per 15 minutes for everything, 100 per 15 minutes for changes (POST, PATCH, DELETE), 20 per 15 minutes for login and signup, 20 new feed posts per hour.', 'Logged-in callers are counted by account, everyone else by address. Every answer carries a RateLimit header with what is left. Wait and try again.'] })
await call({ section: S.errors, name: '415: not a real photo', method: 'POST', tpl: '/api/posts', as: 'brain', form: { kind: 'Walk', text: 'A file pretending to be a photo.' }, photo: path.resolve(here, 'fixtures/not-a-photo.jpg') })

server.close()
rmSync(uploads, { recursive: true, force: true })

// ── Postman ─────────────────────────────────────────────────────────────

const sections: Record<string, { title: string; ar: string; intro: string; screens: [string, string][] }> = {
  '0': { title: 'Overview', ar: 'نظرة عامة', intro: 'What the API does, how logging in works, and how a request moves from posted to paid.', screens: [] },
  '1': { title: 'Accounts', ar: 'الحسابات', intro: 'Sign up, log in and keep a profile. The website uses a cookie; apps use the token.', screens: [['signup', '/signup'], ['login', '/login'], ['account', '/account']] },
  '2': { title: 'People', ar: 'الأشخاص', intro: 'The helpers you can ask. Their numbers come from finished work, not from what they say.', screens: [['people', '/people'], ['profile', '/people/maya']] },
  '3': { title: 'Browsing requests', ar: 'تصفّح الطلبات', intro: 'The public market of open requests, and your own lists.', screens: [['requests', '/requests'], ['request', '/requests/wedding-speech']] },
  '4': { title: 'Posting a request', ar: 'نشر طلب', intro: 'Someone describes what they need, sets a budget and a date.', screens: [['new-request', '/requests/new']] },
  '5': { title: 'Offers', ar: 'العروض', intro: 'Helpers send offers; the asker compares them and accepts one.', screens: [['offer', '/requests/wedding-speech']] },
  '6': { title: 'Doing the work', ar: 'إنجاز العمل', intro: 'The helper shows progress and delivers; the asker approves, pays and reviews.', screens: [['work', '/account/work/creative-act']] },
  '7': { title: 'Community feed', ar: 'مجتمع المنشورات', intro: 'Short posts about things people made, read or noticed, filtered by kind.', screens: [['feed', '/news']] },
  '8': { title: 'Messages, notifications and money', ar: 'الرسائل والإشعارات والمال', intro: 'Talking about a request, what changed since you last looked, and where every euro is.', screens: [['messages', '/account/messages/creative-act?with=maya'], ['account', '/account']] },
  '9': { title: 'Practices', ar: 'الممارسات', intro: 'Small things done away from screens. Logging one plants seeds and builds a streak.', screens: [['practices', '/practices'], ['practice', '/practices/read-paper']] },
  '10': { title: 'Circles', ar: 'الحلقات', intro: 'Groups who do things together, with a shared weekly challenge.', screens: [['circles', '/journal/circles'], ['circle', '/journal/circles/sunday-readers']] },
  '11': { title: 'News and articles', ar: 'الأخبار والمقالات', intro: 'Updates from the team and short field notes.', screens: [['news', '/journal']] },
  '12': { title: 'Errors', ar: 'الأخطاء', intro: 'Every error has the same shape. These are real answers from the API.', screens: [] },
}

const json = (v: unknown) => JSON.stringify(v, null, 2)

function postmanItem(c: Call) {
  const [rawPath, query = ''] = c.tpl.split('?')
  const tokenVar = personaInfo[c.as].tokenVar
  const request: Record<string, unknown> = {
    method: c.method,
    header: c.body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    url: {
      raw: `{{baseUrl}}${c.tpl}`,
      host: ['{{baseUrl}}'],
      path: rawPath.split('/').filter(Boolean),
      ...(query ? { query: query.split('&').map((q) => { const [key, value] = q.split('='); return { key, value: decodeURIComponent(value ?? '') } }) } : {}),
    },
    auth: tokenVar ? { type: 'bearer', bearer: [{ key: 'token', value: `{{${tokenVar}}}`, type: 'string' }] } : { type: 'noauth' },
    description: [`**Who:** ${personaInfo[c.as].label}`, ...(c.fields ? ['', '| Field | Type | Rule |', '|---|---|---|', ...c.fields.map((f) => `| ${f[0]} | ${f[1]} | ${f[2]} |`)] : []), ...(c.notes ? ['', ...c.notes.map((n) => `- ${n}`)] : [])].join('\n'),
  }
  if (c.body) request.body = { mode: 'raw', raw: json(c.body), options: { raw: { language: 'json' } } }
  if (c.form) {
    request.body = {
      mode: 'formdata',
      formdata: [
        ...Object.entries(c.form).map(([key, value]) => ({ key, value, type: 'text' })),
        ...(c.photo ? [{ key: 'photo', type: 'file', src: [], description: 'Pick a JPEG, PNG, WebP or GIF up to 4 MB' }] : []),
      ],
    }
  }
  return {
    name: c.name,
    request,
    event: c.save ? [{ listen: 'test', script: { type: 'text/javascript', exec: ['if (pm.response.code < 300) {', ...c.save.map((l) => `  ${l}`), '}'] } }] : [],
    response: [{
      name: `${c.status} example`,
      originalRequest: request,
      status: String(c.status),
      code: c.status,
      _postman_previewlanguage: 'json',
      header: [{ key: 'Content-Type', value: 'application/json; charset=utf-8' }],
      body: c.response === null ? '' : json(c.response),
    }],
  }
}

const collection = {
  info: {
    name: 'Human Intelligence API',
    description: `REST API for Human Intelligence. Run the folders in order: logins fill the tokens, and each step saves the ids the next one needs.\n\nSample accounts use the password **${DEMO_PASSWORD}**. Responses saved as examples were captured from the API on ${today}.`,
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  item: Object.entries(sections).map(([n, s]) => ({
    name: `${n}. ${s.title}`,
    description: s.intro,
    item: calls.filter((c) => c.section === n).map(postmanItem),
  })).filter((f) => f.item.length),
  variable: [
    { key: 'baseUrl', value: 'http://localhost:4000' },
    ...['askerToken', 'brainToken', 'otherToken', 'newcomerToken', 'requestId', 'spareRequestId', 'proposalId', 'otherProposalId', 'postId'].map((key) => ({ key, value: '' })),
  ],
}
writeFileSync(path.join(docDir, 'Human-Intelligence-API.postman_collection.json'), json(collection) + '\n')
writeFileSync(path.join(docDir, 'Human-Intelligence-Local.postman_environment.json'), json({
  name: 'Human Intelligence Local',
  values: [{ key: 'baseUrl', value: 'http://localhost:4000', type: 'default', enabled: true }],
  _postman_variable_scope: 'environment',
}) + '\n')

// ── The guide (HTML, printed to PDF) ────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Shorten long lists so a page shows the shape, not every row. */
function trim(v: unknown, depth = 0): unknown {
  if (Array.isArray(v)) {
    const keep = v.slice(0, depth <= 1 ? 1 : 3).map((x) => trim(x, depth + 1))
    return v.length > keep.length ? [...keep, `… ${v.length - keep.length} more`] : keep
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'token' && typeof x === 'string' ? `${x.slice(0, 24)}…` : trim(x, depth + 1)]))
  if (typeof v === 'string' && v.length > 160) return v.slice(0, 157) + '…'
  return v
}

function code(v: unknown) {
  const text = esc(json(v))
  const html = text
    .replace(/(&quot;|")((?:[^"\\]|\\.)*)"(\s*:)/g, '<i class="k">"$2"</i>$3')
    .replace(/: "((?:[^"\\]|\\.)*)"/g, ': <i class="s">"$1"</i>')
    .replace(/^(\s*)"((?:[^"\\]|\\.)*)"(,?)$/gm, '$1<i class="s">"$2"</i>$3')
    .replace(/: (-?\d+(?:\.\d+)?|true|false|null)/g, ': <i class="n">$1</i>')
  // Short blocks stay whole on a page; long ones may continue on the next.
  return `<pre${text.split('\n').length > 34 ? ' class="long"' : ''}>${html}</pre>`
}

const endpoint = (c: Call) => `
  <article class="ep">
    <header class="ep-head">
      <span class="m m-${c.method.toLowerCase()}">${c.method}</span>
      <code class="p">${esc(c.tpl.replace(/\{\{(\w+)\}\}/g, ':$1'))}</code>
      <h3>${esc(c.name)}</h3>
    </header>
    <p class="who">${esc(personaInfo[c.as].label)}</p>
    ${c.fields ? `<table class="fields"><thead><tr><th>Field</th><th>Type</th><th>Rule</th></tr></thead><tbody>${c.fields.map((f) => `<tr><td><code>${esc(f[0])}</code></td><td>${esc(f[1])}</td><td>${esc(f[2])}</td></tr>`).join('')}</tbody></table>` : ''}
    ${c.notes ? `<ul class="notes">${c.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <div class="io">
      ${c.body ? `<div><p class="io-label">Request body</p>${code(c.body)}</div>` : ''}
      ${c.form ? `<div><p class="io-label">Form data</p>${code({ ...c.form, ...(c.photo ? { photo: '<file p8.jpg>' } : {}) })}</div>` : ''}
      <div><p class="io-label">Response <b class="st st-${String(c.status)[0]}">${c.status}</b></p>${c.response === null ? '<pre><i class="n">(empty body)</i></pre>' : code(trim(c.response))}</div>
    </div>
  </article>`

const phone = (file: string, caption: string, cls = '') => `
  <figure class="phone ${cls}"><div class="frame"><img src="screens/${file}.png" alt="The ${esc(caption)} screen at phone width"></div><figcaption>${esc(caption)}</figcaption></figure>`

const visible = calls.filter((c) => !c.hidden)
const indexRows = visible.filter((c) => c.section !== S.errors && c.section !== S.overview)

const lifecycle = `
  <div class="flow" aria-label="A request moves from open to in progress to delivered to completed">
    ${[['open', 'Posted, taking offers'], ['in_progress', 'Offer accepted'], ['delivered', 'Work handed in'], ['completed', 'Approved and paid']].map(([s, d], i) => `${i ? '<span class="arrow" aria-hidden="true"></span>' : ''}<div class="node"><code>${s}</code><span>${d}</span></div>`).join('')}
  </div>
  <p class="aside">An open request can also be <code>cancelled</code> by the person who posted it. Work in progress or delivered can be <code>disputed</code> by the asker; the payment then stays held until a person on the team has looked at it.</p>`

const sectionPage = (n: string) => {
  const s = sections[n]
  const eps = visible.filter((c) => c.section === n)
  return `
  <section class="sec" id="s${n}">
    <header class="sec-head">
      <p class="num">${n}</p>
      <div><h2>${esc(s.title)}</h2><p class="ar" lang="ar" dir="rtl">${esc(s.ar)}</p></div>
    </header>
    <div class="sec-intro${s.screens.length ? '' : ' no-screens'}">
      ${s.screens.length ? `<div class="phones">${s.screens.map(([f, route]) => phone(f, route)).join('')}</div>` : ''}
      <p class="lede">${esc(s.intro)}</p>
    </div>
    ${eps.map(endpoint).join('')}
  </section>`
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Human Intelligence API guide</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..700&family=Instrument+Serif&family=IBM+Plex+Sans+Arabic:wght@400;600&display=swap" rel="stylesheet">
<style>
  :root { --forest: #0c3f29; --sage: #97a984; --line: #e2e4d4; --mist: #f6f7f2; --ink: #1d2620; --muted: #5f6b63; --orange: #e2692a; --code: #10241a; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; background: #fff; color: var(--ink); font: 10.5pt/1.55 "DM Sans", system-ui, sans-serif; }
  h1, h2, h3 { font-family: "Instrument Serif", Georgia, serif; font-weight: 400; margin: 0; }
  code, pre { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
  .ar { font-family: "IBM Plex Sans Arabic", sans-serif; }
  main { max-width: 210mm; margin: 0 auto; }

  /* Cover */
  .cover { position: relative; height: 297mm; overflow: hidden; background: var(--forest); color: #fff; padding: 24mm 20mm 18mm; display: flex; flex-direction: column; }
  .cover .logo { display: flex; align-items: center; gap: 4mm; color: #fff; }
  .cover .logo img { height: 15mm; width: auto; }
  .cover .logo .word { display: flex; flex-direction: column; align-items: center; line-height: 1; }
  .cover .logo .name { font-family: "Instrument Serif", Georgia, serif; font-size: 34pt; letter-spacing: .08em; }
  .cover .logo .tag { font-family: "IBM Plex Sans Arabic", sans-serif; font-size: 7.5pt; display: flex; align-items: center; gap: 2mm; margin-top: 1mm; }
  .cover .logo .tag i { display: block; width: 5mm; height: 1px; background: rgba(255,255,255,.6); }
  .cover .kicker { margin: 16mm 0 0; font-size: 12pt; color: #cfd8c4; }
  .cover h1 { font-size: 46pt; line-height: 1.02; margin-top: 3mm; color: #fff; max-width: 170mm; }
  .cover .ar { font-size: 19pt; margin: 4mm 0 0; color: #e7ecdf; }
  .tags { display: flex; flex-wrap: wrap; gap: 3mm; margin-top: 9mm; padding: 0; list-style: none; }
  .tags li { border: 1px solid rgba(255,255,255,.4); border-radius: 99px; padding: 1.6mm 4.5mm; font-size: 10.5pt; }
  .cover .phones { flex: 1; display: flex; justify-content: center; align-items: center; gap: 14mm; margin: 6mm 0 4mm; min-height: 0; }
  .cover .phone { width: 50mm; }
  .cover .phone .frame { border-color: #04150d; }
  .cover .phone.tilt-l { transform: rotate(-5deg) translateY(6mm); }
  .cover .phone.tilt-r { transform: rotate(4deg); }
  .cover .phone figcaption { display: none; }
  .cover .foot { margin: 0; font-size: 9.5pt; color: #cfd8c4; max-width: 160mm; }

  /* Phones */
  .phone { margin: 0; }
  .phone .frame { border: 2.2mm solid #111; border-radius: 7mm; overflow: hidden; background: #fff; aspect-ratio: 390 / 844; }
  .phone img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; }
  .phone figcaption { margin-top: 2mm; text-align: center; font-size: 8.5pt; color: var(--muted); font-family: ui-monospace, Menlo, monospace; }

  /* Sections */
  .sec { padding: 16mm 18mm 6mm; break-before: page; }
  .sec-head { display: flex; align-items: baseline; gap: 5mm; border-bottom: 1px solid var(--line); padding-bottom: 4mm; }
  .num { margin: 0; font-family: "Instrument Serif", serif; font-size: 34pt; line-height: 1; color: var(--sage); }
  .sec-head h2 { font-size: 26pt; line-height: 1.1; color: var(--forest); }
  .sec-head .ar { margin: 1mm 0 0; color: var(--muted); font-size: 11pt; text-align: left; }
  .sec-intro { display: grid; grid-template-columns: auto 1fr; gap: 7mm; align-items: start; margin: 7mm 0 4mm; }
  .sec-intro.no-screens { grid-template-columns: 1fr; }
  .sec-intro .phones { display: flex; gap: 4mm; }
  .sec-intro .phone { width: 38mm; }
  .lede { margin: 0; font-size: 12.5pt; line-height: 1.5; color: var(--ink); max-width: 95mm; }

  /* Endpoints */
  .ep { border-top: 1px solid var(--line); padding: 5mm 0 4mm; }
  .ep-head, .who, .fields, .notes, .io-label { break-after: avoid; }
  .ep-head, .fields tr, pre:not(.long) { break-inside: avoid; }
  .ep-head { display: flex; flex-wrap: wrap; align-items: center; gap: 2.5mm 3mm; }
  .ep-head h3 { flex-basis: 100%; font-size: 15pt; color: var(--forest); order: -1; }
  .m { font: 700 8pt/1 ui-monospace, Menlo, monospace; color: #fff; padding: 1.4mm 2.2mm; border-radius: 1.4mm; }
  .m-get { background: var(--forest); } .m-post { background: var(--orange); } .m-patch { background: #8a6d1d; } .m-delete { background: #b42318; }
  .p { font-size: 10pt; color: var(--ink); }
  .who { margin: 1.5mm 0 0; font-size: 9pt; color: var(--muted); }
  .fields { width: 100%; border-collapse: collapse; margin: 3mm 0 0; font-size: 9pt; }
  .fields th { text-align: left; font-weight: 600; color: var(--muted); border-bottom: 1px solid var(--line); padding: 1.2mm 2mm 1.2mm 0; }
  .fields td { border-bottom: 1px solid var(--mist); padding: 1.2mm 2mm 1.2mm 0; vertical-align: top; }
  .notes { margin: 3mm 0 0; padding-left: 4.5mm; font-size: 9.5pt; color: var(--ink); }
  .notes li { margin: .6mm 0; }
  .io { display: grid; grid-template-columns: repeat(auto-fit, minmax(70mm, 1fr)); gap: 4mm; margin-top: 3.5mm; }
  .io-label { margin: 0 0 1.4mm; font-size: 8.5pt; color: var(--muted); }
  .st { font-weight: 700; padding: .3mm 1.6mm; border-radius: 1mm; color: #fff; }
  .st-2 { background: var(--forest); } .st-4 { background: #b42318; }
  pre { margin: 0; background: var(--code); color: #dfe8de; border-radius: 2.4mm; padding: 3.5mm 4mm; font-size: 7.6pt; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
  pre i { font-style: normal; } pre .k { color: #9fd3b0; } pre .s { color: #f2c48d; } pre .n { color: #f59e6c; }

  /* Overview */
  .facts { display: grid; grid-template-columns: 34mm 1fr; gap: 2mm 6mm; margin: 6mm 0; font-size: 10pt; }
  .facts dt { color: var(--muted); } .facts dd { margin: 0; }
  .flow { display: flex; align-items: stretch; gap: 0; margin: 4mm 0 2mm; }
  .node { flex: 1; border: 1px solid var(--line); border-radius: 2.4mm; padding: 3mm; background: var(--mist); }
  .node code { display: block; color: var(--forest); font-weight: 700; font-size: 9pt; }
  .node span { font-size: 8.5pt; color: var(--muted); }
  .arrow { width: 7mm; align-self: center; height: 1px; background: var(--forest); position: relative; }
  .arrow::after { content: ""; position: absolute; right: -1px; top: -2px; border: 2.5px solid transparent; border-left: 4px solid var(--forest); }
  .aside { font-size: 9pt; color: var(--muted); margin: 0 0 6mm; }
  h4 { font-size: 11pt; margin: 7mm 0 2mm; color: var(--forest); }
  .index { width: 100%; border-collapse: collapse; font-size: 8.8pt; }
  .index td { border-bottom: 1px solid var(--mist); padding: 1.3mm 2mm 1.3mm 0; vertical-align: top; }
  .index td:first-child { width: 15mm; } .index .m { font-size: 7pt; }
  .end p { font-size: 10pt; }

  @page { size: A4; margin: 0; }
  @media screen {
    body { background: #eef0ea; }
    main { background: #fff; box-shadow: 0 0 0 1px var(--line); }
    .sec { break-before: auto; border-top: 8px solid #eef0ea; }
    .cover { height: auto; min-height: 297mm; }
  }
</style>
</head>
<body>
<main>
  <section class="cover">
    <div class="logo" role="img" aria-label="Human Intelligence"><img src="brand/logo-mark-white.png" alt=""><span class="word"><span class="name">Human Intelligence</span><span class="tag" lang="ar" dir="rtl"><i></i>بذكاء بشري حقيقي<i></i></span></span></div>
    <p class="kicker">API and implementation guide</p>
    <h1>From a request to work made by hand</h1>
    <p class="ar" lang="ar" dir="rtl">من الطلب إلى عملٍ أنجزه إنسان</p>
    <ul class="tags"><li>Accounts and people</li><li>Requests, offers and delivery</li><li>Community feed</li><li>Website and mobile apps</li></ul>
    <div class="phones">${phone('home', '/', 'tilt-l')}${phone('request', '/requests/wedding-speech', 'tilt-r')}</div>
    <p class="foot">${today}. Screens are from the live website at phone width. Every response in this guide is real, captured from the API with the sample data.</p>
  </section>

  <section class="sec" id="s0">
    <header class="sec-head"><p class="num">0</p><div><h2>Overview</h2><p class="ar" lang="ar" dir="rtl">نظرة عامة</p></div></header>
    <p class="lede" style="margin-top:7mm">Human Intelligence connects people who need something thought through with real people who do it by hand. This API is what the website and the mobile apps use for every action.</p>
    <dl class="facts">
      <dt>Base address</dt><dd><code>http://localhost:4000</code> while developing</dd>
      <dt>Format</dt><dd>JSON in and out. Photos are sent as <code>multipart/form-data</code>.</dd>
      <dt>Logging in</dt><dd>Sign up or log in once. The website keeps the <code>bb_token</code> cookie (send requests with <code>credentials: 'include'</code>). Apps keep the returned <code>token</code> and send <code>Authorization: Bearer &lt;token&gt;</code>. Sessions last 14 days.</dd>
      <dt>Errors</dt><dd><code>{ "error": "…" }</code>, plus <code>fields</code> when a form needs fixing. See section 8.</dd>
      <dt>Rate limits</dt><dd>600 calls per 15 minutes overall, 100 per 15 minutes for changes, 20 per 15 minutes for login and signup, and 20 new feed posts per hour. Over a limit you get <code>429</code>. Each answer has a <code>RateLimit</code> header showing what is left.</dd>
      <dt>Sample accounts</dt><dd><code>nora@humanintelligence.test</code> asks for help; <code>maya@</code>, <code>yusuf@</code>, <code>idris@</code>, <code>sofia@</code>, <code>ari@</code> and <code>june@</code> are helpers. The password is <code>${DEMO_PASSWORD}</code>.</dd>
      <dt>Postman</dt><dd>Import <code>Human-Intelligence-API.postman_collection.json</code> and run the folders in order; it saves tokens and ids for you.</dd>
    </dl>
    <h4>How a request moves</h4>
    ${lifecycle}
    ${endpoint(calls.find((c) => c.tpl === '/api/health')!)}
    <h4>Every endpoint</h4>
    <table class="index"><tbody>${indexRows.map((c) => `<tr><td><span class="m m-${c.method.toLowerCase()}">${c.method}</span></td><td><code>${esc(c.tpl.replace(/\{\{(\w+)\}\}/g, ':$1').split('?')[0])}</code></td><td>${esc(c.name)}</td><td>${c.section}</td></tr>`).join('')}</tbody></table>
  </section>

  ${Object.keys(sections).filter((n) => n !== '0').map(sectionPage).join('')}

  <section class="sec end">
    <header class="sec-head"><p class="num">${Object.keys(sections).length}</p><div><h2>Keeping this guide current</h2><p class="ar" lang="ar" dir="rtl">تحديث الدليل</p></div></header>
    <p>This guide, the Postman collection and its examples are generated from the API itself, so they never drift from the code.</p>
    <pre>cd server
npm run docs:screens   # new phone screenshots (website must be running on :3000)
npm run docs           # rebuilds doc/ from a fresh copy of the sample data</pre>
    <p>Not built yet: real card payments (approving work releases the held amount as a status, with no card charged), file attachments in messages, email delivery of notifications, and password reset emails.</p>
  </section>
</main>
</body>
</html>
`
writeFileSync(path.join(docDir, 'index.html'), html)
console.log(`Recorded ${calls.length} calls (${visible.length} in the guide). Wrote doc/index.html and the Postman files.`)
const failed = calls.filter((c) => !c.section.startsWith(S.errors) && (c.status ?? 500) >= 400)
if (failed.length) {
  console.error('Unexpected failures:', failed.map((c) => `${c.method} ${c.path} → ${c.status} ${JSON.stringify(c.response)}`))
  process.exit(1)
}
