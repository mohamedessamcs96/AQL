// The shapes the Human Intelligence API returns (see server/src/views.ts).

export type Person = { id: string; name: string; headline: string; avatarUrl: string | null }

export type Profile = Person & {
  role: 'client' | 'brain' | 'both'
  location: string
  bio: string
  skills: string[]
  rate: number | null
  verified: boolean
  jobs: number
  rating: number | null
  reviews: number
  joinedAt: string
}

export type Account = Profile & {
  email: string
  interests: string[]
  habit: string | null
  prefs: { offers?: boolean; messages?: boolean; practice?: boolean }
}

export type RequestStatus = 'open' | 'in_progress' | 'delivered' | 'disputed' | 'completed' | 'cancelled'

export type RequestItem = {
  id: string
  title: string
  type: string
  brief: string
  budget: number
  format: string
  due: string
  status: RequestStatus
  stage: number
  client: Person
  brain: Person | null
  proposals: number
  createdAt: string
  updatedAt: string
}

export type Proposal = {
  id: string
  requestId: string
  brain: Person
  coverNote: string
  price: number
  days: number
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn'
  createdAt: string
}

export type Viewer = { role: 'asker' | 'helper' | 'offered' | null; proposal: Proposal | null } | null

export type Review = { id: string; requestId: string; author: Person; stars: number; text: string; feltHuman: boolean; createdAt: string }

export type Post = {
  id: string
  author: Person
  kind: string
  text: string
  photoUrl: string | null
  circle: { id: string; name: string } | null
  proof: string | null
  leaves: number
  leafedByMe: boolean
  createdAt: string
}

export type Circle = {
  id: string
  name: string
  focus: string
  blurb: string
  meetup: string | null
  members: number
  faces: Person[]
  joined: boolean
  challenge: { title: string; goal: number; unit: string; done: number } | null
}

export type Practice = {
  slug: string
  title: string
  category: 'Mind' | 'Body' | 'Nature & people'
  minutes: number
  seeds: number
  icon: 'book' | 'pen' | 'shoe' | 'tree' | 'chat' | 'puzzle' | 'letter' | 'plant' | 'moon'
  why: string
  how: string[]
}

export type NewsItem = {
  id: string
  topic: 'Platform' | 'Community' | 'Field notes' | 'Practices'
  title: string
  summary: string
  source: string
  scene: string
  person: Person | null
  createdAt: string
}

export type Article = { slug: string; kind: string; title: string; summary: string; minutes: number; scene: string; createdAt: string }

export type Notification = { id: string; kind: string; data: Record<string, string | number>; href: string; read: boolean; createdAt: string }

export type Thread = { requestId: string; title: string; with: Person; last: string; lastIsMine: boolean; unread: number; href: string; at: string }

export type Message = { id: string; requestId: string; from: Person; mine: boolean; text: string; read: boolean; createdAt: string }

export type Wallet = {
  held: number
  earnedThisMonth: number
  earnedAllTime: number
  comingIn: number
  entries: { requestId: string; title: string; kind: 'paid' | 'held' | 'earned' | 'pending'; amount: number; other: Person; at: string }[]
}

export type Roots = { seeds: number; streak: number; week: { day: string; done: boolean }[]; today: string[] }
