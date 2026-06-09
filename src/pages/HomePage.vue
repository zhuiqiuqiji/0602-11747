<template>
  <div class="w-full h-screen bg-[#0a0e27] flex flex-col items-center justify-center overflow-hidden relative">
    <h1 class="font-orbitron text-2xl md:text-3xl font-bold text-[#00fff5] mb-4 title-neon tracking-widest">
      疯狂碰碰车
    </h1>

    <div class="relative rounded-xl overflow-hidden border border-[#00fff5]/20 shadow-[0_0_30px_#00fff515]">
      <GameCanvas ref="canvasRef" :phase="phase" @state-change="onStateChange" />
      <GameHUD :time-remaining="timeRemaining" :cars="cars" />
      <CountdownOverlay :show="phase === 'countdown' && showCountdown" @done="onCountdownDone" />
      <ResultModal :show="phase === 'ended'" :cars="cars" @restart="onRestart" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { GamePhase } from '@/game/types'
import GameCanvas from '@/components/GameCanvas.vue'
import GameHUD from '@/components/GameHUD.vue'
import CountdownOverlay from '@/components/CountdownOverlay.vue'
import ResultModal from '@/components/ResultModal.vue'

interface CarInfo {
  id: number
  name: string
  score: number
  color: string
  glowColor: string
  isPlayer: boolean
}

const phase = ref<GamePhase>('countdown')
const timeRemaining = ref(120)
const cars = ref<CarInfo[]>([])
const showCountdown = ref(true)

function onStateChange(state: { timeRemaining: number; cars: CarInfo[]; phase: GamePhase }) {
  timeRemaining.value = state.timeRemaining
  cars.value = state.cars
  if (state.phase === 'ended' && phase.value !== 'ended') {
    phase.value = 'ended'
  }
}

function onCountdownDone() {
  showCountdown.value = false
  phase.value = 'playing'
}

function onRestart() {
  phase.value = 'countdown'
  showCountdown.value = true
}

onMounted(() => {
  cars.value = [
    { id: 0, name: '玩家', score: 0, color: '#0088ff', glowColor: 'rgba(0,136,255,1)', isPlayer: true },
    { id: 1, name: '红AI', score: 0, color: '#ff2d75', glowColor: 'rgba(255,45,117,1)', isPlayer: false },
    { id: 2, name: '绿AI', score: 0, color: '#00cc66', glowColor: 'rgba(0,204,102,1)', isPlayer: false },
    { id: 3, name: '黄AI', score: 0, color: '#ffaa00', glowColor: 'rgba(255,170,0,1)', isPlayer: false },
  ]
})
</script>

<style scoped>
.title-neon {
  text-shadow: 0 0 10px #00fff5, 0 0 30px #00fff540, 0 0 60px #00fff520;
}
</style>
