// The most recent clip survives a new board. Only a mounted board owns a URL.
let latest
let sequence = 0
const clips = new EventTarget()

function format() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return
  return ['video/webm;codecs=vp8', 'video/webm', 'video/mp4']
    .find(type => MediaRecorder.isTypeSupported(type))
}

export function video(root, canvas, render) {
  const panel = document.createElement('div')
  panel.className = 'tools recording'
  panel.innerHTML = `
    <button type="button" class="record">Nahrať video</button>
    <button type="button" class="stop" hidden>Zastaviť</button>
    <span class="elapsed" role="timer" aria-label="Trvanie záznamu" hidden></span>
    <a hidden>Stiahnuť video</a>
    <span role="status"></span>`
  root.append(panel)
  const start = panel.querySelector('.record')
  const stop = panel.querySelector('.stop')
  const time = panel.querySelector('.elapsed')
  const link = panel.querySelector('a')
  const message = panel.querySelector('[role=status]')
  const type = format()
  let active, url

  function showClip() {
    if (!latest) return
    if (url) URL.revokeObjectURL(url)
    url = URL.createObjectURL(latest.blob)
    link.href = url
    link.download = latest.name
    link.textContent = 'Stiahnuť video · ' + latest.id
    link.hidden = false
  }
  clips.addEventListener('ready', showClip)
  showClip()

  function finish() {
    if (!active) return
    const {recorder, stream, timer} = active
    active = undefined
    clearInterval(timer)
    if (recorder.state !== 'inactive') recorder.stop()
    stream.getTracks().forEach(track => track.stop())
    start.hidden = false
    stop.hidden = true
    time.classList.remove('live')
  }

  function begin() {
    let stream
    try {
      stream = canvas.captureStream(30)
      const recorder = new MediaRecorder(stream, {mimeType: type})
      const id = canvas.dataset.puzzle
      const number = ++sequence
      const chunks = []
      let failed = false
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
      recorder.onerror = () => {
        failed = true
        if (active?.recorder === recorder) finish()
        message.textContent = 'Chyba pri nahrávaní videa.'
      }
      recorder.onstop = () => {
        if (active?.recorder === recorder) finish()
        if (failed || number < latest?.number) return
        if (!chunks.length) {
          message.textContent = 'Záznam je prázdny. Skús dlhší záznam.'
          return
        }
        const mime = chunks[0].type || recorder.mimeType || type
        const extension = mime.includes('mp4') ? 'mp4' : 'webm'
        latest = {number, id, name: `iskra-${id}.${extension}`, blob: new Blob(chunks, {type: mime})}
        clips.dispatchEvent(new Event('ready'))
      }
      recorder.start()
      const since = performance.now()
      function tick() {
        const seconds = Math.floor((performance.now() - since) / 1000)
        time.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
        // Refresh static frames too, including the initial and solved positions.
        render()
      }
      active = {recorder, stream, timer: setInterval(tick, 200)}
      message.textContent = ''
      time.hidden = false
      start.hidden = true
      stop.hidden = false
      time.classList.add('live')
      tick()
    } catch {
      finish()
      stream?.getTracks().forEach(track => track.stop())
      message.textContent = 'Nahrávanie sa nepodarilo spustiť.'
    }
  }

  if (!type) {
    start.disabled = true
    message.textContent = 'Prehliadač nepodporuje záznam poľa.'
  }
  start.onclick = begin
  stop.onclick = finish
  window.addEventListener('pagehide', finish)
  return () => {
    window.removeEventListener('pagehide', finish)
    clips.removeEventListener('ready', showClip)
    finish()
    if (url) URL.revokeObjectURL(url)
    start.onclick = stop.onclick = null
  }
}
