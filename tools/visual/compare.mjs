// Compare two directories of reference frames pixel by pixel.
// Exits non-zero when any image differs by more than --tolerance pixels.
//
//   node tools/visual/compare.mjs --expected tests/visual/baseline --actual tests/visual/current
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
import { parseArgs } from '../browser.mjs'

async function main() {
  const args = parseArgs(process.argv.slice(2), {
    expected: 'tests/visual/baseline',
    actual: 'tests/visual/current',
    diff: 'tests/visual/diff',
    tolerance: '0',
  })
  const tolerance = Number(args.tolerance)
  if (!Number.isInteger(tolerance) || tolerance < 0) throw new Error('--tolerance must be a non-negative integer')

  const names = (await readdir(args.expected)).filter(name => name.endsWith('.png') && !name.startsWith('._')).sort()
  if (!names.length) throw new Error(`No PNG files in ${args.expected}`)
  await mkdir(args.diff, { recursive: true })

  let failed = 0
  for (const name of names) {
    const expected = PNG.sync.read(await readFile(join(args.expected, name)))
    let actual
    try {
      actual = PNG.sync.read(await readFile(join(args.actual, name)))
    } catch {
      console.log(`MISSING  ${name}`)
      failed++
      continue
    }
    if (expected.width !== actual.width || expected.height !== actual.height) {
      console.log(`SIZE     ${name}  ${expected.width}x${expected.height} vs ${actual.width}x${actual.height}`)
      failed++
      continue
    }
    const { width, height } = expected
    const diff = new PNG({ width, height })
    // threshold 0 counts every channel change, however small.
    const count = pixelmatch(expected.data, actual.data, diff.data, width, height, { threshold: 0 })
    const ok = count <= tolerance
    if (!ok) {
      failed++
      await writeFile(join(args.diff, name), PNG.sync.write(diff))
    }
    console.log(`${ok ? 'OK      ' : 'DIFF    '} ${name}  ${count} px differ`)
  }
  if (failed) {
    console.error(`${failed} of ${names.length} images differ; see ${args.diff}`)
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
