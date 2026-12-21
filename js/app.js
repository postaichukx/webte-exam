import {createBoard} from './board/index.js'

const task = document.querySelector('#task')
const files = await Promise.all(['b','a'].map(name => fetch('./data/'+name+'.json').then(r => r.json())))
let board
function show(category) {
  const puzzle = files.flat().find(p => p.category === category)
  board?.destroy()
  task.textContent = puzzle?.instruction ?? 'Kategória zatiaľ nemá úlohy.'
  if (!puzzle) return
  board = createBoard(document.querySelector('#board-root'), {onChange(state) {
    const won = puzzle.solutions.some(end => end.every(id => state.includes(id)))
    task.textContent = won ? 'Správne!' : 'Skús znova.'
    board.setLocked(true)
  }})
  board.load(puzzle)
}
for (const button of document.querySelectorAll('[data-category]')) {
  button.onclick = () => show(button.dataset.category)
}
show('numeric')
