// Prints doc/index.html to doc/Human-Intelligence-API-Guide.pdf with headless Chrome.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const docDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../doc')
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const pdf = path.join(docDir, 'Human-Intelligence-API-Guide.pdf')
const result = spawnSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=8000',
  `--print-to-pdf=${pdf}`, pathToFileURL(path.join(docDir, 'index.html')).href,
], { stdio: 'pipe' })
if (result.status !== 0) {
  console.error(result.stderr.toString())
  process.exit(1)
}
console.log('Wrote doc/Human-Intelligence-API-Guide.pdf')
