export interface TrailPoint {
  x: number
  y: number
  alpha: number
}

export interface BumperCar {
  id: number
  x: number
  y: number
  angle: number
  speed: number
  maxSpeed: number
  acceleration: number
  friction: number
  radius: number
  color: string
  glowColor: string
  score: number
  isStunned: boolean
  stunTimer: number
  isPlayer: boolean
  name: string
  trail: TrailPoint[]
  velocityX: number
  velocityY: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
}

export interface FenceDeform {
  x: number
  y: number
  intensity: number
  decay: number
  side: 'top' | 'bottom' | 'left' | 'right'
}

export interface ScorePopup {
  x: number
  y: number
  text: string
  color: string
  life: number
  maxLife: number
}

export type GamePhase = 'countdown' | 'playing' | 'ended'

export interface GameState {
  phase: GamePhase
  cars: BumperCar[]
  particles: Particle[]
  fenceDeforms: FenceDeform[]
  scorePopups: ScorePopup[]
  timeRemaining: number
  screenShake: { x: number; y: number; intensity: number }
  fieldWidth: number
  fieldHeight: number
}

export interface KeyState {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
}
