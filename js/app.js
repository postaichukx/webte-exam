import {categories, validate, restore, advance, move, initial, storage} from './game/game.js'
import {enableGestures} from './game/gestures.js'

const byId = id => document.getElementById(id)
const store = storage(() => localStorage, message => { byId('warning').textContent = message })

async function readFile(file) {
  const response = await fetch('./data/' + file + '.json')
  if (!response.ok) throw Error(file + '.json – HTTP ' + response.status)
  try {
    return await response.json()
  } catch {
    throw Error('Neplatný JSON v súbore ' + file + '.json')
  }
}

function start(puzzles, createBoard) {
  const groups = new Map()
  for (const key of categories) {
    const list = puzzles.filter(p => p.category === key)
    if (list.length) groups.set(key, {list, progress: restore(list, store.read(key))})
  }
  let category, group, puzzle, board, preview
  const buttons = document.querySelectorAll('[data-category]')

  function render() {
    const {round, done} = group.progress
    store.write(category, group.progress)
    board.setLocked(preview || round.status !== 'playing')
    byId('counter').textContent = 'Úloha ' + (done.length + 1) + ' z ' + group.list.length
    byId('dots').replaceChildren(...group.list.map((_, i) => {
      const dot = document.createElement('i')
      if (i <= done.length) dot.className = 'filled'
      return dot
    }))
    byId('moves').textContent = 'Ťahy ' + round.moves + ' / ' + puzzle.moves
    byId('solution').querySelector('span').textContent = preview ? 'Späť do hry' : 'Ukázať riešenie'
    const messages = {playing: '', won: 'Výborne! Úloha je vyriešená.', failed: 'Nevyšlo to. Skús to odznova.'}
    byId('result').textContent = preview ? 'Ukážka riešenia' : messages[round.status]
    byId('result').className = preview ? 'preview' : round.status
  }

  function showHint(show) {
    byId('hint').hidden = !show
    byId('help').setAttribute('aria-expanded', String(show))
  }

  function open(key) {
    board?.destroy()
    category = key
    group = groups.get(key)
    const {progress, list} = group
    puzzle = list.find(p => p.id === progress.round.id)
    store.write('category', key)
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.category === key))
    }
    preview = false
    showHint(false)
    byId('title').textContent = puzzle.title
    byId('code').textContent = puzzle.id
    byId('instruction').textContent = puzzle.instruction
    byId('current').textContent = puzzle.title + ' · ' + puzzle.instruction
    byId('hint').textContent = puzzle.hint
    board = createBoard(byId('board-root'), {onChange(state) {
      if (preview) return
      progress.round = move(puzzle, progress.round, state)
      render()
    }})
    board.load(puzzle, progress.round.state)
    render()
  }

  function view(show) {
    preview = show
    board.load(puzzle, show ? puzzle.solutions[0] : group.progress.round.state)
    render()
    byId('board-root').scrollIntoView({block: 'nearest'})
  }
  function reset() {
    group.progress.round = initial(puzzle)
    showHint(false)
    view(false)
  }
  for (const button of buttons) {
    button.disabled = !groups.has(button.dataset.category)
    button.onclick = () => {
      if (category !== button.dataset.category) open(button.dataset.category)
    }
  }
  byId('next').onclick = () => {
    group.progress = advance(group.list, group.progress)
    open(category)
    byId('game').scrollIntoView({block: 'start'})
  }
  byId('help').onclick = () => showHint(byId('hint').hidden)
  byId('solution').onclick = () => view(!preview)
  byId('reset').onclick = reset

  let disable
  const sensors = byId('sensors')
  sensors.onclick = async () => {
    sensors.disabled = true
    try {
      if (disable) {
        disable()
        disable = undefined
      } else {
        disable = await enableGestures(() => view(true), reset)
      }
      sensors.setAttribute('aria-pressed', String(Boolean(disable)))
      byId('notice').textContent = disable ? 'Gestá zapnuté. Nakloň telefón doľava alebo dvakrát zatras.' : ''
    } catch {
      byId('notice').textContent = 'Senzory sú nedostupné alebo nepovolené. Použi tlačidlá.'
    } finally {
      sensors.disabled = false
    }
  }
  const last = store.read('category')
  byId('game').hidden = false
  open(groups.has(last) ? last : groups.keys().next().value)
  byId('loading').hidden = true
}

try {
  const {createBoard} = await import('./board/index.js')
  start(validate(...await Promise.all(['a','b'].map(readFile))), createBoard)
} catch (error) {
  byId('game').hidden = true
  byId('sensors').disabled = true
  byId('loading').textContent = 'Hru sa nepodarilo spustiť. Skontroluj pripojenie a súbory hry. ' + error.message
}

if (!import.meta.hot && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', {type: 'module'}).then(registration => {
    const worker = registration.installing
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !registration.active) {
        byId('warning').textContent = 'Hru sa nepodarilo uložiť na hranie offline.'
      }
    })
  }).catch(() => {
    byId('warning').textContent = 'Režim offline nie je dostupný.'
  })
}
