# Deploying Human Intelligence on Vercel

Human Intelligence is two Vercel projects from this one repository:

| Project | Root Directory | What it is |
|---|---|---|
| **human-intelligence-api** | `server` | The Express API, run as one serverless function |
| **human-intelligence** | `.` (the repository root) | The Next.js website and the Payload admin at `/admin` |

The browser only talks to the website. The website passes `/backend/*` on to the API (`app/backend/[...path]/route.ts`), so the login cookie belongs to the website's domain.

A serverless function has no disk that lasts. So data and photos live in hosted services:

- **Two Turso databases** (hosted SQLite): one for the API and one for the admin. They must be separate, because both have a `users` table.
- **One Vercel Blob store** for feed photos and admin uploads.

## 1. Create the storage

1. **Turso.** In Vercel go to **Storage → Create → Turso**, or use the Turso dashboard or CLI. Create two databases, `human-intelligence-api` and `human-intelligence-admin`. Pick a region close to where your functions will run (see step 5). For each, copy its URL (`libsql://…`) and create an auth token.
2. **Blob.** In Vercel go to **Storage → Create → Blob**. Name it `human-intelligence-photos`, then connect it to both projects once they exist. This sets `BLOB_READ_WRITE_TOKEN`.

Make two long random strings, one for `JWT_SECRET` and one for `PROXY_SECRET`:

```bash
openssl rand -base64 48
```

## 2. Deploy the API

1. In Vercel, **Add New → Project**, import the repository, and set **Root Directory** to `server`. Vercel detects Express. `server/vercel.json` runs `npm run build`, which compiles `src/` to `dist/`. `server/index.js` is the entry point.
2. Add these environment variables (Production):

| Name | Value |
|---|---|
| `JWT_SECRET` | the first random string |
| `DATABASE_URL` | the **API** database URL, `libsql://human-intelligence-api-….turso.io` |
| `DATABASE_AUTH_TOKEN` | its token |
| `BLOB_READ_WRITE_TOKEN` | set by connecting the Blob store |
| `PROXY_SECRET` | the second random string |
| `CORS_ORIGIN` | the website's address, e.g. `https://human-intelligence.vercel.app` (you can fill it in after step 3) |

If you add Turso through the Vercel integration, it sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` instead. Those work too.

3. Deploy. The tables are created on the first request. Check `https://<api-domain>/api/health`, which should answer `{"ok":true,…}`.

## 3. Add the sample data (optional)

From your own machine, point the seed script at the API database:

```bash
cd server
DATABASE_URL='libsql://human-intelligence-api-….turso.io' DATABASE_AUTH_TOKEN='…' npm run seed -- --reset
```

This loads the 12 sample people (password `human-demo`, e.g. `nora@humanintelligence.test`) and their requests, circles and posts. Skip it for a real launch, or run it with `--reset` again to start over. **`--reset` deletes everything in that database.**

## 4. Deploy the website

1. **Add New → Project**, import the same repository, and leave **Root Directory** as the repository root. Vercel detects Next.js.
2. Add these environment variables (Production):

| Name | Value |
|---|---|
| `API_URL` | the API's **production** address, e.g. `https://human-intelligence-api.vercel.app` (no trailing slash) |
| `PROXY_SECRET` | the same second random string as the API |
| `PAYLOAD_SECRET` | another long random string |
| `DATABASE_URL` | the **admin** database URL, `libsql://human-intelligence-admin-….turso.io` |
| `DATABASE_AUTH_TOKEN` | its token |
| `BLOB_READ_WRITE_TOKEN` | set by connecting the Blob store |

3. Deploy. On its first start, the admin builds its tables from `migrations/`. Open `/admin` and create the first admin account.
4. Put the website's final address into the API's `CORS_ORIGIN` and redeploy the API.

## 5. Check before sharing the link

- **Region.** Each database query is a network call to Turso, so run the functions near the databases. In each project go to **Settings → Functions → Function Region** and choose the region closest to your Turso databases.
- **Preview deployments.** Vercel protects previews with a login by default. The website calls the API from its server, so keep `API_URL` on the API's production address, or a custom domain, not a preview URL.
- **Try the full flow** on the live site: sign up, post a request, send an offer from a second account, accept it, add a photo to the feed. The photo's address should start with `https://…blob.vercel-storage.com/`.

## Good to know

- **Photos are limited to 4 MB.** Vercel refuses request bodies over 4.5 MB.
- **Rate limits are counted per server instance.** Vercel can run several copies of the API at once, so the limits are looser than on one server. For stricter limits, move the counters to a shared store such as Redis or Upstash.
- **Changing a Payload collection** needs a new migration before deploying: `npx payload migrate:create`.
- **Running locally** is unchanged. Without `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`, both apps use local SQLite files and the `server/uploads` folder. See `server/README.md`.
