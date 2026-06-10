<template>
  <Transition name="modal">
    <div v-if="show" class="absolute inset-0 flex items-center justify-center bg-black/70 z-30">
      <div class="bg-[#0a0e27] border-2 border-[#00fff5]/50 rounded-2xl p-8 min-w-[400px] text-center result-modal-glow">
        <h2 class="font-orbitron text-4xl font-bold text-[#ffe600] mb-2 title-glow">游戏结束</h2>
        <div v-if="isTeamMode" class="font-orbitron text-lg mb-4" :style="{ color: winningTeamColor }">
          {{ winningTeamLabel }} 获胜!
        </div>
        <div v-else class="font-orbitron text-lg text-[#00fff5] mb-4">
          {{ winnerName }} 获胜!
        </div>

        <div class="space-y-3 mb-8">
          <div
            v-for="(car, index) in ranking"
            :key="car.id"
            class="flex items-center gap-3 px-4 py-3 rounded-lg border transition-all"
            :class="index === 0
              ? 'bg-[#ffe600]/10 border-[#ffe600]/40 rank-first'
              : car.isPlayer
                ? 'bg-[#00fff5]/5 border-[#00fff5]/20'
                : 'bg-white/5 border-white/10'"
          >
            <div class="w-8 h-8 flex items-center justify-center font-orbitron font-bold text-lg"
              :class="index === 0 ? 'text-[#ffe600]' : 'text-white/50'">
              {{ index + 1 }}
            </div>
            <div class="w-4 h-4 rounded-full" :style="{ backgroundColor: car.color, boxShadow: `0 0 8px ${car.color}` }"></div>
            <div class="flex-1 text-left font-rajdhani text-lg"
              :class="car.isPlayer ? 'text-[#00fff5] font-bold' : 'text-white/70'">
              {{ car.name }}
              <span v-if="isTeamMode && car.team !== 0" class="text-xs ml-1"
                :style="{ color: car.team === 1 ? '#0088ff' : '#ff2d75' }">
                {{ car.team === 1 ? '蓝队' : '红队' }}
              </span>
            </div>
            <div class="font-orbitron text-xl font-bold"
              :class="index === 0 ? 'text-[#ffe600]' : 'text-white/70'">
              {{ car.score }}
            </div>
          </div>
        </div>

        <div class="flex gap-4 justify-center">
          <button
            @click="$emit('restart')"
            class="font-orbitron text-base px-6 py-3 rounded-lg border-2 border-[#00fff5] text-[#00fff5] bg-[#00fff5]/10 hover:bg-[#00fff5]/20 hover:shadow-[0_0_20px_#00fff540] transition-all duration-300 restart-btn"
          >
            再来一局
          </button>
          <button
            @click="$emit('back')"
            class="font-orbitron text-base px-6 py-3 rounded-lg border-2 border-white/30 text-white/70 bg-white/5 hover:bg-white/10 hover:border-white/50 transition-all duration-300"
          >
            返回大厅
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { GameModeType } from '@/game/types'

interface CarInfo {
  id: number
  name: string
  score: number
  color: string
  glowColor: string
  isPlayer: boolean
  team: number
}

const props = defineProps<{
  show: boolean
  cars: CarInfo[]
  mode: GameModeType
}>()

defineEmits<{
  (e: 'restart'): void
  (e: 'back'): void
}>()

const isTeamMode = computed(() => props.mode === 'team' || props.mode === 'ctf')

const ranking = computed(() => {
  return [...props.cars].sort((a, b) => b.score - a.score)
})

const winnerName = computed(() => ranking.value[0]?.name ?? '')

const winningTeamColor = computed(() => {
  if (!isTeamMode.value) return '#ffe600'
  const teamScores = [0, 0]
  for (const car of props.cars) {
    if (car.team === 1) teamScores[0] += car.score
    if (car.team === 2) teamScores[1] += car.score
  }
  return teamScores[0] >= teamScores[1] ? '#0088ff' : '#ff2d75'
})

const winningTeamLabel = computed(() => {
  return winningTeamColor.value === '#0088ff' ? '蓝队' : '红队'
})
</script>

<style scoped>
.result-modal-glow {
  box-shadow: 0 0 30px #00fff520, 0 0 60px #00fff510;
}

.title-glow {
  text-shadow: 0 0 20px #ffe600, 0 0 40px #ffe60060;
}

.rank-first {
  animation: shimmer 2s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% { box-shadow: 0 0 10px #ffe60030; }
  50% { box-shadow: 0 0 20px #ffe60060; }
}

.restart-btn {
  animation: btnPulse 2s ease-in-out infinite;
}

@keyframes btnPulse {
  0%, 100% { box-shadow: 0 0 10px #00fff520; }
  50% { box-shadow: 0 0 25px #00fff540; }
}

.modal-enter-active { transition: opacity 0.3s; }
.modal-leave-active { transition: opacity 0.3s; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
