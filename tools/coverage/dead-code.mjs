// List source blocks that never run during start-up, the reference captures and
// the interaction scenario. Run against the Vite dev server so each module is
// served (almost) as written; lines are mapped back by matching the block text.
//
//   node tools/coverage/dead-code.mjs --url http://127.0.0.1:5173/ --filter /src/world/
import { readFile } from 'node:fs/promises'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'
import { runScenario } from '../e2e/interaction.mjs'

const MIN_CHARS = 40

function lineOf(text, offset) {
  let line = 1
  for (let i = 0; i < offset; i++) if (text.charCodeAt(i) === 10) line++
  return line
}

async function main() {
  const { url, filter } = parseArgs(process.argv.slice(2), { url: DEFAULT_URL, filter: '/src/world/' })
  const target = new URL(url)
  target.searchParams.set('paused', '')
  const { browser, page } = await openGame(target.href, {
    viewport: { width: 1600, height: 900 },
    beforeLoad: undefined,
  })
  // Coverage must start before the modules evaluate: reload with it enabled.
  await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: false })
  await page.reload()
  await page.waitForFunction(() => window.tidalReady === true, null, { timeout: 180_000 })
  await page.evaluate(() => {
    window.__tidalCaptureReferenceFrame(0, false)
    window.__tidalCaptureReferenceFrame(0, true)
  })
  await runScenario(page, async () => {})
  const entries = await page.coverage.stopJSCoverage()
  await browser.close()

  for (const entry of entries) {
    const path = new URL(entry.url).pathname
    if (!path.includes(filter)) continue
    const served = entry.source
    const file = decodeURIComponent(path).slice(1)
    const original = await readFile(file, 'utf8')
    // Innermost zero-count ranges; nested zero ranges are folded into parents.
    const zero = entry.functions
      .flatMap(f => f.ranges)
      .filter(r => r.count === 0)
      .sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset)
    const outer = []
    for (const r of zero) {
      const last = outer.at(-1)
      if (last && r.startOffset >= last.startOffset && r.endOffset <= last.endOffset) continue
      outer.push(r)
    }
    const report = []
    for (const r of outer) {
      const text = served.slice(r.startOffset, r.endOffset)
      if (text.trim().length < MIN_CHARS) continue
      const at = original.indexOf(text)
      const start = at >= 0 ? lineOf(original, at) : '?'
      const end = at >= 0 ? lineOf(original, at + text.length) : '?'
      report.push(`  ${start}-${end}  ${text.trim().split('\n')[0].slice(0, 90)}`)
    }
    if (report.length) console.log(`${file}\n${report.join('\n')}`)
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
