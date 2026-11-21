import Link from "next/link"
import { BrandMark } from "./components/BrandMark"
import { Icon } from "./components/Icon"
import { getT } from "./i18n-server"

export default async function NotFound() {
  const { locale, tr } = await getT()
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <BrandMark className="size-14" />
      <p className="mt-8 font-hand text-2xl text-bark">{tr('hmm, we looked everywhere')}</p>
      <h1 className="mt-1 max-w-md font-display text-5xl leading-[1.05] text-ink">
        {tr('This page wandered off.')}
      </h1>
      <p className="mt-4 max-w-sm text-muted">
        {tr('It may have moved, or it never existed. Either way, there’s a real person ready to help back home.')}
      </p>
      <Link
        className="mt-8 flex h-12 items-center gap-2 rounded-full bg-leaf px-6 text-sm font-bold text-white transition hover:gap-3"
        href="/"
      >
        {tr('Back home')}
        <Icon name="arrow" className="size-4 rtl-flip" />
      </Link>
    </main>
  )
}
