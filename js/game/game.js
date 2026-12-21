export const categories = ['numeric', 'roman', 'logic']

const unique = ids => Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length
const text = value => typeof value === 'string' && value.trim().length > 0
const distance = (from, to) => from.filter(id => !to.includes(id)).length

function validState(puzzle, state) {
  return unique(state) && state.length === puzzle.start.length &&
    state.every(id => puzzle.slots.some(slot => slot.id === id))
}

export function validate(...files) {
  if (!files.every(Array.isArray)) throw Error('Súbor úloh musí obsahovať zoznam.')
  const list = files.flat()
  const ids = new Set()
  for (const p of list) {
    function check(ok, reason) {
      if (!ok) throw Error((p?.id || 'Neznáma úloha') + ' – ' + reason)
    }
    check(text(p?.id) && !ids.has(p.id), 'chýbajúci alebo duplicitný identifikátor')
    ids.add(p.id)
    check(categories.includes(p.category), 'neznáma kategória')
    check([p.title, p.instruction, p.hint].every(text), 'chýba text')
    check(Number.isSafeInteger(p.moves) && p.moves > 0, 'nesprávny počet ťahov')
    check(Array.isArray(p.slots) && unique(p.slots.map(s => s?.id)), 'chyba zoznamu pozícií')
    const geometry = new Set()
    for (const s of p.slots) {
      check(text(s?.id) && [s.x, s.y, s.angle].every(Number.isFinite) &&
        s.x >= 0 && s.x <= 800 && s.y >= 0 && s.y <= 500, 'neplatná pozícia')
      const key = [s.x, s.y, (s.angle % 180 + 180) % 180].join()
      check(!geometry.has(key), 'prekrývajúce sa rovnaké pozície')
      geometry.add(key)
    }
    check(validState(p, p.start), 'neplatný začiatok')
    check(Array.isArray(p.solutions) && p.solutions.length, 'chýba riešenie')
    for (const end of p.solutions) {
      check(validState(p, end), 'neplatné pozície alebo počet zápaliek')
      const changes = distance(p.start, end)
      check(changes > 0 && changes <= p.moves, 'nedosiahnuteľné alebo prázdne riešenie')
    }
  }
  if (!list.length) throw Error('Chýbajú úlohy.')
  return list
}

function shuffled(ids) {
  const result = [...ids]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function initial(p) {
  return {id: p.id, state: [...p.start], moves: 0, status: 'playing'}
}

function status(p, state, moves) {
  if (moves < p.moves) return 'playing'
  return p.solutions.some(end => distance(end, state) === 0) ? 'won' : 'failed'
}

export function move(p, round, state) {
  if (round.status !== 'playing' || !validState(p, state) || distance(round.state, state) !== 1) return round
  const moves = round.moves + 1
  return {id: p.id, state: [...state], moves, status: status(p, state, moves)}
}

// Prvá položka frontu je aktuálna. Dokončené aj preskočené ID zostanú v done.
export function restore(puzzles, saved) {
  const ids = puzzles.map(p => p.id)
  let done = [], queue = []
  if (Array.isArray(saved?.done) && Array.isArray(saved.queue) &&
      unique([...saved.done, ...saved.queue])) {
    done = saved.done.filter(id => ids.includes(id))
    queue = saved.queue.filter(id => ids.includes(id))
  }
  queue.push(...shuffled(ids.filter(id => !done.includes(id) && !queue.includes(id))))
  if (!queue.length) {
    done = []
    queue = shuffled(ids)
  }
  const p = puzzles.find(item => item.id === queue[0])
  const r = saved?.round
  const valid = r?.id === p.id && validState(p, r.state) &&
    Number.isInteger(r.moves) && r.moves >= 0 && r.moves <= p.moves &&
    distance(p.start, r.state) <= r.moves && (r.moves !== 1 || distance(p.start, r.state) === 1) &&
    r.status === status(p, r.state, r.moves)
  return {done, queue, round: valid ? r : initial(p)}
}

export function advance(puzzles, progress) {
  const [current, ...queue] = progress.queue
  return restore(puzzles, {done: [...progress.done, current], queue})
}

export function storage(getStorage, warn) {
  const prefix = 'iskra.v1.'
  return {
    read(key) {
      try {
        return JSON.parse(getStorage().getItem(prefix + key))
      } catch {
        warn('Uložený postup sa nepodarilo načítať.')
      }
    },
    write(key, value) {
      try {
        getStorage().setItem(prefix + key, JSON.stringify(value))
      } catch {
        warn('Postup sa uchová len do zatvorenia stránky.')
      }
    }
  }
}
