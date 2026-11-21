'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { makeTr, type Locale, type Tr } from '../i18n'

const Ctx = createContext<Locale>('en')

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>
}

export const useLocale = () => useContext(Ctx)
export const useTr = (): Tr => makeTr(useContext(Ctx))
