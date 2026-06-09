<template>
  <Transition name="countdown">
    <div v-if="show" class="absolute inset-0 flex items-center justify-center bg-black/60 z-20">
      <div class="text-center">
        <div
          class="font-orbitono text-9xl font-bold countdown-glow"
          :class="count === 0 ? 'text-[#ffe600] go-text' : 'text-[#00fff5]'"
        >
          {{ count === 0 ? 'GO!' : count }}
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'

const props = defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'done'): void
}>()

const count = ref(3)
let timer: ReturnType<typeof setInterval> | null = null

watch(() => props.show, (val) => {
  if (val) {
    count.value = 3
    timer = setInterval(() => {
      count.value--
      if (count.value < 0) {
        if (timer) clearInterval(timer)
        timer = null
        emit('done')
      }
    }, 1000)
  } else {
    if (timer) clearInterval(timer)
    timer = null
  }
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.countdown-glow {
  text-shadow: 0 0 20px currentColor, 0 0 40px currentColor, 0 0 80px currentColor;
}

.go-text {
  animation: goZoom 0.5s ease-out;
}

@keyframes goZoom {
  from { transform: scale(2); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.countdown-enter-active {
  transition: opacity 0.3s;
}
.countdown-leave-active {
  transition: opacity 0.5s;
}
.countdown-enter-from,
.countdown-leave-to {
  opacity: 0;
}
</style>
