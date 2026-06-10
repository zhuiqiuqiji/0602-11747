import { ref, type Ref, onUnmounted } from 'vue'
import type { GameState, KeyState, GameConfig } from '@/game/types'
import { createGameState, updateGame, renderGame } from '@/game/engine'

export function useGameLoop(canvasRef: Ref<HTMLCanvasElement | null>, keysRef: Ref<KeyState>) {
  const gameState = ref<GameState | null>(null)
  const isRunning = ref(false)
  let animFrameId = 0
  let lastTime = 0
  let gameTime = 0

  function initGame(width: number, height: number, config: GameConfig) {
    gameState.value = createGameState(width, height, config)
    gameTime = 0
  }

  function startGame() {
    if (gameState.value) {
      gameState.value.phase = 'playing'
    }
  }

  function resetGame(config: GameConfig) {
    if (gameState.value) {
      const { fieldWidth, fieldHeight } = gameState.value
      gameState.value = createGameState(fieldWidth, fieldHeight, config)
      gameTime = 0
    }
  }

  function gameLoop(timestamp: number) {
    if (!isRunning.value || !gameState.value) return

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05)
    lastTime = timestamp
    gameTime += dt

    const phase = gameState.value.phase
    updateGame(gameState.value, keysRef.value, dt)

    const canvas = canvasRef.value
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        renderGame(ctx, gameState.value, gameTime)
      }
    }

    if (gameState.value.phase === 'ended' && phase !== 'ended') {
      return
    }

    if (gameState.value.phase === 'ended') {
      return
    }

    animFrameId = requestAnimationFrame(gameLoop)
  }

  function startLoop() {
    isRunning.value = true
    lastTime = performance.now()
    animFrameId = requestAnimationFrame(gameLoop)
  }

  function stopLoop() {
    isRunning.value = false
    if (animFrameId) {
      cancelAnimationFrame(animFrameId)
      animFrameId = 0
    }
  }

  onUnmounted(() => {
    stopLoop()
  })

  return {
    gameState,
    isRunning,
    initGame,
    startGame,
    resetGame,
    startLoop,
    stopLoop,
  }
}
