'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useLocale } from './LocaleProvider'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

/** Set by the login and signup forms; the prompt shows once it sees it. */
const JUST_LOGGED_IN = 'bb-just-logged-in'
/** When "Not now" was pressed. We wait a week before asking again. */
const SNOOZED_AT = 'bb-install-snoozed'
const WEEK = 7 * 24 * 60 * 60 * 1000

/** Call right before sending someone on after they log in or sign up. */
export function askToInstallAfterLogin() {
  try { sessionStorage.setItem(JUST_LOGGED_IN, '1') } catch {}
  window.dispatchEvent(new Event(JUST_LOGGED_IN))
}

const copy = {
  en: {
    title: 'Get the Human Intelligence app',
    text: 'Open your requests and offers from your home screen, in one tap. It still opens on a weak connection.',
    install: 'Install the app',
    later: 'Not now',
    iosIntro: 'Add it to your home screen in two steps:',
    ios1: 'Tap the Share button at the bottom of Safari.',
    ios2: 'Choose “Add to Home Screen”.',
    ok: 'Got it',
  },
  ar: {
    title: 'حمّل تطبيق Human Intelligence',
    text: 'افتح طلباتك والعروض عليها من شاشتك الرئيسية بلمسة واحدة. ويعمل حتى مع اتصال ضعيف.',
    install: 'ثبّت التطبيق',
    later: 'ليس الآن',
    iosIntro: 'أضفه إلى شاشتك الرئيسية في خطوتين:',
    ios1: 'اضغط زر «مشاركة» أسفل Safari.',
    ios2: 'اختر «إضافة إلى الشاشة الرئيسية».',
    ok: 'حسنًا',
  },
}

function snoozed() {
  try {
    const at = Number(localStorage.getItem(SNOOZED_AT))
    return at > 0 && Date.now() - at < WEEK
  } catch {
    return false
  }
}

function pending() {
  try { return sessionStorage.getItem(JUST_LOGGED_IN) === '1' } catch { return false }
}

function clearPending() {
  try { sessionStorage.removeItem(JUST_LOGGED_IN) } catch {}
}

export function InstallPrompt() {
  const c = copy[useLocale()]
  const pathname = usePathname()
  const [event, setEvent] = useState<InstallEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [closed, setClosed] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})

    setInstalled(window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
    // iPhones and iPads have no install button, only "Add to Home Screen" in Safari.
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    setLoggedIn(pending())

    // Chrome and Edge offer this early, often before login. Keep it for later.
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as InstallEvent)
    }
    const onLogin = () => setLoggedIn(true)
    const onInstalled = () => {
      setInstalled(true)
      clearPending()
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener(JUST_LOGGED_IN, onLogin)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener(JUST_LOGGED_IN, onLogin)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  // Wait until they reach a normal page: not the login form, and not halfway through onboarding.
  const busyHere = ['/login', '/signup', '/onboarding'].some((p) => pathname?.startsWith(p))
  const canInstall = Boolean(event) || ios
  const show = loggedIn && !installed && !closed && !busyHere && canInstall && !snoozed()

  // Show it once per login: leaving the page or reloading won't bring it back.
  useEffect(() => {
    if (show) clearPending()
  }, [show])

  if (!show) return null

  const later = () => {
    setClosed(true)
    try { localStorage.setItem(SNOOZED_AT, String(Date.now())) } catch {}
  }

  const iosSteps = ios && !event

  return (
    <div
      role="dialog"
      aria-labelledby="install-title"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl border border-line bg-paper p-5 shadow-2xl motion-safe:animate-[rise_.35s_ease-out] sm:bottom-6"
    >
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={56} height={56} className="size-14 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p id="install-title" className="font-display text-2xl leading-tight text-forest">{c.title}</p>
          <p className="mt-1 text-sm text-muted">{iosSteps ? c.iosIntro : c.text}</p>
        </div>
      </div>

      {iosSteps && (
        <ol className="mt-4 space-y-3 text-sm">
          <li className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-forest" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
              </svg>
            </span>
            {c.ios1}
          </li>
          <li className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-forest" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <rect x="4" y="4" width="16" height="16" rx="3" />
                <path d="M12 8v8M8 12h8" />
              </svg>
            </span>
            {c.ios2}
          </li>
        </ol>
      )}

      <div className="mt-5 flex items-center justify-end gap-5">
        <button type="button" onClick={later} className="text-sm font-semibold text-muted hover:underline">
          {iosSteps ? c.ok : c.later}
        </button>
        {event && (
          <button
            type="button"
            onClick={async () => {
              await event.prompt()
              const { outcome } = await event.userChoice
              setEvent(null)
              if (outcome === 'dismissed') later()
              else setClosed(true)
            }}
            className="h-11 rounded-xl bg-btn px-6 text-sm font-semibold text-paper transition hover:bg-btn-dark"
          >
            {c.install}
          </button>
        )}
      </div>
    </div>
  )
}
