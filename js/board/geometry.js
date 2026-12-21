export function distance(point, slot) {
  const angle = slot.angle * Math.PI / 180
  const dx = point.x - slot.x
  const dy = point.y - slot.y
  const along = dx * Math.cos(angle) + dy * Math.sin(angle)
  const across = dy * Math.cos(angle) - dx * Math.sin(angle)
  return Math.hypot(Math.max(0, Math.abs(along) - 40), across)
}

export function nearest(point, slots, radius, metric = distance) {
  let best
  for (const slot of slots) {
    const d = metric(point, slot)
    if (d < radius) {
      radius = d
      best = slot
    }
  }
  return best
}

export const centers = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const direction = angle => ((angle % 180) + 180) % 180

// Resolve the nearest slot before checking occupancy. Otherwise a drop on an
// occupied bar of "=" could jump to the neighbouring free bar.
export function destination(point, slots, state, angle) {
  const aligned = slots.filter(s => direction(s.angle) === angle)
  const closest = nearest(point, aligned, 34, centers)
  return closest && !state.includes(closest.id) ? closest : undefined
}

export function checkedState(puzzle, state) {
  const ids = new Set(puzzle.slots.map(s => s.id))
  if (state.length !== puzzle.start.length || new Set(state).size !== state.length ||
      !state.every(id => ids.has(id))) {
    throw new Error('Neplatné rozloženie zápaliek.')
  }
  return [...state]
}
