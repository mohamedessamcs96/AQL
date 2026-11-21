# Borrow Brain: brainstorm and plan

> A marketplace for human thinking, plus a quiet place to keep your own mind strong.
> It works like Upwork, except every job has to be done by a human brain.

---

## 1. The idea in one paragraph

People post things they want a **real person** to think through: a plan, an idea, a book summary, honest feedback, a letter, a decision. Other people ("Brains") take the job, do it by hand and in their own voice, and get paid. Alongside the marketplace, the app brings back **the things people did for their minds and bodies before AI**: reading paper books, handwriting, memorising, walking, mental maths, writing letters, being in nature. There is also a **news feed** where people share what they made, read and noticed.

Three pillars:

| Pillar | What it is | Tree metaphor |
|---|---|---|
| **Market** | Post requests, hire people, deliver work, get paid | **Trunk**: the strong core |
| **Roots** | Daily pre-AI habits for brain and health | **Roots**: what keeps you grounded |
| **Grove** | News feed, groups, circles, messages | **Branches & leaves**: people growing together |

Your profile is your **Tree**. It grows a ring for every finished job, habit streak and helpful post. Growth you can see makes progress feel human and slow, not gamified and loud.

---

## 2. Who uses it

| Role | Wants | Already in code? |
|---|---|---|
| **Asker** (client) | Get thoughtful human work done | `client` in `Users.role` |
| **Brain** (freelancer) | Earn from thinking, build a reputation | `brain` |
| **Grove keeper** (group manager) | Run a reading circle, walking club or idea group | `manager` |
| **Human reviewer** | Check that the work is human, settle disputes | `reviewer` |
| **Admin** | Moderation and payments | `admin` |

One account can be both Asker and Brain, like on Upwork. Switching roles should be a toggle in the header, not a separate account.

---

## 3. What exists now and what to change

The Payload collections are a decent starting point. The frontend (one `page.tsx` with a request composer and greeting) is not.

### Keep, with edits
- **`Users`**: rename `movementPoints` to `seeds`, a general currency earned from Roots habits. Add `location`, `languages`, `hourlyRate`, `availability`, `portfolio[]`, `isVerifiedHuman`, `treeRings` (computed). Replace the `skills` text array with a relation to **Tags**.
- **`Requests`** (`Work.ts`): add `deliveryFormat` (written, handwritten scan, voice, video call), `proposals` (new collection), `attachments`, `visibility` (public or invite-only) and `milestones[]`. Expand `type` to: ideas, plan, book summary, research, feedback/critique, writing (letters, speeches), tutoring, decision help, translation by hand, "talk it through" call, other.
- **`Disputes`**: keep as is.
- **`FeedPosts`**: add `kind` (made-by-hand, book note, walk, question, news, milestone), `likes`, `comments`, `group`. Rename `humanScore` to `humanProof` (see section 6).
- **`Groups`**: rename to **Circles**. Expand `focus` to books, ideas, planning, movement, writing, memory, chess/puzzles, gardening/nature, languages.
- **`Messages`**: keep, and add `attachments`.
- **`Consultations`**: merge into Requests as the "talk it through" type. A video call is just a delivery format.
- **`ActivitySessions`**: expand into **RootsLogs**. See below.

### Add
- **`Proposals`**: a Brain bids on a Request. Fields: `request`, `brain`, `coverNote`, `price`, `days`, `status`.
- **`Reviews`**: two-way ratings after a job is done. Fields: `stars`, `text`, `wasItHuman` (the Asker confirms).
- **`Practices`**: the library of pre-AI habits. Fields: title, category, how-to, time needed, illustration.
- **`RootsLogs`** (replaces ActivitySessions): `user`, `practice`, `minutes`, `note`, `photo` (optional proof, such as a page of handwriting or a walk photo) and `seedsEarned`.
- **`Comments`**: on feed posts.
- **`Notifications`**.
- **`Articles` / News**: editorial "Field notes", long-form pieces on thinking, attention and health.

### Remove or fix
- The `.figma` / `buildFigmaConfig` dependency only gives us problems. Move to plain Payload with SQLite or Postgres so the admin works.
- The current home page tries to do everything at once. Split it into the pages listed in section 5.

---

## 4. The "Roots" library (pre-AI habits)

Each one is a card with a hand-drawn illustration, a short "why it helps", a timer or log button and an optional proof photo. Logging one earns **seeds** 🌱.

**Mind**
- Read 20 pages of a paper book
- Handwrite a journal page
- Memorise a poem or a phone number
- Mental maths warm-up (no calculator)
- Write a letter to someone, then actually post it
- Learn 5 words in a new language from a dictionary
- Chess, crosswords, sudoku on paper
- Draw something from life
- Navigate somewhere new with a paper map

**Body**
- Walk with no headphones
- Run, cycle or swim
- Stretch or do yoga for 10 minutes
- Cook a meal from a written recipe
- Sleep: a screens-off hour before bed

**Nature & people**
- Sit under a tree for 15 minutes
- Garden, or care for a plant
- Call (don't text) a friend or relative
- Eat a meal with no phone at the table

Weekly **Roots challenges** run per Circle, for example "Walk 30 km together this week".

Seeds can be spent on lower platform fees, boosting a request, or planting a real tree through a partner. That last one ties the brand to the metaphor.

---

## 5. Pages

> A visual version of this list is in `pages.html`.

### Public (signed out)
1. **Landing**: what it is, the three pillars, how it works in 3 steps, featured Brains, a "Post a request" button.
2. **How it works**: separate sections for Askers and Brains, the human-proof promise, fees.
3. **Sign up / Log in**: choose Asker, Brain or both.
4. **Onboarding**: name, photo, interests, skills (for Brains), and a first Roots habit to plant.

### Market (Trunk)
5. **Home / Dashboard**: today's Roots habit, your active jobs, new matching requests, Grove highlights.
6. **Browse requests** (for Brains): filters for type, budget, delivery format, deadline and language.
7. **Request detail**: brief, budget, Asker profile and rating, proposals count, "Send proposal".
8. **Post a request** (for Askers): a guided 4-step form (what, how you want it delivered, budget and deadline, review).
9. **Find Brains**: search people by skill, with cards showing photo, headline, rating, rate and tree rings.
10. **Brain profile**: their Tree, bio, skills, portfolio, reviews, Roots streaks and a "Hire" button.
11. **Proposals**: for the Asker to compare bids side by side.
12. **Workroom** (one per job): messages, files, milestones, delivery, human-proof upload, accept/request changes, and escrow status.
13. **Review & pay**: stars, a review, "this felt human ✓", and release payment.
14. **Disputes**: open one, follow its status, see the reviewer's decision.

### Roots
15. **Roots home**: today's suggested practice, streak calendar (leaves filling a branch), seeds balance.
16. **Practice library**: grid of habits by category.
17. **Practice detail + log**: how-to, timer, note, optional photo.
18. **Challenges**: weekly group challenges and a progress bar.

### Grove (community)
19. **Feed**: posts from people and Circles you follow. Post types are made-by-hand, book note, walk, question and milestone. You can like, comment and save.
20. **Field notes / News**: editorial articles about attention, memory and health, plus platform news.
21. **Circles**: browse and join groups.
22. **Circle page**: members, feed, challenge, events.
23. **Messages**: inbox.
24. **Notifications**.

### You
25. **My Tree** (own profile): rings, stats and an edit button.
26. **Wallet**: earnings, payments, escrow and seeds.
27. **Settings**: account, notifications, role toggle and privacy.

### Staff
28. **Reviewer queue**: flagged deliveries and disputes. This lives in the Payload admin, not the app.

---

## 6. Proving work is human (be honest about it)

AI detectors are unreliable, and a single "AI score" will wrongly accuse real people. Use **process evidence** instead of one score:

- **Brain's choice of proof**: a photo of handwritten notes or drafts, a short voice note explaining the reasoning, or the draft history if written in the built-in editor.
- **Asker confirms** "this felt human" at review time. That builds reputation over time.
- **Human reviewers** step in only on disputes or flags.
- Show it on profiles as **"Verified human · 42 jobs"**, not as a percentage.

This means `humanCheck.score` should become optional, and `verdict` should be decided by reviewers, not a model.

---

## 7. UI / UX direction

### Feeling
Warm, calm and handmade, like a well-kept notebook in a park. It should feel slow and trustworthy, not like a tech product. **It should feel made by people, not by AI.**

### Colour

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#FFFFFF` | Main background |
| `--paper-2` | `#F6FAF7` | Cards and sections |
| `--mint-100` | `#E7F6EE` | Soft highlights, selected states |
| `--mint-300` | `#BFE8D3` | Tags, progress fill, illustrations |
| `--leaf` | `#3FA66B` | Primary buttons, links |
| `--forest` | `#1F5E3B` | Headings, hover state of primary, footer |
| `--ink` | `#1E2B23` | Body text (dark green-black, not pure black) |
| `--bark` | `#7A6650` | Rare accent: tree trunks, the seed icon, dates |
| `--line` | `#DCEAE1` | Borders |
| `--berry` | `#C8553D` | Errors only |

Use 80% white, 15% mint, 5% strong green. Dark mode is "night forest": `#0F1A14` background, mint text accents.

### Type
The fonts are already set up in `styles.css`. Keep them:
- **Instrument Serif** for big headings: bookish and human.
- **DM Sans** for UI and body text.
- **Caveat** (handwriting) used sparingly for notes in the margin, streak labels and "written by hand" badges.

### Shapes and details
- Soft rounded corners (12–16px) and organic blob shapes behind illustrations. Avoid perfect gradients.
- **Hand-drawn line illustrations** of trees, leaves, books and walking people, in mint and forest. Put a small tree in the empty states, the hero, the profile and the 404 page ("This path is overgrown").
- **Tree rings** as the profile reputation graphic.
- Leaves for likes 🍃 instead of hearts. Seeds 🌱 for points.
- A light paper texture on the landing hero only.
- Real photos of real people and hands (writing, walking, reading). No 3D blobs or stock "AI brains".

### Things to avoid (they read as "AI product")
- Sparkle ✨ icons, purple/blue gradients, glowing orbs, chatbot bubbles.
- Copy like "Supercharge your productivity".
- Perfectly symmetrical illustrations, and dense dashboards full of numbers.

### Voice
Plain, kind and short. For example: "What do you need a person to think about?", "Take a walk. We'll be here.", "Planted 3 days in a row 🌱".

### Navigation
- **Mobile** (the PWA already exists): a bottom bar with Home · Market · Roots · Grove · Me.
- **Desktop**: a left sidebar with the same five, plus a "Post a request" button at the top.

### Accessibility
Text is at least 4.5:1 contrast. `--leaf` on white passes for large text and buttons; use `--forest` for small green text. The keyboard bypass links that already exist stay in.

---

## 8. Build order

| Phase | Scope |
|---|---|
| **0. Fix base** | Drop the Figma config, get the Payload admin running, set up design tokens and AppShell with the new nav |
| **1. Market MVP** | Landing, auth, onboarding, post request, browse, request detail, proposals, workroom, review. Payments faked (escrow status only) |
| **2. Roots** | Practices library, logging, streaks, seeds |
| **3. Grove** | Feed, comments, circles, messages, notifications |
| **4. Trust & money** | Real payments (Stripe Connect), human-proof flow, disputes UI, reviewer queue |
| **5. Polish** | Illustrations, dark mode, field notes/news, challenges, tree planting |

---

## 9. Open questions for you

1. Does money go through the app (escrow, fees), or is phase 1 free and trust-based?
2. Are calls in-app or Google Meet links? The current code uses Meet.
3. Should seeds be able to buy anything real, such as fee discounts or planted trees?
4. Is there a single language at launch, or Arabic + English (RTL support)?
5. Should Brains be vetted before they can take paid work?
