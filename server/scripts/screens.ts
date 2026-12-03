// Takes phone-width screenshots of the running website for the API guide.
// Needs the website on :3000 and Google Chrome installed. Run: npm run docs:screens
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../doc/screens')
const site = process.env.SITE_URL ?? 'http://localhost:3000'
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const port = 9333

// name, path, how far to scroll first
const screens: [string, string, number][] = [
  ['home', '/', 0],
  ['signup', '/signup', 0],
  ['login', '/login', 0],
  ['people', '/people', 0],
  ['profile', '/people/maya', 0],
  ['requests', '/requests', 560],
  ['request', '/requests/wedding-speech', 0],
  ['offer', '/requests/wedding-speech', 900],
  ['new-request', '/requests/new', 0],
  ['work', '/account/work/creative-act', 0],
  ['feed', '/news', 560],
  ['account', '/account', 0],
  ['messages', '/account/messages/creative-act?with=maya', 0],
  ['practices', '/practices', 0],
  ['practice', '/practices/read-paper', 0],
  ['circles', '/journal/circles', 0],
  ['circle', '/journal/circles/sunday-readers', 0],
  ['news', '/journal', 0],
]

mkdirSync(out, { recursive: true })
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${path.join(tmpdir(), 'bb-shots')}`, 'about:blank'], { stdio: 'ignore' })

try {
  let pageWs = ''
  for (let i = 0; i < 50 && !pageWs; i++) {
    await wait(200)
    try {
      const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; url: string; webSocketDebuggerUrl: string }[]
      // The blank tab we opened (newer Chrome also lists hidden pages such as the omnibox popup).
      pageWs = list.find((t) => t.type === 'page' && t.url === 'about:blank')?.webSocketDebuggerUrl ?? ''
    } catch {}
  }
  if (!pageWs) throw new Error('Chrome did not start')

  const ws = new WebSocket(pageWs)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map<number, (v: any) => void>()
  const events: ((m: any) => void)[] = []
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(String(e.data))
    if (m.id && pending.has(m.id)) { pending.get(m.id)!(m.result ?? m.error); pending.delete(m.id) }
    else events.forEach((fn) => fn(m))
  })
  // Each command gets 30 seconds; a stuck page fails that screen instead of hanging the run.
  const send = (method: string, params: object = {}) =>
    new Promise<any>((resolve, reject) => {
      const n = ++id
      const timer = setTimeout(() => { pending.delete(n); reject(new Error(`${method} took too long`)) }, 30_000)
      pending.set(n, (v) => { clearTimeout(timer); resolve(v) })
      ws.send(JSON.stringify({ id: n, method, params }))
    })
  // Waits for the page's load event, but never more than 20 seconds.
  const loaded = () => new Promise<void>((resolve) => {
    const done = () => { const i = events.indexOf(fn); if (i >= 0) events.splice(i, 1); resolve() }
    const fn = (m: any) => { if (m.method === 'Page.loadEventFired') done() }
    events.push(fn)
    setTimeout(done, 20_000)
  })

  await send('Page.enable')
  // Log in as Nora so the account pages show her real data.
  const login = await fetch(`${site}/backend/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'nora@humanintelligence.test', password: 'human-demo' }) })
  const token = ((await login.json()) as { token?: string }).token
  if (!token) throw new Error('Could not log in as Nora. Is the API running with sample data (npm run seed -- --reset)?')
  await send('Network.enable')
  await send('Network.setCookie', { name: 'bb_token', value: token, url: site, httpOnly: true, path: '/' })
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  // Dismiss the install popup before any page runs.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('bb-install-dismissed','1')}catch{}" })

  const failed: string[] = []
  // ONLY=login,home retakes just those screens.
  const only = process.env.ONLY?.split(',')
  for (const [name, route, y] of screens.filter(([n]) => !only || only.includes(n))) {
   try {
    const done = loaded()
    await send('Page.navigate', { url: site + route })
    await done
    await wait(1800) // let images and fonts settle
    await send('Runtime.evaluate', {
      expression: `(() => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; document.head.appendChild(s); window.scrollTo(0, ${y}) })()`,
    })
    await wait(400)
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(path.join(out, `${name}.png`), Buffer.from(data, 'base64'))
    console.log('saved', name)
   } catch (e) {
    failed.push(name)
    console.log('failed', name, (e as Error).message)
   }
  }
  if (failed.length) process.exitCode = 1
  ws.close()
} finally {
  proc.kill()
}
