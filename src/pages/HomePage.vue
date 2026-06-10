<template>
  <div class="w-full h-screen bg-[#0a0e27] flex flex-col items-center justify-center overflow-hidden relative">
    <h1 class="font-orbitron text-2xl md:text-3xl font-bold text-[#00fff5] mb-6 title-neon tracking-widest">
      疯狂碰碰车
    </h1>

    <div v-if="!showGame" class="w-full max-w-4xl px-4">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div class="bg-[#0d1230] border border-[#00fff5]/20 rounded-xl p-5">
          <h3 class="font-orbitron text-[#00fff5] text-sm mb-3 tracking-wider">车辆类型</h3>
          <div class="space-y-2">
            <button v-for="(ct, key) in CAR_TYPE_CONFIGS" :key="key"
              @click="config.playerCarType = key as CarType"
              class="w-full text-left px-4 py-3 rounded-lg border transition-all"
              :class="config.playerCarType === key
                ? 'bg-[#00fff5]/10 border-[#00fff5]/60 shadow-[0_0_12px_#00fff520]'
                : 'bg-white/5 border-white/10 hover:border-[#00fff5]/30'">
              <div class="flex items-center justify-between">
                <span class="font-orbitron text-sm" :class="config.playerCarType === key ? 'text-[#00fff5]' : 'text-white/70'">{{ ct.label }}</span>
                <span class="text-xs text-white/40">{{ ct.description }}</span>
              </div>
              <div class="flex gap-3 mt-1 text-xs text-white/50">
                <span>速度 {{ '●'.repeat(Math.round(ct.maxSpeed / 2)) }}{{ '○'.repeat(5 - Math.round(ct.maxSpeed / 2)) }}</span>
                <span>力量 {{ '●'.repeat(Math.round(ct.mass * 2)) }}{{ '○'.repeat(5 - Math.round(ct.mass * 2)) }}</span>
              </div>
            </button>
          </div>
        </div>

        <div class="space-y-4">
          <div class="bg-[#0d1230] border border-[#00fff5]/20 rounded-xl p-5">
            <h3 class="font-orbitron text-[#00fff5] text-sm mb-3 tracking-wider">场地</h3>
            <div class="grid grid-cols-2 gap-2">
              <button v-for="(ar, key) in ARENA_CONFIGS" :key="key"
                @click="config.arena = key as ArenaType"
                class="px-3 py-2 rounded-lg border text-left transition-all"
                :class="config.arena === key
                  ? 'bg-[#00fff5]/10 border-[#00fff5]/60'
                  : 'bg-white/5 border-white/10 hover:border-[#00fff5]/30'">
                <div class="font-orbitron text-xs" :class="config.arena === key ? 'text-[#00fff5]' : 'text-white/70'">{{ ar.label }}</div>
                <div class="text-xs text-white/40 mt-0.5">{{ ar.description }}</div>
              </button>
            </div>
          </div>

          <div class="bg-[#0d1230] border border-[#00fff5]/20 rounded-xl p-5">
            <h3 class="font-orbitron text-[#00fff5] text-sm mb-3 tracking-wider">模式</h3>
            <div class="space-y-2">
              <button v-for="(gm, key) in GAME_MODE_CONFIGS" :key="key"
                @click="config.mode = key as GameModeType"
                class="w-full px-3 py-2 rounded-lg border text-left transition-all"
                :class="config.mode === key
                  ? 'bg-[#00fff5]/10 border-[#00fff5]/60'
                  : 'bg-white/5 border-white/10 hover:border-[#00fff5]/30'">
                <div class="font-orbitron text-xs" :class="config.mode === key ? 'text-[#00fff5]' : 'text-white/70'">{{ gm.label }}</div>
                <div class="text-xs text-white/40 mt-0.5">{{ gm.description }}</div>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-[#0d1230] border border-[#00fff5]/20 rounded-xl p-5 mb-6">
        <h3 class="font-orbitron text-[#00fff5] text-sm mb-3 tracking-wider">外观自定义</h3>
        <div class="flex gap-2 flex-wrap">
          <button v-for="(ap, idx) in APPEARANCE_PRESETS" :key="idx"
            @click="selectAppearance(idx)"
            class="w-10 h-10 rounded-full border-2 transition-all hover:scale-110"
            :class="selectedAppearanceIdx === idx ? 'border-[#ffe600] scale-110 shadow-[0_0_12px_currentColor]' : 'border-white/20'"
            :style="{ backgroundColor: ap.bodyColor, boxShadow: selectedAppearanceIdx === idx ? `0 0 12px ${ap.bodyColor}` : 'none' }">
          </button>
        </div>
        <div class="mt-3 flex items-center gap-3">
          <span class="text-xs text-white/40 font-rajdhani">贴花:</span>
          <button v-for="d in decals" :key="d"
            @click="config.playerAppearance.decal = d"
            class="px-2 py-1 rounded text-xs border transition-all"
            :class="config.playerAppearance.decal === d ? 'border-[#00fff5]/60 text-[#00fff5] bg-[#00fff5]/10' : 'border-white/10 text-white/50'">
            {{ decalLabels[d] }}
          </button>
        </div>
      </div>

      <button @click="startGame"
        class="w-full font-orbitron text-lg px-8 py-4 rounded-xl border-2 border-[#00fff5] text-[#00fff5] bg-[#00fff5]/10 hover:bg-[#00fff5]/20 hover:shadow-[0_0_30px_#00fff540] transition-all duration-300 start-btn">
        开始游戏
      </button>
    </div>

    <div v-if="showGame" class="relative rounded-xl overflow-hidden border border-[#00fff5]/20 shadow-[0_0_30px_#00fff515]">
      <GameCanvas :phase="phase" :config="config" @state-change="onStateChange" />
      <GameHUD :time-remaining="timeRemaining" :cars="cars" :mode="config.mode" />
      <CountdownOverlay :show="phase === 'countdown' && showCountdown" @done="onCountdownDone" />
      <ResultModal :show="phase === 'ended'" :cars="cars" :mode="config.mode" @restart="onRestart" @back="onBack" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { GamePhase, GameConfig, CarType, ArenaType, GameModeType, Appearance } from '@/game/types'
import { CAR_TYPE_CONFIGS, ARENA_CONFIGS, GAME_MODE_CONFIGS, APPEARANCE_PRESETS } from '@/game/types'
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
  team: number
  carType: string
  powerUps: { type: string; remaining: number }[]
}

const showGame = ref(false)
const phase = ref<GamePhase>('countdown')
const timeRemaining = ref(120)
const cars = ref<CarInfo[]>([])
const showCountdown = ref(true)
const selectedAppearanceIdx = ref(0)

const config = ref<GameConfig>({
  mode: 'ffa',
  arena: 'rectangle',
  playerCarType: 'standard',
  playerAppearance: { ...APPEARANCE_PRESETS[0] },
})

const decals: Appearance['decal'][] = ['none', 'stripe', 'flame', 'star', 'skull']
const decalLabels: Record<Appearance['decal'], string> = {
  none: '无',
  stripe: '条纹',
  flame: '火焰',
  star: '星星',
  skull: '骷髅',
}

function selectAppearance(idx: number) {
  selectedAppearanceIdx.value = idx
  const preset = APPEARANCE_PRESETS[idx]
  config.value.playerAppearance = {
    ...preset,
    decal: config.value.playerAppearance.decal,
    decalColor: preset.decalColor,
  }
}

function startGame() {
  showGame.value = true
  phase.value = 'countdown'
  showCountdown.value = true
}

function onStateChange(state: { timeRemaining: number; cars: CarInfo[]; phase: GamePhase; mode: string }) {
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

function onBack() {
  showGame.value = false
  phase.value = 'countdown'
}
</script>

<style scoped>
.title-neon {
  text-shadow: 0 0 10px #00fff5, 0 0 30px #00fff540, 0 0 60px #00fff520;
}

.start-btn {
  animation: btnPulse 2s ease-in-out infinite;
}

@keyframes btnPulse {
  0%, 100% { box-shadow: 0 0 10px #00fff520; }
  50% { box-shadow: 0 0 25px #00fff540; }
}
</style>
