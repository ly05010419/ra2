// Capture eight actual studio views in order. Never update comparison baselines.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'
import { studioIds } from '../../src/faction.js'

const { url, model, out } = parseArgs(process.argv.slice(2), {
  url: DEFAULT_URL,
  model: 'launch',
  out: 'tests/e2e/current',
})
if (!Object.hasOwn(studioIds, model)) throw new Error('Unknown studio model: ' + model)
const target = new URL(url)
target.search = new URLSearchParams({ faction: 'soviet', paused: '', quality: '', [model]: 'studio' })
const width = 512,
  height = 288
const { browser, page, errors } = await openGame(target.href, { viewport: { width, height } })
try {
  const sheet = new PNG({ width: 4 * width, height: 2 * height })
  await page.addStyleTag({ content: 'nav,#controls,#performance,#tactics{visibility:hidden!important}' })
  // Give the end-on views room above and below the model.
  await page.mouse.move(width / 2, height / 2)
  await page.mouse.wheel(0, 125)
  for (let i = 0; i < 8; i++) {
    if (i) await page.keyboard.press('KeyE')
    await page.evaluate(
      () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
    const frame = PNG.sync.read(await page.screenshot())
    PNG.bitblt(frame, sheet, 0, 0, width, height, (i % 4) * width, Math.floor(i / 4) * height)
  }
  if (errors.length) throw new Error(errors.join('\n'))
  await mkdir(out, { recursive: true })
  const file = join(out, model + '-orbit.png')
  await writeFile(file, PNG.sync.write(sheet))
  console.log(file)
} finally {
  await browser.close()
}
