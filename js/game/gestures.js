// Jedno zatrasenie počítame až po návrate do pokoja.
export function detector(show, reset) {
  let upright = false
  let start, previous, quietSince
  let blockedUntil = 0
  return {
    tilt(angle) {
      if (!Number.isFinite(angle)) return
      if (Math.abs(angle) < 12) upright = true
      if (upright && angle < -32) {
        upright = false
        show()
      }
    },
    shake(strength, time) {
      if (!Number.isFinite(strength) || time < blockedUntil) return
      if (strength > 4) {
        // Príliš krátky pokles medzi špičkami nie je prestávka.
        if (quietSince === undefined) return
        if (time - quietSince < 90) {
          quietSince = undefined
        } else if (strength > 14) {
          start = time
          quietSince = undefined
        }
        return
      }
      quietSince ??= time
      if (start === undefined) return
      const gap = start - previous
      if (time - start > 240) {
        previous = undefined
      } else if (gap >= 260 && gap <= 1050) {
        blockedUntil = time + 1300
        previous = quietSince = undefined
        reset()
      } else if (previous === undefined || gap > 1050) {
        previous = start
      }
      start = undefined
    }
  }
}

export async function enableGestures(show, reset) {
  const sensors = [window.DeviceOrientationEvent, window.DeviceMotionEvent]
  if (!window.isSecureContext || sensors.some(api => !api)) throw Error('Nedostupné senzory')
  const permissions = await Promise.all(sensors.map(api => api.requestPermission?.() ?? 'granted'))
  if (permissions.some(value => value !== 'granted')) throw Error('Prístup zamietnutý')
  const input = detector(show, reset)
  const events = new AbortController()
  const options = {signal: events.signal}
  window.addEventListener('deviceorientation', e => {
    const angle = screen.orientation?.angle ?? window.orientation ?? 0
    const axis = angle % 180 === 0 ? e.gamma : e.beta
    if (Number.isFinite(axis)) input.tilt([90, 180].includes(angle) ? -axis : axis)
  }, options)
  window.addEventListener('devicemotion', e => {
    const a = e.acceleration?.x != null ? e.acceleration : e.accelerationIncludingGravity
    if (!a || ![a.x, a.y, a.z].every(Number.isFinite)) return
    const gravity = a === e.acceleration ? 0 : 9.81
    input.shake(Math.abs(Math.hypot(a.x, a.y, a.z) - gravity), e.timeStamp)
  }, options)
  return () => events.abort()
}
