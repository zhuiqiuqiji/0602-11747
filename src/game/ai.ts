import type { BumperCar } from './types'

export function updateAI(car: BumperCar, allCars: BumperCar[], dt: number): void {
  if (car.isPlayer) return

  if (car.isStunned) return

  let nearestCar: BumperCar | null = null
  let nearestDist = Infinity

  for (const other of allCars) {
    if (other.id === car.id) continue
    const dist = Math.hypot(other.x - car.x, other.y - car.y)
    if (dist < nearestDist) {
      nearestDist = dist
      nearestCar = other
    }
  }

  if (!nearestCar) return

  const targetAngle = Math.atan2(nearestCar.y - car.y, nearestCar.x - car.x)
  let angleDiff = targetAngle - car.angle
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2

  if (angleDiff > 0.05) {
    car.angle += Math.min(0.06, angleDiff)
  } else if (angleDiff < -0.05) {
    car.angle -= Math.min(0.06, -angleDiff)
  }

  car.angle += (Math.random() - 0.5) * 0.04

  const speed = Math.sqrt(car.velocityX ** 2 + car.velocityY ** 2)
  if (speed < car.maxSpeed * 0.8) {
    car.velocityX += Math.cos(car.angle) * car.acceleration
    car.velocityY += Math.sin(car.angle) * car.acceleration
  }
}
