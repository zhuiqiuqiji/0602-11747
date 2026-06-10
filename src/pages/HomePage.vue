<template>
  <div class="w-full h-screen bg-[#0a0e27] flex flex-col items-center justify-center overflow-hidden relative">
    <h1 class="font-orbitron text-2xl md:text-3xl font-bold text-[#00fff5] mb-4 title-neon tracking-widest">
      疯狂碰碰车
    </h1>

    <div v-if="!showGame" class="w-full max-w-4xl px-4">
      <div class="flex gap-2 mb-5 justify-center">
        <button @click="lobbyTab = 'local'"
          class="font-orbitron px-5 py-2 rounded-lg border transition-all text-sm"
          :class="lobbyTab === 'local'
            ? 'bg-[#00fff5]/15 border-[#00fff5]/60 text-[#00fff5] shadow-[0_0_10px_#00fff530]'
            : 'bg-white/5 border-white/10 text-white/60 hover:border-white/30'">
          ⚡ 单机对战
        </button>
        <button @click="lobbyTab = 'online'"
          class="font-orbitron px-5 py-2 rounded-lg border transition-all text-sm"
          :class="lobbyTab === 'online'
            ? 'bg-[#00fff5]/15 border-[#00fff5]/60 text-[#00fff5] shadow-[0_0_10px_#00fff530]'
            : 'bg-white/5 border-white/10 text-white/60 hover:border-white/30'">
          🌐 局域网 / 在线
          <span v-if="net.connected.value" class="ml-1 w-2 h-2 inline-block rounded-full bg-[#4ade80] animate-pulse"></span>
        </button>
      </div>

      <!-- 单机对战 -->
      <div v-show="lobbyTab === 'local'">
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
          <div class="mt-3 flex items-center gap-3 flex-wrap">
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

      <!-- 在线/局域网 -->
      <div v-show="lobbyTab === 'online'" class="space-y-4">
        <div v-if="!net.connected.value" class="bg-[#0d1230] border border-[#00fff5]/20 rounded-xl p-6">
          <h3 class="font-orbitron text-[#00fff5] text-sm mb-4 tracking-wider">服务器连接</h3>
          <div class="flex gap-2 mb-3">
            <input v-model="serverUrl"
              placeholder="ws://服务器地址:8787/game (例: ws://192.168.1.100:8787/game)"
              class="flex-1 bg-black/40 border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white/90 placeholder:text-white/30 focus:outline-none focus:border-[#00fff5]/50 font-rajdhani" />
            <button @click="connectServer"
              class="font-orbitron px-5 py-2 rounded-lg border-2 border-[#00fff5] text-[#00fff5] bg-[#00fff5]/10 hover:bg-[#00fff5]/20 transition-all text-sm">
              连接
            </button>
          </div>
          <div class="text-xs text-white/50 font-rajdhani leading-relaxed">
            <p>💡 运行 <code class="bg-white/10 px-1.5 py-0.5 rounded">node server/server.js</code> 启动自建服务器</p>
            <p>💡 默认地址: <code class="bg-white/10 px-1.5 py-0.5 rounded">ws://localhost:8787/game</code></p>
            <p>💡 局域网好友将地址中的 <code class="bg-white/10 px-1.5 py-0.5 rounded">localhost</code> 改为你电脑的局域网 IP</p>
          </div>
          <div v-if="net.error.value" class="mt-3 text-xs text-red-400">{{ net.error.value }}</div>
        </div>

        <div v-else-if="!net.inRoom.value" class="bg-[#0d1230] border border-[#00fff5]/20 rounded-xl p-6">
          <div class="flex items-center gap-2 mb-5">
            <input v-model="playerName" placeholder="你的昵称"
              class="flex-1 bg-black/40 border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white/90 placeholder:text-white/30 focus:outline-none focus:border-[#00fff5]/50 font-rajdhani" />
            <span class="text-xs text-[#4ade80] font-rajdhani">✓ 已连接</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="border border-white/10 rounded-xl p-4 bg-white/[0.02]">
              <h4 class="font-orbitron text-sm text-[#00fff5] mb-3">🏠 创建房间</h4>
              <div class="space-y-2 mb-3">
                <input v-model="newRoomId" placeholder="房间号 (留空自动生成)"
                  class="w-full bg-black/40 border border-white/15 rounded-lg px-3 py-2 text-sm text-white/80 placeholder:text-white/30 focus:outline-none focus:border-[#00fff5]/50 font-rajdhani" />
                <label class="block text-xs text-white/50">选择规则(仅房主)</label>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="text-xs text-white/40 block mb-1">场地</label>
                    <select v-model="config.arena" class="w-full bg-black/40 border border-white/15 rounded px-2 py-1.5 text-xs text-white/80 focus:outline-none">
                      <option v-for="(a, k) in ARENA_CONFIGS" :key="k" :value="k">{{ a.label }}</option>
                    </select>
                  </div>
                  <div>
                    <label class="text-xs text-white/40 block mb-1">模式</label>
                    <select v-model="config.mode" class="w-full bg-black/40 border border-white/15 rounded px-2 py-1.5 text-xs text-white/80 focus:outline-none">
                      <option v-for="(m, k) in GAME_MODE_CONFIGS" :key="k" :value="k">{{ m.label }}</option>
                    </select>
                  </div>
                </div>
              </div>
              <button @click="createRoom"
                class="w-full font-orbitron text-sm px-4 py-2.5 rounded-lg border-2 border-[#00fff5] text-[#00fff5] bg-[#00fff5]/10 hover:bg-[#00fff5]/20 transition-all">
                创建房间
              </button>
            </div>

            <div class="border border-white/10 rounded-xl p-4 bg-white/[0.02]">
              <h4 class="font-orbitron text-sm text-[#ffe600] mb-3">🚪 加入房间</h4>
              <div class="space-y-3 mb-3">
                <input v-model="joinRoomId" placeholder="输入房间号"
                  class="w-full bg-black/40 border border-white/15 rounded-lg px-3 py-2 text-sm text-white/80 placeholder:text-white/30 focus:outline-none focus:border-[#ffe600]/50 font-rajdhani" />
              </div>
              <button @click="joinRoom"
                class="w-full font-orbitron text-sm px-4 py-2.5 rounded-lg border-2 border-[#ffe600] text-[#ffe600] bg-[#ffe600]/10 hover:bg-[#ffe600]/20 transition-all">
                加入房间
              </button>
            </div>
          </div>
        </div>

        <div v-else class="bg-[#0d1230] border border-[#00fff5]/20 rounded-xl p-6">
          <div class="flex items-center justify-between mb-4">
            <div>
              <div class="font-orbitron text-[#00fff5] tracking-wider">房间号 <span class="text-white">{{ net.roomId.value }}</span></div>
              <div class="text-xs text-white/50 mt-1 font-rajdhani">{{ net.isHost.value ? '你是房主 - 可点击开始游戏' : '等待房主开始' }}</div>
            </div>
            <button @click="leaveRoom" class="text-xs text-white/50 hover:text-white/80 font-rajdhani transition-all">
              离开房间
            </button>
          </div>

          <div class="space-y-2 mb-5">
            <div v-for="p in net.players.value" :key="p.id"
              class="flex items-center gap-3 px-4 py-3 rounded-lg border transition-all"
              :class="net.playerId.value === p.id
                ? 'bg-[#00fff5]/10 border-[#00fff5]/40'
                : 'bg-white/[0.03] border-white/10'">
              <div class="w-2 h-2 rounded-full" :class="p.ready ? 'bg-[#4ade80]' : 'bg-white/30'"></div>
              <span class="flex-1 font-rajdhani text-white/90">
                {{ p.name }}
                <span v-if="net.hostId.value === p.id" class="ml-2 text-[10px] text-[#ffe600] bg-[#ffe600]/10 px-1.5 py-0.5 rounded">房主</span>
                <span v-if="net.playerId.value === p.id" class="ml-2 text-[10px] text-[#00fff5] bg-[#00fff5]/10 px-1.5 py-0.5 rounded">你</span>
              </span>
              <span v-if="p.carType" class="text-xs text-white/50 font-rajdhani">{{ carTypeLabel(p.carType) }}</span>
              <span class="text-xs font-rajdhani" :class="p.ready ? 'text-[#4ade80]' : 'text-white/40'">
                {{ p.ready ? '已准备' : '准备中' }}
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-3">
            <button @click="toggleReady"
              class="flex-1 font-orbitron text-sm px-4 py-3 rounded-lg border-2 transition-all"
              :class="isReady
                ? 'bg-[#ffe600]/10 border-[#ffe600]/60 text-[#ffe600]'
                : 'bg-white/5 border-white/20 text-white/70 hover:border-white/40'">
              {{ isReady ? '取消准备' : '点击准备' }}
            </button>
            <button v-if="net.isHost.value" @click="startOnlineGame"
              :disabled="!allReady"
              class="flex-1 font-orbitron text-sm px-4 py-3 rounded-lg border-2 transition-all"
              :class="allReady
                ? 'bg-[#00fff5]/10 border-[#00fff5]/60 text-[#00fff5] hover:bg-[#00fff5]/20'
                : 'bg-white/5 border-white/10 text-white/30 cursor-not-allowed'">
              开始游戏
            </button>
          </div>
          <div v-if="net.receivedConfig.value" class="mt-3 text-xs text-white/50 font-rajdhani">
            当前规则：{{ arenaLabel(net.receivedConfig.value.arena) }} · {{ modeLabel(net.receivedConfig.value.mode) }}
          </div>
        </div>
      </div>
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
import { ref, watch } from 'vue'
import type { GamePhase, GameConfig, CarType, ArenaType, GameModeType, Appearance } from '@/game/types'
import { CAR_TYPE_CONFIGS, ARENA_CONFIGS, GAME_MODE_CONFIGS, APPEARANCE_PRESETS } from '@/game/types'
import GameCanvas from '@/components/GameCanvas.vue'
import GameHUD from '@/components/GameHUD.vue'
import CountdownOverlay from '@/components/CountdownOverlay.vue'
import ResultModal from '@/components/ResultModal.vue'
import { useNetwork } from '@/composables/useNetwork'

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

const net = useNetwork()

const lobbyTab = ref<'local' | 'online'>('local')
const showGame = ref(false)
const phase = ref<GamePhase>('countdown')
const timeRemaining = ref(120)
const cars = ref<CarInfo[]>([])
const showCountdown = ref(true)
const selectedAppearanceIdx = ref(0)
const isReady = ref(false)

const serverUrl = ref('ws://localhost:8787/game')
const playerName = ref('玩家-' + Math.floor(Math.random() * 9000 + 1000))
const newRoomId = ref('')
const joinRoomId = ref('')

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

const allReady = ref(false)
watch(() => net.players.value, (ps) => {
  allReady.value = ps.length > 0 && ps.every(p => p.ready)
}, { deep: true })

function carTypeLabel(t: string) {
  return (CAR_TYPE_CONFIGS as any)[t]?.label || t
}
function arenaLabel(t: string) {
  return (ARENA_CONFIGS as any)[t]?.label || t
}
function modeLabel(t: string) {
  return (GAME_MODE_CONFIGS as any)[t]?.label || t
}

async function connectServer() {
  net.error.value = ''
  const ok = await net.connect(serverUrl.value)
  if (!ok) {
    setTimeout(() => {
      if (!net.connected.value) net.error.value = net.error.value || '连接超时，请检查服务器是否运行'
    }, 3000)
  }
}

function createRoom() {
  net.createRoom(newRoomId.value.trim(), playerName.value.trim() || '匿名玩家', config.value)
}

function joinRoom() {
  if (!joinRoomId.value.trim()) return
  net.joinRoom(joinRoomId.value.trim().toUpperCase(), playerName.value.trim() || '匿名玩家')
}

function leaveRoom() {
  net.leaveRoom()
  isReady.value = false
}

function toggleReady() {
  isReady.value = !isReady.value
  net.setReady(isReady.value, config.value.playerCarType, config.value.playerAppearance)
}

function startOnlineGame() {
  if (net.receivedConfig.value) config.value = { ...net.receivedConfig.value }
  startGame()
}

net.setOnStartGame(() => {
  if (net.receivedConfig.value) config.value = { ...net.receivedConfig.value }
  startGame()
})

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
