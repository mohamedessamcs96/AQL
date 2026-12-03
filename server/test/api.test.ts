// End-to-end tests against a throwaway in-memory database.
// Run: npm test
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'
import type { Server } from 'node:http'

const uploads = mkdtempSync(path.join(tmpdir(), 'bb-uploads-'))
process.env.DB_PATH = ':memory:'
process.env.UPLOADS_DIR = uploads

const { createApp } = await import('../src/app.ts')

let server: Server
let base = ''

before(async () => {
  server = createApp().listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address()
  base = `http://localhost:${typeof address === 'object' && address ? address.port : 0}/api`
})

after(() => {
  server.close()
  rmSync(uploads, { recursive: true, force: true })
})

type Json = Record<string, any>

/** A tiny client that keeps its own session cookie, like a browser would. */
function client() {
  let cookie = ''
  return async (method: string, url: string, body?: Json): Promise<{ status: number; json: Json }> => {
    const res = await fetch(base + url, {
      method,
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    const text = await res.text()
    return { status: res.status, json: text ? JSON.parse(text) : {} }
  }
}

describe('accounts', () => {
  test('sign up, read my account, log out', async () => {
    const api = client()
    const signup = await api('POST', '/auth/signup', { name: 'Nadia', email: 'nadia@example.com', password: 'long-password' })
    assert.equal(signup.status, 201)
    assert.equal(signup.json.user.email, 'nadia@example.com')
    assert.equal(signup.json.user.password_hash, undefined)

    assert.equal((await api('GET', '/auth/me')).json.user.name, 'Nadia')
    assert.equal((await api('POST', '/auth/logout')).status, 204)
    assert.equal((await api('GET', '/auth/me')).status, 401)
  })

  test('logging out cancels the token, even a copy of it', async () => {
    const signup = await client()('POST', '/auth/signup', { name: 'Layla', email: 'layla@example.com', password: 'long-password' })
    const bearer = { authorization: `Bearer ${signup.json.token}` }
    assert.equal((await fetch(`${base}/auth/me`, { headers: bearer })).status, 200)

    assert.equal((await fetch(`${base}/auth/logout`, { method: 'POST', headers: bearer })).status, 204)
    assert.equal((await fetch(`${base}/auth/me`, { headers: bearer })).status, 401)

    // A fresh login still works and gets a new token.
    const login = await client()('POST', '/auth/login', { email: 'layla@example.com', password: 'long-password' })
    assert.notEqual(login.json.token, signup.json.token)
    assert.equal((await fetch(`${base}/auth/me`, { headers: { authorization: `Bearer ${login.json.token}` } })).status, 200)
  })

  test('changes are rate limited per account', async () => {
    const api = client()
    await api('POST', '/auth/signup', { name: 'Karim', email: 'karim@example.com', password: 'long-password' })
    const res = await fetch(`${base}/auth/me`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: `Bearer ${(await client()('POST', '/auth/login', { email: 'karim@example.com', password: 'long-password' })).json.token}` }, body: '{}' })
    assert.equal(res.status, 200)
    // draft-8 headers: "changes";r=<remaining>;t=<seconds>
    assert.match(res.headers.get('ratelimit') ?? '', /r=99;/)
  })

  test('rejects a weak password and a duplicate email', async () => {
    const api = client()
    const weak = await api('POST', '/auth/signup', { name: 'Omar', email: 'omar@example.com', password: 'short' })
    assert.equal(weak.status, 400)
    assert.equal(weak.json.fields[0].field, 'password')

    await api('POST', '/auth/signup', { name: 'Omar', email: 'omar@example.com', password: 'long-password' })
    const again = await client()('POST', '/auth/signup', { name: 'Omar 2', email: 'OMAR@example.com', password: 'long-password' })
    assert.equal(again.status, 409)
  })

  test('a wrong password gets the same answer as an unknown email', async () => {
    const wrong = await client()('POST', '/auth/login', { email: 'nadia@example.com', password: 'nope-nope' })
    const unknown = await client()('POST', '/auth/login', { email: 'ghost@example.com', password: 'nope-nope' })
    assert.equal(wrong.status, 401)
    assert.deepEqual(wrong.json, unknown.json)
  })
})

describe('a request from start to finish', () => {
  const asker = client()
  const brain = client()
  const other = client()
  let requestId = ''
  let offerId = ''

  before(async () => {
    await asker('POST', '/auth/signup', { name: 'Lina', email: 'lina@example.com', password: 'long-password' })
    await brain('POST', '/auth/signup', { name: 'Sam', email: 'sam@example.com', password: 'long-password', role: 'brain' })
    await other('POST', '/auth/signup', { name: 'Kai', email: 'kai@example.com', password: 'long-password', role: 'brain' })
  })

  test('post a request', async () => {
    const res = await asker('POST', '/requests', {
      title: 'Help me plan a quiet launch',
      type: 'A plan',
      brief: 'I make candles and want a calm three-month plan.',
      budget: 80,
      format: 'Written',
      due: 'Next week',
    })
    assert.equal(res.status, 201)
    assert.equal(res.json.request.status, 'open')
    requestId = res.json.request.id
    const market = await client()('GET', '/requests')
    assert.ok(market.json.requests.some((r: Json) => r.id === requestId))
  })

  test('you cannot make an offer on your own request', async () => {
    const res = await asker('POST', `/requests/${requestId}/proposals`, { coverNote: 'I would like to do this myself really.', price: 50, days: 3 })
    assert.equal(res.status, 403)
  })

  test('two people send offers; each only sees their own', async () => {
    const a = await brain('POST', `/requests/${requestId}/proposals`, { coverNote: 'I will sketch it on paper first, then type.', price: 70, days: 4 })
    const b = await other('POST', `/requests/${requestId}/proposals`, { coverNote: 'I ran a small shop for ten years, happy to help.', price: 90, days: 2 })
    assert.equal(a.status, 201)
    assert.equal(b.status, 201)
    offerId = a.json.proposal.id

    assert.equal((await brain('GET', `/requests/${requestId}/proposals`)).json.proposals.length, 1)
    assert.equal((await asker('GET', `/requests/${requestId}/proposals`)).json.proposals.length, 2)
  })

  test('only the asker can accept, and the other offer is declined', async () => {
    assert.equal((await brain('POST', `/proposals/${offerId}/accept`)).status, 403)
    const res = await asker('POST', `/proposals/${offerId}/accept`)
    assert.equal(res.status, 200)
    assert.equal(res.json.request.status, 'in_progress')
    assert.equal(res.json.request.brain.name, 'Sam')
    assert.equal(res.json.request.budget, 70)
    const offers = (await asker('GET', `/requests/${requestId}/proposals`)).json.proposals
    assert.deepEqual(offers.map((o: Json) => o.status).sort(), ['accepted', 'declined'])
  })

  test('only the helper can deliver; only the two of them can read it', async () => {
    assert.equal((await other('POST', `/requests/${requestId}/deliver`, { delivery: 'Not my job to deliver.' })).status, 403)
    const res = await brain('POST', `/requests/${requestId}/deliver`, { delivery: 'Here is the plan, with scans of my notes.' })
    assert.equal(res.json.request.status, 'delivered')
    assert.equal((await other('GET', `/requests/${requestId}/delivery`)).status, 403)
    assert.match((await asker('GET', `/requests/${requestId}/delivery`)).json.delivery, /scans/)
  })

  test('approving saves a review and updates the helper’s profile', async () => {
    const res = await asker('POST', `/requests/${requestId}/complete`, { stars: 4, text: 'Clearly written by hand.', feltHuman: true })
    assert.equal(res.json.request.status, 'completed')
    const me = (await brain('GET', '/auth/me')).json.user
    const profile = (await client()('GET', `/people/${me.id}`)).json
    assert.equal(profile.person.jobs, 1)
    assert.equal(profile.person.rating, 4)
    assert.equal(profile.reviews[0].feltHuman, true)
    assert.equal((await asker('POST', `/requests/${requestId}/complete`, { stars: 5, feltHuman: true })).status, 409)
  })
})

describe('community feed', () => {
  const api = client()
  before(() => api('POST', '/auth/signup', { name: 'Rana', email: 'rana@example.com', password: 'long-password' }))

  test('post, filter by kind, leaf and un-leaf', async () => {
    const created = await api('POST', '/posts', { kind: 'Walk', text: 'Forty minutes by the river, no phone.' })
    assert.equal(created.status, 201)
    await api('POST', '/posts', { kind: 'Question', text: 'What did your grandparents make by hand?' })

    const walks = (await client()('GET', '/posts?kinds=Walk')).json
    assert.ok(walks.posts.every((p: Json) => p.kind === 'Walk'))
    assert.equal(walks.counts.Walk, 1)

    const id = created.json.post.id
    assert.equal((await api('POST', `/posts/${id}/leaf`)).json.post.leaves, 1)
    assert.equal((await api('POST', `/posts/${id}/leaf`)).json.post.leaves, 0)
  })

  test('rejects unknown post kinds', async () => {
    assert.equal((await api('POST', '/posts', { kind: 'Ad', text: 'Buy now' })).status, 400)
    assert.equal((await client()('GET', '/posts?kinds=Ad')).status, 400)
  })
})

describe('messages, notifications and money', () => {
  const asker = client()
  const helper = client()
  const stranger = client()
  let requestId = ''
  let helperId = ''

  before(async () => {
    await asker('POST', '/auth/signup', { name: 'Mona', email: 'mona@example.com', password: 'long-password' })
    helperId = (await helper('POST', '/auth/signup', { name: 'Sami Noor', email: 'sami@example.com', password: 'long-password', role: 'brain' })).json.user.id
    await stranger('POST', '/auth/signup', { name: 'Zed', email: 'zed@example.com', password: 'long-password' })
    requestId = (await asker('POST', '/requests', { title: 'Plan my garden', type: 'A plan', brief: 'A small balcony garden that survives the summer heat.', budget: 100, format: 'Written', due: '2030-01-01' })).json.request.id
  })

  test('an offer notifies the asker', async () => {
    await helper('POST', `/requests/${requestId}/proposals`, { coverNote: 'I grow herbs on a tiny balcony myself, happy to help.', price: 100, days: 3 })
    const notes = (await asker('GET', '/me/notifications')).json
    assert.equal(notes.unread, 1)
    assert.equal(notes.notifications[0].kind, 'offer')
    assert.equal(notes.notifications[0].data.name, 'Sami')
    assert.equal((await asker('POST', '/me/notifications/read')).status, 204)
    assert.equal((await asker('GET', '/me/notifications')).json.unread, 0)
  })

  test('the asker and someone who offered can talk; others cannot', async () => {
    assert.equal((await asker('POST', `/requests/${requestId}/messages`, { text: 'Hi! Do you know about succulents?', with: helperId })).status, 201)
    assert.equal((await helper('POST', `/requests/${requestId}/messages`, { text: 'Yes, they are perfect for heat.' })).status, 201)
    assert.equal((await stranger('POST', `/requests/${requestId}/messages`, { text: 'Hello?' })).status, 403)

    const threads = (await asker('GET', '/me/threads')).json.threads
    assert.equal(threads.length, 1)
    assert.equal(threads[0].unread, 1)
    const thread = (await asker('GET', `/requests/${requestId}/messages?with=${helperId}`)).json
    assert.equal(thread.messages.length, 2)
    assert.equal(thread.messages[0].mine, true)
    assert.equal((await asker('GET', '/me/threads')).json.threads[0].unread, 0)
  })

  test('accepting holds the money; approving releases 90% to the helper', async () => {
    const offer = (await asker('GET', `/requests/${requestId}/proposals`)).json.proposals[0]
    await asker('POST', `/proposals/${offer.id}/accept`)
    assert.equal((await asker('GET', '/me/wallet')).json.held, 100)
    assert.equal((await helper('GET', '/me/wallet')).json.comingIn, 90)

    await helper('POST', `/requests/${requestId}/deliver`, { delivery: 'Six plants, a watering plan and a sketch.' })
    await asker('POST', `/requests/${requestId}/complete`, { stars: 5, feltHuman: true })
    const wallet = (await helper('GET', '/me/wallet')).json
    assert.equal(wallet.earnedThisMonth, 90)
    assert.equal((await asker('GET', '/me/wallet')).json.held, 0)
    assert.ok((await helper('GET', '/me/notifications')).json.notifications.some((n: Json) => n.kind === 'approved' && n.data.amount === 90))
  })

  test('a dispute holds the payment and tells the helper', async () => {
    const id = (await asker('POST', '/requests', { title: 'A second balcony plan', type: 'A plan', brief: 'Another small plan, this time for the shady side.', budget: 50, format: 'Written', due: '2030-01-01' })).json.request.id
    await helper('POST', `/requests/${id}/proposals`, { coverNote: 'Shade plants are my favourite thing to plan for.', price: 50, days: 2 })
    const offer = (await asker('GET', `/requests/${id}/proposals`)).json.proposals[0]
    await asker('POST', `/proposals/${offer.id}/accept`)
    assert.equal((await helper('POST', `/requests/${id}/dispute`, { reason: 'late', text: 'The helper cannot open a dispute.' })).status, 403)
    const opened = await asker('POST', `/requests/${id}/dispute`, { reason: 'late', text: 'Nothing has arrived and the date has passed.' })
    assert.equal(opened.json.request.status, 'disputed')
    assert.equal((await asker('GET', '/me/wallet')).json.held, 50)
    assert.ok((await helper('GET', '/me/notifications')).json.notifications.some((n: Json) => n.kind === 'disputed'))
  })
})

describe('practices and circles', () => {
  const api = client()
  before(async () => {
    await api('POST', '/auth/signup', { name: 'Ola', email: 'ola@example.com', password: 'long-password' })
    const { db } = await import('../src/db.ts')
    await db.prepare(`INSERT INTO practices (slug, title, category, minutes, seeds, icon, why, how) VALUES ('walk', 'Walk', 'Body', 30, 15, 'shoe', 'Thinking.', '[]')`).run()
    await db.prepare(`INSERT INTO circles (id, name, focus, blurb, challenge_title, challenge_goal, challenge_unit) VALUES ('walkers', 'Walkers', 'Walking', 'We walk.', 'Walk 30 km', 30, 'km')`).run()
  })

  test('logging a practice plants seeds once a day and builds a streak', async () => {
    const day = (d: number) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10)
    assert.equal((await api('POST', '/practices/walk/log', { day: day(1) })).status, 201)
    const today = await api('POST', '/practices/walk/log', { day: day(0) })
    assert.equal(today.json.roots.streak, 2)
    assert.equal(today.json.roots.seeds, 30)
    assert.equal((await api('POST', '/practices/walk/log', { day: day(0) })).status, 409)
  })

  test('join a circle, add progress, share a post in it', async () => {
    assert.equal((await api('POST', '/circles/walkers/progress', { amount: 5 })).status, 403)
    assert.equal((await api('POST', '/circles/walkers/join')).json.circle.members, 1)
    assert.equal((await api('POST', '/circles/walkers/progress', { amount: 5 })).json.circle.challenge.done, 5)
    await api('POST', '/posts', { kind: 'Walk', text: 'Five km before breakfast.', circle: 'walkers' })
    const page = (await client()('GET', '/circles/walkers')).json
    assert.equal(page.posts.length, 1)
    assert.equal(page.posts[0].circle.name, 'Walkers')
    assert.equal((await api('POST', '/posts', { kind: 'Walk', text: 'Nowhere circle', circle: 'nope' })).status, 404)
  })
})
