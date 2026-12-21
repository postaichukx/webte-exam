import {video} from './video.js'
import {centers, checkedState, destination, direction, nearest} from './geometry.js'
import {draw} from './draw.js'

export function createBoard(root, {onChange}) {
  root.innerHTML = `
    <canvas width="800" height="500" aria-label="Hracie pole so zápalkami"></canvas>
    <div class="tools">
      <button type="button" class="rotate">↻ Otočiť</button>
      <button type="button" class="confirm" hidden>Potvrdiť otočenie</button>
      <span role="status"></span>
    </div>`
  const canvas = root.querySelector('canvas')
  const rotate = root.querySelector('.rotate')
  const confirm = root.querySelector('.confirm')
  const status = root.querySelector('[role=status]')
  const events = new AbortController()
  let slots = [], angles = [], state = []
  let selected, angle, drag, locked = false

  const occupied = () => slots.filter(s => state.includes(s.id))
  const targets = () => slots.filter(s => !state.includes(s.id) && direction(s.angle) === angle)
  const inPlace = () => targets().find(s => centers(s, selected) < .001)
  const preview = () => selected && {...selected, ...drag?.position, angle}
  function render() {
    rotate.disabled = !selected || angles.length < 2 || Boolean(drag)
    confirm.hidden = !selected || Boolean(drag) || !inPlace()
    const current = occupied()
    const free = selected ? targets() : []
    const crossing = current.some(a => current.some(b => a !== b && centers(a, b) < .001))
    let help = crossing ? 'Pri krížení vyber zápalku za koniec.' : 'Vyber zápalku alebo ju potiahni.'
    if (selected) {
      help = angle + '° · ' + (free.length
        ? 'Presuň zápalku na vyznačené miesto.'
        : 'Chýba voľné miesto. Otoč zápalku.')
    }
    if (locked) help = 'Pole je uzamknuté.'
    if (status.textContent !== help) status.textContent = help
    draw(canvas, current, selected, preview(), free, drag?.target)
  }

  function cancel() {
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
    drag = selected = undefined
    render()
  }
  function commit(target) {
    if (!selected || locked || !targets().includes(target)) return
    state[state.indexOf(selected.id)] = target.id
    cancel()
    onChange([...state])
  }
  function point(event) {
    const rect = canvas.getBoundingClientRect()
    return {x: (event.clientX - rect.left) * 800 / rect.width,
            y: (event.clientY - rect.top) * 500 / rect.height}
  }
  function down(event) {
    if (locked || drag || event.button !== 0) return
    const start = point(event)
    const radius = Math.max(16, 18 * 800 / canvas.getBoundingClientRect().width)
    const hit = nearest(start, [preview(), ...occupied()].filter(Boolean), radius)
    if (!hit) return cancel()
    if (hit.id !== selected?.id) {
      selected = slots.find(s => s.id === hit.id)
      angle = direction(selected.angle)
    }
    canvas.setPointerCapture(event.pointerId)
    drag = {id: event.pointerId, start, clientX: event.clientX, clientY: event.clientY}
    render()
  }
  function move(event) {
    if (!drag || drag.id !== event.pointerId) return
    const pos = point(event)
    // Use CSS pixels so a small finger movement stays a tap on narrow screens.
    const delta = Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY)
    if (!drag.position && delta < 6) return
    drag.position = {x: selected.x + pos.x - drag.start.x, y: selected.y + pos.y - drag.start.y}
    const inside = pos.x >= 0 && pos.x <= 800 && pos.y >= 0 && pos.y <= 500
    drag.target = inside ? destination(drag.position, slots, state, angle) : undefined
    render()
  }
  function up(event) {
    if (!drag || drag.id !== event.pointerId) return
    move(event)
    // Returning to the original centre must not bypass the confirmation button.
    if (drag.target && centers(drag.target, selected) < .001) {
      drag = undefined
      return render()
    }
    if (drag.target) return commit(drag.target)
    if (drag.position) return cancel()
    drag = undefined
    render()
  }
  function listen(element, type, fn) {
    element.addEventListener(type, fn, {signal: events.signal})
  }
  listen(canvas, 'pointerdown', down)
  listen(canvas, 'pointermove', move)
  listen(canvas, 'pointerup', up)
  for (const type of ['pointercancel', 'lostpointercapture']) {
    listen(canvas, type, e => { if (drag?.id === e.pointerId) cancel() })
  }
  listen(rotate, 'click', () => {
    angle = angles[(angles.indexOf(angle) + 1) % angles.length]
    render()
  })
  listen(confirm, 'click', () => commit(inPlace()))
  function resize() {
    const width = Math.max(800, Math.round(canvas.clientWidth * window.devicePixelRatio))
    canvas.width = width
    canvas.height = Math.round(width * 5 / 8)
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  listen(window, 'resize', resize)
  resize()
  const disposeVideo = video(root, canvas, render)

  return {
    load(puzzle, saved = puzzle.start) {
      state = checkedState(puzzle, saved)
      canvas.dataset.puzzle = puzzle.id
      slots = puzzle.slots.map(s => ({...s}))
      angles = [...new Set(slots.map(s => direction(s.angle)))].sort((a,b) => a-b)
      cancel()
    },
    getState: () => [...state],
    setLocked(value) {
      locked = value
      cancel()
    },
    destroy() {
      events.abort()
      disposeVideo()
      observer.disconnect()
      cancel()
      root.replaceChildren()
    }
  }
}
