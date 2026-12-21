"""Optional end-to-end checks. Run with a local server and Python Playwright."""
import json
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000') + '/tests/a/demo.html'
puzzles = json.loads((Path(__file__).parents[2] / 'data/a.json').read_text())


def check(page, width):
    page.set_viewport_size(dict(width=width, height=900))
    page.goto(url)
    canvas = page.locator('canvas')
    canvas.wait_for()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    count = 0
    for index, puzzle in enumerate(puzzles):
        slots = {s['id']: s for s in puzzle['slots']}
        angles = sorted({s['angle'] for s in slots.values()})
        for solution in puzzle['solutions']:
            page.locator('select').select_option(index=index)
            page.get_by_text('Odznova').click()
            canvas.scroll_into_view_if_needed()
            box = canvas.bounding_box()

            def xy(slot):
                return (box['x'] + slot['x'] * box['width'] / 800,
                        box['y'] + slot['y'] * box['height'] / 500)

            for old, new in zip(puzzle['start'], solution):
                if old == new:
                    continue
                a, b = slots[old], slots[new]
                pick = dict(a)
                if old == 'cross':
                    pick['y'] += 28
                page.mouse.click(*xy(pick))
                rotations = (angles.index(b['angle']) - angles.index(a['angle'])) % len(angles)
                for _ in range(rotations):
                    page.locator('.rotate').click()
                if xy(a) == xy(b):
                    page.locator('.confirm').click()
                    continue
                page.mouse.move(*xy(pick))
                page.mouse.down()
                page.mouse.move(*xy(dict(b, y=b['y'] + pick['y'] - a['y'])), steps=4)
                page.mouse.up()
            text = page.locator('output').inner_text()
            assert text.endswith('Správne!'), (width, puzzle['id'], solution, text)
            count += 1
    print(width, count, 'solutions')


def video(page):
    page.goto(url)
    page.locator('.record').click()
    page.wait_for_timeout(600)
    box = page.locator('canvas').bounding_box()
    x, y = box['x'], box['y']
    scale = box['width'] / 800
    page.mouse.click(x + 100 * scale, y + 170 * scale)
    page.locator('.rotate').click()
    page.mouse.move(x + 100 * scale, y + 170 * scale)
    page.mouse.down()
    page.mouse.move(x + 250 * scale, y + 250 * scale, steps=20)
    page.mouse.up()
    assert 'Správne' in page.locator('output').inner_text()
    page.wait_for_timeout(600)
    page.locator('.stop').click()
    page.locator('a').wait_for()
    page.locator('select').select_option(index=1)
    with tempfile.TemporaryDirectory() as directory:
        with page.expect_download() as download:
            page.locator('a').click()
        clip = download.value
        path = Path(directory) / clip.suggested_filename
        clip.save_as(path)
        assert path.stat().st_size > 0
        page.evaluate("""() => {
          document.body.insertAdjacentHTML('beforeend', '<input type=file><video muted></video>')
        }""")
        page.set_input_files('input', path)
        page.evaluate("""async () => {
          const v = document.querySelector('video')
          v.src = URL.createObjectURL(document.querySelector('input').files[0])
          const c = document.createElement('canvas')
          c.width = 80
          c.height = 50
          const ctx = c.getContext('2d')
          window.framesSeen = new Set()
          function sample() {
            if (v.ended) return
            ctx.drawImage(v, 0, 0, 80, 50)
            framesSeen.add(c.toDataURL())
            requestAnimationFrame(sample)
          }
          await v.play()
          sample()
        }""")
        page.wait_for_function("document.querySelector('video').ended")
        assert page.locator('video').evaluate('v => v.currentTime') > 1
        assert page.evaluate('framesSeen.size') >= 3
        print(clip.suggested_filename, path.stat().st_size, 'bytes played')
    page.locator('.record').click()
    page.wait_for_timeout(500)
    page.locator('select').select_option(index=2)
    page.get_by_text('Stiahnuť video · A-N02').wait_for()


def rotation_preview(page):
    page.set_viewport_size(dict(width=320, height=700))
    page.goto(url)
    box = page.locator('canvas').bounding_box()
    x = box['x'] + 250 * box['width'] / 800
    y = box['y'] + box['height'] / 2
    page.mouse.click(x, y)
    page.locator('.rotate').click()
    for offset in [4, 25]:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + offset, y)
        if offset == 25:
            page.mouse.move(x, y)
        page.mouse.up()
        assert page.locator('output').inner_text() == ''
        assert page.locator('.confirm').is_visible()
    page.locator('.confirm').click()
    assert page.locator('output').inner_text().startswith('Ťahy 1 ·')
    page.emulate_media(media='print')
    assert not page.locator('canvas').is_visible()
    page.emulate_media(media='screen')


def contract(page):
    page.goto(url)
    page.locator('canvas').wait_for()
    page.evaluate("""async () => {
      const {createBoard} = await import('../../js/board/index.js')
      const host = document.createElement('div')
      document.body.replaceChildren(host)
      host.id = 'board-root'
      const h = {id:'h', x:400, y:250, angle:0}
      const v = {...h, id:'v', angle:90}
      const other = {...h, id:'other', x:600}
      window.puzzle = {id:'demo', slots:[h,v,other], start:['h','other']}
      window.calls = []
      window.board = createBoard(host, {onChange(s) { calls.push([...s]); s.pop() }})
      board.load(puzzle)
      board.getState().pop()
    }""")
    box = page.locator('canvas').bounding_box()
    x = box['x'] + box['width']/2
    y = box['y'] + box['height']/2
    for target in [x + box['width']/4, box['x'] - 4]:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(target, y)
        page.mouse.up()
    page.mouse.click(x, y)
    page.locator('.rotate').click()
    assert page.evaluate('[calls, board.getState()]') == [[], ['h', 'other']]
    page.locator('.confirm').click()
    page.evaluate('board.setLocked(true)')
    page.mouse.click(x, y)
    assert page.locator('.rotate').is_disabled()
    assert page.evaluate('[calls, board.getState()]') == [[['v', 'other']], ['v', 'other']]
    page.evaluate('board.load(puzzle); board.destroy()')
    assert page.evaluate('[calls.length, puzzle.start]') == [1, ['h', 'other']]
    assert not page.locator('canvas').count()


def touch(browser):
    page = browser.new_page(has_touch=True, viewport=dict(width=360, height=800),
                            device_scale_factor=3, is_mobile=True)
    page.goto(url)
    box = page.locator('canvas').bounding_box()
    scale = box['width'] / 800
    source = dict(x=box['x'] + 100*scale, y=box['y'] + 170*scale)
    target = dict(x=box['x'] + 250*scale, y=box['y'] + 250*scale)
    cdp = page.context.new_cdp_session(page)
    for end in ['touchCancel', 'touchEnd']:
        page.touchscreen.tap(**source)
        page.locator('.rotate').tap()
        for event, points in [('touchStart', [source]), ('touchMove', [target]), (end, [])]:
            cdp.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=points))
        text = page.locator('output').inner_text()
        assert text == ('' if end == 'touchCancel' else 'Ťahy 1 · Správne!'), text
    page.close()


with sync_playwright() as pw:
    for name in ['chrome', 'firefox']:
        print(name)
        browser = pw.chromium.launch(channel='chrome') if name == 'chrome' else pw.firefox.launch()
        page = browser.new_page()
        page.set_default_timeout(6000)
        for width in [320, 768, 1280]:
            check(page, width)
        video(page)
        contract(page)
        rotation_preview(page)
        if name == 'chrome':
            touch(browser)
        browser.close()
