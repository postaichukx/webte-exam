import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validate, initial, move, advance, restore, storage} from '../../js/game/game.js'
import {detector, enableGestures} from '../../js/game/gestures.js'

const data = JSON.parse(readFileSync(new URL('../../data/b.json', import.meta.url)))
const [first] = data
test('9 úloh, všetky riešenia po jednom presune, zámka po výhre', () => {
  assert.equal(validate(data).length, 9)
  assert.equal(first.solutions.length, 2)
  for (const p of data) {
    for (const end of p.solutions) {
      let round = initial(p)
      const targets = end.filter(id => !p.start.includes(id))
      for (const from of p.start.filter(id => !end.includes(id))) {
        assert.equal(round.status, 'playing')
        round = move(p, round, round.state.map(id => id === from ? targets.shift() : id).reverse())
      }
      assert.equal(round.status, 'won', p.id)
      assert.equal(move(p, round, p.start), round)
    }
  }
})
test('iba presný počet ťahov, chybný pokus a reset', () => {
  const wrong = first.start.map(id => id === 'rc' ? 're' : id)
  const failed = move(first, initial(first), wrong)
  assert.equal(failed.status, 'failed')
  assert.equal(move(first, failed, first.start), failed)
  assert.equal(initial(first).moves, 0)
  assert.equal(move({...first, moves: 2}, initial(first), first.solutions[0]).status, 'playing')
})
test('kontrola JSON', () => {
  assert.throws(() => validate(data, data))
  for (const change of [{category:'x'}, {start:['x']}, {solutions:[['lc']]},
    {slots:[...first.slots,{...first.slots[0],id:'z',angle:180}]}, {moves:0}, {hint:''}]) {
    assert.throws(() => validate([{...first,...change}]))
  }
})
test('dve výhry, rozrobená tretia, reštart a tri ďalšie bez opakovania', () => {
  const puzzles = Array.from({length:6}, (_, i) => ({...data[2], id:String(i)}))
  const map = new Map()
  const store = storage(() => ({getItem:k => map.get(k), setItem:(k,v) => map.set(k,v)}), assert.fail)
  let progress = restore(puzzles)
  const order = [...progress.queue]
  function play(from,to) {
    const r = progress.round
    progress.round = move(puzzles[+r.id], r, r.state.map(id => id === from ? to : id))
  }
  for (let i=0; i<2; i++) {
    play('lb','lg')
    play('re','rg')
    assert.equal(progress.round.status, 'won')
    progress = advance(puzzles, progress)
  }
  play('lb','lg')
  store.write('numeric',progress)
  store.write('logic',restore(data.slice(6)))
  const saved = restore(puzzles,store.read('numeric'))
  assert.deepEqual(saved,progress)
  progress = saved
  play('re','rg')
  assert.equal(progress.round.status,'won')
  for (const id of order.slice(3)) {
    progress = advance(puzzles,progress)
    assert.equal(progress.round.id,id)
  }
  assert.equal(advance(puzzles,progress).queue.length,6)
})
test('zmena zoznamu a poškodené úložisko', () => {
  const old = restore([first])
  assert.deepEqual(restore(data,old).queue.slice(0,1),[first.id])
  assert.equal(restore(data.slice(1),old).queue.length,8)
  old.round.state = ['x']
  assert.deepEqual(restore(data,old).round,initial(first))
  let warnings = 0
  const store = storage(() => ({getItem:()=>'{'}), () => warnings++)
  store.read('x')
  store.write('x',{})
  assert.equal(warnings,2)
})
test('náklon vyžaduje návrat, dvojica krátkych impulzov a ochranný interval', () => {
  let views=0, resets=0
  const input = detector(() => views++, () => resets++)
  ;[0,-38,-48,-20,-42,0,-40].forEach(input.tilt)
  assert.equal(views,2)
  const pulse = (t,length=50) => {
    input.shake(22,t)
    input.shake(19,t+15)
    input.shake(0,t+length)
  }
  input.shake(0,0)
  pulse(200)
  pulse(1400,300)
  pulse(1950)
  assert.equal(resets,0)
  pulse(2350)
  pulse(2650)
  pulse(3000)
  assert.equal(resets,1)
})
test('zamietnutie povolenia', async () => {
  const api = {requestPermission:async () => 'denied'}
  globalThis.window = {isSecureContext:true,DeviceMotionEvent:api,DeviceOrientationEvent:api}
  try { await assert.rejects(enableGestures(), /zamietnutý/) }
  finally { delete globalThis.window }
})
test('krátky pokles uprostred jedného dlhšieho otrasu nestačí na reset', () => {
  let resets = 0
  const input = detector(() => {}, () => resets++)
  for (const [t, a] of [[0,0],[100,19],[235,1],[245,19],[290,18],[370,21],[380,19],[410,0]]) {
    input.shake(a,t)
  }
  assert.equal(resets,0)
})
