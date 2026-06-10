import type { BumperCar, PowerUpItem, Flag } from './types'
import { POWER_UP_CONFIGS } from './types'

export function updateAI(car: BumperCar, allCars: BumperCar[], powerUps: PowerUpItem[], flags: Flag[], dt: number, fieldWidth: number, fieldHeight: number, mode: string): void {
  if (car.isPlayer) return
  if (car.isStunned) return

  switch (car.aiStrategy) {
    case 'aggressive':
      updateAggressiveAI(car, allCars, powerUps, flags, dt, fieldWidth, fieldHeight, mode)
      break
    case 'passive':
      updatePassiveAI(car, allCars, powerUps, flags, dt, fieldWidth, fieldHeight, mode)
      break
    case 'guerrilla':
      updateGuerrillaAI(car, allCars, powerUps, flags, dt, fieldWidth, fieldHeight, mode)
      break
  }
}

function steerToward(car: BumperCar, targetAngle: number): void {
  let angleDiff = targetAngle - car.angle
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2

  if (angleDiff > car.turnRate) {
    car.angle += car.turnRate
  } else if (angleDiff < -car.turnRate) {
    car.angle -= car.turnRate
  } else {
    car.angle += angleDiff
  }
}

function accelerateIfSlow(car: BumperCar, threshold: number = 0.8): void {
  const speed = Math.sqrt(car.velocityX ** 2 + car.velocityY ** 2)
  if (speed < car.maxSpeed * threshold) {
    car.velocityX += Math.cos(car.angle) * car.acceleration
    car.velocityY += Math.sin(car.angle) * car.acceleration
  }
}

function findNearestEnemy(car: BumperCar, allCars: BumperCar[]): BumperCar | null {
  let nearest: BumperCar | null = null
  let nearestDist = Infinity
  for (const other of allCars) {
    if (other.id === car.id) continue
    if (car.team !== 0 && other.team === car.team) continue
    const dist = Math.hypot(other.x - car.x, other.y - car.y)
    if (dist < nearestDist) {
      nearestDist = dist
      nearest = other
    }
  }
  return nearest
}

function findNearestPowerUp(car: BumperCar, powerUps: PowerUpItem[]): PowerUpItem | null {
  let nearest: PowerUpItem | null = null
  let nearestDist = Infinity
  for (const pu of powerUps) {
    if (!pu.active) continue
    const dist = Math.hypot(pu.x - car.x, pu.y - car.y)
    if (dist < nearestDist) {
      nearestDist = dist
      nearest = pu
    }
  }
  return nearest
}

function updateAggressiveAI(car: BumperCar, allCars: BumperCar[], powerUps: PowerUpItem[], _flags: Flag[], dt: number, _fw: number, _fh: number, _mode: string): void {
  const nearestEnemy = findNearestEnemy(car, allCars)
  const nearestPU = findNearestPowerUp(car, powerUps)

  let targetAngle: number
  if (nearestPU && Math.hypot(nearestPU.x - car.x, nearestPU.y - car.y) < 200 && (!nearestEnemy || Math.hypot(nearestEnemy.x - car.x, nearestEnemy.y - car.y) > 150)) {
    targetAngle = Math.atan2(nearestPU.y - car.y, nearestPU.x - car.x)
  } else if (nearestEnemy) {
    targetAngle = Math.atan2(nearestEnemy.y - car.y, nearestEnemy.x - car.x)
  } else {
    targetAngle = car.angle + (Math.random() - 0.5) * 0.3
  }

  steerToward(car, targetAngle)
  car.angle += (Math.random() - 0.5) * 0.02
  accelerateIfSlow(car)
}

function updatePassiveAI(car: BumperCar, allCars: BumperCar[], powerUps: PowerUpItem[], _flags: Flag[], dt: number, fieldWidth: number, fieldHeight: number, _mode: string): void {
  const nearestEnemy = findNearestEnemy(car, allCars)
  const nearestPU = findNearestPowerUp(car, powerUps)

  let targetAngle: number
  if (nearestPU && Math.hypot(nearestPU.x - car.x, nearestPU.y - car.y) < 250) {
    targetAngle = Math.atan2(nearestPU.y - car.y, nearestPU.x - car.x)
  } else if (nearestEnemy) {
    const dist = Math.hypot(nearestEnemy.x - car.x, nearestEnemy.y - car.y)
    if (dist < 150) {
      targetAngle = Math.atan2(car.y - nearestEnemy.y, car.x - nearestEnemy.x)
    } else {
      const cx = fieldWidth / 2
      const cy = fieldHeight / 2
      const toCenter = Math.atan2(cy - car.y, cx - car.x)
      targetAngle = toCenter + (Math.random() - 0.5) * 1.0
    }
  } else {
    targetAngle = car.angle + (Math.random() - 0.5) * 0.5
  }

  steerToward(car, targetAngle)
  accelerateIfSlow(car, 0.6)
}

let guerrillaTimer: Record<number, number> = {}
let guerrillaMode: Record<number, 'attack' | 'retreat'> = {}

function updateGuerrillaAI(car: BumperCar, allCars: BumperCar[], powerUps: PowerUpItem[], _flags: Flag[], dt: number, _fw: number, _fh: number, _mode: string): void {
  if (guerrillaTimer[car.id] === undefined) {
    guerrillaTimer[car.id] = 0
    guerrillaMode[car.id] = 'attack'
  }

  guerrillaTimer[car.id] -= dt
  if (guerrillaTimer[car.id] <= 0) {
    guerrillaMode[car.id] = guerrillaMode[car.id] === 'attack' ? 'retreat' : 'attack'
    guerrillaTimer[car.id] = 2 + Math.random() * 3
  }

  const nearestEnemy = findNearestEnemy(car, allCars)
  const nearestPU = findNearestPowerUp(car, powerUps)

  let targetAngle: number
  if (nearestPU && Math.hypot(nearestPU.x - car.x, nearestPU.y - car.y) < 180) {
    targetAngle = Math.atan2(nearestPU.y - car.y, nearestPU.x - car.x)
  } else if (nearestEnemy) {
    if (guerrillaMode[car.id] === 'attack') {
      const flankAngle = Math.atan2(nearestEnemy.y - car.y, nearestEnemy.x - car.x) + (Math.random() - 0.5) * 0.8
      targetAngle = flankAngle
    } else {
      targetAngle = Math.atan2(car.y - nearestEnemy.y, car.x - nearestEnemy.x) + (Math.random() - 0.5) * 0.5
    }
  } else {
    targetAngle = car.angle + (Math.random() - 0.5) * 0.4
  }

  steerToward(car, targetAngle)
  accelerateIfSlow(car, guerrillaMode[car.id] === 'attack' ? 0.9 : 0.7)
}
