import type { BumperCar, Particle, FenceDeform, ScorePopup, PowerUpItem, MazeWall, Flag, ArenaType } from './types'
import { POWER_UP_CONFIGS } from './types'

const PADDING = 40

export function render(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cars: BumperCar[],
  particles: Particle[],
  fenceDeforms: FenceDeform[],
  scorePopups: ScorePopup[],
  powerUpItems: PowerUpItem[],
  mazeWalls: MazeWall[],
  flags: Flag[],
  arena: ArenaType,
  shakeX: number,
  shakeY: number,
  time: number
): void {
  ctx.save()
  ctx.translate(shakeX, shakeY)

  ctx.fillStyle = arena === 'ice' ? '#0a1628' : '#0a0e27'
  ctx.fillRect(0, 0, width, height)

  if (arena === 'ice') {
    drawIceSurface(ctx, width, height, time)
  } else {
    drawGrid(ctx, width, height, time, arena)
  }

  drawFence(ctx, width, height, fenceDeforms, time, arena)

  if (arena === 'maze') {
    drawMazeWalls(ctx, mazeWalls, time)
  }

  for (const flag of flags) {
    drawFlag(ctx, flag, time)
  }

  for (const pu of powerUpItems) {
    if (pu.active) {
      drawPowerUp(ctx, pu, time)
    }
  }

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

function drawIceSurface(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  const gridSize = 50
  const shimmer = 0.05 + Math.sin(time * 4) * 0.03

  ctx.strokeStyle = `rgba(100, 200, 255, ${shimmer})`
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

  for (let i = 0; i < 8; i++) {
    const sx = PADDING + Math.sin(time * 0.5 + i) * (width / 3) + width / 2
    const sy = PADDING + Math.cos(time * 0.3 + i * 2) * (height / 3) + height / 2
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 80)
    grad.addColorStop(0, 'rgba(150, 220, 255, 0.06)')
    grad.addColorStop(1, 'rgba(150, 220, 255, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)
  }
}

function drawGrid(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, arena: ArenaType): void {
  const gridSize = 50
  const pulse = 0.3 + Math.sin(time * 2) * 0.1

  ctx.strokeStyle = `rgba(0, 255, 245, ${pulse * 0.08})`
  ctx.lineWidth = 0.5

  if (arena === 'circle') return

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
  time: number,
  arena: ArenaType
): void {
  const glow = 0.6 + Math.sin(time * 3) * 0.2
  ctx.strokeStyle = `rgba(0, 255, 245, ${glow})`
  ctx.lineWidth = 3
  ctx.shadowColor = '#00fff5'
  ctx.shadowBlur = 15

  if (arena === 'circle') {
    const cx = width / 2
    const cy = height / 2
    const r = Math.min(cx, cy) - PADDING
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(PADDING, PADDING)
    ctx.lineTo(width - PADDING, PADDING)
    ctx.lineTo(width - PADDING, height - PADDING)
    ctx.lineTo(PADDING, height - PADDING)
    ctx.closePath()
    ctx.stroke()
  }

  ctx.shadowBlur = 0

  for (const deform of deforms) {
    const alpha = deform.decay
    ctx.fillStyle = `rgba(0, 255, 245, ${alpha * 0.5})`
    ctx.beginPath()
    ctx.arc(deform.x, deform.y, 15 * deform.decay, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawMazeWalls(ctx: CanvasRenderingContext2D, walls: MazeWall[], time: number): void {
  const glow = 0.4 + Math.sin(time * 2) * 0.15
  ctx.shadowColor = '#ff2d75'
  ctx.shadowBlur = 8
  ctx.fillStyle = `rgba(255, 45, 117, ${0.3 + glow * 0.3})`
  ctx.strokeStyle = `rgba(255, 45, 117, ${glow})`
  ctx.lineWidth = 1

  for (const wall of walls) {
    ctx.fillRect(wall.x, wall.y, wall.width, wall.height)
    ctx.strokeRect(wall.x, wall.y, wall.width, wall.height)
  }

  ctx.shadowBlur = 0
}

function drawPowerUp(ctx: CanvasRenderingContext2D, pu: PowerUpItem, time: number): void {
  const config = POWER_UP_CONFIGS[pu.type]
  const pulse = 1 + Math.sin(pu.pulsePhase + time * 3) * 0.2

  ctx.save()
  ctx.shadowColor = config.color
  ctx.shadowBlur = 15

  ctx.strokeStyle = config.color
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(pu.x, pu.y, pu.radius * pulse, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = config.color
  ctx.globalAlpha = 0.2
  ctx.beginPath()
  ctx.arc(pu.x, pu.y, pu.radius * pulse, 0, Math.PI * 2)
  ctx.fill()

  ctx.globalAlpha = 1
  ctx.font = 'bold 14px Orbitron'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = config.color
  ctx.fillText(config.icon, pu.x, pu.y)

  ctx.restore()
}

function drawFlag(ctx: CanvasRenderingContext2D, flag: Flag, time: number): void {
  if (flag.carried) return

  const wave = Math.sin(time * 4) * 3

  ctx.save()
  ctx.shadowColor = flag.glowColor
  ctx.shadowBlur = 12

  ctx.fillStyle = flag.color
  ctx.globalAlpha = 0.6 + Math.sin(time * 3) * 0.2
  ctx.beginPath()
  ctx.arc(flag.x, flag.y, 16, 0, Math.PI * 2)
  ctx.fill()

  ctx.globalAlpha = 1
  ctx.fillStyle = flag.color
  ctx.fillRect(flag.x - 1.5, flag.y - 20 + wave, 3, 20)

  ctx.beginPath()
  ctx.moveTo(flag.x + 1.5, flag.y - 20 + wave)
  ctx.lineTo(flag.x + 14, flag.y - 16 + wave)
  ctx.lineTo(flag.x + 1.5, flag.y - 12 + wave)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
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

  const hasInvincible = car.powerUps.some(p => p.type === 'invincible')
  const hasSpeed = car.powerUps.some(p => p.type === 'speed')
  const hasGiant = car.powerUps.some(p => p.type === 'giant')
  const hasMagnet = car.powerUps.some(p => p.type === 'magnet')

  ctx.shadowColor = car.glowColor
  ctx.shadowBlur = hasInvincible ? 35 : 20

  ctx.fillStyle = car.color
  ctx.beginPath()
  ctx.arc(0, 0, car.radius, 0, Math.PI * 2)
  ctx.fill()

  ctx.shadowBlur = 0

  if (hasInvincible) {
    ctx.strokeStyle = '#ffe600'
    ctx.lineWidth = 3
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.arc(0, 0, car.radius + 4, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
  }

  if (hasMagnet) {
    const magnetPulse = 0.3 + Math.sin(time * 6) * 0.2
    ctx.strokeStyle = `rgba(255, 0, 255, ${magnetPulse})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(0, 0, 60 + Math.sin(time * 4) * 10, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.strokeStyle = car.glowColor
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, car.radius, 0, Math.PI * 2)
  ctx.stroke()

  drawDecal(ctx, car)

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(car.radius * 0.7, 0)
  ctx.lineTo(car.radius * 0.2, -car.radius * 0.35)
  ctx.lineTo(car.radius * 0.2, car.radius * 0.35)
  ctx.closePath()
  ctx.fill()

  if (car.team !== 0) {
    ctx.fillStyle = car.team === 1 ? 'rgba(0,136,255,0.7)' : 'rgba(255,45,117,0.7)'
    ctx.beginPath()
    ctx.arc(0, -car.radius - 6, 4, 0, Math.PI * 2)
    ctx.fill()
  }

  if (car.hasFlag) {
    ctx.fillStyle = '#ffe600'
    ctx.beginPath()
    ctx.moveTo(0, -car.radius - 12)
    ctx.lineTo(8, -car.radius - 8)
    ctx.lineTo(0, -car.radius - 4)
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()

  if (car.isStunned) {
    drawStunStars(ctx, car, time)
  }

  if (hasSpeed) {
    drawSpeedLines(ctx, car, time)
  }

  drawPowerUpIcons(ctx, car, time)
}

function drawDecal(ctx: CanvasRenderingContext2D, car: BumperCar): void {
  const decal = car.appearance.decal
  if (decal === 'none') return

  ctx.fillStyle = car.appearance.decalColor
  const r = car.radius

  switch (decal) {
    case 'stripe':
      ctx.fillRect(-r * 0.6, -2, r * 1.2, 4)
      break
    case 'flame': {
      ctx.beginPath()
      ctx.moveTo(-r * 0.3, -r * 0.15)
      ctx.lineTo(r * 0.1, -r * 0.15)
      ctx.lineTo(r * 0.0, -r * 0.4)
      ctx.lineTo(r * 0.3, -r * 0.15)
      ctx.lineTo(r * 0.5, -r * 0.25)
      ctx.lineTo(r * 0.3, 0)
      ctx.lineTo(-r * 0.3, 0)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'star': {
      ctx.save()
      ctx.translate(0, 0)
      ctx.fillStyle = car.appearance.decalColor
      drawStar(ctx, 0, 0, r * 0.35, r * 0.15, 5)
      ctx.fill()
      ctx.restore()
      break
    }
    case 'skull': {
      ctx.beginPath()
      ctx.arc(0, -r * 0.1, r * 0.25, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = car.color
      ctx.beginPath()
      ctx.arc(-r * 0.08, -r * 0.12, r * 0.06, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(r * 0.08, -r * 0.12, r * 0.06, 0, Math.PI * 2)
      ctx.fill()
      break
    }
  }
}

function drawSpeedLines(ctx: CanvasRenderingContext2D, car: BumperCar, time: number): void {
  ctx.save()
  ctx.globalAlpha = 0.3
  for (let i = 0; i < 3; i++) {
    const offset = (time * 200 + i * 30) % 40
    const side = i % 2 === 0 ? -1 : 1
    const lx = car.x - Math.cos(car.angle) * (car.radius + 5 + offset)
    const ly = car.y - Math.sin(car.angle) * (car.radius + 5 + offset) + side * (car.radius * 0.5)
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(lx, ly)
    ctx.lineTo(lx - Math.cos(car.angle) * 12, ly - Math.sin(car.angle) * 12)
    ctx.stroke()
  }
  ctx.restore()
}

function drawPowerUpIcons(ctx: CanvasRenderingContext2D, car: BumperCar, time: number): void {
  if (car.powerUps.length === 0) return

  for (let i = 0; i < car.powerUps.length; i++) {
    const pu = car.powerUps[i]
    const config = POWER_UP_CONFIGS[pu.type]
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / Math.max(car.powerUps.length, 3)
    const dist = car.radius + 18
    const ix = car.x + Math.cos(angle) * dist
    const iy = car.y + Math.sin(angle) * dist

    ctx.save()
    ctx.globalAlpha = Math.min(1, pu.remaining)
    ctx.font = '10px Orbitron'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = config.color
    ctx.shadowColor = config.color
    ctx.shadowBlur = 4
    ctx.fillText(config.icon, ix, iy)
    ctx.restore()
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
