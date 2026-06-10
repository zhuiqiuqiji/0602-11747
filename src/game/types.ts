export interface TrailPoint {
  x: number
  y: number
  alpha: number
}

export type CarType = 'standard' | 'heavy' | 'light'

export type AIStrategy = 'aggressive' | 'passive' | 'guerrilla'

export type PowerUpType = 'speed' | 'invincible' | 'magnet' | 'giant'

export type ArenaType = 'rectangle' | 'circle' | 'maze' | 'ice'

export type GameModeType = 'ffa' | 'team' | 'ctf'

export interface CarTypeConfig {
  type: CarType
  label: string
  maxSpeed: number
  acceleration: number
  radius: number
  mass: number
  friction: number
  turnRate: number
  collisionBonus: number
  description: string
}

export interface Appearance {
  bodyColor: string
  glowColor: string
  decal: 'none' | 'stripe' | 'flame' | 'star' | 'skull'
  decalColor: string
  horn: boolean
}

export interface ActivePowerUp {
  type: PowerUpType
  remaining: number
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
  baseRadius: number
  mass: number
  turnRate: number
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
  carType: CarType
  aiStrategy: AIStrategy
  team: number
  appearance: Appearance
  powerUps: ActivePowerUp[]
  collisionBonus: number
  hasFlag: boolean
  spawnX: number
  spawnY: number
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

export interface PowerUpItem {
  id: number
  x: number
  y: number
  type: PowerUpType
  radius: number
  pulsePhase: number
  active: boolean
  respawnTimer: number
}

export interface MazeWall {
  x: number
  y: number
  width: number
  height: number
}

export interface Flag {
  team: number
  x: number
  y: number
  homeX: number
  homeY: number
  carried: boolean
  color: string
  glowColor: string
}

export type GamePhase = 'countdown' | 'playing' | 'ended'

export interface ArenaConfig {
  type: ArenaType
  label: string
  friction: number
  description: string
}

export interface GameConfig {
  mode: GameModeType
  arena: ArenaType
  playerCarType: CarType
  playerAppearance: Appearance
}

export interface GameState {
  phase: GamePhase
  cars: BumperCar[]
  particles: Particle[]
  fenceDeforms: FenceDeform[]
  scorePopups: ScorePopup[]
  powerUpItems: PowerUpItem[]
  mazeWalls: MazeWall[]
  flags: Flag[]
  timeRemaining: number
  screenShake: { x: number; y: number; intensity: number }
  fieldWidth: number
  fieldHeight: number
  arena: ArenaType
  arenaFriction: number
  mode: GameModeType
  nextPowerUpId: number
  powerUpSpawnTimer: number
}

export interface KeyState {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
}

export const CAR_TYPE_CONFIGS: Record<CarType, CarTypeConfig> = {
  standard: {
    type: 'standard',
    label: '标准车',
    maxSpeed: 5,
    acceleration: 0.18,
    radius: 22,
    mass: 1,
    friction: 0.97,
    turnRate: 0.06,
    collisionBonus: 0,
    description: '均衡型，速度与力量兼备',
  },
  heavy: {
    type: 'heavy',
    label: '重型车',
    maxSpeed: 3.5,
    acceleration: 0.12,
    radius: 28,
    mass: 2,
    friction: 0.97,
    turnRate: 0.04,
    collisionBonus: 5,
    description: '笨重但强悍，撞击力翻倍',
  },
  light: {
    type: 'light',
    label: '轻型车',
    maxSpeed: 7,
    acceleration: 0.25,
    radius: 18,
    mass: 0.6,
    friction: 0.97,
    turnRate: 0.08,
    collisionBonus: -3,
    description: '敏捷轻快，但撞击较弱',
  },
}

export const ARENA_CONFIGS: Record<ArenaType, ArenaConfig> = {
  rectangle: {
    type: 'rectangle',
    label: '矩形竞技场',
    friction: 0.97,
    description: '经典场地，四面围栏',
  },
  circle: {
    type: 'circle',
    label: '圆形竞技场',
    friction: 0.97,
    description: '圆形边界，无处可躲',
  },
  maze: {
    type: 'maze',
    label: '迷宫场地',
    friction: 0.97,
    description: '迷宫墙壁，策略为王',
  },
  ice: {
    type: 'ice',
    label: '冰面场地',
    friction: 0.995,
    description: '极低摩擦，漂移狂欢',
  },
}

export const POWER_UP_CONFIGS: Record<PowerUpType, { label: string; color: string; duration: number; icon: string }> = {
  speed: { label: '加速', color: '#00ff88', duration: 5, icon: '⚡' },
  invincible: { label: '无敌', color: '#ffe600', duration: 4, icon: '🛡' },
  magnet: { label: '磁力', color: '#ff00ff', duration: 4, icon: '🧲' },
  giant: { label: '巨大化', color: '#ff6600', duration: 5, icon: '⬆' },
}

export const GAME_MODE_CONFIGS: Record<GameModeType, { label: string; description: string }> = {
  ffa: { label: '个人混战', description: '各自为战，得分最高者获胜' },
  team: { label: '团队对战', description: '2v2对抗，团队总分决胜' },
  ctf: { label: '抢旗模式', description: '夺取对方旗帜送回本方得分' },
}

export const AI_STRATEGY_LABELS: Record<AIStrategy, { label: string; description: string }> = {
  aggressive: { label: '进攻型', description: '主动追击对手，猛烈撞击' },
  passive: { label: '躲避型', description: '保持距离，伺机而动' },
  guerrilla: { label: '游击型', description: '偷袭后撤退，灵活机动' },
}

export const APPEARANCE_PRESETS: Appearance[] = [
  { bodyColor: '#0088ff', glowColor: 'rgba(0,136,255,1)', decal: 'none', decalColor: '#ffffff', horn: false },
  { bodyColor: '#ff2d75', glowColor: 'rgba(255,45,117,1)', decal: 'stripe', decalColor: '#ffffff', horn: false },
  { bodyColor: '#00cc66', glowColor: 'rgba(0,204,102,1)', decal: 'flame', decalColor: '#ff6600', horn: false },
  { bodyColor: '#ffaa00', glowColor: 'rgba(255,170,0,1)', decal: 'star', decalColor: '#ffffff', horn: false },
  { bodyColor: '#aa44ff', glowColor: 'rgba(170,68,255,1)', decal: 'skull', decalColor: '#ffffff', horn: false },
  { bodyColor: '#ff4444', glowColor: 'rgba(255,68,68,1)', decal: 'flame', decalColor: '#ffaa00', horn: true },
  { bodyColor: '#44ddff', glowColor: 'rgba(68,221,255,1)', decal: 'stripe', decalColor: '#0088ff', horn: false },
  { bodyColor: '#ff88cc', glowColor: 'rgba(255,136,204,1)', decal: 'star', decalColor: '#ffe600', horn: true },
]
