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
