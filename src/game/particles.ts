import type { Particle, FenceDeform, ScorePopup } from './types'

export function updateParticles(particles: Particle[], dt: number): Particle[] {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.x += p.vx * dt * 60
    p.y += p.vy * dt * 60
    p.vx *= 0.96
    p.vy *= 0.96
    p.life -= dt
    if (p.life <= 0) {
      particles.splice(i, 1)
    }
  }
  return particles
}

export function updateFenceDeforms(deforms: FenceDeform[], dt: number): FenceDeform[] {
  for (let i = deforms.length - 1; i >= 0; i--) {
    deforms[i].decay -= dt * 3
    if (deforms[i].decay <= 0) {
      deforms.splice(i, 1)
    }
  }
  return deforms
}

export function updateScorePopups(popups: ScorePopup[], dt: number): ScorePopup[] {
  for (let i = popups.length - 1; i >= 0; i--) {
    popups[i].y -= dt * 40
    popups[i].life -= dt
    if (popups[i].life <= 0) {
      popups.splice(i, 1)
    }
  }
  return popups
}
