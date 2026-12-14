// Run the in-game frame benchmark (`?fps-check`) headlessly and save its table.
// Headless numbers are only comparable with other headless runs on the same machine.
//
//   node tools/perf/benchmark.mjs --url http://127.0.0.1:4173/ --out tests/perf/run.local.json
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'

// Four phases of warmup + duration add up to about 40 seconds.
const BENCHMARK_TIMEOUT_MS = 180_000

async function main() {
  const { url, out } = parseArgs(process.argv.slice(2), { url: DEFAULT_URL, out: 'tests/perf/run.local.json' })
  const target = new URL(url)
  target.searchParams.set('fps-check', '')
  const { browser, page, errors } = await openGame(target.href, { viewport: { width: 1600, height: 900 } })
  let results
  try {
    await page.waitForFunction(() => Array.isArray(window.tidalFrameBenchmark), null, {
      timeout: BENCHMARK_TIMEOUT_MS,
      polling: 1000,
    })
    results = await page.evaluate(() => window.tidalFrameBenchmark)
  } finally {
    await browser.close()
  }
  console.table(
    results.map(row => ({
      phase: row.label,
      'avg fps': row.average.toFixed(1),
      'min fps': row.minimum.toFixed(1),
      'p95 ms': row.p95.toFixed(1),
      'moved frames': row.movement,
    })),
  )
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, JSON.stringify({ url: target.href, date: new Date().toISOString(), results }, null, 2) + '\n')
  console.log(`saved ${out}`)
  if (errors.length) {
    console.error(`Console errors during benchmark:\n${errors.join('\n')}`)
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
