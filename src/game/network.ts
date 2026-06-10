import type { GameState, BumperCar, PowerUpItem, Flag, MazeWall, KeyState, GameConfig } from './types'

export interface SerializedCar {
  id: number
  x: number
  y: number
  angle: number
  velocityX: number
  velocityY: number
  score: number
  isStunned: boolean
  stunTimer: number
  radius: number
  maxSpeed: number
  acceleration: number
  color: string
  glowColor: string
  name: string
  isPlayer: boolean
  team: number
  carType: string
  hasFlag: boolean
  aiStrategy: string
  powerUps: { type: string; remaining: number }[]
  appearance: {
    bodyColor: string
    glowColor: string
    decal: string
    decalColor: string
    horn: boolean
  }
}

export interface SerializedPowerUp {
  id: number
  type: string
  x: number
  y: number
  active: boolean
  respawnTimer: number
  radius?: number
  pulsePhase?: number
}

export interface SerializedFlag {
  team: number
  x: number
  y: number
  homeX: number
  homeY: number
  carried: boolean
  color?: string
  glowColor?: string
}

export interface GameSnapshot {
  t: number
  timeRemaining: number
  phase: string
  mode: string
  arena: string
  cars: SerializedCar[]
  powerUps: SerializedPowerUp[]
  flags: SerializedFlag[]
  mazeWalls?: MazeWall[]
}

export function serializeCar(car: BumperCar): SerializedCar {
  return {
    id: car.id,
    x: car.x,
    y: car.y,
    angle: car.angle,
    velocityX: car.velocityX,
    velocityY: car.velocityY,
    score: car.score,
    isStunned: car.isStunned,
    stunTimer: car.stunTimer,
    radius: car.radius,
    maxSpeed: car.maxSpeed,
    acceleration: car.acceleration,
    color: car.color,
    glowColor: car.glowColor,
    name: car.name,
    isPlayer: car.isPlayer,
    team: car.team,
    carType: car.carType,
    hasFlag: car.hasFlag,
    aiStrategy: car.aiStrategy,
    powerUps: car.powerUps.map(p => ({ type: p.type, remaining: p.remaining })),
    appearance: {
      bodyColor: car.appearance.bodyColor,
      glowColor: car.appearance.glowColor,
      decal: car.appearance.decal,
      decalColor: car.appearance.decalColor,
      horn: car.appearance.horn,
    },
  }
}

export function deserializeCar(data: SerializedCar): BumperCar {
  return {
    id: data.id,
    x: data.x,
    y: data.y,
    angle: data.angle,
    speed: 0,
    velocityX: data.velocityX,
    velocityY: data.velocityY,
    score: data.score,
    isStunned: data.isStunned,
    stunTimer: data.stunTimer,
    radius: data.radius,
    baseRadius: data.radius,
    maxSpeed: data.maxSpeed,
    acceleration: data.acceleration,
    friction: 0.95,
    mass: 1,
    turnRate: 0.06,
    collisionBonus: 0,
    color: data.color,
    glowColor: data.glowColor,
    name: data.name,
    isPlayer: data.isPlayer,
    team: data.team,
    carType: data.carType as any,
    hasFlag: data.hasFlag,
    aiStrategy: data.aiStrategy as any,
    powerUps: data.powerUps.map(p => ({ type: p.type as any, remaining: p.remaining })),
    spawnX: data.x,
    spawnY: data.y,
    trail: [],
    appearance: {
      bodyColor: data.appearance.bodyColor,
      glowColor: data.appearance.glowColor,
      decal: data.appearance.decal as any,
      decalColor: data.appearance.decalColor,
      horn: data.appearance.horn,
    },
  }
}

export function serializeSnapshot(state: GameState): GameSnapshot {
  return {
    t: performance.now(),
    timeRemaining: state.timeRemaining,
    phase: state.phase,
    mode: state.mode,
    arena: state.arena,
    cars: state.cars.map(serializeCar),
    powerUps: state.powerUpItems.map(p => ({
      id: p.id,
      type: p.type,
      x: p.x,
      y: p.y,
      active: p.active,
      respawnTimer: p.respawnTimer,
      radius: p.radius,
      pulsePhase: p.pulsePhase,
    })),
    flags: state.flags.map(f => ({
      team: f.team,
      x: f.x,
      y: f.y,
      homeX: f.homeX,
      homeY: f.homeY,
      carried: f.carried,
      color: f.color,
      glowColor: f.glowColor,
    })),
    mazeWalls: state.mazeWalls,
  }
}

export function applySnapshot(state: GameState, snap: GameSnapshot): void {
  state.timeRemaining = snap.timeRemaining
  state.phase = snap.phase as any
  state.mode = snap.mode as any
  state.arena = snap.arena as any

  const snapCarMap = new Map(snap.cars.map(c => [c.id, c]))
  for (const car of state.cars) {
    const sc = snapCarMap.get(car.id)
    if (sc) {
      car.x = sc.x
      car.y = sc.y
      car.angle = sc.angle
      car.velocityX = sc.velocityX
      car.velocityY = sc.velocityY
      car.score = sc.score
      car.isStunned = sc.isStunned
      car.stunTimer = sc.stunTimer
      car.radius = sc.radius
      car.maxSpeed = sc.maxSpeed
      car.acceleration = sc.acceleration
      car.hasFlag = sc.hasFlag
      car.powerUps = sc.powerUps.map(p => ({ type: p.type as any, remaining: p.remaining }))
    }
  }

  state.powerUpItems = snap.powerUps.map(p => ({
    id: p.id,
    type: p.type as any,
    x: p.x,
    y: p.y,
    radius: p.radius ?? 14,
    pulsePhase: p.pulsePhase ?? 0,
    active: p.active,
    respawnTimer: p.respawnTimer,
  }))

  state.flags = snap.flags.map(f => ({
    team: f.team,
    x: f.x,
    y: f.y,
    homeX: f.homeX,
    homeY: f.homeY,
    carried: f.carried,
    color: f.color || (f.team === 1 ? '#0088ff' : '#ff2d75'),
    glowColor: f.glowColor || (f.team === 1 ? '#00c8ff' : '#ff6699'),
  }))

  if (snap.mazeWalls) state.mazeWalls = snap.mazeWalls
}

export type NetMessage =
  | { type: 'create-room'; roomId: string; playerName: string; config: GameConfig }
  | { type: 'join-room'; roomId: string; playerName: string }
  | { type: 'room-info'; roomId: string; players: { id: string; name: string; ready: boolean }[]; hostId: string; config?: GameConfig }
  | { type: 'player-input'; roomId: string; playerId: string; keys: KeyState }
  | { type: 'player-ready'; roomId: string; playerId: string; ready: boolean; carType?: string; appearance?: any }
  | { type: 'start-game'; roomId: string }
  | { type: 'game-state'; roomId: string; snapshot: GameSnapshot }
  | { type: 'chat'; roomId: string; playerId: string; text: string }
  | { type: 'error'; message: string }
  | { type: 'leave-room'; roomId: string; playerId: string }
