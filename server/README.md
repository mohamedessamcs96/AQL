# Human Intelligence API

The backend for Human Intelligence: Node.js + Express 5 + SQLite. Locally the data is a SQLite file; on Vercel it is [Turso](https://turso.tech) (hosted SQLite), through the same `@libsql/client`. Locally Node runs the TypeScript directly; for Vercel, `npm run build` compiles it to `dist/`. Deploying: see [DEPLOY.md](../DEPLOY.md).

## Run it

Requires Node 22.13 or newer (tested on Node 24).

```bash
cd server
npm install
cp .env.example .env      # then set JWT_SECRET to a long random string
npm run seed -- --reset   # fresh sample data (see "Sample data" below)
npm run dev               # http://localhost:4000, restarts on save
npm test                  # end-to-end tests on a throwaway database
```

From the project root you can also run `npm run api` and `npm run api:test`.

## Sample data

`npm run seed -- --reset` rebuilds every table and fills it with a believable, working marketplace. Every number the website shows (jobs, ratings, members, seeds, leaves, money) is worked out from these rows, never typed in.

- **12 people.** Helpers: `maya@humanintelligence.test`, `idris@…`, `sofia@…`, `ari@…`, `june@…`, `yusuf@…`. Askers: `nora@…`, `omar@…`, `lina@…`, `hana@…`, `tom@…`, `rania@…`. Every account uses the password `human-demo`.
- **26 finished jobs with reviews**, so profiles have real history.
- **11 live requests**, including Nora's at every stage: one open with 3 offers to choose from, two in progress, and one delivered and waiting for her approval.
- **Conversations, notifications, 6 circles with members and weekly challenges, 10 feed posts with leaves, 12 practices with logs** (Nora has a 6-day streak), **news and articles**.

Best accounts to try: **Nora** (asks for help) and **Maya** or **Idris** (helpers).

## Settings (`server/.env`)

| Name | Default | What it does |
|---|---|---|
| `PORT` | `4000` | Port the API listens on |
| `JWT_SECRET` | a dev-only value | Signs login sessions. **Required** when `NODE_ENV=production` |
| `CORS_ORIGIN` | `http://localhost:3000` | The website address(es) allowed to call the API, comma-separated |
| `DATABASE_URL` | none | A Turso database (`libsql://…`). When set, it is used instead of `DB_PATH`. `TURSO_DATABASE_URL` also works |
| `DATABASE_AUTH_TOKEN` | none | The Turso token. `TURSO_AUTH_TOKEN` also works |
| `DB_PATH` | `data/borrowbrains.sqlite` | The local database file (`:memory:` for tests) |
| `BLOB_READ_WRITE_TOKEN` | none | When set, feed photos go to Vercel Blob instead of `UPLOADS_DIR` |
| `UPLOADS_DIR` | `uploads` | Where feed photos are saved locally |
| `PROXY_SECRET` | none | Shared with the website. Lets it pass on each visitor's IP address (`x-client-ip`), so rate limits count visitors rather than the website's server |

## How logging in works

`signup` and `login` set an `httpOnly` cookie called `bb_token` (14 days). The website calls the API with `credentials: 'include'`. Both responses also return `token`. Mobile apps and scripts keep it and send `Authorization: Bearer <token>` instead. Passwords are hashed with bcrypt. Every token has its own id: `logout` cancels that token on the server, so even a copied token stops working at once.

## Rate limits

| What | Limit | Counted by |
|---|---|---|
| Every `/api` call | 600 per 15 minutes | account if logged in, otherwise IP |
| Changes (POST, PATCH, DELETE) | 100 per 15 minutes | account if logged in, otherwise IP |
| Login and signup | 20 tries per 15 minutes | IP |
| New feed posts | 20 per hour | account (checked before a photo is saved) |

Over a limit the API answers `429` with `{ "error": "…" }`. Every response carries a `RateLimit` header showing what's left.

## Endpoints

All responses are JSON. Errors look like `{ "error": "…" }`, and validation errors add `fields: [{ field, message }]`.

### Accounts
| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/api/auth/signup` | anyone | `{ name, email, password, role? }`, where role is `client`, `brain` or `both` |
| POST | `/api/auth/login` | anyone | `{ email, password }` |
| POST | `/api/auth/logout` | anyone | Clears the cookie and cancels the token |
| GET | `/api/auth/me` | logged in | Your account, including your email |
| PATCH | `/api/auth/me` | logged in | Any of `name, headline, location, bio, skills, rate, role, interests, habit, prefs` |

### People
| Method | Path | Notes |
|---|---|---|
| GET | `/api/people?q=&skill=` | Helpers. `jobs` and `rating` are worked out from real reviews |
| GET | `/api/people/:id` | Profile, their latest 20 reviews and up to 12 finished jobs |

### Requests and offers
A request moves `open → in_progress → delivered → completed`, or `open → cancelled`. The asker can open a dispute while it is `in_progress` or `delivered`, which makes it `disputed`.

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/api/requests?status=&type=&q=&mine=asked\|working` | anyone (`mine` needs login) | The market shows `open` by default |
| GET | `/api/requests/:id` | anyone | With a login, `viewer` says how you relate to it (`asker`, `helper`, `offered`) |
| POST | `/api/requests` | logged in | `{ title, type, brief, budget, format, due }` |
| PATCH | `/api/requests/:id` | the asker, while open | Any of those fields |
| POST | `/api/requests/:id/cancel` | the asker, while open | Declines waiting offers |
| GET | `/api/requests/:id/proposals` | logged in | The asker sees all offers; a helper sees only their own |
| POST | `/api/requests/:id/proposals` | a helper, not the asker | `{ coverNote, price, days }`, one per helper |
| POST | `/api/proposals/:id/accept` | the asker | Starts the work, declines the other offers, and sets the price |
| POST | `/api/proposals/:id/withdraw` | the helper | While still waiting |
| POST | `/api/requests/:id/stage` | the helper | `{ stage: 0-3 }`: Matched, Thinking, Polishing, Delivered |
| POST | `/api/requests/:id/deliver` | the helper | `{ delivery }` |
| GET | `/api/requests/:id/delivery` | the asker or the helper | |
| POST | `/api/requests/:id/complete` | the asker | `{ stars, text?, feltHuman }`: approves the work and saves a review |
| POST | `/api/requests/:id/dispute` | the asker | `{ reason, text }`; reason is `not-human`, `not-what-i-asked`, `late` or `other` |
| GET | `/api/requests/:id/messages?with=` | the asker or someone who offered | The conversation; reading it marks it read |
| POST | `/api/requests/:id/messages` | the asker or someone who offered | `{ text, with? }`; the asker says which helper with `with` |

`due` is a date (`YYYY-MM-DD`) or `Flexible`.

### You
| Method | Path | Notes |
|---|---|---|
| GET | `/api/me/work` | What you asked for, what you are doing, and your waiting offers |
| GET | `/api/me/threads` | Your conversations, newest first, with unread counts |
| GET | `/api/me/notifications` | Latest 30 and the unread count. `kind` + `data` are turned into a sentence by the website |
| POST | `/api/me/notifications/read` | `{ ids? }`; all of them when left out |
| GET | `/api/me/wallet` | Held, earned this month, coming in, and every entry. Helpers keep 90% |
| GET | `/api/me/roots?today=` | Seeds, streak and the last 7 days of practice |

Notifications are created for: a new offer, your offer accepted or not chosen, a new stage, a delivery, an approval, a dispute, a message (one per conversation until read) and a leaf on your post.

### Practices, circles, news
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/api/practices` | anyone | |
| GET | `/api/practices/:slug` | anyone | Adds `peopleThisWeek` and `doneToday` |
| POST | `/api/practices/:slug/log` | logged in | `{ note?, day? }`; once per practice per day, plants its seeds |
| GET | `/api/circles` | anyone | Members, faces and this week's challenge progress |
| GET | `/api/circles/:id` | anyone | The circle and its posts |
| POST | `/api/circles/:id/join` · `/leave` | logged in | |
| POST | `/api/circles/:id/progress` | members | `{ amount }` towards the challenge |
| GET | `/api/news?topic=` | anyone | Platform, Community, Field notes or Practices |
| GET | `/api/articles` | anyone | |

`format` is one of `Written`, `Handwritten scan`, `Voice note` or `Video call`.

### Community feed
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/api/posts?kinds=Walk,Question&before=&limit=` | anyone | Newest first. Returns `posts`, `counts` per kind, and `next` (pass it back as `before` for the next page) |
| POST | `/api/posts` | logged in | Form data: `kind`, `text`, optional `circle` (a circle id), optional `photo` (JPEG, PNG, WebP or GIF, up to 5 MB, checked by its content) |
| DELETE | `/api/posts/:id` | the author | Also deletes the photo file |
| POST | `/api/posts/:id/leaf` | logged in | Likes the post, or takes the like back |

Kinds: `Made by hand`, `Book note`, `Walk`, `Question`, `Milestone`.

Photos are up to 4 MB (Vercel refuses larger request bodies). Locally they are served from `/uploads/<file>`; on Vercel `photoUrl` is a full Vercel Blob address. Seeded posts point at the website's own `/images/...` files.

### Other
`GET /api/health` returns `{ ok: true }`.

## How the website connects

The website (Next.js, port 3000) passes `/backend/*` on to this API (`app/backend/[...path]/route.ts`), and rewrites `/uploads/*` to it. So the browser only ever talks to one address and the `bb_token` cookie belongs to the website. With `PROXY_SECRET` set on both, the website adds the visitor's IP address. Server-rendered pages read that cookie and send it as a Bearer token (see `app/(frontend)/lib/api.ts`); forms in the browser call `/backend/api/...` (see `lib/client.ts`). Set `API_URL` on the website if the API is not on `http://localhost:4000`.

## Not built yet
- Real card payments: "held" and "released" are worked out from the request status; no card is charged.
- Attachments in messages, email delivery of notifications, and password reset emails.
- A screen for the team to resolve disputes.
- The Payload CMS admin (`/admin` on the website) uses its own database, separate from this API.
