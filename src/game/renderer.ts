import type { BumperCar, Particle, FenceDeform, ScorePopup } from './types'

const PADDING = 40

export function render(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cars: BumperCar[],
  particles: Particle[],
  fenceDeforms: FenceDeform[],
  scorePopups: ScorePopup[],
  shakeX: number,
  shakeY: number,
  time: number
): void {
  ctx.save()
  ctx.translate(shakeX, shakeY)

  ctx.fillStyle = '#0a0e27'
  ctx.fillRect(0, 0, width, height)

  drawGrid(ctx, width, height, time)
  drawFence(ctx, width, height, fenceDeforms, time)

  for (const car of cars) {
    drawTrail(ctx, car)
  }

  for (const car of cars) {
    drawCar(ctx, car, time)
  }

  drawParticles(ctx, particles)
  drawScorePopups(ctx, scorePopups)

  ctx.restore()
}

function drawGrid(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  const gridSize = 50
  const pulse = 0.3 + Math.sin(time * 2) * 0.1

  ctx.strokeStyle = `rgba(0, 255, 245, ${pulse * 0.08})`
  ctx.lineWidth = 0.5

  for (let x = PADDING; x <= width - PADDING; x += gridSize) {
    ctx.beginPath()
    ctx.moveTo(x, PADDING)
    ctx.lineTo(x, height - PADDING)
    ctx.stroke()
  }

  for (let y = PADDING; y <= height - PADDING; y += gridSize) {
    ctx.beginPath()
    ctx.moveTo(PADDING, y)
    ctx.lineTo(width - PADDING, y)
    ctx.stroke()
  }
}

function drawFence(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  deforms: FenceDeform[],
  time: number
): void {
  const glow = 0.6 + Math.sin(time * 3) * 0.2
  ctx.strokeStyle = `rgba(0, 255, 245, ${glow})`
  ctx.lineWidth = 3
  ctx.shadowColor = '#00fff5'
  ctx.shadowBlur = 15

  ctx.beginPath()
  ctx.moveTo(PADDING, PADDING)
  ctx.lineTo(width - PADDING, PADDING)
  ctx.lineTo(width - PADDING, height - PADDING)
  ctx.lineTo(PADDING, height - PADDING)
  ctx.closePath()
  ctx.stroke()

  ctx.shadowBlur = 0

  for (const deform of deforms) {
    const alpha = deform.decay
    ctx.fillStyle = `rgba(0, 255, 245, ${alpha * 0.5})`
    ctx.beginPath()
    ctx.arc(deform.x, deform.y, 15 * deform.decay, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawTrail(ctx: CanvasRenderingContext2D, car: BumperCar): void {
  if (car.trail.length < 2) return

  for (let i = 1; i < car.trail.length; i++) {
    const p = car.trail[i]
    const prev = car.trail[i - 1]
    ctx.beginPath()
    ctx.strokeStyle = car.glowColor.replace('1)', `${p.alpha * 0.4})`)
    ctx.lineWidth = car.radius * 0.6 * p.alpha
    ctx.lineCap = 'round'
    ctx.moveTo(prev.x, prev.y)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
  }
}

function drawCar(ctx: CanvasRenderingContext2D, car: BumperCar, time: number): void {
  ctx.save()
  ctx.translate(car.x, car.y)
  ctx.rotate(car.angle)

  if (car.isStunned && Math.sin(time * 20) > 0) {
    ctx.globalAlpha = 0.4
  }

  ctx.shadowColor = car.glowColor
  ctx.shadowBlur = 20

  ctx.fillStyle = car.color
  ctx.beginPath()
  ctx.arc(0, 0, car.radius, 0, Math.PI * 2)
  ctx.fill()

  ctx.shadowBlur = 0

  ctx.strokeStyle = car.glowColor
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, car.radius, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(car.radius * 0.7, 0)
  ctx.lineTo(car.radius * 0.2, -car.radius * 0.35)
  ctx.lineTo(car.radius * 0.2, car.radius * 0.35)
  ctx.closePath()
  ctx.fill()

  ctx.restore()

  if (car.isStunned) {
    drawStunStars(ctx, car, time)
  }
}

function drawStunStars(ctx: CanvasRenderingContext2D, car: BumperCar, time: number): void {
  const starCount = 3
  for (let i = 0; i < starCount; i++) {
    const angle = time * 4 + (i * Math.PI * 2) / starCount
    const sx = car.x + Math.cos(angle) * (car.radius + 10)
    const sy = car.y + Math.sin(angle) * (car.radius + 10) - 5

    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(time * 3)
    ctx.fillStyle = '#ffe600'
    ctx.shadowColor = '#ffe600'
    ctx.shadowBlur = 6

    drawStar(ctx, 0, 0, 4, 2, 4)
    ctx.fill()
    ctx.restore()
  }
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points: number): void {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (Math.PI * i) / points - Math.PI / 2
    const x = cx + r * Math.cos(angle)
    const y = cy + r * Math.sin(angle)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const alpha = p.life / p.maxLife
    ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba').replace('#', '')
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.shadowColor = p.color
    ctx.shadowBlur = 8
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawScorePopups(ctx: CanvasRenderingContext2D, popups: ScorePopup[]): void {
  for (const popup of popups) {
    const alpha = popup.life / popup.maxLife
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = 'bold 20px Orbitron'
    ctx.fillStyle = popup.color
    ctx.shadowColor = popup.color
    ctx.shadowBlur = 10
    ctx.textAlign = 'center'
    ctx.fillText(popup.text, popup.x, popup.y)
    ctx.restore()
  }
}
