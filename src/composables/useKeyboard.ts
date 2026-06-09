import { ref, onMounted, onUnmounted } from 'vue'
import type { KeyState } from '@/game/types'

export function useKeyboard() {
  const keys = ref<KeyState>({
    up: false,
    down: false,
    left: false,
    right: false,
  })

  const keyMap: Record<string, keyof KeyState> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    w: 'up',
    s: 'down',
    a: 'left',
    d: 'right',
    W: 'up',
    S: 'down',
    A: 'left',
    D: 'right',
  }

  function handleKeyDown(e: KeyboardEvent) {
    const key = keyMap[e.key]
    if (key) {
      e.preventDefault()
      keys.value[key] = true
    }
  }

  function handleKeyUp(e: KeyboardEvent) {
    const key = keyMap[e.key]
    if (key) {
      e.preventDefault()
      keys.value[key] = false
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('keyup', handleKeyUp)
  })

  return { keys }
}
