import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkedState, centers, destination, direction, distance, nearest} from '../../js/board/geometry.js'

const puzzles = JSON.parse(readFileSync(new URL('../../data/a.json', import.meta.url)))
const h = {id: 'h', x: 400, y: 250, angle: 0}
const v = {...h, id: 'v', angle: 90}
const bar = {...h, id: 'bar', y: 282}

test('segment endpoints, crossing and diagonal projection', () => {
  assert.equal(direction(-60), 120)
  assert.equal(direction(270), 90)
  assert.equal(distance({x: 445, y: 250}, h), 5)
  assert.equal(nearest({x: 435, y: 250}, [v, h], 20), h)
  assert.equal(nearest({x: 400, y: 216}, [h, v], 20), v)
  assert.ok(distance({x: 420, y: 250 + 20*Math.sqrt(3)}, {...h, angle: 60}) < 1e-8)
})

test('snapping respects angle, radius and occupancy, including a plus', () => {
  assert.equal(destination(h, [h, v], ['h'], 90), v)
  assert.equal(destination(h, [h, v, bar], ['h'], 0), undefined)
  assert.equal(destination(h, [h, v], [], 60), undefined)
  assert.equal(destination({...h, x: 440}, [h], [], 0), undefined)
})

test('restored state must be independent, complete, known and unique', () => {
  const p = {slots: [h, v, bar], start: ['h', 'v']}
  const state = checkedState(p, p.start)
  state.pop()
  assert.equal(p.start.length, 2)
  for (const bad of [['h'], ['h', 'h'], ['h', 'x']]) assert.throws(() => checkedState(p, bad))
})

test('three levels per category with unique IDs', () => {
  const expected = ['N', 'R', 'L'].flatMap(prefix => [1,2,3].map(n => 'A-' + prefix + '0' + n))
  assert.deepEqual(puzzles.map(p => p.id).sort(), expected.sort())
})

for (const p of puzzles) test(p.id + ' geometry, legal moves and alternatives', () => {
  assert.equal(p.category, {N:'numeric', R:'roman', L:'logic'}[p.id[2]])
  for (const key of ['title','instruction','hint']) assert.ok(p[key].trim())
  assert.equal(new Set(p.slots.map(s => s.id)).size, p.slots.length)
  for (const s of p.slots) {
    const rad = s.angle * Math.PI / 180
    assert.ok(Math.abs(s.x - 400) + Math.abs(40 * Math.cos(rad)) <= 400)
    assert.ok(Math.abs(s.y - 250) + Math.abs(40 * Math.sin(rad)) <= 250)
    assert.ok(!p.slots.some(t => t !== s && centers(s,t) < .01 && direction(s.angle) === direction(t.angle)))
  }
  const key = state => [...state].sort().join(',')
  const answers = new Set(p.solutions.map(key))
  assert.ok(answers.size > 0 && !answers.has(key(p.start)))
  assert.equal(answers.size, p.solutions.length)
  for (const answer of p.solutions) {
    const state = checkedState(p, p.start)
    checkedState(p, answer)
    const removed = state.filter(id => !answer.includes(id))
    const added = answer.filter(id => !state.includes(id))
    assert.equal(added.length, p.moves)
    for (const [i, id] of added.entries()) {
      const slot = p.slots.find(s => s.id === id)
      assert.equal(destination(slot, p.slots, state, direction(slot.angle)), slot)
      state[state.indexOf(removed[i])] = id
    }
    assert.equal(key(state), key(answer))
  }
  const wrong = p.slots.find(s => !p.start.includes(s.id) && !p.solutions.some(a => a.includes(s.id)))
  assert.ok(wrong && !answers.has(key([wrong.id, ...p.start.slice(1)])))
})
