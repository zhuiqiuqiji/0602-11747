import type { BumperCar, FenceDeform, Particle, ScorePopup, MazeWall } from './types'

export interface CollisionResult {
  attacker: number
  victim: number
  particles: Particle[]
  scorePopup: ScorePopup | null
  fenceDeform: FenceDeform[]
}

export function checkCarCollision(
  carA: BumperCar,
  carB: BumperCar,
  isTeamMode: boolean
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
  const totalMass = carA.mass + carB.mass
  carA.x -= nx * overlap * (carB.mass / totalMass)
  carA.y -= ny * overlap * (carB.mass / totalMass)
  carB.x += nx * overlap * (carA.mass / totalMass)
  carB.y += ny * overlap * (carA.mass / totalMass)

  const dvx = carA.velocityX - carB.velocityX
  const dvy = carA.velocityY - carB.velocityY
  const dvDotN = dvx * nx + dvy * ny

  if (dvDotN <= 0) {
    return { collided: true, result: null }
  }

  const restitution = 0.85
  const impulse = dvDotN * restitution * (2 / totalMass)

  carA.velocityX -= impulse * carB.mass * nx
  carA.velocityY -= impulse * carB.mass * ny
  carB.velocityX += impulse * carA.mass * nx
  carB.velocityY += impulse * carA.mass * ny

  const approachA = carA.velocityX * nx + carA.velocityY * ny
  const approachB = -(carB.velocityX * nx + carB.velocityY * ny)

  const attackerId = approachA >= approachB ? carA.id : carB.id
  const victimCar = attackerId === carA.id ? carB : carA
  const attackerCar = attackerId === carA.id ? carA : carB

  if (isTeamMode && carA.team === carB.team) {
    return { collided: true, result: null }
  }

  const isVictimInvincible = victimCar.powerUps.some(p => p.type === 'invincible')
  if (!isVictimInvincible) {
    victimCar.isStunned = true
    victimCar.stunTimer = 1.5
  }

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

  const baseScore = 10 + attackerCar.collisionBonus
  attackerCar.score += baseScore

  const scorePopup: ScorePopup = {
    x: midX,
    y: midY - 20,
    text: `+${baseScore}`,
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
      fenceDeform: [],
    },
  }
}

export function checkFenceCollision(
  car: BumperCar,
  fieldWidth: number,
  fieldHeight: number,
  padding: number
): FenceDeform[] {
  const left = padding + car.radius
  const right = fieldWidth - padding - car.radius
  const top = padding + car.radius
  const bottom = fieldHeight - padding - car.radius
  const deforms: FenceDeform[] = []

  if (car.x < left) {
    car.x = left
    const intensity = Math.abs(car.velocityX) * 0.5
    car.velocityX = Math.abs(car.velocityX) * 0.7
    deforms.push({ x: car.x - car.radius, y: car.y, intensity, decay: 1.0, side: 'left' })
  }
  if (car.x > right) {
    car.x = right
    const intensity = Math.abs(car.velocityX) * 0.5
    car.velocityX = -Math.abs(car.velocityX) * 0.7
    deforms.push({ x: car.x + car.radius, y: car.y, intensity, decay: 1.0, side: 'right' })
  }
  if (car.y < top) {
    car.y = top
    const intensity = Math.abs(car.velocityY) * 0.5
    car.velocityY = Math.abs(car.velocityY) * 0.7
    deforms.push({ x: car.x, y: car.y - car.radius, intensity, decay: 1.0, side: 'top' })
  }
  if (car.y > bottom) {
    car.y = bottom
    const intensity = Math.abs(car.velocityY) * 0.5
    car.velocityY = -Math.abs(car.velocityY) * 0.7
    deforms.push({ x: car.x, y: car.y + car.radius, intensity, decay: 1.0, side: 'bottom' })
  }

  return deforms
}

export function checkCircleFenceCollision(
  car: BumperCar,
  centerX: number,
  centerY: number,
  arenaRadius: number
): FenceDeform[] {
  const dx = car.x - centerX
  const dy = car.y - centerY
  const dist = Math.sqrt(dx * dx + dy * dy)
  const maxDist = arenaRadius - car.radius
  const deforms: FenceDeform[] = []

  if (dist > maxDist && dist > 0) {
    const nx = dx / dist
    const ny = dy / dist
    car.x = centerX + nx * maxDist
    car.y = centerY + ny * maxDist

    const vDotN = car.velocityX * nx + car.velocityY * ny
    if (vDotN > 0) {
      car.velocityX -= 2 * vDotN * nx * 0.7
      car.velocityY -= 2 * vDotN * ny * 0.7
    }

    deforms.push({
      x: centerX + nx * arenaRadius,
      y: centerY + ny * arenaRadius,
      intensity: Math.abs(vDotN) * 0.5,
      decay: 1.0,
      side: 'right',
    })
  }

  return deforms
}

export function checkMazeWallCollision(
  car: BumperCar,
  walls: MazeWall[]
): FenceDeform[] {
  const deforms: FenceDeform[] = []

  for (const wall of walls) {
    const closestX = Math.max(wall.x, Math.min(car.x, wall.x + wall.width))
    const closestY = Math.max(wall.y, Math.min(car.y, wall.y + wall.height))
    const dx = car.x - closestX
    const dy = car.y - closestY
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist < car.radius && dist > 0) {
      const nx = dx / dist
      const ny = dy / dist
      const overlap = car.radius - dist
      car.x += nx * overlap
      car.y += ny * overlap

      const vDotN = car.velocityX * nx + car.velocityY * ny
      if (vDotN < 0) {
        car.velocityX -= 2 * vDotN * nx * 0.7
        car.velocityY -= 2 * vDotN * ny * 0.7
      }

      deforms.push({
        x: closestX,
        y: closestY,
        intensity: Math.abs(vDotN) * 0.5,
        decay: 1.0,
        side: 'right',
      })
    }
  }

  return deforms
}
