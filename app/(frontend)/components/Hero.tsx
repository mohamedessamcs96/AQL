/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { Icon } from './Icon'
import type { Locale } from '../i18n'

const copy = {
  en: {
    title: 'Get help from a real person, not a chatbot.',
    text: 'Tell us what you need: a speech, a decision, a tutor, a plan. A verified person does it by hand, and you pay only when you’re happy.',
    cta: 'Ask a person for help',
    earn: 'I want to earn: browse requests',
    checks: ['Verified humans', 'Pay only when happy', 'Arabic & English'],
    alt: 'A smiling man, one of the people you can ask for help',
    job: 'A wedding speech, written by hand',
    facts: ['4 handwritten pages', '6 hours of thinking'],
    voice: 'Voice note, 1:42',
    proofAlt: 'Handwritten notes for the speech',
  },
  ar: {
    title: 'احصل على مساعدة من إنسان حقيقي، لا روبوت محادثة.',
    text: 'أخبرنا بما تحتاجه: خطاب، أو قرار، أو مدرّس، أو خطة. ينجزه لك شخص موثَّق بيده، ولا تدفع إلا إذا رضيت.',
    cta: 'اطلب مساعدة من شخص',
    earn: 'أريد أن أكسب: تصفّح الطلبات',
    checks: ['أشخاص موثَّقون', 'ادفع فقط عند رضاك', 'بالعربية والإنجليزية'],
    alt: 'رجل مبتسم، واحد من الأشخاص الذين يمكنك طلب مساعدتهم',
    job: 'خطاب زفاف، مكتوب بخط اليد',
    facts: ['٤ صفحات بخط اليد', '٦ ساعات من التفكير'],
    voice: 'مقطع صوتي، ١:٤٢',
    proofAlt: 'ملاحظات مكتوبة بخط اليد للخطاب',
  },
}

// Bars of a recorded voice note, drawn once (not animated).
const wave = [3, 6, 9, 5, 11, 7, 4, 8, 12, 6, 3, 7, 10, 5, 8, 4, 9, 6, 3, 5]

export function Hero({ locale }: { locale: Locale }) {
  const c = copy[locale]
  return (
    <section className="bg-paper">
      <div className="wide-col mx-auto grid gap-12 px-5 pb-16 pt-12 sm:px-8 md:grid-cols-[1.05fr_1fr] md:items-center md:pb-24 md:pt-16">
        <div>
          <h1 className="text-5xl leading-[1.05] !text-ink sm:text-6xl lg:text-7xl">{c.title}</h1>
          <p className="mt-6 max-w-xl text-lg text-muted sm:text-xl">{c.text}</p>

          <div className="mt-9 grid max-w-xl gap-3">
            <Link href="/requests/new" className="flex h-14 items-center justify-center rounded-xl bg-btn px-8 text-base font-semibold text-paper transition hover:bg-btn-dark">
              {c.cta}
            </Link>
            <Link href="/requests" className="flex h-14 items-center justify-center gap-2 rounded-xl border border-line bg-paper px-8 text-base font-semibold text-ink transition hover:border-forest hover:text-forest">
              <Icon name="search" className="size-5 text-forest" /> {c.earn}
            </Link>
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink">
            {c.checks.map((k) => (
              <li key={k} className="flex items-center gap-2"><Icon name="check" className="size-4 text-forest" />{k}</li>
            ))}
          </ul>
        </div>

        {/* The proof: a person, and a record of one finished job. */}
        <figure className="mx-auto w-full max-w-lg overflow-hidden rounded-[20px] border border-line">
          <img src="/images/hero-person.jpg" alt={c.alt} className="aspect-[11/9] w-full object-cover" />
          <figcaption className="grid grid-cols-[6.5rem_1fr] gap-4 border-t border-line bg-paper p-4">
            <img src="/images/made/p1.jpg" alt={c.proofAlt} className="aspect-square w-full rounded-lg object-cover" />
            <div className="min-w-0 self-center">
              <p className="font-display text-xl leading-snug text-ink">{c.job}</p>
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">{c.facts.map((f) => <span key={f}>{f}</span>)}</p>
              <p className="mt-3 flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-forest text-paper" aria-hidden="true">
                  <svg viewBox="0 0 12 12" className="size-3 rtl-flip"><path d="M3 2v8l7-4Z" fill="currentColor" /></svg>
                </span>
                <span className="flex h-6 items-center gap-[3px]" aria-hidden="true">
                  {wave.map((h, i) => <span key={i} className="w-[3px] rounded-full bg-forest/60" style={{ height: `${h * 2}px` }} />)}
                </span>
                <span className="truncate text-xs text-muted">{c.voice}</span>
              </p>
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
