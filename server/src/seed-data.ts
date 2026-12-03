// Sample data for a believable, working Human Intelligence: people with a real work
// history, requests at every stage, offers, conversations, circles, practices
// and posts. Every number the website shows (jobs, ratings, members, seeds,
// leaves) is worked out from these rows, never typed in.
// Used by "npm run seed" and by the docs builder.
import { randomUUID } from 'node:crypto'
import { hashPassword } from './auth.ts'
import { db, transaction } from './db.ts'

export const DEMO_PASSWORD = 'human-demo'

const HOUR = 3600_000
const DAY = 24 * HOUR

/** An ISO time some days (and hours) before now. */
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * HOUR).toISOString()
/** A YYYY-MM-DD date some days from today (negative for the past). */
const dayFromToday = (days: number) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10)

// ── People ──────────────────────────────────────────────────────────────
// The seven with photos (public/images/people) plus askers without one.

type Person = {
  id: string
  name: string
  role: 'client' | 'brain' | 'both'
  headline: string
  location?: string
  bio?: string
  skills?: string[]
  rate?: number
  photo?: boolean
  verified?: boolean
  joined: number // days ago
}

const people: Person[] = [
  { id: 'maya', name: 'Maya Chen', role: 'both', headline: 'Ex-editor · book summaries', location: 'Toronto', rate: 28, photo: true, verified: true, joined: 410, skills: ['Book summaries', 'Editing', 'Reading'], bio: 'I read slowly, with a pencil, and write the summary the same day. Nothing is pasted from anywhere.' },
  { id: 'idris', name: 'Idris Bello', role: 'brain', headline: 'Small-business strategist', location: 'Lagos', rate: 40, photo: true, verified: true, joined: 380, skills: ['Planning', 'Small business', 'Pricing'], bio: 'Ten years helping shops and studios decide what to do next. I draw the plan on paper first.' },
  { id: 'sofia', name: 'Sofia Lind', role: 'both', headline: 'Brand and naming', location: 'Stockholm', rate: 35, photo: true, verified: true, joined: 300, skills: ['Naming', 'Brand ideas', 'Talk it through'], bio: 'Good names come from conversation. I like a long call and a notebook.' },
  { id: 'ari', name: 'Ari Mensah', role: 'both', headline: 'Writer · letters and speeches', location: 'Accra', rate: 30, photo: true, verified: true, joined: 260, skills: ['Letters', 'Speeches', 'Writing'], bio: 'Weddings, eulogies, hard letters. I write the first draft by hand.' },
  { id: 'june', name: 'June Lee', role: 'both', headline: 'Runner · walking coach', location: 'Lisbon', rate: 20, photo: true, verified: false, joined: 120, skills: ['Walking', 'Habits', 'Decisions'], bio: 'Best thinking happens on a long walk. I will walk and talk with you.' },
  { id: 'yusuf', name: 'Yusuf Kaya', role: 'both', headline: 'Researcher · tutor', location: 'Istanbul', rate: 32, photo: true, verified: true, joined: 350, skills: ['Research', 'Tutoring', 'Maths by hand'], bio: 'Patient tutor. I explain with a pen and a sheet of paper.' },
  { id: 'nora', name: 'Nora Adams', role: 'client', headline: 'Ceramics shop owner', location: 'Alexandria', photo: true, joined: 90 },
  { id: 'omar', name: 'Omar Haddad', role: 'client', headline: 'Teacher, father of two', location: 'Amman', joined: 200 },
  { id: 'lina', name: 'Lina Farouk', role: 'client', headline: 'Opening a small bakery', location: 'Cairo', joined: 150 },
  { id: 'hana', name: 'Hana Sato', role: 'client', headline: 'Product designer', location: 'Osaka', joined: 240 },
  { id: 'tom', name: 'Tom Okafor', role: 'client', headline: 'Retired engineer, writing a memoir', location: 'Manchester', joined: 280 },
  { id: 'rania', name: 'Rania Aziz', role: 'client', headline: 'Nurse, studying at night', location: 'Dubai', joined: 60 },
]

// ── Finished jobs ───────────────────────────────────────────────────────
// These give everyone a real history: jobs, ratings and reviews come from here.

type Past = [brain: string, client: string, title: string, type: string, format: string, price: number, stars: number, review: string, daysAgo: number]

const past: Past[] = [
  ['maya', 'tom', 'Summary of “Thinking in Systems”', 'Book summary', 'Handwritten scan', 45, 5, 'Careful, kind, and clearly written by hand. The scan of the notes was lovely.', 12],
  ['maya', 'hana', 'Two-page notes on “The Design of Everyday Things”', 'Book summary', 'Written', 40, 5, 'She pulled out exactly the three ideas I needed for my team talk.', 26],
  ['maya', 'omar', 'Edit my school newsletter, gently', 'Feedback & critique', 'Written', 30, 5, 'Kept my voice and fixed the bits I was unsure about.', 44],
  ['maya', 'rania', 'Summary of “Atomic Habits” for night-shift life', 'Book summary', 'Voice note', 35, 4, 'Useful and honest about which parts did not fit my life.', 9],
  ['maya', 'lina', 'Read my bakery story and tell me what is missing', 'Feedback & critique', 'Written', 25, 5, 'Asked better questions than I expected. Would hire again.', 70],
  ['maya', 'sofia', 'Proofread a naming report', 'Feedback & critique', 'Written', 20, 5, 'On time and thoughtful.', 95],
  ['maya', 'tom', 'Notes on “The Remains of the Day” for my book club', 'Book summary', 'Handwritten scan', 30, 5, 'My book club wants to hire her now.', 130],
  ['idris', 'lina', 'Pricing plan for a small bakery', 'A plan', 'Video call', 120, 5, 'He drew the whole plan on paper while we talked. I finally understand my margins.', 18],
  ['idris', 'nora', 'Should I sell at markets or online first?', 'Decision help', 'Video call', 60, 5, 'Calm and practical. We decided in one hour.', 40],
  ['idris', 'hana', 'Plan for a side project that pays for itself', 'A plan', 'Written', 90, 4, 'Good plan, a day later than promised but worth it.', 63],
  ['idris', 'omar', 'Budget for a school trip fund', 'A plan', 'Written', 50, 5, 'Simple, clear, and the parents loved it.', 101],
  ['idris', 'tom', 'Should I self-publish my memoir?', 'Decision help', 'Video call', 70, 5, 'He listened more than he talked. Exactly what I needed.', 150],
  ['sofia', 'lina', 'Name for my bakery', 'Ideas & strategy', 'Video call', 80, 5, 'We talked for an hour and the name came out of a story about my grandmother.', 22],
  ['sofia', 'hana', 'Feedback on a logo idea', 'Feedback & critique', 'Voice note', 35, 5, 'Her voice note was better than any written critique I have had.', 48],
  ['sofia', 'omar', 'A name for our reading club', 'Ideas & strategy', 'Written', 25, 5, 'Twelve names, each with a little reason. We picked number four.', 77],
  ['sofia', 'tom', 'Title ideas for my memoir', 'Ideas & strategy', 'Handwritten scan', 45, 5, 'A page of handwritten titles. One made me cry.', 120],
  ['ari', 'omar', 'A thank-you letter to my children’s teacher', 'Letters & speeches', 'Handwritten scan', 30, 5, 'The teacher framed it.', 15],
  ['ari', 'rania', 'A speech for my mother’s retirement', 'Letters & speeches', 'Written', 60, 5, 'Everyone asked who wrote it. I told them: a real person.', 33],
  ['ari', 'tom', 'A eulogy for my brother', 'Letters & speeches', 'Written', 70, 5, 'Gentle and true. Thank you for listening to all my stories.', 85],
  ['ari', 'hana', 'A hard letter to an old friend', 'Letters & speeches', 'Handwritten scan', 40, 4, 'Helped me say it without being cruel.', 140],
  ['june', 'rania', 'Walk-and-talk: should I change hospitals?', 'Decision help', 'Video call', 25, 5, 'We both walked while we talked. I knew the answer by the end.', 11],
  ['june', 'hana', 'A plan to walk to work three days a week', 'A plan', 'Voice note', 20, 5, 'Small steps, no app. It worked.', 52],
  ['yusuf', 'omar', 'Weekly maths tutoring for my son (4 weeks)', 'Tutoring', 'Video call', 100, 5, 'Patient and kind. My son now likes fractions, somehow.', 20],
  ['yusuf', 'tom', 'Research: my grandfather’s ship, 1952', 'Research', 'Written', 85, 5, 'He found the crew list in an archive I did not know existed.', 58],
  ['yusuf', 'rania', 'Help me understand drug dosage maths', 'Tutoring', 'Video call', 45, 5, 'Explained it with pen and paper until it clicked.', 30],
  ['yusuf', 'lina', 'Research: old Egyptian bread recipes', 'Research', 'Written', 70, 4, 'Lovely sources. A bit long, but I loved reading it.', 110],
]

// ── Requests happening now ──────────────────────────────────────────────

type Now = {
  id: string
  title: string
  type: string
  brief: string
  budget: number
  format: string
  due: number // days from today
  client: string
  status: 'open' | 'in_progress' | 'delivered'
  brain?: string
  stage?: number
  delivery?: string
  posted: number // days ago
  offers?: [brain: string, price: number, days: number, note: string, daysAgo: number][]
}

const current: Now[] = [
  {
    id: 'creative-act', title: 'Summarize “The Creative Act”', type: 'Book summary', format: 'Written', budget: 60, due: 1, client: 'nora', posted: 6,
    brief: 'I would like a two-page summary of Rick Rubin’s book, with the three ideas you found most useful for someone running a small shop. Please read the paper edition.',
    status: 'in_progress', brain: 'maya', stage: 2,
    offers: [
      ['maya', 60, 3, 'I have read this book twice. I will go chapter by chapter with a pencil and send you a scan of my notes.', 5],
      ['yusuf', 55, 4, 'I will write it by hand first, then type it, and share a voice note on what I disagreed with.', 5],
      ['ari', 70, 2, 'Quick turnaround. I like this book and can include a short letter-style reflection.', 4],
    ],
  },
  {
    id: 'ceramics-launch', title: 'Launch plan for my ceramics shop', type: 'A plan', format: 'Video call', budget: 150, due: 4, client: 'nora', posted: 9,
    brief: 'I make mugs and bowls and want a simple, calm plan for the first three months. No funnels, no growth hacks.',
    status: 'in_progress', brain: 'idris', stage: 1,
    offers: [['idris', 150, 7, 'I have planned launches for four small studios. We start with a call, then I draw the plan on paper and send you photos.', 8]],
  },
  {
    id: 'shop-name', title: 'A name for my second shop', type: 'Ideas & strategy', format: 'Voice note', budget: 40, due: -1, client: 'nora', posted: 12,
    brief: 'I am opening a small corner for glazes and classes next to my shop. It needs its own name, but should feel related.',
    status: 'delivered', brain: 'sofia', stage: 3,
    delivery: 'Here are my five favourites, with the story behind each one. My first pick is “Second Fire”: glaze is fired twice, and this is your second shop. I also recorded a 4-minute voice note walking through all five; the link is in our messages. Photos of my notebook pages are attached in the job room.',
    offers: [['sofia', 40, 5, 'I would love this. One short call to hear about the shop, then a page of names in my notebook and a voice note on my favourites.', 11]],
  },
  {
    id: 'price-list', title: 'Look over my price list before the holidays', type: 'Feedback & critique', format: 'Written', budget: 35, due: 6, client: 'nora', posted: 2,
    brief: 'I sell about 30 different pieces. I think some prices are too low, and some are just guesses. I would love a second pair of eyes from someone who understands small shops.',
    status: 'open',
    offers: [
      ['idris', 40, 2, 'Pricing is what I do most. I will go through every line on paper and mark which prices to raise, keep or drop, with a short reason for each.', 1],
      ['maya', 30, 3, 'Not a pricing expert, but I edit for clarity: I will make the list easy to read and flag the prices that look inconsistent.', 1],
      ['yusuf', 35, 2, 'I will work out your real cost per piece with you first (clay, glaze, kiln time), then compare it with each price.', 0],
    ],
  },
  {
    id: 'wedding-speech', title: 'Help me write my brother’s wedding speech', type: 'Letters & speeches', format: 'Handwritten scan', budget: 90, due: 9, client: 'yusuf', posted: 3,
    brief: 'Five minutes, funny but warm. I will tell you stories about us over a call.',
    status: 'open',
    offers: [['ari', 90, 6, 'Weddings are my favourite. One call to hear the stories, then a handwritten draft you can read aloud to test the timing.', 2]],
  },
  {
    id: 'decision-move', title: 'Should I move cities for a job?', type: 'Decision help', format: 'Video call', budget: 45, due: 5, client: 'june', posted: 4,
    brief: 'I need someone to think it through with me for an hour. A real conversation, not a pros and cons list.',
    status: 'open',
    offers: [
      ['idris', 45, 3, 'I have moved countries twice for work. Let us talk about what you would miss, not just what you would gain.', 3],
      ['sofia', 40, 2, 'I am a good listener. One long call, and I will send you my notes afterwards.', 2],
    ],
  },
  {
    id: 'maths-tutor', title: 'Weekly mental-maths tutor for my daughter (11)', type: 'Tutoring', format: 'Video call', budget: 25, due: 14, client: 'ari', posted: 5,
    brief: 'Thirty minutes a week, no apps, no calculators. Pen and paper. We are in the same time zone as Europe.',
    status: 'open',
    offers: [['yusuf', 25, 7, 'This is exactly how I teach: pen, paper and lots of small games with numbers. Happy to do a free first lesson.', 4]],
  },
  {
    id: 'research-bread', title: 'Research: how did villages bake before electricity?', type: 'Research', format: 'Written', budget: 80, due: 16, client: 'sofia', posted: 1,
    brief: 'For a community cookbook. Interviews with older people would be wonderful.',
    status: 'open',
  },
  {
    id: 'memoir-chapter', title: 'Read the first chapter of my memoir', type: 'Feedback & critique', format: 'Voice note', budget: 50, due: 10, client: 'tom', posted: 1,
    brief: 'Twelve pages about growing up in Lagos in the 1960s. I want honest feedback: is it interesting to someone who was not there?',
    status: 'open',
    offers: [['ari', 50, 4, 'I would read it twice, once for pleasure and once with a pencil, then record a voice note with what moved me and what lost me.', 0]],
  },
  {
    id: 'study-plan', title: 'A study plan I can keep on night shifts', type: 'A plan', format: 'Written', budget: 30, due: 7, client: 'rania', posted: 0,
    brief: 'I work nights as a nurse and study for an exam in March. I need a weekly plan that is realistic, not heroic.',
    status: 'open',
  },
  {
    id: 'kids-letter', title: 'Help my kids write letters to their grandmother', type: 'Letters & speeches', format: 'Video call', budget: 30, due: 12, client: 'omar', posted: 2,
    brief: 'My two kids (8 and 10) want to write real letters to their grandmother in Jordan. I would love someone to run a fun 45-minute session with them.',
    status: 'open',
  },
]

// ── Conversations ───────────────────────────────────────────────────────
// [request, from, to, text, days ago, hours ago, read]

const conversations: [string, string, string, string, number, number, boolean][] = [
  ['creative-act', 'maya', 'nora', 'Hi Nora! I started reading last night. Is there a chapter you care about most?', 4, 6, true],
  ['creative-act', 'nora', 'maya', 'Thank you. Chapter 7, about deadlines, really spoke to me.', 4, 2, true],
  ['creative-act', 'maya', 'nora', 'Same here. I will send you a scan of my notes tomorrow, then a clean summary.', 3, 20, true],
  ['creative-act', 'maya', 'nora', 'Notes are done: eleven pages in pencil. Now polishing the summary. Saving the best bit for you.', 0, 3, false],
  ['ceramics-launch', 'idris', 'nora', 'Thanks for choosing me. Could we have our first call on Thursday at 11?', 7, 0, true],
  ['ceramics-launch', 'nora', 'idris', 'Thursday at 11 works. Should I prepare anything?', 6, 22, true],
  ['ceramics-launch', 'idris', 'nora', 'Just a list of what you made last month and what sold. Rough is fine.', 6, 20, true],
  ['ceramics-launch', 'idris', 'nora', 'Great call today. I am drawing three possible directions; you pick one on Monday.', 1, 4, false],
  ['shop-name', 'sofia', 'nora', 'I loved hearing about the kiln. Recording the voice note now.', 2, 5, true],
  ['shop-name', 'sofia', 'nora', 'Delivered! Here is the voice note link: listen when you have a quiet moment. Tell me which name makes you smile.', 1, 1, false],
  ['price-list', 'yusuf', 'nora', 'Before you choose: do you know roughly how much clay and glaze each mug uses? It helps me be precise.', 0, 5, false],
  ['wedding-speech', 'ari', 'yusuf', 'Congratulations to your brother! When is a good time for the story call?', 1, 8, true],
  ['wedding-speech', 'yusuf', 'ari', 'Sunday evening? I have too many stories, be warned.', 1, 2, false],
]

// ── Community ───────────────────────────────────────────────────────────

const circles = [
  { id: 'sunday-readers', name: 'The Sunday Readers', focus: 'Books', blurb: 'One paper book a month. We meet on Sundays to talk about it.', meetup: 'Sundays, 11:00 · video call', challenge: ['Read 100 pages each', 400, 'pages'] as const, members: ['maya', 'ari', 'yusuf', 'tom', 'nora', 'hana', 'omar'] },
  { id: 'miles-minds', name: 'Miles & Minds', focus: 'Walking', blurb: 'Walk. Think. Tell us what you thought about.', meetup: 'Saturdays, 08:00 · wherever you are', challenge: ['Walk 30 km together this week', 30, 'km'] as const, members: ['june', 'sofia', 'idris', 'rania', 'hana'] },
  { id: 'letter-writers', name: 'The Letter Writers', focus: 'Writing', blurb: 'Every week, someone gets a letter from one of us.', meetup: 'First Monday of the month · video call', challenge: ['Post 20 letters', 20, 'letters'] as const, members: ['ari', 'sofia', 'maya', 'omar', 'tom'] },
  { id: 'paper-puzzles', name: 'Paper Puzzles', focus: 'Chess & puzzles', blurb: 'Crosswords, sudoku, chess problems. Pencils only.', meetup: 'Wednesdays, 19:00 · video call', challenge: null, members: ['yusuf', 'idris', 'june', 'omar'] },
  { id: 'small-gardens', name: 'Small Gardens', focus: 'Nature', blurb: 'Windowsills to allotments. Share cuttings and advice.', meetup: 'Every other Sunday · in person, Lisbon', challenge: null, members: ['sofia', 'maya', 'ari', 'nora', 'lina'] },
  { id: 'many-tongues', name: 'Many Tongues', focus: 'Languages', blurb: 'Learn a word a day from a dictionary and use it on someone.', meetup: 'Tuesdays, 18:00 · video call', challenge: null, members: ['idris', 'yusuf', 'ari', 'hana'] },
]

// [circle, person, amount, days ago]
const progress: [string, string, number, number][] = [
  ['sunday-readers', 'maya', 80, 1], ['sunday-readers', 'tom', 64, 2], ['sunday-readers', 'ari', 45, 3], ['sunday-readers', 'yusuf', 52, 5], ['sunday-readers', 'hana', 30, 4],
  ['miles-minds', 'june', 9, 1], ['miles-minds', 'sofia', 5, 2], ['miles-minds', 'rania', 3, 3], ['miles-minds', 'idris', 2, 5],
  ['letter-writers', 'ari', 4, 1], ['letter-writers', 'omar', 3, 2], ['letter-writers', 'sofia', 2, 4], ['letter-writers', 'tom', 3, 6],
]

// [id, author, kind, text, photo, circle, proof, days ago, hours ago, leaves from]
const posts: [string, string, string, string, string | null, string | null, string | null, number, number, string[]][] = [
  ['p1', 'ari', 'Made by hand', 'I spent the morning interviewing my grandmother about her first job. I wrote it all down by hand. Here are five things I did not expect to learn.', '/images/made/p1.jpg', 'letter-writers', 'Photo of handwriting', 0, 1, ['maya', 'sofia', 'tom', 'omar', 'nora', 'hana', 'yusuf']],
  ['p2', 'june', 'Walk', 'The best ideas showed up after kilometre three. No headphones, just birds and a very confused dog.', '/images/made/p2.jpg', 'miles-minds', null, 0, 2, ['sofia', 'rania', 'idris', 'nora']],
  ['p3', 'maya', 'Book note', 'Chapter 7 of The Creative Act changed how I think about deadlines. A deadline is a gift to the part of you that wants to finish.', '/images/made/p3.jpg', 'sunday-readers', null, 0, 4, ['nora', 'tom', 'ari', 'hana', 'yusuf', 'lina']],
  ['p6', 'maya', 'Book note', 'Reading slowly: two chapters a day beats a weekend binge. I keep a pencil in the spine so I never skip the notes.', '/images/made/p6.jpg', null, null, 0, 9, ['tom', 'omar']],
  ['p4', 'yusuf', 'Question', 'What is a skill your parents had that you wish you had learned? Mine is mental arithmetic at the market.', null, null, null, 1, 3, ['omar', 'lina', 'rania', 'idris', 'june', 'maya', 'ari', 'nora', 'tom']],
  ['p5', 'sofia', 'Milestone', 'Four finished naming jobs this season, all from conversations and a notebook. Thank you to everyone who trusted me with a name.', null, null, null, 1, 7, ['lina', 'hana', 'maya', 'ari', 'june']],
  ['p7', 'june', 'Walk', 'Sunday loop around the river, no phone, forty minutes. I came back knowing how to answer an email I had been avoiding.', '/images/made/p7.jpg', 'miles-minds', null, 2, 5, ['hana', 'sofia', 'rania']],
  ['p8', 'idris', 'Made by hand', 'Drew a pricing plan for a bakery on the back of a calendar page. The photos of the sketch go to the client tonight.', '/images/made/p8.jpg', null, 'Photo of sketch', 3, 2, ['lina', 'nora', 'yusuf', 'tom']],
  ['p9', 'sofia', 'Question', 'How do you name something when every good name is already taken? Tell me your method.', null, null, null, 4, 6, ['maya', 'hana', 'nora']],
  ['p10', 'tom', 'Made by hand', 'Finished the first chapter of my memoir in longhand. Forty-one pages of a notebook I bought in 1979 and never used.', null, 'letter-writers', 'Photo of the notebook', 5, 1, ['ari', 'maya', 'omar', 'sofia']],
]

// ── Practices ───────────────────────────────────────────────────────────

const practices: [slug: string, title: string, category: string, minutes: number, seeds: number, icon: string, why: string, how: string[]][] = [
  ['read-paper', 'Read 20 pages of a paper book', 'Mind', 30, 15, 'book', 'Slow reading trains attention that scrolling wears down.', ['Put your phone in another room', 'Read 20 pages, no skipping', 'Write one sentence about what stayed with you']],
  ['handwrite-journal', 'Handwrite a journal page', 'Mind', 15, 10, 'pen', 'Writing by hand slows you down enough to find out what you think.', ['Pick a notebook and a pen you like', 'Write one page about your day', 'Do not edit or reread it']],
  ['memorise-poem', 'Memorise a few lines of a poem', 'Mind', 15, 10, 'letter', 'Memory is a muscle, and poems are small enough to lift.', ['Choose four lines', 'Say them aloud three times', 'Say them once more without looking']],
  ['mental-maths', 'Mental maths warm-up', 'Mind', 10, 8, 'puzzle', 'Quick sums keep your head sharp, no calculator needed.', ['Pick ten sums at random', 'Solve them in your head', 'Check on paper afterwards']],
  ['write-letter', 'Write a letter and post it', 'Mind', 25, 20, 'letter', 'A letter makes someone’s day and makes you think about them for a while.', ['Pick one person', 'Write at least half a page', 'Walk to a postbox and send it']],
  ['walk-no-phones', 'Walk with no headphones', 'Body', 30, 15, 'shoe', 'Walking is the oldest thinking tool we have.', ['Leave headphones at home', 'Walk at an easy pace', 'Notice three things you have never seen on this route']],
  ['stretch', 'Ten minutes of stretching', 'Body', 10, 8, 'moon', 'A loose body makes a calmer mind.', ['Find a flat spot', 'Move slowly through neck, shoulders, back and legs', 'Breathe out on every stretch']],
  ['cook-recipe', 'Cook from a written recipe', 'Body', 45, 15, 'plant', 'Following steps with your hands and nose grounds you.', ['Pick a recipe from a book or card', 'Cook without a screen', 'Eat at a table']],
  ['sit-under-tree', 'Sit under a tree', 'Nature & people', 15, 12, 'tree', 'Fifteen minutes of green lowers stress for the rest of the day.', ['Find a tree', 'Sit with your back against it', 'Just look and listen']],
  ['call-friend', 'Call a friend (don’t text)', 'Nature & people', 20, 15, 'chat', 'Voices carry what messages cannot.', ['Pick someone you have not spoken to in a while', 'Ring them', 'Ask one real question and listen']],
  ['garden', 'Tend a plant or a garden', 'Nature & people', 20, 12, 'plant', 'Looking after something alive makes time feel slower.', ['Water, prune or repot', 'Touch the soil', 'Note one thing that has grown']],
  ['paper-map', 'Find your way with a paper map', 'Mind', 40, 18, 'puzzle', 'You build a picture of a place, not just a blue dot.', ['Pick somewhere nearby you have not been', 'Plan the route on paper', 'Navigate without your phone']],
]

// Who practised what, and on which days ago. Nora has a six-day streak up to yesterday.
const practiceLogs: [person: string, slug: string, daysAgo: number[]][] = [
  ['nora', 'read-paper', [1, 2, 3, 5, 6, 9, 10]],
  ['nora', 'walk-no-phones', [4, 6, 8]],
  ['nora', 'handwrite-journal', [2, 4, 11, 12]],
  ['maya', 'read-paper', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
  ['maya', 'handwrite-journal', [0, 1, 3, 5]],
  ['june', 'walk-no-phones', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
  ['june', 'stretch', [0, 2, 4]],
  ['sofia', 'garden', [1, 3, 6]],
  ['sofia', 'walk-no-phones', [1, 2, 5]],
  ['ari', 'write-letter', [1, 6, 13]],
  ['ari', 'memorise-poem', [0, 2]],
  ['yusuf', 'mental-maths', [0, 1, 2, 3, 4]],
  ['yusuf', 'paper-map', [6]],
  ['idris', 'walk-no-phones', [2, 3]],
  ['tom', 'handwrite-journal', [0, 1, 2, 4, 5, 7]],
  ['rania', 'walk-no-phones', [1, 3]],
  ['hana', 'sit-under-tree', [2, 5]],
  ['omar', 'call-friend', [3]],
]

// ── Editorial ───────────────────────────────────────────────────────────

const articles: [slug: string, kind: string, title: string, summary: string, minutes: number, scene: string, daysAgo: number][] = [
  ['verified-human', 'Platform news', 'How “Verified human” works on Human Intelligence', 'Proof from process: drafts, voice notes and handwriting, not a score from a detector.', 4, 'tree', 2],
  ['handwriting', 'Field note', 'What handwriting does to a thought', 'Slower hands, deeper memory. What studies actually show, and what they do not.', 7, 'pencil', 6],
  ['long-walks', 'Field note', 'The long walk as a thinking tool', 'Philosophers, poets and scientists all walked to think. Here is what they knew.', 5, 'walk', 13],
  ['why-we-forget', 'Field note', 'Why we forget phone numbers (and why that matters)', 'When did you last remember a number by heart? A short history of memory and what we hand to machines.', 6, 'brain', 20],
]

const news: [id: string, topic: string, title: string, summary: string, source: string, scene: string, person: string | null, daysAgo: number, hoursAgo: number][] = [
  ['n-verified', 'Platform', 'Verified human now shows the steps behind every finished job', 'Each delivery can carry photos of notes, a voice memo and the drafts, so you can see how it was made.', 'Human Intelligence', 'brain', null, 0, 2],
  ['n-readers', 'Community', 'The Sunday Readers are halfway through this month’s book', 'Members are logging pages as they go and meet on Sunday to talk about it.', 'Circles', 'book', 'maya', 0, 5],
  ['n-walk', 'Practices', 'Walk with no headphones is the most logged practice this week', 'June shares what she notices on kilometre three, and why she leaves the phone at home.', 'Practices', 'walk', 'june', 1, 0],
  ['n-memory', 'Field notes', 'Why we forget phone numbers (and why that matters)', 'A short history of memory, and what we hand to machines without noticing.', 'Field notes', 'bulb', null, 1, 3],
  ['n-letters', 'Community', 'The Letter Writers want more pen pals', 'Ari is asking members to write to someone they have not spoken to in a year.', 'Circles', 'letter', 'ari', 2, 0],
  ['n-fees', 'Platform', 'Payments stay held until you accept the work', 'A clearer receipt now explains where every euro goes, including the small platform fee.', 'Human Intelligence', 'search', null, 3, 0],
  ['n-ring', 'Community', 'Sofia’s naming calls are booked up', 'All her recent jobs were made by hand, from conversations and a notebook.', 'People', 'tree', 'sofia', 3, 6],
  ['n-hand', 'Field notes', 'What handwriting does to a thought', 'Slower hands, deeper memory. What studies actually show, and what they do not.', 'Field notes', 'pencil', null, 4, 0],
  ['n-garden', 'Practices', 'Small Gardens held a cutting swap', 'Windowsills to allotments: what members grew from the swap.', 'Circles', 'leaf', null, 7, 0],
]

// ── Notifications that a real history would have left behind ──────────
// [person, kind, data, href, days ago, hours ago, read]

const notifications: [string, string, Record<string, string | number>, string, number, number, boolean][] = [
  ['nora', 'offer', { name: 'Yusuf', title: 'Look over my price list before the holidays', price: 35 }, '/requests/price-list', 0, 6, false],
  ['nora', 'message', { name: 'Yusuf', title: 'Look over my price list before the holidays' }, '/account/messages/price-list?with=yusuf', 0, 5, false],
  ['nora', 'message', { name: 'Maya', title: 'Summarize “The Creative Act”' }, '/account/messages/creative-act?with=maya', 0, 3, false],
  ['nora', 'delivered', { name: 'Sofia', title: 'A name for my second shop' }, '/account/work/shop-name', 1, 1, false],
  ['nora', 'message', { name: 'Idris', title: 'Launch plan for my ceramics shop' }, '/account/messages/ceramics-launch?with=idris', 1, 4, false],
  ['nora', 'offer', { name: 'Maya', title: 'Look over my price list before the holidays', price: 30 }, '/requests/price-list', 1, 8, true],
  ['nora', 'offer', { name: 'Idris', title: 'Look over my price list before the holidays', price: 40 }, '/requests/price-list', 1, 9, true],
  ['nora', 'stage', { name: 'Maya', title: 'Summarize “The Creative Act”', stage: 2 }, '/account/work/creative-act', 1, 12, true],
  ['nora', 'stage', { name: 'Idris', title: 'Launch plan for my ceramics shop', stage: 1 }, '/account/work/ceramics-launch', 6, 0, true],
  ['maya', 'leaf', { name: 'Nora', text: 'Chapter 7 of The Creative Act changed how I think about de' }, '/news#post-p3', 0, 3, false],
  ['maya', 'accepted', { name: 'Nora', title: 'Summarize “The Creative Act”', price: 60 }, '/account/work/creative-act', 5, 0, true],
  ['sofia', 'accepted', { name: 'Nora', title: 'A name for my second shop', price: 40 }, '/account/work/shop-name', 10, 0, true],
  ['idris', 'accepted', { name: 'Nora', title: 'Launch plan for my ceramics shop', price: 150 }, '/account/work/ceramics-launch', 7, 2, true],
  ['ari', 'offer', { name: 'Yusuf', title: 'Weekly mental-maths tutor for my daughter (11)', price: 25 }, '/requests/maths-tutor', 4, 0, true],
  ['yusuf', 'offer', { name: 'Ari', title: 'Help me write my brother’s wedding speech', price: 90 }, '/requests/wedding-speech', 2, 0, true],
  ['yusuf', 'message', { name: 'Ari', title: 'Help me write my brother’s wedding speech' }, '/account/messages/wedding-speech?with=ari', 1, 8, true],
]

// ── Write it all ────────────────────────────────────────────────────────

export async function seedDatabase() {
  const hash = await hashPassword(DEMO_PASSWORD)

  await transaction(async () => {
    const addUser = db.prepare(
      `INSERT INTO users (id, email, password_hash, name, role, headline, location, bio, skills, rate, avatar_url, verified, habit, created_at)
       VALUES (:id, :email, :hash, :name, :role, :headline, :location, :bio, :skills, :rate, :avatar, :verified, :habit, :created)`,
    )
    for (const p of people) {
      await addUser.run({
        id: p.id, email: `${p.id}@humanintelligence.test`, hash, name: p.name, role: p.role, headline: p.headline,
        location: p.location ?? '', bio: p.bio ?? '', skills: JSON.stringify(p.skills ?? []), rate: p.rate ?? null,
        avatar: p.photo ? `/images/people/${p.id}.jpg` : null, verified: p.verified ? 1 : 0,
        habit: p.id === 'nora' ? 'read-paper' : null, created: ago(p.joined),
      })
    }
    await db.prepare(`UPDATE users SET interests = '["Books","Planning","Gardening"]' WHERE id = 'nora'`).run()

    const addRequest = db.prepare(
      `INSERT INTO requests (id, title, type, brief, budget, format, due, client_id, brain_id, status, stage, delivery, created_at, updated_at)
       VALUES (:id, :title, :type, :brief, :budget, :format, :due, :client, :brain, :status, :stage, :delivery, :created, :updated)`,
    )
    const addProposal = db.prepare(
      `INSERT INTO proposals (id, request_id, brain_id, cover_note, price, days, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    const addReview = db.prepare(
      `INSERT INTO reviews (id, request_id, author_id, about_id, stars, text, felt_human, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
    )

    for (const [i, [brain, client, title, type, format, price, stars, text, daysAgo]] of past.entries()) {
      const id = `done-${i + 1}`
      await addRequest.run({
        id, title, type, format, budget: price, client, brain, status: 'completed', stage: 3,
        brief: `${title}. Finished and approved.`, due: dayFromToday(-daysAgo - 1),
        delivery: 'Delivered with notes, drafts and the final version.', created: ago(daysAgo + 7), updated: ago(daysAgo),
      })
      await addProposal.run(`${id}-offer`, id, brain, 'Happy to help with this, by hand.', price, 5, 'accepted', ago(daysAgo + 6))
      await addReview.run(`${id}-review`, id, client, brain, stars, text, ago(daysAgo))
    }

    for (const r of current) {
      await addRequest.run({
        id: r.id, title: r.title, type: r.type, brief: r.brief, budget: r.budget, format: r.format, due: dayFromToday(r.due),
        client: r.client, brain: r.brain ?? null, status: r.status, stage: r.stage ?? 0, delivery: r.delivery ?? null,
        created: ago(r.posted, 3), updated: ago(Math.max(0, r.posted - 2)),
      })
      for (const [brain, price, days, note, daysAgo] of r.offers ?? []) {
        const status = r.status === 'open' ? 'pending' : brain === r.brain ? 'accepted' : 'declined'
        await addProposal.run(`${r.id}-${brain}`, r.id, brain, note, price, days, status, ago(daysAgo, 2))
      }
    }

    const addMessage = db.prepare(
      `INSERT INTO messages (id, request_id, sender_id, recipient_id, text, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const [request, from, to, text, d, h, read] of conversations) {
      await addMessage.run(randomUUID(), request, from, to, text, read ? ago(d, h - 1) : null, ago(d, h))
    }

    const addCircle = db.prepare(
      `INSERT INTO circles (id, name, focus, blurb, meetup, challenge_title, challenge_goal, challenge_unit, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    const addMember = db.prepare('INSERT INTO circle_members (circle_id, user_id, joined_at) VALUES (?, ?, ?)')
    for (const [i, c] of circles.entries()) {
      await addCircle.run(c.id, c.name, c.focus, c.blurb, c.meetup, c.challenge?.[0] ?? null, c.challenge?.[1] ?? null, c.challenge?.[2] ?? null, ago(200 - i * 10))
      for (const [j, m] of c.members.entries()) await addMember.run(c.id, m, ago(150 - j * 9))
    }
    const addProgress = db.prepare('INSERT INTO circle_progress (id, circle_id, user_id, amount, created_at) VALUES (?, ?, ?, ?, ?)')
    for (const [c, u, amount, d] of progress) await addProgress.run(randomUUID(), c, u, amount, ago(d, 2))

    const addPost = db.prepare(
      `INSERT INTO posts (id, author_id, kind, text, photo_url, circle_id, proof, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    const addLeaf = db.prepare('INSERT INTO post_leaves (post_id, user_id) VALUES (?, ?)')
    for (const [id, author, kind, text, photo, circle, proof, d, h, leaves] of posts) {
      await addPost.run(id, author, kind, text, photo, circle, proof, ago(d, h))
      for (const u of leaves) await addLeaf.run(id, u)
    }

    const addPractice = db.prepare('INSERT INTO practices (slug, title, category, minutes, seeds, icon, why, how, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    for (const [i, [slug, title, category, minutes, seeds, icon, why, how]] of practices.entries()) await addPractice.run(slug, title, category, minutes, seeds, icon, why, JSON.stringify(how), i)
    const seedsOf = new Map(practices.map((p) => [p[0], p[4]]))
    const addLog = db.prepare('INSERT INTO practice_logs (id, user_id, slug, day, seeds, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    for (const [u, slug, days] of practiceLogs) {
      for (const d of days) await addLog.run(randomUUID(), u, slug, dayFromToday(-d), seedsOf.get(slug)!, ago(d))
    }

    const addArticle = db.prepare('INSERT INTO articles (slug, kind, title, summary, minutes, scene, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    for (const [slug, kind, title, summary, minutes, scene, d] of articles) await addArticle.run(slug, kind, title, summary, minutes, scene, ago(d))
    const addNews = db.prepare('INSERT INTO news (id, topic, title, summary, source, scene, person_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    for (const [id, topic, title, summary, source, scene, person, d, h] of news) await addNews.run(id, topic, title, summary, source, scene, person, ago(d, h))

    const addNote = db.prepare('INSERT INTO notifications (id, user_id, kind, data, href, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    for (const [u, kind, data, href, d, h, read] of notifications) await addNote.run(randomUUID(), u, kind, JSON.stringify(data), href, read ? ago(d, h - 1) : null, ago(d, h))
  })
}
