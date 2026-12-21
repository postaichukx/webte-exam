// Voliteľný integračný test. Vyžaduje Playwright, Chrome a Firefox.
const {chromium, firefox} = require('playwright')
const assert = require('node:assert/strict')
const {mkdtemp, rm, stat} = require('node:fs/promises')
const {tmpdir} = require('node:os')
const {join} = require('node:path')
const url = process.argv[2] || 'http://localhost:8000/'
const direction = a => (a % 180 + 180) % 180

async function loadPuzzles(page) {
  const files = await Promise.all(['a','b'].map(async name => {
    const response = await page.request.get(url + 'data/' + name + '.json')
    assert(response.ok())
    return response.json()
  }))
  return files.flat()
}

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
  // Po otočení uchop rameno mimo priesečníka, rovnako ako pri ručnom hraní.
  const rotated = to.angle * Math.PI / 180
  const dx = 19 * Math.cos(rotated)
  const dy = 19 * Math.sin(rotated)
  await page.mouse.move(x(from.x + dx), y(from.y + dy))
  await page.mouse.down()
  await page.mouse.move(x(to.x + dx),y(to.y + dy),{steps:4})
  await page.mouse.up()
}

async function checkRecording(page) {
  const id = await page.innerText('#code')
  await page.click('.record')
  await page.click('[data-category=numeric]')
  await page.getByRole('timer').filter({hasText:'0:01'}).waitFor()
  await page.click('.stop')
  await page.click('#next')
  const link = page.locator('.recording a')
  await link.waitFor()
  assert((await link.innerText()).includes(id))
  const [file] = await Promise.all([page.waitForEvent('download'), link.click()])
  assert((await stat(await file.path())).size > 0)
  assert(file.suggestedFilename().startsWith('iskra-' + id + '.'))
  assert(await link.evaluate(async a => {
    const video = document.createElement('video')
    video.src = a.href
    video.muted = true
    await video.play()
    video.pause()
    return video.videoWidth > 0 && video.videoHeight > 0
  }))
}

async function checkOfflineFiles(page) {
  const files = ['', 'index.html', 'manifest.webmanifest', 'icons/iskra.svg',
    'icons/192.png', 'icons/512.png', 'css/board.css', 'css/app.css',
    'js/app.js', 'js/game/game.js', 'js/game/gestures.js', 'js/board/index.js',
    'js/board/geometry.js', 'js/board/draw.js', 'js/board/video.js',
    'data/a.json', 'data/b.json']
  const result = await page.evaluate(async files => {
    const icon = document.querySelector('link[rel=icon]').href
    const manifest = await (await fetch(document.querySelector('link[rel=manifest]').href)).json()
    const sizes = []
    for (const src of [icon,...manifest.icons.map(item => item.src)]) {
      const img = new Image()
      img.src = src
      await img.decode()
      sizes.push([img.naturalWidth,img.naturalHeight])
    }
    const missing = []
    for (const file of files) {
      const path = new URL(file, location.href)
      const cached = await caches.match(path)
      if (!cached?.ok || !(await (await fetch(path)).blob()).size) missing.push(file)
    }
    return {missing, sizes, name:manifest.short_name, start:new URL(manifest.start_url,location.href).href}
  },files)
  assert.deepEqual(result.missing,[])
  assert.deepEqual(result.sizes,[[512,512],[192,192],[512,512]])
  assert.equal(result.name,'Iskra')
  assert.equal(result.start,url)
}

async function check(browser) {
  const page = await browser.newPage({viewport:{width:process.argv.includes('--narrow') ? 320 : 1280,height:940}})
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  await page.goto(url)
  await page.waitForSelector('canvas')
  const puzzles = await loadPuzzles(page)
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
          const before = await page.innerText('#moves')
          await page.click('#solution')
          assert(await page.isVisible('#result.preview'))
          assert.match(await page.innerText('#board-root .tools:first-of-type'), /uzamknuté/)
          await page.click('#solution')
          assert.equal(await page.innerText('#result'),'')
          assert.equal(await page.innerText('#moves'),before)
          const target = targets.shift()
          await drag(page,p,from,target)
          assert.equal(await page.innerText('#moves'), 'Ťahy ' + (p.moves-targets.length) + ' / ' + p.moves,
            id + ' ' + from + ' → ' + target)
          if (targets.length && id === 'B-N03') {
            await page.reload()
            await page.waitForSelector('canvas')
            assert.equal(await page.innerText('#moves'),'Ťahy 1 / 2')
          }
        }
        assert(await page.isVisible('#result.won'),id + ' ' + await page.innerText('#moves'))
        assert.equal(await page.innerText('#moves'), 'Ťahy ' + p.moves + ' / ' + p.moves)
        assert.match(await page.innerText('#board-root .tools:first-of-type'), /uzamknuté/)
      }
      console.log(browser.browserType().name(), id, p.solutions.length)
      await page.click('#next')
    }
  }
  await page.click('[data-category=numeric]')
  await checkRecording(page)
  for (const width of [320,390,768,1280]) {
    await page.setViewportSize({width,height:840})
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.emulateMedia({media:'print'})
  assert(await page.isVisible('#current'))
  assert(!await page.isVisible('canvas') && !await page.isVisible('nav'))
  await page.emulateMedia({media:'screen'})
  const dev = process.argv.includes('--dev')
  if (dev) {
    assert.equal(await page.evaluate(() => navigator.serviceWorker.controller), null)
  } else {
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await page.context().setOffline(true)
    await page.reload()
    await page.waitForSelector('canvas')
    await page.click('[data-category=numeric]')
    await checkOfflineFiles(page)
  }
  assert.deepEqual(errors,[])
  console.log(browser.version(), seen.size, 'úloh, tlač, šírky a', dev ? 'Vite OK' : 'offline OK')
}

// Dočasný profil zdieľajú dva oddelené procesy prehliadača.
// Fixujeme iba poradie, aby tretia úloha vždy vyžadovala dva ťahy.
async function restart(engine, options) {
  const profile = await mkdtemp(join(tmpdir(), 'iskra-test-'))
  let context
  async function launch() {
    context = await engine.launchPersistentContext(profile, {...options, viewport:{width:process.argv.includes('--narrow') ? 320 : 1280,height:940}})
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url)
    await page.waitForSelector('canvas')
    return page
  }
  try {
    let page = await launch()
    const puzzles = await loadPuzzles(page)
    const order = ['B-N01','A-N01','B-N03','A-N02','A-N03','B-N02']
    await page.evaluate(queue => {
      localStorage.setItem('iskra.v1.numeric', JSON.stringify({done:[],queue}))
    }, order)
    await page.reload()
    const play = async (id, from, to) => {
      await page.waitForSelector('canvas')
      assert.equal(await page.innerText('#code'), id)
      await drag(page,puzzles.find(p => p.id === id),from,to)
    }
    await play('B-N01','lc','le')
    assert(await page.isVisible('#result.won'))
    await page.click('#next')
    await play('A-N01','la','cross')
    assert(await page.isVisible('#result.won'))
    await page.click('#next')
    await play('B-N03','lb','lg')
    await page.click('[data-category=logic]')
    await page.click('[data-category=numeric]')
    assert.equal(await page.innerText('#moves'),'Ťahy 1 / 2')
    await context.close()
    page = await launch()
    assert.equal(await page.innerText('#counter'),'Úloha 3 z 6')
    assert.equal(await page.innerText('#moves'),'Ťahy 1 / 2')
    await page.click('#solution')
    await page.click('#solution')
    await play('B-N03','re','rg')
    assert(await page.isVisible('#result.won'))
    for (const id of order.slice(3)) {
      await page.click('#next')
      assert.equal(await page.innerText('#code'), id)
    }
    await page.click('#next')
    assert.equal(await page.innerText('#counter'),'Úloha 1 z 6')
    console.log(engine.name(), 'obnovenie po zatvorení a celý cyklus OK')
  } finally {
    await context?.close()
    await rm(profile,{recursive:true,force:true})
  }
}

async function run(engine) {
  const options = engine === chromium ? {channel:'chrome'} : {}
  await restart(engine, options)
  const browser = await engine.launch(options)
  try { await check(browser) } finally { await browser.close() }
}
Promise.all([run(chromium),run(firefox)]).catch(e => { console.error(e); process.exitCode = 1 })
