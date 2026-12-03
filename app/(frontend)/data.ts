// Fixed lists the website needs. Everything else (people, requests, posts,
// circles, practices, news) comes from the Human Intelligence API.

export const requestTypes = [
  { value: 'ideas', label: 'Ideas & strategy' },
  { value: 'plan', label: 'A plan' },
  { value: 'book-summary', label: 'Book summary' },
  { value: 'research', label: 'Research' },
  { value: 'feedback', label: 'Feedback & critique' },
  { value: 'writing', label: 'Letters & speeches' },
  { value: 'tutoring', label: 'Tutoring' },
  { value: 'decision', label: 'Decision help' },
  { value: 'call', label: 'Talk it through' },
] as const

export const deliveryFormats = ['Written', 'Handwritten scan', 'Voice note', 'Video call'] as const

export const postKinds = ['Made by hand', 'Book note', 'Walk', 'Question', 'Milestone'] as const

export const newsTopics = ['All', 'Platform', 'Community', 'Field notes', 'Practices'] as const
