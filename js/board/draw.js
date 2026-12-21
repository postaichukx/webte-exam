function stick(ctx, slot, color) {
  ctx.save()
  ctx.translate(slot.x, slot.y)
  ctx.rotate(slot.angle * Math.PI / 180)
  ctx.lineCap = 'round'
  function line(width, paint) {
    ctx.strokeStyle = paint
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(-36, 0)
    ctx.lineTo(34, 0)
    ctx.stroke()
  }
  if (color) line(24, color)
  if (slot.guide) {
    ctx.setLineDash([6, 8])
    line(5, '#176755')
  } else {
    ctx.shadowColor = '#56250755'
    ctx.shadowBlur = 4
    ctx.shadowOffsetY = 3
    const wood = ctx.createLinearGradient(0, -6, 0, 6)
    wood.addColorStop(0, '#9d5927')
    wood.addColorStop(.24, '#ffe4a8')
    wood.addColorStop(.72, '#eab567')
    wood.addColorStop(1, '#85471b')
    line(12, wood)
    const head = ctx.createRadialGradient(30, -3, 1, 32, 0, 10)
    head.addColorStop(0, '#ff8463')
    head.addColorStop(.55, '#cf3720')
    head.addColorStop(1, '#801d12')
    ctx.fillStyle = head
    ctx.beginPath()
    ctx.ellipse(32, 0, 10, 8, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function draw(canvas, occupied, selected, preview, targets, hover) {
  const ctx = canvas.getContext('2d')
  ctx.setTransform(canvas.width / 800, 0, 0, canvas.height / 500, 0, 0)
  ctx.fillStyle = '#fff2d9'
  ctx.fillRect(0, 0, 800, 500)
  ctx.fillStyle = '#e8d6b8'
  for (let x = 20; x < 800; x += 40) {
    for (let y = 10; y < 500; y += 40) ctx.fillRect(x - 1, y - 1, 2, 2)
  }
  for (const slot of occupied) {
    if (slot !== selected) stick(ctx, slot)
  }
  for (const slot of targets) stick(ctx, {...slot, guide: true}, slot === hover ? '#89dbc5' : '#89dbc555')
  if (preview) stick(ctx, preview, hover ? '#46b494' : '#ffbd47')
}
