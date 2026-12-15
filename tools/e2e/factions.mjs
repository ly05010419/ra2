import assert from 'node:assert/strict'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'
import { runScenario } from './interaction.mjs'

const { url } = parseArgs(process.argv.slice(2), { url: DEFAULT_URL })
const target = new URL(url)
target.searchParams.set('paused', '')
const { browser, page, errors } = await openGame(target.href, { viewport: { width: 1600, height: 900 } })

function capture(name) {
  return page.screenshot({
    path: 'tests/e2e/current/' + name + '.png',
    style: 'nav,#controls,#performance{visibility:hidden!important}',
  })
}

async function switchTo(id) {
  await page.locator('#' + id).click()
  await page.waitForSelector('#' + id + '[aria-current=page]')
  await page.waitForFunction(() => window.tidalReady)
  assert.ok(new URL(page.url()).searchParams.has('paused'))
  assert.equal(await page.locator('.unit-marker').count(), 13)
}

try {
  await switchTo('soviet')
  const result = await runScenario(page, async name => {
    const file = { home: 'soviet-base', zoom: 'soviet-closeup' }[name]
    if (file) await capture(file)
  })
  assert.equal(result['box-select'].selectedUnits, 8)
  assert.equal(result.unitsMoved, true)
  assert.equal(result.afterEscape.selectedUnits, 0)
  await page.locator('#qualityToggle').click()
  await page.waitForSelector('#qualityToggle[aria-pressed=true]')
  await capture('soviet')
  const yard = new URL(page.url())
  yard.searchParams.set('quality', '')
  const views = []
  for (const angle of ['', 'front']) {
    yard.searchParams.set('yard', angle)
    await page.goto(yard.href)
    await page.waitForFunction(() => window.tidalReady)
    const file = angle ? 'soviet-yard-front' : 'soviet-yard'
    views.push(await capture(file))
  }
  assert.ok(!views[0].equals(views[1]), 'The two construction yard viewpoints should be distinct')
  await switchTo('allies')
  assert.equal(new URL(page.url()).searchParams.has('faction'), false)
  assert.deepEqual(errors, [])
  console.log('OK       faction switch and Soviet movement')
} finally {
  await browser.close()
}
