// Drive the real input paths (mouse gestures, wheel, keys, selection and move
// orders) with game time frozen by `?paused`, then save a screenshot after
// each step plus the observable DOM state. Paused frames are deterministic,
// so the screenshots can be compared pixel for pixel with compare.mjs.
//
//   node tools/e2e/interaction.mjs --url http://127.0.0.1:4173/ --out tests/e2e/current
//   node tools/e2e/interaction.mjs --out tests/e2e/current --expected tests/e2e/baseline/state.json
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'

const VIEWPORT = { width: 1600, height: 900 }
// The canvas keeps 16:9, so it fills this viewport exactly.
const at = (u, v) => ({ x: Math.round(VIEWPORT.width * u), y: Math.round(VIEWPORT.height * v) })

async function settle(page) {
  // Two animation frames: one to process the input, one to draw it.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
}

async function domState(page) {
  return page.evaluate(() => {
    const visible = [...document.querySelectorAll('.unit-marker')].filter(m => !m.hidden)
    return {
      selectedUnits: visible.length,
      moveMarkerShown: !document.querySelector('#move-marker').hidden,
      orbitActive: document.querySelector('#orbit').classList.contains('active'),
      coastActive: document.querySelector('#coast').classList.contains('active'),
      pauseLabel: document.querySelector('#pause').textContent,
    }
  })
}

async function markerPositions(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.unit-marker')].filter(m => !m.hidden).map(m => m.style.left + ',' + m.style.top),
  )
}

async function drag(page, button, from, to, steps = 12) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down({ button })
  await page.mouse.move(to.x, to.y, { steps })
  await page.mouse.up({ button })
}

export async function runScenario(page, shoot) {
  const states = {}
  const step = async name => {
    await settle(page)
    await shoot(name)
    states[name] = await domState(page)
  }
  await step('home')
  await drag(page, 'right', at(0.5, 0.5), at(0.6, 0.46))
  await step('orbit')
  await page.mouse.move(at(0.45, 0.55).x, at(0.45, 0.55).y)
  await page.mouse.wheel(0, -400)
  await step('zoom')
  await drag(page, 'middle', at(0.5, 0.5), at(0.44, 0.58))
  await step('pan')
  await page.keyboard.press('KeyR')
  await step('reset')
  await page.keyboard.press('KeyE')
  await step('turn-right')
  await page.keyboard.press('KeyQ')
  await page.keyboard.press('KeyQ')
  await step('turn-left')
  await page.keyboard.press('KeyV')
  await step('coast-view')
  await page.keyboard.press('KeyV')
  await page.keyboard.press('KeyR')
  await step('reset-again')
  await drag(page, 'left', at(0.41, 0.44), at(0.74, 0.82), 8)
  await step('box-select')
  await page.mouse.click(at(0.61, 0.5).x, at(0.61, 0.5).y, { button: 'right' })
  await step('move-order')
  // Resume time briefly: the ordered units must leave their markers' spots.
  const before = await markerPositions(page)
  await page.keyboard.press('Space')
  await page.waitForTimeout(1500)
  await page.keyboard.press('Space')
  await settle(page)
  const after = await markerPositions(page)
  states.unitsMoved = before.length > 0 && before.some((p, i) => p !== after[i])
  await page.keyboard.press('Escape')
  await settle(page)
  states.afterEscape = await domState(page)
  return states
}

async function main() {
  const { url, out, expected } = parseArgs(process.argv.slice(2), {
    url: DEFAULT_URL,
    out: 'tests/e2e/current',
    expected: '',
  })
  await mkdir(out, { recursive: true })
  const target = new URL(url)
  target.searchParams.set('paused', '')
  const { browser, page, errors } = await openGame(target.href, { viewport: VIEWPORT })
  let states
  try {
    // Hide the toolbar, hint and performance panel: their timers make shots racy.
    await page.addStyleTag({ content: 'nav,#controls,#performance{visibility:hidden!important}' })
    states = await runScenario(page, name => page.screenshot({ path: join(out, `${name}.png`) }))
  } finally {
    await browser.close()
  }
  await writeFile(join(out, 'state.json'), JSON.stringify(states, null, 1) + '\n')
  console.log(`saved ${Object.keys(states).length} steps to ${out}`)
  let failed = errors.length > 0
  if (errors.length) console.error(`Console errors:\n${errors.join('\n')}`)
  if (!states.unitsMoved) {
    console.error('Selected units did not move after the order')
    failed = true
  }
  if (expected) {
    const reference = JSON.parse(await readFile(expected, 'utf8'))
    if (!isDeepStrictEqual(reference, states)) {
      console.error('DOM state differs from', expected)
      failed = true
    } else console.log('OK       DOM state identical')
  }
  if (failed) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
