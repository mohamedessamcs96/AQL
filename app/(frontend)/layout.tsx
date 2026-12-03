import React from "react"
import type { Metadata, Viewport } from "next"
import "./styles.css"
import { getT } from "./i18n-server"
import { LocaleProvider } from "./components/LocaleProvider"
import { InstallPrompt } from "./components/InstallPrompt"

const title = "Human Intelligence"
const description =
  "Human Intelligence: real people think, write and plan for you, by hand."

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: title, template: "%s · Human Intelligence" },
  description,
  applicationName: title,
  formatDetection: { telephone: false },
  icons: { icon: [{ url: "/icons/favicon-48.png", sizes: "48x48" }, { url: "/icons/icon-192.png", sizes: "192x192" }], apple: "/icons/apple-touch-icon.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title, statusBarStyle: "default" },
  openGraph: { title, description },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
  themeColor: "#0c3f29",
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getT()
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body className="min-h-dvh bg-paper text-ink antialiased">
        <a className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-forest focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white" href="#root">
          {t.skip}
        </a>
        <div id="root" tabIndex={-1}>
          <LocaleProvider locale={locale}>
            {children}
            <InstallPrompt />
          </LocaleProvider>
        </div>
      </body>
    </html>
  )
}
