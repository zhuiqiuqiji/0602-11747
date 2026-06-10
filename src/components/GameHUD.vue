<template>
  <div class="absolute inset-0 pointer-events-none font-orbitron select-none">
    <div class="absolute top-4 left-4 flex flex-col gap-2">
      <div class="bg-black/60 backdrop-blur-sm border border-[#00fff5]/30 rounded-lg px-4 py-2">
        <div class="text-[#00fff5]/70 text-xs tracking-wider mb-1">得分</div>
        <div class="text-[#00fff5] text-3xl font-bold score-glow">{{ playerScore }}</div>
      </div>
      <div v-if="playerPowerUps.length > 0" class="bg-black/60 backdrop-blur-sm border border-[#00fff5]/20 rounded-lg px-3 py-1.5 flex gap-2">
        <div v-for="pu in playerPowerUps" :key="pu.type"
          class="text-sm"
          :style="{ color: getPowerUpColor(pu.type), textShadow: `0 0 6px ${getPowerUpColor(pu.type)}` }">
          {{ getPowerUpIcon(pu.type) }} {{ Math.ceil(pu.remaining) }}s
        </div>
      </div>
    </div>

    <div class="absolute top-4 left-1/2 -translate-x-1/2">
      <div class="bg-black/60 backdrop-blur-sm border border-[#00fff5]/30 rounded-lg px-6 py-2 text-center">
        <div class="text-[#00fff5]/70 text-xs tracking-wider mb-1">时间</div>
        <div
          class="text-3xl font-bold"
          :class="isUrgent ? 'text-[#ff2d75] timer-pulse' : 'text-[#00fff5]'"
        >
          {{ formatTime(timeRemaining) }}
        </div>
      </div>
    </div>

    <div class="absolute top-4 right-4">
      <div class="bg-black/60 backdrop-blur-sm border border-[#00fff5]/30 rounded-lg px-4 py-2 min-w-[160px]">
        <div class="text-[#00fff5]/70 text-xs tracking-wider mb-2">{{ modeLabel }}</div>
        <div v-if="isTeamMode" class="mb-2 pb-2 border-b border-white/10">
          <div v-for="team in teamScores" :key="team.id" class="flex items-center gap-2 mb-1 last:mb-0">
            <span class="w-3 h-3 rounded-full" :style="{ backgroundColor: team.color }"></span>
            <span class="text-sm text-white/70 flex-1">{{ team.label }}</span>
            <span class="text-sm font-bold" :style="{ color: team.color }">{{ team.score }}</span>
          </div>
        </div>
        <div v-for="(car, index) in ranking" :key="car.id" class="flex items-center gap-2 mb-1 last:mb-0">
          <span class="text-xs w-4" :class="index === 0 ? 'text-[#ffe600]' : 'text-white/50'">{{ index + 1 }}</span>
          <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: car.color }"></span>
          <span class="text-sm flex-1" :class="car.isPlayer ? 'text-[#00fff5]' : 'text-white/70'">{{ car.name }}</span>
          <span v-if="isTeamMode && car.team !== 0" class="text-xs px-1 rounded"
            :style="{ color: car.team === 1 ? '#0088ff' : '#ff2d75', border: `1px solid ${car.team === 1 ? '#0088ff40' : '#ff2d7540'}` }">
            {{ car.team === 1 ? '蓝' : '红' }}
          </span>
          <span class="text-sm font-bold" :class="car.isPlayer ? 'text-[#00fff5]' : 'text-white/70'">{{ car.score }}</span>
        </div>
      </div>
    </div>

    <div class="absolute bottom-4 left-1/2 -translate-x-1/2">
      <div class="bg-black/40 backdrop-blur-sm border border-white/10 rounded-lg px-4 py-1.5 text-white/40 text-xs tracking-wider font-rajdhani">
        方向键 / WASD 控制
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { POWER_UP_CONFIGS, GAME_MODE_CONFIGS } from '@/game/types'
import type { GameModeType } from '@/game/types'

interface CarInfo {
  id: number
  name: string
  score: number
  color: string
  glowColor: string
  isPlayer: boolean
  team: number
  carType: string
  powerUps: { type: string; remaining: number }[]
}

const props = defineProps<{
  timeRemaining: number
  cars: CarInfo[]
  mode: GameModeType
}>()

const playerScore = computed(() => {
  const player = props.cars.find(c => c.isPlayer)
  return player?.score ?? 0
})

const playerPowerUps = computed(() => {
  const player = props.cars.find(c => c.isPlayer)
  return player?.powerUps ?? []
})

const isUrgent = computed(() => props.timeRemaining <= 30)

const isTeamMode = computed(() => props.mode === 'team' || props.mode === 'ctf')

const modeLabel = computed(() => GAME_MODE_CONFIGS[props.mode]?.label ?? '个人混战')

const ranking = computed(() => {
  return [...props.cars].sort((a, b) => b.score - a.score)
})

const teamScores = computed(() => {
  if (!isTeamMode.value) return []
  const teams = [
    { id: 1, label: '蓝队', color: '#0088ff', score: 0 },
    { id: 2, label: '红队', color: '#ff2d75', score: 0 },
  ]
  for (const car of props.cars) {
    const team = teams.find(t => t.id === car.team)
    if (team) team.score += car.score
  }
  return teams
})

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function getPowerUpColor(type: string): string {
  return (POWER_UP_CONFIGS as Record<string, { color: string }>)[type]?.color ?? '#ffffff'
}

function getPowerUpIcon(type: string): string {
  return (POWER_UP_CONFIGS as Record<string, { icon: string }>)[type]?.icon ?? '?'
}
</script>

<style scoped>
.score-glow {
  text-shadow: 0 0 10px #00fff5, 0 0 20px #00fff540;
}

.timer-pulse {
  animation: pulse 0.5s ease-in-out infinite alternate;
  text-shadow: 0 0 10px #ff2d75, 0 0 20px #ff2d7580;
}

@keyframes pulse {
  from { opacity: 1; }
  to { opacity: 0.5; }
}
</style>
