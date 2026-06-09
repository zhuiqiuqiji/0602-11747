import type { BumperCar, FenceDeform, Particle, ScorePopup } from './types'

export interface CollisionResult {
  attacker: number
  victim: number
  particles: Particle[]
  scorePopup: ScorePopup | null
  fenceDeform: FenceDeform | null
}

export function checkCarCollision(
  carA: BumperCar,
  carB: BumperCar
): { collided: boolean; result: CollisionResult | null } {
  const dx = carB.x - carA.x
  const dy = carB.y - carA.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  const minDist = carA.radius + carB.radius

  if (dist >= minDist || dist === 0) {
    return { collided: false, result: null }
  }

  const nx = dx / dist
  const ny = dy / dist

  const overlap = minDist - dist
  carA.x -= nx * overlap * 0.5
  carA.y -= ny * overlap * 0.5
  carB.x += nx * overlap * 0.5
  carB.y += ny * overlap * 0.5

  const dvx = carA.velocityX - carB.velocityX
  const dvy = carA.velocityY - carB.velocityY
  const dvDotN = dvx * nx + dvy * ny

  if (dvDotN <= 0) {
    return { collided: true, result: null }
  }

  const restitution = 0.85
  const impulse = dvDotN * restitution

  carA.velocityX -= impulse * nx
  carA.velocityY -= impulse * ny
  carB.velocityX += impulse * nx
  carB.velocityY += impulse * ny

  const speedA = Math.sqrt(carA.velocityX ** 2 + carA.velocityY ** 2)
  const speedB = Math.sqrt(carB.velocityX ** 2 + carB.velocityY ** 2)

  const attackerId = speedA >= speedB ? carA.id : carB.id
  const victimCar = attackerId === carA.id ? carB : carA

  victimCar.isStunned = true
  victimCar.stunTimer = 1.5

  const midX = (carA.x + carB.x) / 2
  const midY = (carA.y + carB.y) / 2

  const particles: Particle[] = []
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.5
    const spd = 1.5 + Math.random() * 3
    particles.push({
      x: midX,
      y: midY,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      life: 0.6 + Math.random() * 0.4,
      maxLife: 1,
      color: Math.random() > 0.5 ? '#ffe600' : '#ff8c00',
      size: 2 + Math.random() * 3,
    })
  }

  const attackerCar = attackerId === carA.id ? carA : carB
  attackerCar.score += 10

  const scorePopup: ScorePopup = {
    x: midX,
    y: midY - 20,
    text: '+10',
    color: attackerCar.glowColor,
    life: 1.0,
    maxLife: 1.0,
  }

  return {
    collided: true,
    result: {
      attacker: attackerId,
      victim: victimCar.id,
      particles,
      scorePopup,
      fenceDeform: null,
    },
  }
}

export function checkFenceCollision(
  car: BumperCar,
  fieldWidth: number,
  fieldHeight: number,
  padding: number
): FenceDeform | null {
  const left = padding + car.radius
  const right = fieldWidth - padding - car.radius
  const top = padding + car.radius
  const bottom = fieldHeight - padding - car.radius
  let deform: FenceDeform | null = null

  if (car.x < left) {
    car.x = left
    const intensity = Math.abs(car.velocityX) * 0.5
    car.velocityX = Math.abs(car.velocityX) * 0.7
    deform = { x: car.x - car.radius, y: car.y, intensity, decay: 1.0, side: 'left' }
  }
  if (car.x > right) {
    car.x = right
    const intensity = Math.abs(car.velocityX) * 0.5
    car.velocityX = -Math.abs(car.velocityX) * 0.7
    deform = { x: car.x + car.radius, y: car.y, intensity, decay: 1.0, side: 'right' }
  }
  if (car.y < top) {
    car.y = top
    const intensity = Math.abs(car.velocityY) * 0.5
    car.velocityY = Math.abs(car.velocityY) * 0.7
    deform = { x: car.x, y: car.y - car.radius, intensity, decay: 1.0, side: 'top' }
  }
  if (car.y > bottom) {
    car.y = bottom
    const intensity = Math.abs(car.velocityY) * 0.5
    car.velocityY = -Math.abs(car.velocityY) * 0.7
    deform = { x: car.x, y: car.y + car.radius, intensity, decay: 1.0, side: 'bottom' }
  }

  return deform
}
