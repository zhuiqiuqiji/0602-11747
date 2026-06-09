<template>
  <canvas ref="canvasEl" :width="width" :height="height" class="block" />
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import type { GamePhase } from '@/game/types'
import { useGameLoop } from '@/composables/useGameLoop'
import { useKeyboard } from '@/composables/useKeyboard'

const props = defineProps<{
  phase: GamePhase
}>()

const emit = defineEmits<{
  (e: 'state-change', state: { timeRemaining: number; cars: { id: number; name: string; score: number; color: string; glowColor: string; isPlayer: boolean }[]; phase: GamePhase }): void
}>()

const canvasEl = ref<HTMLCanvasElement | null>(null)
const width = ref(900)
const height = ref(600)

const { keys } = useKeyboard()
const { gameState, initGame, startGame, resetGame, startLoop, stopLoop } = useGameLoop(canvasEl, keys)

function resizeCanvas() {
  const maxW = Math.min(window.innerWidth - 40, 1200)
  const maxH = Math.min(window.innerHeight - 120, 800)
  const aspect = 3 / 2
  if (maxW / maxH > aspect) {
    height.value = maxH
    width.value = Math.floor(maxH * aspect)
  } else {
    width.value = maxW
    height.value = Math.floor(maxW / aspect)
  }
}

onMounted(() => {
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  initGame(width.value, height.value)
  startLoop()

  if (gameState.value) {
    emit('state-change', {
      timeRemaining: gameState.value.timeRemaining,
      cars: gameState.value.cars.map(c => ({ id: c.id, name: c.name, score: c.score, color: c.color, glowColor: c.glowColor, isPlayer: c.isPlayer })),
      phase: gameState.value.phase,
    })
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCanvas)
  stopLoop()
})

let emitTimer = 0
let lastEmittedPhase: GamePhase | null = null

watch(gameState, (state) => {
  if (!state) return

  const phaseChanged = state.phase !== lastEmittedPhase
  if (phaseChanged || emitTimer % 3 === 0) {
    lastEmittedPhase = state.phase
    emit('state-change', {
      timeRemaining: state.timeRemaining,
      cars: state.cars.map(c => ({ id: c.id, name: c.name, score: c.score, color: c.color, glowColor: c.glowColor, isPlayer: c.isPlayer })),
      phase: state.phase,
    })
  }
  emitTimer++
}, { deep: true })

watch(() => props.phase, (newPhase) => {
  if (!gameState.value) return
  if (newPhase === 'playing' && gameState.value.phase === 'countdown') {
    startGame()
  } else if (newPhase === 'countdown') {
    resetGame()
  }
})
</script>
