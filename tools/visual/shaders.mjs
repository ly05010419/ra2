// Record every shader source string the game hands to WebGL and compare it
// with a saved baseline. Identical sources mean GLSL refactors cannot have
// changed what the GPU compiles.
//
//   node tools/visual/shaders.mjs --mode record --file tests/visual/shaders.baseline.json
//   node tools/visual/shaders.mjs --mode check  --file tests/visual/shaders.baseline.json
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'

const hookShaderSource = () => {
  window.__shaderSources = []
  const original = WebGL2RenderingContext.prototype.shaderSource
  WebGL2RenderingContext.prototype.shaderSource = function (shader, source) {
    window.__shaderSources.push(source)
    return original.call(this, shader, source)
  }
}

const digest = text => createHash('sha256').update(text).digest('hex')

async function collect(url) {
  const { browser, page, errors } = await openGame(url, { beforeLoad: hookShaderSource })
  try {
    // Draw the reference frames so every lazily compiled program is built.
    await page.evaluate(() => {
      window.__tidalCaptureReferenceFrame(0, false)
      window.__tidalCaptureReferenceFrame(0, true)
    })
    const sources = await page.evaluate(() => window.__shaderSources)
    return { sources, errors }
  } finally {
    await browser.close()
  }
}

async function main() {
  const { url, mode, file } = parseArgs(process.argv.slice(2), {
    url: DEFAULT_URL,
    mode: 'check',
    file: 'tests/visual/shaders.baseline.json',
  })
  if (mode !== 'record' && mode !== 'check') throw new Error('--mode must be record or check')
  const { sources, errors } = await collect(url)
  if (errors.length) throw new Error(`Console errors:\n${errors.join('\n')}`)
  // Compile order may legitimately change; compare the set of distinct sources.
  const hashes = [...new Set(sources.map(digest))].sort()
  if (mode === 'record') {
    await writeFile(file, JSON.stringify(hashes, null, 1) + '\n')
    console.log(`recorded ${hashes.length} distinct shader sources to ${file}`)
    return
  }
  const expected = JSON.parse(await readFile(file, 'utf8'))
  const missing = expected.filter(hash => !hashes.includes(hash))
  const added = hashes.filter(hash => !expected.includes(hash))
  if (missing.length || added.length) {
    console.error(`shader sources changed: ${missing.length} missing, ${added.length} new`)
    process.exitCode = 1
    return
  }
  console.log(`OK       ${hashes.length} distinct shader sources identical`)
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
