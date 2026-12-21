import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {initial, move, validate, restore, advance} from '../../js/game/game.js'

const a = new URL('../../data/a.json', import.meta.url)
const b = new URL('../../data/b.json', import.meta.url)
const read = file => JSON.parse(readFileSync(file, 'utf8'))

test('spoločné dáta, poradie ID a všetky alternatívy', {skip: !existsSync(a)}, () => {
  const puzzles = validate(read(a), read(b))
  assert.equal(puzzles.length, 18)
  assert.equal(puzzles.flatMap(p => p.solutions).length, 24)
  for (const p of puzzles) {
    const reversed = {...p, solutions:p.solutions.map(end => [...end].reverse()).reverse()}
    for (const end of p.solutions) {
      let round = initial(p)
      const targets = end.filter(id => !p.start.includes(id))
      for (const source of p.start.filter(id => !end.includes(id))) {
        assert.equal(round.status, 'playing')
        const next = round.state.filter(id => id !== source)
        round = move(reversed, round, [targets.shift(), ...next])
      }
      assert.equal(round.moves, p.moves)
      assert.equal(round.status, 'won', p.id)
    }
  }
  for (const category of ['numeric','roman','logic']) {
    const list = puzzles.filter(p => p.category === category)
    assert.equal(list.length, 6)
    let progress = restore(list)
    for (let cycle = 0; cycle < 50; cycle++) {
      const remaining = new Set(list.map(p => p.id))
      for (let i = 0; i < list.length; i++) {
        assert(remaining.delete(progress.round.id))
        progress = advance(list,progress)
      }
      assert.equal(remaining.size, 0)
    }
  }
})
