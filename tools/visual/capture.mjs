// Render fixed reference frames (camera at home, time frozen at 0) through the
// game's own `__tidalCaptureReferenceFrame` hook and save them as PNG files.
//
//   node tools/visual/capture.mjs --url http://127.0.0.1:4173/ --out tests/visual/current
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'

const WIDTH = 2048
const HEIGHT = 1152

// Four orbit angles of the shaded image plus the object-id pass, which
// catches geometry or registration changes the lighting might hide.
export const VIEWS = [
  { name: 'shaded-000', offset: 0, ids: false },
  { name: 'shaded-090', offset: Math.PI / 2, ids: false },
  { name: 'shaded-180', offset: Math.PI, ids: false },
  { name: 'shaded-270', offset: (3 * Math.PI) / 2, ids: false },
  { name: 'ids-000', offset: 0, ids: true },
]

async function captureView(page, { offset, ids }) {
  const base64 = await page.evaluate(
    ([offset, ids]) => {
      const pixels = window.__tidalCaptureReferenceFrame(offset, ids)
      let binary = ''
      const chunk = 0x8000
      for (let i = 0; i < pixels.length; i += chunk) {
        binary += String.fromCharCode.apply(null, pixels.subarray(i, i + chunk))
      }
      return btoa(binary)
    },
    [offset, ids],
  )
  const raw = Buffer.from(base64, 'base64')
  if (raw.length !== WIDTH * HEIGHT * 4) {
    throw new Error(`Expected ${WIDTH * HEIGHT * 4} bytes, got ${raw.length}`)
  }
  // readPixels is bottom-up; PNG rows are top-down.
  const png = new PNG({ width: WIDTH, height: HEIGHT })
  const row = WIDTH * 4
  for (let y = 0; y < HEIGHT; y++) {
    raw.copy(png.data, y * row, (HEIGHT - 1 - y) * row, (HEIGHT - y) * row)
  }
  return PNG.sync.write(png)
}

async function main() {
  const { url, out } = parseArgs(process.argv.slice(2), { url: DEFAULT_URL, out: 'tests/visual/current' })
  await mkdir(out, { recursive: true })
  const { browser, page, errors } = await openGame(url)
  try {
    for (const view of VIEWS) {
      const file = join(out, `${view.name}.png`)
      await writeFile(file, await captureView(page, view))
      console.log(`captured ${file}`)
    }
  } finally {
    await browser.close()
  }
  if (errors.length) {
    console.error(`Console errors during capture:\n${errors.join('\n')}`)
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
