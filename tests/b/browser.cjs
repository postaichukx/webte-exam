// Voliteľný integračný test. Vyžaduje Playwright, Chrome a Firefox.
const {chromium, firefox} = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://localhost:8000/'
const direction = a => (a % 180 + 180) % 180

async function drag(page, p, source, target) {
  const slot = id => p.slots.find(s => s.id === id)
  const from = slot(source), to = slot(target)
  const canvas = page.locator('canvas')
  await canvas.scrollIntoViewIfNeeded()
  const bounds = await canvas.boundingBox()
  const x = value => bounds.x + value * bounds.width / 800
  const y = value => bounds.y + value * bounds.height / 500
  const angle = from.angle * Math.PI / 180
  await page.mouse.click(x(from.x + 19*Math.cos(angle)), y(from.y + 19*Math.sin(angle)))
  const angles = [...new Set(p.slots.map(s => direction(s.angle)))].sort((a,b) => a-b)
  let index = angles.indexOf(direction(from.angle))
  while (angles[index] !== direction(to.angle)) {
    await page.click('.rotate')
    index = (index + 1) % angles.length
  }
  if (from.x === to.x && from.y === to.y) return page.click('.confirm')
  await page.mouse.move(x(from.x),y(from.y))
  await page.mouse.down()
  await page.mouse.move(x(to.x),y(to.y),{steps:4})
  await page.mouse.up()
}

async function check(browser) {
  const page = await browser.newPage({viewport:{width:1280,height:940}})
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  await page.goto(url)
  await page.waitForSelector('canvas')
  const puzzles = (await Promise.all(['a','b'].map(async name =>
    (await page.request.get(url+'data/'+name+'.json')).json()))).flat()
  const seen = new Set()
  for (const key of ['numeric','roman','logic']) {
    await page.click('[data-category='+key+']')
    for (const item of puzzles.filter(p => p.category === key)) {
      const id = await page.innerText('#code')
      const p = puzzles.find(entry => entry.id === id)
      assert.equal(p.category,item.category)
      assert(!seen.has(id))
      seen.add(id)
      await page.click('#help')
      assert.equal(await page.innerText('#hint'),p.hint)
      if (id === 'B-N01') {
        await drag(page,p,'rc','re')
        assert(await page.isVisible('#result.failed'))
      }
      for (const end of p.solutions) {
        await page.click('#reset')
        const targets = end.filter(s => !p.start.includes(s))
        for (const from of p.start.filter(s => !end.includes(s))) {
          await page.click('#solution')
          assert(await page.isVisible('#result.preview'))
          await page.click('#solution')
          assert.equal(await page.innerText('#result'),'')
          await drag(page,p,from,targets.shift())
          if (targets.length && id === 'B-N03') {
            await page.reload()
            await page.waitForSelector('canvas')
            assert.equal(await page.innerText('#moves'),'Ťahy 1 / 2')
          }
        }
        assert(await page.isVisible('#result.won'),id + ' ' + await page.innerText('#moves'))
      }
      console.log(browser.browserType().name(), id, p.solutions.length)
      await page.click('#next')
    }
  }
  for (const width of [320,390,768,1280]) {
    await page.setViewportSize({width,height:840})
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.emulateMedia({media:'print'})
  assert(await page.isVisible('#current'))
  assert(!await page.isVisible('canvas') && !await page.isVisible('nav'))
  await page.emulateMedia({media:'screen'})
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('canvas')
  await page.click('[data-category=numeric]')
  assert.deepEqual(errors,[])
  console.log(browser.version(), seen.size, 'úloh, tlač, šírky a offline OK')
}

async function run(engine) {
  const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {})
  try { await check(browser) } finally { await browser.close() }
}
Promise.all([run(chromium),run(firefox)]).catch(e => { console.error(e); process.exitCode = 1 })
