import Link from 'next/link'
import { Hero } from '../components/Hero'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import { TaskPicture } from '../components/Picture'
import { Meta, Section, TextLink } from '../components/ui'
import { getT } from '../i18n-server'
import { pn, requestAr, tFormat, tType } from '../i18n'
import { api } from '../lib/api'
import { due, euro } from '../lib/format'
import type { Profile, RequestItem } from '../lib/types'

// The home page answers three questions, in order:
// what is this, how do I use it, and what can I ask for.
const copy = {
  en: {
    howTitle: 'How it works',
    howSub: 'Three steps. No account needed to look around.',
    steps: [
      { icon: 'pen' as const, title: 'Tell us what you need', text: 'Write it in your own words. Set a budget and a date.' },
      { icon: 'users' as const, title: 'Pick a person', text: 'Real people send you offers. Read their profile and choose one.' },
      { icon: 'check' as const, title: 'Get it, then pay', text: 'They show how they made it. Your money is released only when you’re happy.' },
    ],
    start: 'Start now: it’s free to post',
    byHandTitle: 'Made by hand, not by AI',
    byHandText: 'Every person shares their notes, drafts or a voice note, so you can see the thinking behind the work.',
    promiseLink: 'Read the human promise',
    whatTitle: 'What can I ask for?',
    whatSub: 'Pick one to start your request.',
    open: 'Open requests',
    people: 'People you can ask',
    jobs: 'jobs',
    seeAll: 'See all',
    endTitle: 'Have something on your mind?',
    endText: 'Post it in two minutes. A real person will answer.',
    endCta: 'Ask a person for help',
  },
  ar: {
    howTitle: 'كيف يعمل',
    howSub: 'ثلاث خطوات. لا تحتاج إلى حساب لتتصفّح.',
    steps: [
      { icon: 'pen' as const, title: 'أخبرنا بما تحتاجه', text: 'اكتبه بكلماتك. حدّد ميزانية وموعدًا.' },
      { icon: 'users' as const, title: 'اختر شخصًا', text: 'يرسل لك أشخاص حقيقيون عروضهم. اقرأ ملفاتهم واختر واحدًا.' },
      { icon: 'check' as const, title: 'استلم ثم ادفع', text: 'يُظهرون لك كيف أنجزوا العمل. لا تُحوَّل أموالك إلا عند رضاك.' },
    ],
    start: 'ابدأ الآن: النشر مجاني',
    byHandTitle: 'صُنع باليد، لا بالذكاء الاصطناعي',
    byHandText: 'يشارك كل شخص ملاحظاته أو مسوداته أو مقطعًا صوتيًا، لترى التفكير وراء العمل.',
    promiseLink: 'اقرأ الوعد البشري',
    whatTitle: 'بماذا يمكنني أن أطلب المساعدة؟',
    whatSub: 'اختر نوعًا لتبدأ طلبك.',
    open: 'طلبات مفتوحة',
    people: 'أشخاص يمكنك سؤالهم',
    jobs: 'عملًا',
    seeAll: 'عرض الكل',
    endTitle: 'هل يشغل بالك شيء؟',
    endText: 'انشره في دقيقتين، وسيجيبك إنسان حقيقي.',
    endCta: 'اطلب مساعدة من شخص',
  },
}

const kinds = ['Letters & speeches', 'Decision help', 'Tutoring', 'A plan', 'Ideas & strategy', 'Feedback & critique', 'Book summary', 'Talk it through']

export default async function Landing() {
  const { locale: L, t, tr } = await getT()
  const c = copy[L]
  const [{ requests }, { people }] = await Promise.all([
    api<{ requests: RequestItem[] }>('/requests?limit=3'),
    api<{ people: Profile[] }>('/people'),
  ])
  const brains = [...people].sort((a, b) => b.jobs - a.jobs).slice(0, 3)
  return (
    <main>
      <Hero locale={L} />

      {/* 1. How it works */}
      <section id="how" className="border-y border-line bg-paper">
        <div className="wide-col mx-auto px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="text-4xl sm:text-5xl">{c.howTitle}</h2>
          <p className="mt-3 text-lg text-muted">{c.howSub}</p>
          {/* A real sequence, so the steps are numbered and joined by one line. */}
          <ol className="mt-12 grid gap-10 border-t border-line pt-8 md:grid-cols-3 md:gap-12">
            {c.steps.map((s, i) => (
              <li key={s.title}>
                <span className="font-display text-5xl leading-none text-forest">{i + 1}</span>
                <h3 className="mt-4 text-2xl">{s.title}</h3>
                <p className="mt-2 max-w-xs text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12">
            <Link href="/requests/new" className="inline-flex h-13 items-center gap-2 rounded-xl bg-btn px-8 py-3.5 text-base font-semibold text-paper transition hover:bg-btn-dark">
              {c.start}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. What can I ask for */}
      <Section>
        <div className="mb-8">
          <h2 className="text-4xl">{c.whatTitle}</h2>
          <p className="mt-2 text-lg text-muted">{c.whatSub}</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
          {kinds.map((k) => (
            <li key={k}>
              <Link href="/requests/new" className="group block">
                <TaskPicture type={k} className="h-32 w-full rounded-xl" />
                <span className="mt-3 block font-semibold text-ink group-hover:text-forest group-hover:underline group-hover:underline-offset-4">{tType(L, k)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* 3. Trust: made by a human */}
      <section className="border-y border-line bg-paper">
        <div className="wide-col mx-auto grid gap-10 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-2 md:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/by-hand.jpg" alt="" className="aspect-[4/3] w-full rounded-[28px] object-cover" />
          <div>
            <h2 className="text-4xl sm:text-5xl">{c.byHandTitle}</h2>
            <p className="mt-5 text-lg text-muted">{c.byHandText}</p>
            <div className="mt-6"><TextLink href="/human-promise">{c.promiseLink}</TextLink></div>
          </div>
        </div>
      </section>

      {/* 4. Proof: real requests and real people */}
      <Section title={c.open} href="/requests" hrefLabel={c.seeAll}>
        <ul className="divide-y divide-line border-y border-line">
          {requests.map((r) => (
            <li key={r.id}>
              <Link href={`/requests/${r.id}`} className="grid items-center gap-4 py-5 sm:grid-cols-[7rem_1fr_auto] sm:gap-8">
                <TaskPicture type={r.type} className="h-24 w-full sm:h-16 sm:w-28" />
                <div>
                  <Meta items={[tType(L, r.type), tFormat(L, r.format), `${L === 'ar' ? t.req.due : 'Due'} ${due(r.due, L)}`]} />
                  <h3 className="mt-1 text-2xl">{L === 'ar' ? requestAr[r.id]?.title ?? r.title : r.title}</h3>
                  <p className="mt-1 flex items-center gap-2 text-sm text-muted"><Avatar person={r.client} size="sm" />{t.req.askedBy} {pn(L, r.client)}</p>
                </div>
                <p className="font-display text-3xl text-forest">{euro(r.budget)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={c.people} href="/people" hrefLabel={c.seeAll} band>
        <div className="grid gap-10 md:grid-cols-3">
          {brains.map((b) => (
            <Link key={b.id} href={`/people/${b.id}`} className="group block">
              <div className="flex items-center gap-4">
                <Avatar person={b} size="lg" />
                <div>
                  <h3 className="text-2xl group-hover:underline">{pn(L, b)}</h3>
                  <Meta items={[tr(b.location), `${b.jobs} ${c.jobs}`]} />
                </div>
              </div>
              <p className="mt-4 line-clamp-3 text-muted">{tr(b.bio)}</p>
            </Link>
          ))}
        </div>
      </Section>

      {/* 5. One last, clear action */}
      <Section>
        <div className="rounded-[28px] bg-forest px-6 py-14 text-center sm:px-12">
          <h2 className="text-4xl !text-paper sm:text-5xl">{c.endTitle}</h2>
          <p className="mt-4 text-lg text-paper/80">{c.endText}</p>
          <Link href="/requests/new" className="mt-8 inline-flex h-14 items-center gap-2 rounded-xl bg-btn px-8 text-base font-semibold text-paper transition hover:bg-btn-dark">
            {c.endCta}
          </Link>
        </div>
      </Section>
    </main>
  )
}
