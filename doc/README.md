# AQL API docs

| File | What it is |
|---|---|
| `AQL-API-Guide.pdf` | The full guide: every endpoint, with phone screens and real responses |
| `index.html` | The same guide as a web page, also served by the API at http://localhost:4000/doc |
| `AQL-API.postman_collection.json` | Postman collection: 59 requests in 13 folders, each with a real example response |
| `AQL-Local.postman_environment.json` | Postman environment with `baseUrl` = `http://localhost:4000` |
| `screens/` | Phone-width screenshots of the website used in the guide |

## Using the Postman collection

1. Start the API with fresh sample data: `cd server && npm run seed -- --reset && npm run dev`.
2. In Postman, import both JSON files and choose the **AQL Local** environment.
3. Run the folders in order (or use the collection runner). The log-in requests save the tokens, and each step saves the ids the next step needs (`requestId`, `proposalId`, `postId`, …).
4. For **Share a post with a photo**, pick an image file in the `photo` field first.

Sample accounts use the password `aql-demo`.

## Rebuilding

Everything here is generated from the running code, so it stays accurate:

```bash
cd server
npm run docs:screens   # new phone screenshots (website on :3000 and API with sample data; logs in as Nora)
npm run docs           # re-runs every endpoint on a fresh copy of the sample data and rebuilds this folder
```
