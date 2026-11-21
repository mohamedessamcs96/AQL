# Borrow Brain: minimalist redesign plan

> **Goal:** make it calm, quiet, and clearly a **website**, not an app.
> It should feel like a walk in a wood, and it should be obvious that real human minds are doing the work.

This plan replaces the visual and structural parts of `PLAN.md`. The product idea (Market, Roots, Grove) stays.

---

## 1. Principles

1. **Website, not app.** People read pages, scroll and follow links. There's no app chrome.
2. **Fewer things on every screen.** Each page has one job and one main action.
3. **Calm like trees.** There's a lot of white space, a slow rhythm, and soft green. Nothing flashes or counts up.
4. **Human made, visibly.** Every piece of work shows the person and the process behind it.
5. **Remove before adding.** If something isn't needed, it goes.

---

## 2. Website, not app: the most important change

The current build looks like a dashboard: a sidebar, a bottom tab bar, cards everywhere, badges and streak widgets. To make it read as a website, change the following.

| Now (app-like) | Change to (website-like) |
|---|---|
| Left sidebar with nav and a profile box | **One top bar**: logo on the left, 4–5 text links, then "Log in" and one button |
| Bottom tab bar on mobile | **Remove.** On mobile, a simple "Menu" link opens a full-screen list of links |
| Sticky header with search, message and bell icons | Header scrolls away normally. Messages and notifications live inside the account pages, not in the header |
| A "Home" dashboard after login | **No dashboard.** After login you land on the normal front page, with a small "Your work" link in the header |
| Grids of rounded cards everywhere | **Lists and text.** Use simple rows with a thin divider. Use cards only where an item has an image |
| Pill chips and colored badges | Plain small-caps labels, such as `BOOK SUMMARY · €60` |
| Floating "+" button, many buttons per screen | **One button per page.** Everything else is a text link |
| Counters (unread, streak, seeds) shown everywhere | Show them only on the person's own account page |
| Animations (pop, sway, rise) | Remove. At most, a slow fade on page load |
| Full-bleed colored panels | White pages. Mint only as a thin rule or one quiet section band |
| Page widths that fill the screen | A **reading column**: about 680px for text and 1080px max for lists |
| Footer as an afterthought | A **real footer**: sitemap, about, the human promise, and contact |

**Rules of thumb**
- Every page has a readable URL and a proper `<title>`, and can be shared as a link.
- Pages are long and scroll. Don't use panels, tabs inside tabs, or modals.
- Text links are underlined on hover. Use the browser's normal back and forward navigation.
- Drop the PWA install prompts and the offline service worker. A website doesn't need them, and they make it feel like an app.

---

## 3. Logo

```
   ⟨mark⟩  Borrow Brain
           powered by human intelligence
```

**The mark is a brain-tree.** It's a single line drawing of a tree whose canopy is a brain: two rounded hemispheres with a few soft folds, a short trunk, and three small roots. One idea carries both themes: **the human mind grows like a tree.**

- **Style:** a single continuous line about 1.5px thick, like a pen drawing. There's no fill and no app-icon tile.
- **Colors:** forest green on white, or white on forest for the footer and favicon.
- **Wordmark:** "Borrow Brain" in the serif (Instrument Serif), forest green.
- **Tagline:** "powered by human intelligence", in small DM Sans letters with letter-spacing, muted green-grey. It always sits **under** the wordmark, left-aligned to it.
- **Sizes:**
  - **Header:** mark at 28px, wordmark at 22px, tagline at 11px.
  - **Favicon:** the mark only.
  - **Footer:** a larger version.
- **Name:** use **"Borrow Brain"** everywhere. The current code says "Borrow a Brain" in the layout, manifest, `BrandMark` and copy, so all of those need updating.

Clear space around the logo should equal the height of the mark. The mark never goes inside a colored square.

---

## 4. Theme: calm, inspired by trees

### Colour (cut to five)

| Token | Hex | Inspired by | Use |
|---|---|---|---|
| `--paper` | `#FFFFFF` | Light through leaves | Every page background |
| `--mist` | `#F3F8F5` | Morning mist in a wood | One quiet section band per page, at most |
| `--moss` | `#CFE6D8` | Moss on bark | Thin rules, the underline on hover, illustrations |
| `--forest` | `#1F4D36` | Deep pine | Text headings, the logo, the one button |
| `--ink` | `#25302A` | Wet bark | Body text |

Add `--muted: #66756C` for small text. There's no bright green, no berry red (errors use `--ink` with an icon), and no brown accent. Dark mode is removed for now, which keeps things simpler.

### Type (cut to two)
- **Instrument Serif** for headings, set large with lots of space around.
- **DM Sans** for everything else, at 17px body and 1.7 line height.
- **Drop Caveat (handwriting font).** Real handwriting will come from people's actual scans, not a font pretending to be handwriting. This is more honest and more human.

### Shapes and spacing
- **Corners:** small radius (6px) or none. No more pill-shaped everything.
- **Borders:** 1px `--moss` lines instead of shadows.
- **Spacing:** large vertical space between sections (120px on desktop, 72px on mobile).
- **Grid:** max 3 columns. Most sections are a single column.

### Tree details (quiet, used sparingly)
- **Line-drawn trees**, the same pen style as the logo. Put one per page at most: the front-page hero, empty states, the 404 page and the footer.
- **Tree rings as the one visual motif.** Use thin concentric lines as a section divider, a profile badge, and a loading state.
- A **leaf** ( 🍃 as a line icon) for "appreciate". A **seed** for Roots points. No other icons except basic arrows.
- **Seasons, as an optional later touch.** The single hero illustration changes subtly with the season (bare, budding, full, falling). It costs nothing to read and makes the site feel alive.

---

## 5. Showing it's human brains and human work

This is the heart of the brand. Every screen should quietly prove that a person made this.

**Visual motif: rings, folds and fingerprints.** Tree rings, the folds of a brain and a fingerprint are all wavy concentric lines. Use one line style for all three, so the motif says *growth, thought and a unique human* at once.

**On the site**
- **"Made by" credit on every piece of work**, like a book's colophon:
  `Made by Maya Chen · 6 hours of thinking · 3 handwritten pages · Toronto`
- **Process strip.** Each delivered job shows its real steps as small thumbnails: *notes → draft → final*. These are scans of real paper, a voice note waveform, a crossed-out draft.
- **Real hands, not faces of stock models.** Photos are close-ups of hands writing, holding books, sketching plans and walking boots on paths. They're warm, natural light, slightly desaturated toward green.
- **The person comes first.** On requests and work, the person's name and photo come before the price.
- **Honest numbers, shown once on the front page:** "4,210 hours of human thought shared this year." It's a plain line of text, not a widget.
- **Language:** say *think, write, read, walk, made by hand, a person*. Avoid *generate, optimise, smart, AI-powered, instant*.
- **The human promise** gets its own short page, and it's linked in the footer on every page.

**Things to remove because they feel machine-made:** sparkle icons, the `spark` icon in `Icon.tsx`, "Brain fuel", progress percentages, animated counters, and the auto-detect "human score".

---

## 6. Sitemap as a website

**Header (every page):** Logo · Requests · People · Practices · Journal · About · `Log in` · **[Post a request]**

| Section | Pages | Notes |
|---|---|---|
| **Front page** `/` | One long page: hero, what it is, three parts, a few people, a few open requests, the human promise, and a journal teaser | This is also where logged-in people land |
| **Requests** `/requests` | List → `/requests/[id]` → `/requests/new` | Market, renamed in plain words. A simple text list with filters as links, not dropdowns |
| **People** `/people` | List → `/people/[id]` | Profile reads like an author page: bio, work samples with process strips, reviews |
| **Practices** `/practices` | Index → `/practices/[slug]` | Roots, renamed. Each practice is a short article with a "Log it" link at the end |
| **Journal** `/journal` | Index → `/journal/[slug]` | Grove's feed and field notes merged into one blog-style stream. Circles live at `/journal/circles` |
| **About** | `/about`, `/how-it-works`, `/human-promise`, `/fees` | Plain text pages |
| **Your account** `/account` | Your work, messages, wallet, seeds, settings | One page with sections down the page, not a tabbed app. This is the only place counters appear |
| **Job room** `/account/work/[id]` | Messages, delivery, proof, review & pay | A simple page with a conversation and an upload |

**Old routes to retire and redirect:** `/home`, `/market`, `/brains`, `/roots`, `/grove`, `/me`, `/wallet`, `/settings` and `/notifications`. Each one gets a permanent redirect to its new address.

The sitemap goes from 28 screens to about 16 page types.

---

## 7. Page sketches

**Front page**
```
[logo]                      Requests  People  Practices  Journal  About   Log in  [Post a request]

           (line drawing of the brain-tree)

           Borrow a mind, not a machine.
           Real people think, write and plan for you, by hand.

           [Post a request]    or  find a person →

──────────────── ○ rings divider ○ ────────────────

What people are asking for          (3-row text list)
People you can borrow               (3 people, photo + name + one line)
Practices from before the screens   (3 linked titles)
The human promise                   (one paragraph, mist band)
From the journal                    (2 linked titles)

[footer: sitemap · promise · contact · the brain-tree logo]
```

**Request page**
```
BOOK SUMMARY · WRITTEN · DUE FRIDAY

Summarize “The Creative Act”
asked by Nora Adams, Lisbon

(brief, as readable prose at 680px)

€60 · held safely until accepted
[Offer to do this]
```

**Person page**
```
(photo of hands writing)   Maya Chen
                           Toronto · Ex-editor · 42 jobs
                           ◎ 7 rings
(bio paragraph)

Work
  “The Creative Act” summary   notes → draft → final   (process strip)
  ...
Reviews (plain quotes)
```

---

## 8. What to change in the code

| Area | Change |
|---|---|
| `components/AppShell.tsx`, `Nav.tsx` | Replace with `SiteHeader.tsx` and `SiteFooter.tsx`. Delete the sidebar and bottom nav |
| `(app)` and `(public)` route groups | Merge into one `(site)` group that uses the same header and footer for everyone |
| `components/BrandMark.tsx` | New line-drawn brain-tree SVG, plus a `Logo` component with the wordmark and the "powered by human intelligence" tagline |
| `styles.css` | New 5-color palette, remove dark mode, the Caveat font and the animations, and set the 680px reading column |
| `components/ui.tsx` | `Card` becomes `Row` (divider list). `Chip` becomes `Label` (small caps). Keep one `Button` style plus `TextLink` |
| `components/Art.tsx` | Keep one `TreeLine` drawing and a `Rings` divider. Delete `Blob`, `Hills`, `Sprout` and `TreeArt` |
| `Icon.tsx` | Trim to arrow, leaf, seed, menu, close and check. Remove `spark` |
| `PwaProvider.tsx`, `sw.js`, `offline/` | Remove |
| `manifest.ts` | Keep a minimal one for the favicon only, renamed to "Borrow Brain" |
| `data.ts` | Add `madeBy` credits and `process` steps (notes, draft, final) to delivered work |
| Collections | `Requests` gets a `process` array of uploads, typed as notes, draft, voice or final. `Users` gets `hoursOfThought`. Everything else stays |

---

## 9. Order of work

1. **Logo and theme:** brain-tree mark, wordmark and tagline, 5 colors, 2 fonts. *(half a day)*
2. **Site frame:** header, footer, one route group, redirects from old URLs, remove PWA. *(1 day)*
3. **Front page** rebuilt as one long, calm page. *(1 day)*
4. **Requests and People** as list and detail pages, with "Made by" and process strips. *(1–2 days)*
5. **Practices and Journal** as articles. *(1 day)*
6. **Account page and job room.** *(1 day)*
7. **Photo direction:** gather real hand and nature photos (or commission them). Swap the initials avatars for photos.

---

## 10. Check before calling it done

- [ ] Does any page show more than one filled button? If so, demote the rest to links.
- [ ] Is there a sidebar, tab bar, badge or counter outside `/account`? Remove it.
- [ ] Could the page be printed and still make sense? That's the website test.
- [ ] Is there a person, or a person's hand, visible on every page that shows work?
- [ ] Is the logo tagline "powered by human intelligence" present in the header and footer?
- [ ] Are there more than 5 colors? Cut back.
- [ ] Does it feel like a quiet walk, or like a dashboard?
