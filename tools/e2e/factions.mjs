import assert from 'node:assert/strict'
import { fingerprint, readFrames } from '../visual/frames.mjs'
import { DEFAULT_URL, openGame, parseArgs } from '../browser.mjs'
import { runScenario } from './interaction.mjs'

const frames = await readFrames()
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

const detailViews = [
  ['kirov', 1500],
  ['miner', 1400],
  ['light', 1400],
  ['tank', 1400],
  ['yard', 1064],
  ['lab', 816],
  ['tesla', 600],
  ['reactor', 720],
  ['nuclear', 1200],
  ['orb', 1124],
  ['radar', 720],
  ['barracks', 500],
  ['silo', 1000],
  ['oil', 1000],
  ['dock', 1500],
  ['launch', 1400],
  ['cruiser', 1400],
  ['refinery', 900],
  ['factory', 1064],
]
const changed = []
async function checkDetail(id, file, width) {
  assert.equal(await page.locator('#factions').getAttribute('data-detail'), id)
  const shot = await page.screenshot({
    clip: { x: (1600 - width) / 2, y: 0, width, height: 900 },
    style: 'nav,#controls,#performance{visibility:hidden!important}',
    path: 'tests/e2e/current/' + id + '-' + file + '.png',
  })
  const reference = frames['tests/e2e/' + id + '/' + file + '.png']
  if (fingerprint(shot) !== reference) changed.push(id + ' ' + file)
}

async function checkCursor() {
  const cursor = await page.locator('canvas').evaluate(canvas => getComputedStyle(canvas).cursor)
  assert.match(cursor, /move\.svg.*30 24/)
}

async function checkBuilding(x, y, name) {
  await page.mouse.click(x, y)
  const marker = page.locator('#building-marker')
  assert.ok(await marker.isVisible(), 'Expected to select ' + name)
  assert.equal(await marker.textContent(), name)
  assert.equal(await page.locator('.unit-marker:not([hidden])').count(), 0)
  await checkCursor()
  await page.mouse.click(975, 450, { button: 'right' })
  assert.ok(await page.locator('#move-marker').isHidden())
  await page.keyboard.press('Escape')
  assert.ok(await marker.isHidden())
}

async function checkBoats() {
  const selector = '.unit-marker.vessel:not([hidden])'
  const selected = page.locator(selector)
  await page.mouse.move(1215, 85)
  await page.mouse.down()
  await page.mouse.move(1560, 282, { steps: 6 })
  await page.mouse.up()
  assert.equal(await selected.count(), 2, 'Box-select both boats')
  await page.mouse.click(1284, 119)
  assert.equal(await selected.count(), 1, 'Pick the cruiser')
  await page.keyboard.down('Shift')
  await page.mouse.click(1522, 252)
  await page.keyboard.up('Shift')
  assert.equal(await selected.count(), 2, 'Add the launch')
  assert.ok(await page.locator('#building-marker').isHidden())
  await page.mouse.click(975, 450, { button: 'right' })
  assert.ok(await page.locator('#move-marker').isHidden(), 'Ignore inland destinations')
  const tops = await selected.evaluateAll(els => els.map(e => parseFloat(e.style.top)))
  await page.mouse.click(1190, 40, { button: 'right' })
  await page.waitForSelector('#move-marker:not([hidden])')
  await page.keyboard.press('Space')
  await page.waitForFunction(
    ({ selector, tops }) => {
      const boats = document.querySelectorAll(selector)
      return boats.length === 2 && Array.from(boats).every((e, i) => parseFloat(e.style.top) < tops[i] - 25)
    },
    { selector, tops },
    { timeout: 20000 },
  )
  await page.keyboard.press('Space')
  await capture('soviet-sailing')
  await page.keyboard.press('Escape')
  assert.equal(await selected.count(), 0)
}

async function checkAirships(page) {
  const selected = page.locator('.unit-marker.aircraft:not([hidden])')
  await checkCursor()
  await page.mouse.move(1210, 630)
  await page.mouse.down()
  await page.mouse.move(1430, 790, { steps: 6 })
  await checkCursor()
  await page.mouse.up()
  assert.equal(await selected.count(), 1, 'Box-select an airship')
  await page.mouse.click(230, 146)
  assert.equal(await selected.count(), 1, 'Pick a hull')
  await page.keyboard.down('Shift')
  await page.mouse.click(1408, 420)
  await page.keyboard.up('Shift')
  assert.equal(await selected.count(), 2, 'Add a second airship')
  await checkCursor()
  await capture('soviet-air-selection')
  const before = await selected.evaluateAll(els => els.map(e => parseFloat(e.style.left)))
  await page.mouse.click(890, 600, { button: 'right' })
  await page.keyboard.press('Space')
  await page.waitForFunction(
    left => {
      const markers = document.querySelectorAll('.unit-marker.aircraft:not([hidden])')
      return (
        markers.length === 2 &&
        parseFloat(markers[0].style.left) > left[0] + 25 &&
        parseFloat(markers[1].style.left) < left[1] - 25
      )
    },
    before,
    { timeout: 15000 },
  )
  await page.keyboard.press('Space')
  await page.keyboard.press('Escape')
  assert.equal(await selected.count(), 0)
  await checkCursor()
}

async function switchTo(id) {
  await page.locator('#' + id).click()
  await page.waitForSelector('#' + id + '[aria-current=page]')
  await page.waitForFunction(() => window.tidalReady)
  assert.ok(new URL(page.url()).searchParams.has('paused'))
  assert.equal(await page.locator('.unit-marker').count(), id === 'soviet' ? 18 : 13)
}

try {
  await checkCursor()
  await checkBuilding(569, 351, '建造厂')
  await checkBuilding(1440, 146, '船厂')
  const dock = page.locator('#dock')
  await dock.click()
  await page.waitForSelector('#dock[aria-pressed=true]')
  const closeup = await page.screenshot({
    clip: { x: 413, y: 0, width: 774, height: 900 },
    style: 'nav,#controls,#performance{visibility:hidden!important}',
    path: 'tests/e2e/current/shipyard.png',
  })
  assert.equal(fingerprint(closeup), frames['tests/e2e/shipyard/closeup.png'], 'Shipyard close-up changed')
  await dock.click()
  assert.equal(await dock.getAttribute('aria-pressed'), 'false')
  await switchTo('soviet')
  await page.setViewportSize({ width: 2100, height: 900 })
  await page.waitForFunction(() => document.querySelector('canvas').width === 3360)
  await checkBuilding(893, 336, '建造厂')
  await page.mouse.click(1217, 461)
  assert.equal(await page.locator('.unit-marker:not([hidden])').count(), 1)
  await page.mouse.click(1226, 450, { button: 'right' })
  await page.waitForFunction(() => {
    const marker = document.querySelector('#move-marker')
    return !marker.hidden && marker.style.left === '1226px' && marker.style.top === '450px'
  })
  await page.reload()
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.waitForFunction(() => window.tidalReady && document.querySelector('canvas').width === 2560)
  await checkBuilding(1060, 335, '核弹发射井')
  await checkBuilding(544, 158, '科技钻油井')
  await checkBuilding(109, 195, '科技钻油井')
  await checkBuilding(185, 715, '科技钻油井')
  await checkBuilding(1100, 723, '科技钻油井')
  await checkBuilding(1440, 170, '船厂')
  await checkBuilding(432, 172, '兵营')
  await checkBuilding(650, 653, '核电站')
  await checkBuilding(1001, 155, '作战实验室')
  await checkBuilding(1214, 394, '磁能塔')
  assert.ok(await dock.isVisible())
  assert.equal(await page.locator('#factions button:visible').count(), 1)
  await dock.click()
  await page.waitForSelector('#dock[aria-pressed=true]')
  await dock.click()
  assert.equal(await dock.getAttribute('aria-pressed'), 'false')
  await checkBoats()
  const home = new URL(page.url())
  for (const [id, width] of detailViews) {
    const detail = new URL(home)
    detail.searchParams.set(id, '')
    await page.goto(detail.href)
    await page.waitForFunction(() => window.tidalReady)
    await checkDetail(id, 'base', width)
  }
  await page.goto(home.href)
  await page.waitForFunction(() => window.tidalReady)
  const result = await runScenario(page, async name => {
    const file = { home: 'soviet-base', zoom: 'soviet-closeup', 'box-select': 'soviet-selection' }[name]
    if (file) await capture(file)
  })
  assert.equal(result['box-select'].selectedUnits, 8)
  assert.equal(result.unitsMoved, true)
  assert.equal(result.afterEscape.selectedUnits, 0)
  await checkAirships(page)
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
  yard.searchParams.delete('yard')
  for (const [id, width] of detailViews) {
    const studio = new URL(yard)
    studio.searchParams.set(id, 'studio')
    await page.goto(studio.href)
    await page.waitForFunction(() => window.tidalReady)
    await checkDetail(id, 'round-5', width)
  }
  await switchTo('allies')
  for (const [id] of detailViews) {
    assert.equal(new URL(page.url()).searchParams.has(id), false)
  }
  assert.equal(new URL(page.url()).searchParams.has('faction'), false)
  assert.ok(await dock.isVisible())
  assert.deepEqual(errors, [])
  assert.deepEqual(changed, [], 'Soviet model screenshots changed')
  console.log(
    'OK       Allied shipyard, Soviet buildings, Kirovs, tanks and miners, faction switch and Soviet movement',
  )
} finally {
  await browser.close()
}
