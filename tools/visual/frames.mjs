// Store dimensions and a digest of decoded pixels, without distributing screenshots.
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { PNG } from 'pngjs'

const file = 'tests/visual/frames.baseline.json'

export function fingerprint(bytes) {
  const { width, height, data } = PNG.sync.read(bytes)
  return width + 'x' + height + ' ' + createHash('sha256').update(data).digest('hex')
}

export async function readFrames() {
  return JSON.parse(await readFile(file, 'utf8'))
}

// Explicit input paths only. Review a new local baseline before recording it.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = process.argv.slice(2)
  if (!paths.length) throw new Error('Supply reviewed local baseline paths')
  const hashes = await readFrames()
  for (const path of paths) {
    if (
      !/^tests\/(visual\/baseline|e2e\/[\w-]+)\/[\w-]+\.png$/.test(path) ||
      path.includes('/current/') ||
      path.includes('/diff/')
    )
      throw new Error('Not a baseline path: ' + path)
    hashes[path] = fingerprint(await readFile(path))
  }
  await writeFile(file, JSON.stringify(hashes, Object.keys(hashes).sort(), 2) + '\n')
}
