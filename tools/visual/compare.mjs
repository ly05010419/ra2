// Compare two directories of reference frames pixel by pixel.
// Exits non-zero when any image differs by more than --tolerance pixels.
//
//   node tools/visual/compare.mjs --expected tests/visual/baseline --actual tests/visual/current
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, normalize } from 'node:path'
import { fingerprint, readFrames } from './frames.mjs'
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

  const directory = normalize(args.expected).replace(/\/$/, '')
  const hashes = ['tests/visual/baseline', 'tests/e2e/baseline'].includes(directory) ? await readFrames() : null
  const names = hashes
    ? Object.keys(hashes)
        .filter(path => path.startsWith(directory + '/'))
        .map(path => path.slice(directory.length + 1))
    : (await readdir(args.expected)).filter(name => name.endsWith('.png') && !name.startsWith('._')).sort()
  if (!names.length) throw new Error(`No PNG files in ${args.expected}`)
  await mkdir(args.diff, { recursive: true })

  let failed = 0
  for (const name of names) {
    const path = join(directory, name)
    const digest = hashes?.[path]
    let actual
    try {
      const bytes = await readFile(join(args.actual, name))
      if (digest && fingerprint(bytes) === digest) {
        console.log('OK       ' + name + '  identical pixels')
        continue
      }
      actual = PNG.sync.read(bytes)
    } catch {
      console.log(`MISSING  ${name}`)
      failed++
      continue
    }
    const local = await readFile(path).catch(error => {
      if (error.code !== 'ENOENT') throw error
      return null
    })
    if (!local || (digest && fingerprint(local) !== digest)) {
      console.error('DIFF     ' + name + '  no matching local reference for pixel diff')
      failed++
      continue
    }
    const expected = PNG.sync.read(local)
    if (expected.width !== actual.width || expected.height !== actual.height) {
      console.log(`SIZE     ${name}  ${expected.width}x${expected.height} vs ${actual.width}x${actual.height}`)
      failed++
      continue
    }
    const { width, height } = expected
    const diff = new PNG({ width, height })
    // threshold 0 counts every channel change, however small.
    const count = pixelmatch(expected.data, actual.data, diff.data, width, height, { threshold: 0 })
    const ok = digest && !tolerance ? false : count <= tolerance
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
