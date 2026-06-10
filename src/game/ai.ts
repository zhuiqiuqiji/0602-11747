import type { BumperCar, PowerUpItem, Flag } from './types'
import { POWER_UP_CONFIGS } from './types'

interface CTTarget {
  x: number
  y: number
  priority: number // 0: lowest, 10: highest
  label: string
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

function findCTFTargets(car: BumperCar, flags: Flag[], fieldWidth: number, fieldHeight: number): CTTarget[] {
  const targets: CTTarget[] = []
  if (car.team === 0) return targets

  if (car.hasFlag) {
    let baseX: number, baseY: number
    if (car.team === 1) {
      baseX = 120
      baseY = fieldHeight / 2
    } else {
      baseX = fieldWidth - 120
      baseY = fieldHeight / 2
    }
    targets.push({ x: baseX, y: baseY, priority: 10, label: 'base' })
    return targets
  }

  for (const flag of flags) {
    if (flag.team === car.team) {
      if (flag.carried && !car.hasFlag) {
        // 旗帜被敌人夺走 - 高优先级夺回
        targets.push({ x: flag.x, y: flag.y, priority: 8, label: 'recover-flag' })
      } else if (!flag.carried && Math.hypot(flag.x - flag.homeX, flag.y - flag.homeY) > 20) {
        targets.push({ x: flag.x, y: flag.y, priority: 7, label: 'return-own-flag' })
      }
      continue
    }
    if (!flag.carried) {
      targets.push({ x: flag.x, y: flag.y, priority: 9, label: 'enemy-flag' })
    }
  }

  return targets
}

function selectHighestPriorityTarget<T extends { priority: number }>(items: T[]): T | null {
  let best: T | null = null
  for (const it of items) {
    if (!best || it.priority > best.priority) best = it
  }
  return best
}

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

function updateAggressiveAI(car: BumperCar, allCars: BumperCar[], powerUps: PowerUpItem[], flags: Flag[], dt: number, fieldWidth: number, fieldHeight: number, mode: string): void {
  const nearestEnemy = findNearestEnemy(car, allCars)
  const nearestPU = findNearestPowerUp(car, powerUps)
  const ctfTargets = mode === 'ctf' ? findCTFTargets(car, flags, fieldWidth, fieldHeight) : []

  const candidates: CTTarget[] = []
  if (nearestPU) {
    const dist = Math.hypot(nearestPU.x - car.x, nearestPU.y - car.y)
    if (dist < 220) candidates.push({ x: nearestPU.x, y: nearestPU.y, priority: 8, label: 'powerup' })
  }
  for (const t of ctfTargets) candidates.push(t)
  if (nearestEnemy) {
    const dist = Math.hypot(nearestEnemy.x - car.x, nearestEnemy.y - car.y)
    candidates.push({ x: nearestEnemy.x, y: nearestEnemy.y, priority: dist < 200 ? 7 : 4, label: 'enemy' })
  }

  let targetAngle: number
  const best = selectHighestPriorityTarget(candidates)
  if (best) {
    targetAngle = Math.atan2(best.y - car.y, best.x - car.x)
  } else {
    targetAngle = car.angle + (Math.random() - 0.5) * 0.3
  }

  steerToward(car, targetAngle)
  car.angle += (Math.random() - 0.5) * 0.02
  accelerateIfSlow(car, 0.85)
}

function updatePassiveAI(car: BumperCar, allCars: BumperCar[], powerUps: PowerUpItem[], flags: Flag[], dt: number, fieldWidth: number, fieldHeight: number, mode: string): void {
  const nearestEnemy = findNearestEnemy(car, allCars)
  const nearestPU = findNearestPowerUp(car, powerUps)
  const ctfTargets = mode === 'ctf' ? findCTFTargets(car, flags, fieldWidth, fieldHeight) : []

  const candidates: CTTarget[] = []
  if (nearestPU) {
    const dist = Math.hypot(nearestPU.x - car.x, nearestPU.y - car.y)
    if (dist < 280) candidates.push({ x: nearestPU.x, y: nearestPU.y, priority: 9, label: 'powerup' })
  }
  for (const t of ctfTargets) candidates.push(t)

  let targetAngle: number
  const best = selectHighestPriorityTarget(candidates)
  if (best) {
    targetAngle = Math.atan2(best.y - car.y, best.x - car.x)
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

function updateGuerrillaAI(car: BumperCar, allCars: BumperCar[], powerUps: PowerUpItem[], flags: Flag[], dt: number, fieldWidth: number, fieldHeight: number, mode: string): void {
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
  const ctfTargets = mode === 'ctf' ? findCTFTargets(car, flags, fieldWidth, fieldHeight) : []

  const candidates: CTTarget[] = []
  if (nearestPU) {
    const dist = Math.hypot(nearestPU.x - car.x, nearestPU.y - car.y)
    if (dist < 200) candidates.push({ x: nearestPU.x, y: nearestPU.y, priority: 9, label: 'powerup' })
  }
  for (const t of ctfTargets) candidates.push(t)

  let targetAngle: number
  const best = selectHighestPriorityTarget(candidates)
  if (best) {
    targetAngle = Math.atan2(best.y - car.y, best.x - car.x)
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
