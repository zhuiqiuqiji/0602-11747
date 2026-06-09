<template>
  <Transition name="modal">
    <div v-if="show" class="absolute inset-0 flex items-center justify-center bg-black/70 z-30">
      <div class="bg-[#0a0e27] border-2 border-[#00fff5]/50 rounded-2xl p-8 min-w-[400px] text-center result-modal-glow">
        <h2 class="font-orbitron text-4xl font-bold text-[#ffe600] mb-6 title-glow">游戏结束</h2>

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
            </div>
            <div class="font-orbitron text-xl font-bold"
              :class="index === 0 ? 'text-[#ffe600]' : 'text-white/70'">
              {{ car.score }}
            </div>
          </div>
        </div>

        <button
          @click="$emit('restart')"
          class="font-orbitron text-lg px-8 py-3 rounded-lg border-2 border-[#00fff5] text-[#00fff5] bg-[#00fff5]/10 hover:bg-[#00fff5]/20 hover:shadow-[0_0_20px_#00fff540] transition-all duration-300 restart-btn"
        >
          再来一局
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface CarInfo {
  id: number
  name: string
  score: number
  color: string
  glowColor: string
  isPlayer: boolean
}

const props = defineProps<{
  show: boolean
  cars: CarInfo[]
}>()

defineEmits<{
  (e: 'restart'): void
}>()

const ranking = computed(() => {
  return [...props.cars].sort((a, b) => b.score - a.score)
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
