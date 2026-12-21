// Samostatná kontrola zámku bez zásahu aplikačného render(), ktorý ho nastavuje tiež.
const assert = require('node:assert/strict')
const {chromium, firefox} = require('playwright')
const url = process.argv[2] || 'http://localhost:8000/'

async function verify(engine) {
  const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {})
  try {
    const page = await browser.newPage({viewport:{width:800,height:720}})
    await page.goto(url)
    await page.waitForSelector('canvas')
    await page.evaluate(async () => {
      const {createBoard} = await import('./js/board/index.js')
      const data = await (await fetch('./data/b.json')).json()
      const p = data.find(item => item.id === 'B-N01')
      const root = document.createElement('div')
      root.id = 'board-root'
      document.body.replaceChildren(root)
      window.calls = []
      window.board = createBoard(root,{onChange:state => calls.push(state)})
      board.load(p)
      board.setLocked(true)
      board.load(p,p.solutions[0])
      board.load(p,p.start)
      board.getState().pop()
      window.original = [...p.start]
    })
    const box = await page.locator('canvas').boundingBox()
    async function play() {
      const y = box.y + 290 * box.height / 500
      await page.mouse.move(box.x + 265 * box.width / 800,y)
      await page.mouse.down()
      await page.mouse.move(box.x + 185 * box.width / 800,y,{steps:5})
      await page.mouse.up()
    }
    await play()
    assert(await page.evaluate(() => calls.length === 0 &&
      JSON.stringify(board.getState()) === JSON.stringify(original)))
    await page.evaluate(() => board.setLocked(false))
    await play()
    assert(await page.evaluate(() => calls.length === 1 &&
      calls[0].includes('le') && !calls[0].includes('lc')))
    await page.evaluate(() => board.destroy())
    console.log(engine.name(), 'load, getState, zámok a onChange OK')
  } finally {
    await browser.close()
  }
}
Promise.all([verify(chromium),verify(firefox)]).catch(error => {
  console.error(error)
  process.exitCode = 1
})
