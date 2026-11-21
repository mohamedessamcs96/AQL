import { cookies } from 'next/headers'
import { LOCALE_COOKIE, dict, makeTr, type Locale } from './i18n'

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value
  return v === 'ar' ? 'ar' : 'en'
}

export async function getT() {
  const locale = await getLocale()
  return { locale, t: dict[locale], tr: makeTr(locale) }
}
