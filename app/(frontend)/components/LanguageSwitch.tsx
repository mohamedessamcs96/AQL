'use client'

import { useRouter } from 'next/navigation'
import { LOCALE_COOKIE, type Locale } from '../i18n'

export function LanguageSwitch({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      lang={locale === 'en' ? 'ar' : 'en'}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${locale === 'en' ? 'ar' : 'en'}; path=/; max-age=31536000; samesite=lax`
        router.refresh()
      }}
      className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-forest transition hover:bg-mist"
    >
      {label}
    </button>
  )
}
