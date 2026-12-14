// Shared helpers for the headless regression tools: launch the locally
// installed Chrome and open the game until it reports `tidalReady`.
import { chromium } from 'playwright-core'

export const DEFAULT_URL = 'http://127.0.0.1:4173/'
const READY_TIMEOUT_MS = 180_000

export function parseArgs(argv, defaults) {
  const args = { ...defaults }
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    if (!key.startsWith('--')) throw new Error(`Unexpected argument: ${key}`)
    const name = key.slice(2)
    if (!(name in defaults)) throw new Error(`Unknown option: ${key}`)
    const value = argv[i + 1]
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${key}`)
    args[name] = value
    i++
  }
  return args
}

export async function openGame(url, { viewport = { width: 2048, height: 1152 }, beforeLoad } = {}) {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport })
  if (beforeLoad) await page.addInitScript(beforeLoad)
  const errors = []
  page.on('pageerror', error => errors.push(error.stack || String(error)))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  try {
    await page.goto(url, { waitUntil: 'load', timeout: READY_TIMEOUT_MS })
    await page.waitForFunction(
      () =>
        window.tidalReady === true ||
        [...document.querySelectorAll('aside')].some(note => note.textContent.startsWith('Three.js error')),
      null,
      { timeout: READY_TIMEOUT_MS, polling: 250 },
    )
  } catch (error) {
    await browser.close()
    throw new Error(`Game did not become ready at ${url}: ${error.message}\n${errors.join('\n')}`, { cause: error })
  }
  const ready = await page.evaluate(() => window.tidalReady === true)
  if (!ready) {
    await browser.close()
    throw new Error(`Game failed to start:\n${errors.join('\n')}`)
  }
  return { browser, page, errors }
}
