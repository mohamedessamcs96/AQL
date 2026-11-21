import type { ReactNode } from 'react'
import { Rings } from './Art'
import { PageHeader } from './ui'

export function TextPage({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead?: string; children: ReactNode }) {
  return (
    <main className="prose-col mx-auto px-5 pb-16 sm:px-8">
      <PageHeader eyebrow={eyebrow} title={title}>{lead}</PageHeader>
      <div className="space-y-6 text-lg [&_h2]:mt-14 [&_h2]:text-3xl [&_p]:text-ink/90 [&_a]:font-semibold [&_a]:text-forest [&_a]:underline [&_li]:ms-5 [&_ol]:list-decimal [&_ul]:list-disc">{children}</div>
      <div className="mt-16 flex justify-center"><Rings /></div>
    </main>
  )
}
