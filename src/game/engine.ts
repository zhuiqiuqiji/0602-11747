import type { BumperCar, GameState, KeyState } from './types'
import { updatePhysics, accelerateForward, accelerateBackward, turnLeft, turnRight } from './physics'
import { checkCarCollision, checkFenceCollision } from './collision'
import { updateAI } from './ai'
import { updateParticles, updateFenceDeforms, updateScorePopups } from './particles'
import { render } from './renderer'

const GAME_DURATION = 120
const PADDING = 40

function createCar(
  id: number,
  x: number,
  y: number,
  angle: number,
  color: string,
  glowColor: string,
  name: string,
  isPlayer: boolean
): BumperCar {
  return {
    id,
    x,
    y,
    angle,
    speed: 0,
    maxSpeed: 5,
    acceleration: 0.18,
    friction: 0.97,
    radius: 22,
    color,
    glowColor,
    score: 0,
    isStunned: false,
    stunTimer: 0,
    isPlayer,
    name,
    trail: [],
    velocityX: 0,
    velocityY: 0,
  }
}

export function createGameState(fieldWidth: number, fieldHeight: number): GameState {
  const cars: BumperCar[] = [
    createCar(0, fieldWidth * 0.2, fieldHeight * 0.2, Math.PI / 4, '#0088ff', 'rgba(0, 136, 255, 1)', '玩家', true),
    createCar(1, fieldWidth * 0.8, fieldHeight * 0.2, (Math.PI * 3) / 4, '#ff2d75', 'rgba(255, 45, 117, 1)', '红AI', false),
    createCar(2, fieldWidth * 0.2, fieldHeight * 0.8, -Math.PI / 4, '#00cc66', 'rgba(0, 204, 102, 1)', '绿AI', false),
    createCar(3, fieldWidth * 0.8, fieldHeight * 0.8, (-Math.PI * 3) / 4, '#ffaa00', 'rgba(255, 170, 0, 1)', '黄AI', false),
  ]

  return {
    phase: 'countdown',
    cars,
    particles: [],
    fenceDeforms: [],
    scorePopups: [],
    timeRemaining: GAME_DURATION,
    screenShake: { x: 0, y: 0, intensity: 0 },
    fieldWidth,
    fieldHeight,
  }
}

export function updateGame(state: GameState, keys: KeyState, dt: number): void {
  if (state.phase !== 'playing') return

  state.timeRemaining -= dt
  if (state.timeRemaining <= 0) {
    state.timeRemaining = 0
    state.phase = 'ended'
    return
  }

  const player = state.cars.find((c) => c.isPlayer)
  if (player) {
    if (keys.up) accelerateForward(player)
    if (keys.down) accelerateBackward(player)
    if (keys.left) turnLeft(player)
    if (keys.right) turnRight(player)
  }

  for (const car of state.cars) {
    updateAI(car, state.cars, dt)
    updatePhysics(car, dt)
  }

  for (let i = 0; i < state.cars.length; i++) {
    for (let j = i + 1; j < state.cars.length; j++) {
      const result = checkCarCollision(state.cars[i], state.cars[j])
      if (result.collided && result.result) {
        state.particles.push(...result.result.particles)
        if (result.result.scorePopup) {
          state.scorePopups.push(result.result.scorePopup)
        }
        state.screenShake.intensity = 6
      }
    }
  }

  for (const car of state.cars) {
    const deform = checkFenceCollision(car, state.fieldWidth, state.fieldHeight, PADDING)
    if (deform) {
      state.fenceDeforms.push(deform)
    }
  }

  updateParticles(state.particles, dt)
  updateFenceDeforms(state.fenceDeforms, dt)
  updateScorePopups(state.scorePopups, dt)

  if (state.screenShake.intensity > 0) {
    state.screenShake.x = (Math.random() - 0.5) * state.screenShake.intensity
    state.screenShake.y = (Math.random() - 0.5) * state.screenShake.intensity
    state.screenShake.intensity *= 0.9
    if (state.screenShake.intensity < 0.3) {
      state.screenShake.intensity = 0
      state.screenShake.x = 0
      state.screenShake.y = 0
    }
  }
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  time: number
): void {
  render(
    ctx,
    state.fieldWidth,
    state.fieldHeight,
    state.cars,
    state.particles,
    state.fenceDeforms,
    state.scorePopups,
    state.screenShake.x,
    state.screenShake.y,
    time
  )
}
