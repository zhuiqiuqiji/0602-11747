import type { BumperCar, GameState, KeyState, GameConfig, PowerUpItem, MazeWall, Flag, Appearance, AIStrategy, FenceDeform } from './types'
import { CAR_TYPE_CONFIGS, ARENA_CONFIGS, POWER_UP_CONFIGS, APPEARANCE_PRESETS } from './types'
import { updatePhysics, accelerateForward, accelerateBackward, turnLeft, turnRight } from './physics'
import { checkCarCollision, checkFenceCollision, checkCircleFenceCollision, checkMazeWallCollision } from './collision'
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
  name: string,
  isPlayer: boolean,
  carType: BumperCar['carType'],
  appearance: Appearance,
  aiStrategy: AIStrategy,
  team: number
): BumperCar {
  const config = CAR_TYPE_CONFIGS[carType]
  return {
    id,
    x,
    y,
    angle,
    speed: 0,
    maxSpeed: config.maxSpeed,
    acceleration: config.acceleration,
    friction: config.friction,
    radius: config.radius,
    baseRadius: config.radius,
    mass: config.mass,
    turnRate: config.turnRate,
    color: appearance.bodyColor,
    glowColor: appearance.glowColor,
    score: 0,
    isStunned: false,
    stunTimer: 0,
    isPlayer,
    name,
    trail: [],
    velocityX: 0,
    velocityY: 0,
    carType,
    aiStrategy,
    team,
    appearance,
    powerUps: [],
    collisionBonus: config.collisionBonus,
    hasFlag: false,
    spawnX: x,
    spawnY: y,
  }
}

function generateMazeWalls(fieldWidth: number, fieldHeight: number): MazeWall[] {
  const walls: MazeWall[] = []
  const cx = fieldWidth / 2
  const cy = fieldHeight / 2
  const wallThickness = 12

  walls.push({ x: cx - wallThickness / 2, y: PADDING + 60, width: wallThickness, height: (fieldHeight - 2 * PADDING - 120) * 0.4 })
  walls.push({ x: cx - wallThickness / 2, y: fieldHeight - PADDING - 60 - (fieldHeight - 2 * PADDING - 120) * 0.4, width: wallThickness, height: (fieldHeight - 2 * PADDING - 120) * 0.4 })

  walls.push({ x: PADDING + 60, y: cy - wallThickness / 2, width: (fieldWidth - 2 * PADDING - 120) * 0.35, height: wallThickness })
  walls.push({ x: fieldWidth - PADDING - 60 - (fieldWidth - 2 * PADDING - 120) * 0.35, y: cy - wallThickness / 2, width: (fieldWidth - 2 * PADDING - 120) * 0.35, height: wallThickness })

  walls.push({ x: cx - 100, y: PADDING + 80, width: wallThickness, height: 80 })
  walls.push({ x: cx + 100, y: fieldHeight - PADDING - 80 - 80, width: wallThickness, height: 80 })

  return walls
}

function createFlags(fieldWidth: number, fieldHeight: number): Flag[] {
  return [
    {
      team: 1,
      x: fieldWidth * 0.2,
      y: fieldHeight * 0.5,
      homeX: fieldWidth * 0.2,
      homeY: fieldHeight * 0.5,
      carried: false,
      color: '#0088ff',
      glowColor: 'rgba(0,136,255,1)',
    },
    {
      team: 2,
      x: fieldWidth * 0.8,
      y: fieldHeight * 0.5,
      homeX: fieldWidth * 0.8,
      homeY: fieldHeight * 0.5,
      carried: false,
      color: '#ff2d75',
      glowColor: 'rgba(255,45,117,1)',
    },
  ]
}

export function createGameState(fieldWidth: number, fieldHeight: number, config: GameConfig): GameState {
  const arenaConfig = ARENA_CONFIGS[config.arena]
  const aiStrategies: AIStrategy[] = ['aggressive', 'passive', 'guerrilla']
  const aiAppearances = APPEARANCE_PRESETS.slice(1, 4)

  const team1Appearance = config.playerAppearance
  const team2Appearance = APPEARANCE_PRESETS[1]

  let cars: BumperCar[]

  if (config.mode === 'team' || config.mode === 'ctf') {
    cars = [
      createCar(0, fieldWidth * 0.2, fieldHeight * 0.35, 0, '玩家', true, config.playerCarType, team1Appearance, 'aggressive', 1),
      createCar(1, fieldWidth * 0.2, fieldHeight * 0.65, 0, '队友AI', false, 'standard', team1Appearance, 'passive', 1),
      createCar(2, fieldWidth * 0.8, fieldHeight * 0.35, Math.PI, '敌方A', false, 'standard', team2Appearance, 'aggressive', 2),
      createCar(3, fieldWidth * 0.8, fieldHeight * 0.65, Math.PI, '敌方B', false, 'heavy', APPEARANCE_PRESETS[2], 'guerrilla', 2),
    ]
  } else {
    cars = [
      createCar(0, fieldWidth * 0.2, fieldHeight * 0.2, Math.PI / 4, '玩家', true, config.playerCarType, config.playerAppearance, 'aggressive', 0),
      createCar(1, fieldWidth * 0.8, fieldHeight * 0.2, (Math.PI * 3) / 4, '红AI', false, 'heavy', aiAppearances[0], aiStrategies[0], 0),
      createCar(2, fieldWidth * 0.2, fieldHeight * 0.8, -Math.PI / 4, '绿AI', false, 'light', aiAppearances[1], aiStrategies[1], 0),
      createCar(3, fieldWidth * 0.8, fieldHeight * 0.8, (-Math.PI * 3) / 4, '黄AI', false, 'standard', aiAppearances[2], aiStrategies[2], 0),
    ]
  }

  const mazeWalls = config.arena === 'maze' ? generateMazeWalls(fieldWidth, fieldHeight) : []
  const flags = config.mode === 'ctf' ? createFlags(fieldWidth, fieldHeight) : []

  return {
    phase: 'countdown',
    cars,
    particles: [],
    fenceDeforms: [],
    scorePopups: [],
    powerUpItems: [],
    mazeWalls,
    flags,
    timeRemaining: GAME_DURATION,
    screenShake: { x: 0, y: 0, intensity: 0 },
    fieldWidth,
    fieldHeight,
    arena: config.arena,
    arenaFriction: arenaConfig.friction,
    mode: config.mode,
    nextPowerUpId: 0,
    powerUpSpawnTimer: 5,
  }
}

function spawnPowerUp(state: GameState): void {
  const types: PowerUpItem['type'][] = ['speed', 'invincible', 'magnet', 'giant']
  const type = types[Math.floor(Math.random() * types.length)]
  const margin = PADDING + 50
  const x = margin + Math.random() * (state.fieldWidth - 2 * margin)
  const y = margin + Math.random() * (state.fieldHeight - 2 * margin)

  state.powerUpItems.push({
    id: state.nextPowerUpId++,
    x,
    y,
    type,
    radius: 14,
    pulsePhase: Math.random() * Math.PI * 2,
    active: true,
    respawnTimer: 0,
  })
}

function updatePowerUps(state: GameState, dt: number): void {
  state.powerUpSpawnTimer -= dt
  if (state.powerUpSpawnTimer <= 0 && state.powerUpItems.filter(p => p.active).length < 4) {
    spawnPowerUp(state)
    state.powerUpSpawnTimer = 6 + Math.random() * 4
  }

  for (let i = state.powerUpItems.length - 1; i >= 0; i--) {
    const pu = state.powerUpItems[i]
    pu.pulsePhase += dt * 3

    if (!pu.active) {
      pu.respawnTimer -= dt
      if (pu.respawnTimer <= 0) {
        state.powerUpItems.splice(i, 1)
      }
      continue
    }

    for (const car of state.cars) {
      const dist = Math.hypot(car.x - pu.x, car.y - pu.y)
      if (dist < car.radius + pu.radius) {
        const existing = car.powerUps.find(p => p.type === pu.type)
        if (existing) {
          existing.remaining = POWER_UP_CONFIGS[pu.type].duration
        } else {
          car.powerUps.push({
            type: pu.type,
            remaining: POWER_UP_CONFIGS[pu.type].duration,
          })
        }

        for (let j = 0; j < 8; j++) {
          const angle = (Math.PI * 2 * j) / 8
          state.particles.push({
            x: pu.x,
            y: pu.y,
            vx: Math.cos(angle) * 2,
            vy: Math.sin(angle) * 2,
            life: 0.5,
            maxLife: 0.5,
            color: POWER_UP_CONFIGS[pu.type].color,
            size: 3,
          })
        }

        pu.active = false
        pu.respawnTimer = 8
        break
      }
    }
  }

  for (const car of state.cars) {
    for (let i = car.powerUps.length - 1; i >= 0; i--) {
      car.powerUps[i].remaining -= dt
      if (car.powerUps[i].remaining <= 0) {
        car.powerUps.splice(i, 1)
      }
    }
  }
}

function updateMagnetPowerUp(state: GameState, dt: number): void {
  for (const car of state.cars) {
    const magnetPU = car.powerUps.find(p => p.type === 'magnet')
    if (!magnetPU) continue

    for (const other of state.cars) {
      if (other.id === car.id) continue
      const dx = car.x - other.x
      const dy = car.y - other.y
      const dist = Math.hypot(dx, dy)
      if (dist < 200 && dist > car.radius + other.radius) {
        const force = 0.05 * (1 - dist / 200)
        other.velocityX += (dx / dist) * force
        other.velocityY += (dy / dist) * force
      }
    }
  }
}

function updateFlags(state: GameState, dt: number): void {
  for (const flag of state.flags) {
    if (flag.carried) continue

    for (const car of state.cars) {
      if (car.team === flag.team) continue
      const dist = Math.hypot(car.x - flag.x, car.y - flag.y)
      if (dist < car.radius + 16) {
        flag.carried = true
        car.hasFlag = true
        car.score += 20

        state.scorePopups.push({
          x: car.x,
          y: car.y - 30,
          text: '+20 夺旗!',
          color: '#ffe600',
          life: 1.5,
          maxLife: 1.5,
        })
      }
    }
  }

  for (const car of state.cars) {
    if (!car.hasFlag) continue

    const capturedFlag = state.flags.find(f => f.carried && f.team !== car.team)
    if (capturedFlag) {
      capturedFlag.x = car.x
      capturedFlag.y = car.y
    }

    const ownBase = state.flags.find(f => f.team === car.team)
    if (ownBase) {
      const dist = Math.hypot(car.x - ownBase.homeX, car.y - ownBase.homeY)
      if (dist < 50) {
        car.hasFlag = false
        if (capturedFlag) {
          capturedFlag.carried = false
          capturedFlag.x = capturedFlag.homeX
          capturedFlag.y = capturedFlag.homeY
        }
        car.score += 50

        state.scorePopups.push({
          x: car.x,
          y: car.y - 30,
          text: '+50 得分!',
          color: '#ffe600',
          life: 1.5,
          maxLife: 1.5,
        })

        state.screenShake.intensity = 8
      }
    }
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
    updateAI(car, state.cars, state.powerUpItems, state.flags, dt, state.fieldWidth, state.fieldHeight, state.mode)
    updatePhysics(car, dt, state.arenaFriction)
  }

  const isTeamMode = state.mode === 'team' || state.mode === 'ctf'

  for (let i = 0; i < state.cars.length; i++) {
    for (let j = i + 1; j < state.cars.length; j++) {
      const result = checkCarCollision(state.cars[i], state.cars[j], isTeamMode)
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
    let deforms: FenceDeform[] = []

    if (state.arena === 'circle') {
      const centerX = state.fieldWidth / 2
      const centerY = state.fieldHeight / 2
      const arenaRadius = Math.min(centerX, centerY) - PADDING
      deforms = checkCircleFenceCollision(car, centerX, centerY, arenaRadius)
    } else {
      deforms = checkFenceCollision(car, state.fieldWidth, state.fieldHeight, PADDING)
    }

    if (state.arena === 'maze') {
      const wallDeforms = checkMazeWallCollision(car, state.mazeWalls)
      deforms.push(...wallDeforms)
    }

    state.fenceDeforms.push(...deforms)
  }

  updatePowerUps(state, dt)
  updateMagnetPowerUp(state, dt)

  if (state.mode === 'ctf') {
    updateFlags(state, dt)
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
    state.powerUpItems,
    state.mazeWalls,
    state.flags,
    state.arena,
    state.screenShake.x,
    state.screenShake.y,
    time
  )
}
