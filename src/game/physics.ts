import type { BumperCar } from './types'

export function updatePhysics(car: BumperCar, dt: number): void {
  if (car.isStunned) {
    car.stunTimer -= dt
    if (car.stunTimer <= 0) {
      car.isStunned = false
      car.stunTimer = 0
    }
    car.velocityX *= 0.98
    car.velocityY *= 0.98
  }

  car.velocityX *= car.friction
  car.velocityY *= car.friction

  car.x += car.velocityX * dt * 60
  car.y += car.velocityY * dt * 60

  car.speed = Math.sqrt(car.velocityX ** 2 + car.velocityY ** 2)

  if (car.speed > 0.1) {
    car.angle = Math.atan2(car.velocityY, car.velocityX)
  }

  if (car.trail.length === 0 || Math.hypot(car.x - car.trail[car.trail.length - 1].x, car.y - car.trail[car.trail.length - 1].y) > 8) {
    car.trail.push({ x: car.x, y: car.y, alpha: 1 })
    if (car.trail.length > 20) {
      car.trail.shift()
    }
  }

  for (let i = car.trail.length - 1; i >= 0; i--) {
    car.trail[i].alpha -= dt * 3
    if (car.trail[i].alpha <= 0) {
      car.trail.splice(i, 1)
    }
  }
}

export function applyForce(car: BumperCar, angle: number, force: number): void {
  car.velocityX += Math.cos(angle) * force
  car.velocityY += Math.sin(angle) * force

  const speed = Math.sqrt(car.velocityX ** 2 + car.velocityY ** 2)
  if (speed > car.maxSpeed) {
    car.velocityX = (car.velocityX / speed) * car.maxSpeed
    car.velocityY = (car.velocityY / speed) * car.maxSpeed
  }
}

export function accelerateForward(car: BumperCar): void {
  if (car.isStunned) return
  applyForce(car, car.angle, car.acceleration)
}

export function accelerateBackward(car: BumperCar): void {
  if (car.isStunned) return
  applyForce(car, car.angle + Math.PI, car.acceleration * 0.6)
}

export function turnLeft(car: BumperCar): void {
  if (car.isStunned) return
  car.angle -= 0.06
}

export function turnRight(car: BumperCar): void {
  if (car.isStunned) return
  car.angle += 0.06
}
