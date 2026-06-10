import { ref, onUnmounted } from 'vue'
import type { GameConfig, KeyState } from '@/game/types'
import type { GameSnapshot, NetMessage } from '@/game/network'

export interface RoomPlayer {
  id: string
  name: string
  ready: boolean
  carType?: string
  appearance?: any
}

export function useNetwork() {
  const ws = ref<WebSocket | null>(null)
  const connected = ref(false)
  const inRoom = ref(false)
  const roomId = ref('')
  const hostId = ref('')
  const players = ref<RoomPlayer[]>([])
  const error = ref('')
  const playerId = ref('')
  const isHost = ref(false)
  const lastSnapshot = ref<GameSnapshot | null>(null)
  const receivedConfig = ref<GameConfig | null>(null)

  let onSnapshotCb: ((s: GameSnapshot) => void) | null = null
  let onRoomInfoCb: (() => void) | null = null
  let onStartGameCb: (() => void) | null = null

  function setOnSnapshot(cb: (s: GameSnapshot) => void) {
    onSnapshotCb = cb
  }
  function setOnRoomInfo(cb: () => void) {
    onRoomInfoCb = cb
  }
  function setOnStartGame(cb: () => void) {
    onStartGameCb = cb
  }

  function send(msg: NetMessage) {
    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
      ws.value.send(JSON.stringify(msg))
      return true
    }
    return false
  }

  function handleMessage(data: NetMessage) {
    switch (data.type) {
      case 'room-info':
        players.value = data.players
        hostId.value = data.hostId
        isHost.value = data.hostId === playerId.value
        if (data.config) receivedConfig.value = data.config
        inRoom.value = true
        roomId.value = (data as any).roomId || roomId.value
        if (onRoomInfoCb) onRoomInfoCb()
        break
      case 'game-state':
        lastSnapshot.value = data.snapshot
        if (onSnapshotCb) onSnapshotCb(data.snapshot)
        break
      case 'start-game':
        if (onStartGameCb) onStartGameCb()
        break
      case 'error':
        error.value = data.message
        break
    }
  }

  function connect(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const w = new WebSocket(url)
        w.onopen = () => {
          ws.value = w
          connected.value = true
          playerId.value = 'p_' + Math.random().toString(36).slice(2, 10)
          resolve(true)
        }
        w.onmessage = (ev) => {
          try {
            const data = JSON.parse(ev.data) as NetMessage
            handleMessage(data)
          } catch (e) {}
        }
        w.onerror = () => {
          error.value = '连接失败'
          connected.value = false
          resolve(false)
        }
        w.onclose = () => {
          connected.value = false
          inRoom.value = false
        }
      } catch (e) {
        resolve(false)
      }
    })
  }

  function disconnect() {
    if (ws.value) {
      ws.value.close()
      ws.value = null
    }
    connected.value = false
    inRoom.value = false
    roomId.value = ''
    players.value = []
  }

  function createRoom(id: string, playerName: string, config: GameConfig) {
    send({ type: 'create-room', roomId: id, playerName, config })
  }

  function joinRoom(id: string, playerName: string) {
    send({ type: 'join-room', roomId: id, playerName })
  }

  function leaveRoom() {
    if (roomId.value && playerId.value) {
      send({ type: 'leave-room', roomId: roomId.value, playerId: playerId.value })
    }
    inRoom.value = false
    roomId.value = ''
    players.value = []
  }

  function setReady(ready: boolean, carType?: string, appearance?: any) {
    if (!roomId.value || !playerId.value) return
    send({ type: 'player-ready', roomId: roomId.value, playerId: playerId.value, ready, carType, appearance })
  }

  function startGame() {
    if (!roomId.value) return
    send({ type: 'start-game', roomId: roomId.value })
  }

  function sendInput(keys: KeyState) {
    if (!roomId.value || !playerId.value) return
    send({ type: 'player-input', roomId: roomId.value, playerId: playerId.value, keys })
  }

  onUnmounted(() => {
    disconnect()
  })

  return {
    ws,
    connected,
    inRoom,
    roomId,
    hostId,
    players,
    error,
    playerId,
    isHost,
    lastSnapshot,
    receivedConfig,
    connect,
    disconnect,
    createRoom,
    joinRoom,
    leaveRoom,
    setReady,
    startGame,
    sendInput,
    setOnSnapshot,
    setOnRoomInfo,
    setOnStartGame,
  }
}
