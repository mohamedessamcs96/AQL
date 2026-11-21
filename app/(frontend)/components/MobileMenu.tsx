'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'

type Group = { title: string; items: { href: string; label: string }[] }

export function MobileMenu({ groups, menu, close, children }: { groups: Group[]; menu: string; close: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="ms-auto flex items-center gap-4 xl:hidden">
      {children}
      <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="text-sm font-semibold text-forest underline underline-offset-4">
        {open ? close : menu}
      </button>
      {open && (
        <nav id="menu" aria-label="Menu" className="fixed inset-0 top-[4.5rem] z-40 overflow-auto bg-paper px-5 py-6">
          {groups.map((g, i) => (
            <section key={g.title || i} className="mb-6">
              {g.title && <p className="text-sm font-semibold text-muted">{g.title}</p>}
              <ul className="mt-1">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} onClick={() => setOpen(false)} className="block border-b border-line py-3.5 font-display text-3xl text-forest">{it.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      )}
    </div>
  )
}
