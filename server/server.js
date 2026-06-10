// 疯狂碰碰车 - WebSocket 游戏服务器
// 安装依赖后运行: node server/server.js
// 依赖: ws (npm i ws)
// 局域网: 使用 ws://<你的内网IP>:8787

const { WebSocketServer, WebSocket } = require('ws')
const { createServer } = require('http')

const PORT = process.env.PORT || 8787

const httpServer = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: true, rooms: Object.keys(rooms).length, time: Date.now() }))
    return
  }
  res.writeHead(404)
  res.end()
})

const wss = new WebSocketServer({ server: httpServer, path: '/game' })

/** @type {Record<string, {
 *   id: string
 *   hostId: string
 *   config?: any
 *   started: boolean
 *   clients: Record<string, { ws: WebSocket; name: string; ready: boolean; carType?: string; appearance?: any }>
 *   state?: any
 *   serverTick?: NodeJS.Timeout
 * }>} */
const rooms = {}

/** @type {Map<WebSocket, { id: string; roomId?: string }>} */
const wsMeta = new Map()

function broadcast(roomId, msg) {
  const room = rooms[roomId]
  if (!room) return
  const data = JSON.stringify({ ...msg, roomId })
  for (const pid of Object.keys(room.clients)) {
    const c = room.clients[pid]
    if (c.ws && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(data)
    }
  }
}

function sendRoomInfo(roomId) {
  const room = rooms[roomId]
  if (!room) return
  const players = Object.keys(room.clients).map(pid => ({
    id: pid,
    name: room.clients[pid].name,
    ready: room.clients[pid].ready,
    carType: room.clients[pid].carType,
    appearance: room.clients[pid].appearance,
  }))
  broadcast(roomId, { type: 'room-info', players, hostId: room.hostId, config: room.config })
}

function createRoom(roomId, hostId, playerName, config, ws) {
  if (rooms[roomId]) {
    ws.send(JSON.stringify({ type: 'error', message: '房间已存在' }))
    return
  }
  rooms[roomId] = {
    id: roomId,
    hostId,
    config,
    started: false,
    clients: {},
  }
  rooms[roomId].clients[hostId] = { ws, name: playerName, ready: false }
  const meta = wsMeta.get(ws)
  if (meta) meta.roomId = roomId
  console.log(`[ROOM] Created ${roomId} by ${hostId} (${playerName})`)
  sendRoomInfo(roomId)
}

function joinRoom(roomId, playerId, playerName, ws) {
  const room = rooms[roomId]
  if (!room) {
    ws.send(JSON.stringify({ type: 'error', message: '房间不存在' }))
    return
  }
  if (room.started) {
    ws.send(JSON.stringify({ type: 'error', message: '游戏已开始' }))
    return
  }
  if (Object.keys(room.clients).length >= 8) {
    ws.send(JSON.stringify({ type: 'error', message: '房间已满 (最多8人)' }))
    return
  }
  room.clients[playerId] = { ws, name: playerName, ready: false }
  const meta = wsMeta.get(ws)
  if (meta) meta.roomId = roomId
  console.log(`[ROOM] ${playerId} (${playerName}) joined ${roomId}`)
  sendRoomInfo(roomId)
}

function leaveRoom(roomId, playerId) {
  const room = rooms[roomId]
  if (!room) return
  delete room.clients[playerId]
  const remaining = Object.keys(room.clients)
  console.log(`[ROOM] ${playerId} left ${roomId} (${remaining.length} left)`)
  if (remaining.length === 0) {
    if (room.serverTick) clearInterval(room.serverTick)
    delete rooms[roomId]
    return
  }
  if (room.hostId === playerId) {
    room.hostId = remaining[0]
  }
  sendRoomInfo(roomId)
}

function handleClientMessage(ws, msg) {
  const meta = wsMeta.get(ws)
  if (!meta) return

  switch (msg.type) {
    case 'create-room': {
      const id = (msg.roomId || '').trim() || 'ROOM-' + Math.random().toString(36).slice(2, 7).toUpperCase()
      createRoom(id, meta.id, msg.playerName || '匿名玩家', msg.config, ws)
      break
    }
    case 'join-room': {
      const id = (msg.roomId || '').trim()
      if (!id) {
        ws.send(JSON.stringify({ type: 'error', message: '请输入房间号' }))
        return
      }
      joinRoom(id, meta.id, msg.playerName || '匿名玩家', ws)
      break
    }
    case 'leave-room': {
      leaveRoom(msg.roomId, meta.id)
      break
    }
    case 'player-ready': {
      const room = rooms[msg.roomId]
      if (!room || !room.clients[meta.id]) return
      room.clients[meta.id].ready = !!msg.ready
      if (msg.carType) room.clients[meta.id].carType = msg.carType
      if (msg.appearance) room.clients[meta.id].appearance = msg.appearance
      sendRoomInfo(msg.roomId)
      break
    }
    case 'start-game': {
      const room = rooms[msg.roomId]
      if (!room) return
      if (room.hostId !== meta.id) return
      const allReady = Object.keys(room.clients).every(pid => room.clients[pid].ready)
      if (!allReady) {
        ws.send(JSON.stringify({ type: 'error', message: '部分玩家尚未准备' }))
        return
      }
      room.started = true
      broadcast(msg.roomId, { type: 'start-game' })
      startServerGame(msg.roomId, room)
      break
    }
    case 'player-input': {
      const room = rooms[msg.roomId]
      if (!room || !room.state) return
      const playerCar = room.state.cars.find(c => String(c._playerId) === String(meta.id))
      if (playerCar) {
        playerCar._pendingKeys = msg.keys
      }
      break
    }
  }
}

function startServerGame(roomId, room) {
  console.log(`[GAME] Starting in room ${roomId}`)
  const config = room.config || { mode: 'ffa', arena: 'rectangle' }
  const FW = 900, FH = 600, PADDING = 50

  const playerIds = Object.keys(room.clients)
  const cars = []
  const aiNames = ['犀牛', '闪电', '风暴', '影刃']
  const aiStrategies = ['aggressive', 'passive', 'guerrilla']
  const colors = ['#00fff5', '#ff7d00', '#ff2d75', '#a855f7', '#ffe600', '#4ade80']
  const carTypes = ['standard', 'heavy', 'light']
  let idx = 0

  for (const pid of playerIds) {
    const client = room.clients[pid]
    const ct = client.carType || 'standard'
    const cfg = getCarTypeCfg(ct)
    const col = client.appearance?.bodyColor || colors[idx % colors.length]
    cars.push(makeCar(idx + 1, client.name, col, cfg, false, idx % 2 === 0 ? 1 : 2, 'aggressive', idx, pid, client.appearance))
    idx++
  }

  const aiCount = Math.max(0, 4 - playerIds.length)
  for (let i = 0; i < aiCount; i++) {
    const cfg = getCarTypeCfg(carTypes[i % carTypes.length])
    const team = (idx + i) % 2 === 0 ? 1 : 2
    const strat = aiStrategies[i % aiStrategies.length]
    const col = colors[(idx + i) % colors.length]
    const aiCar = makeCar(idx + i + 1, 'AI-' + aiNames[i % aiNames.length], col, cfg, false, config.mode === 'ffa' ? 0 : team, strat, idx + i, '')
    aiCar.isAI = true
    cars.push(aiCar)
  }

  const state = {
    phase: 'countdown',
    timeRemaining: 120,
    fieldWidth: FW,
    fieldHeight: FH,
    arena: config.arena,
    mode: config.mode,
    arenaFriction: config.arena === 'ice' ? 0.995 : 0.95,
    cars,
    powerUpItems: [],
    flags: config.mode === 'ctf' ? [
      { team: 1, x: 120, y: FH / 2, homeX: 120, homeY: FH / 2, carried: false, color: '#0088ff', glowColor: '#00c8ff' },
      { team: 2, x: FW - 120, y: FH / 2, homeX: FW - 120, homeY: FH / 2, carried: false, color: '#ff2d75', glowColor: '#ff6699' },
    ] : [],
    mazeWalls: config.arena === 'maze' ? generateMaze(FW, FH, PADDING) : [],
    nextPowerUpId: 1,
    powerUpSpawnTimer: 5,
  }

  room.state = state

  if (room.serverTick) clearInterval(room.serverTick)
  let last = Date.now()
  room.serverTick = setInterval(() => {
    const now = Date.now()
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now

    if (state.phase === 'countdown') {
      state.timeRemaining -= 0
      last = now
      state._ct = (state._ct || 0) + dt
      if (state._ct >= 3) {
        state.phase = 'playing'
        state._ct = 0
      }
    } else if (state.phase === 'playing') {
      tick(state, dt)
      if (state.timeRemaining <= 0) state.phase = 'ended'
    }

    const snap = {
      t: now,
      timeRemaining: state.timeRemaining,
      phase: state.phase,
      mode: state.mode,
      arena: state.arena,
      cars: state.cars.map(c => ({
        id: c.id, x: c.x, y: c.y, angle: c.angle,
        velocityX: c.velocityX, velocityY: c.velocityY,
        score: c.score, isStunned: c.isStunned, stunTimer: c.stunTimer,
        radius: c.radius, maxSpeed: c.maxSpeed, acceleration: c.acceleration,
        color: c.color, glowColor: c.glowColor, name: c.name, isPlayer: c.isPlayer,
        team: c.team, carType: c.carType, hasFlag: c.hasFlag,
        aiStrategy: c.aiStrategy, powerUps: c.powerUps.map(p => ({ type: p.type, remaining: p.remaining })),
        appearance: c.appearance,
      })),
      powerUps: state.powerUpItems,
      flags: state.flags,
      mazeWalls: state.mazeWalls,
    }
    broadcast(roomId, { type: 'game-state', snapshot: snap })
  }, 1000 / 30)
}

function getCarTypeCfg(t) {
  const CFG = {
    standard: { maxSpeed: 5, acceleration: 0.4, radius: 20, mass: 1, turnRate: 0.06, collisionBonus: 0, label: '标准车', description: '平衡型' },
    heavy: { maxSpeed: 3.5, acceleration: 0.25, radius: 28, mass: 1.8, turnRate: 0.04, collisionBonus: 5, label: '重型车', description: '撞击强+5' },
    light: { maxSpeed: 7, acceleration: 0.55, radius: 15, mass: 0.7, turnRate: 0.08, collisionBonus: -3, label: '轻型车', description: '极速' },
  }
  return CFG[t] || CFG.standard
}

function makeCar(id, name, color, cfg, isPlayer, team, ai, i, playerId, appearance) {
  const FW = 900, FH = 600, PADDING = 50
  const angle = (i * Math.PI * 2 / 8) + (Math.PI / 4)
  const cx = FW / 2, cy = FH / 2, rr = 180
  const x = cx + Math.cos(angle) * rr
  const y = cy + Math.sin(angle) * rr
  const col = appearance?.bodyColor || color
  return {
    id, name,
    x, y, angle: angle + Math.PI,
    velocityX: 0, velocityY: 0,
    score: 0, isStunned: false, stunTimer: 0,
    radius: cfg.radius, baseRadius: cfg.radius,
    maxSpeed: cfg.maxSpeed, acceleration: cfg.acceleration,
    mass: cfg.mass, turnRate: cfg.turnRate, collisionBonus: cfg.collisionBonus,
    color: col,
    glowColor: appearance?.glowColor || col,
    isPlayer, team, carType: cfg.label?.includes('重型') ? 'heavy' : cfg.label?.includes('轻型') ? 'light' : 'standard',
    hasFlag: false, aiStrategy: ai,
    spawnX: x, spawnY: y,
    powerUps: [],
    appearance: appearance || { bodyColor: col, glowColor: col, decal: 'none', decalColor: '#ffffff', horn: 'default' },
    _playerId: playerId,
  }
}

function generateMaze(FW, FH, P) {
  const walls = []
  const cols = 5, rows = 3
  const cw = (FW - P * 2) / cols, ch = (FH - P * 2) / rows
  for (let i = 1; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if ((i + j) % 2 === 0 || (i === cols / 2 && j === 1)) continue
      const wx = P + i * cw - 10
      const wy = P + j * ch + (j > 0 ? 0 : 40)
      const wh = ch - 80
      if (wh > 40) walls.push({ x: wx, y: wy, width: 20, height: wh })
    }
  }
  return walls
}

function tick(state, dt) {
  state.timeRemaining -= dt

  for (const car of state.cars) {
    if (!car.isAI && car._pendingKeys) {
      const k = car._pendingKeys
      if (k.up) applyAccel(car, 1)
      if (k.down) applyAccel(car, -0.6)
      if (k.left) car.angle -= car.turnRate
      if (k.right) car.angle += car.turnRate
      car._pendingKeys = null
    } else if (car.isAI) {
      const nearestEnemy = state.cars.find(c => c.id !== car.id && (car.team === 0 || c.team !== car.team))
      if (nearestEnemy) {
        const ta = Math.atan2(nearestEnemy.y - car.y, nearestEnemy.x - car.x)
        let ad = ta - car.angle
        while (ad > Math.PI) ad -= Math.PI * 2
        while (ad < -Math.PI) ad += Math.PI * 2
        car.angle += Math.max(-car.turnRate, Math.min(car.turnRate, ad))
        applyAccel(car, 1)
      }
    }
    if (!car.isStunned) {
      car.velocityX *= state.arenaFriction
      car.velocityY *= state.arenaFriction
      const sp = Math.hypot(car.velocityX, car.velocityY)
      const ms = car.maxSpeed * (car.powerUps.some(p => p.type === 'speed') ? 2 : 1)
      if (sp > ms) {
        car.velocityX = car.velocityX / sp * ms
        car.velocityY = car.velocityY / sp * ms
      }
      car.x += car.velocityX
      car.y += car.velocityY
    } else {
      car.stunTimer -= dt
      if (car.stunTimer <= 0) car.isStunned = false
      car.velocityX *= 0.9
      car.velocityY *= 0.9
      car.x += car.velocityX
      car.y += car.velocityY
    }
    for (let i = car.powerUps.length - 1; i >= 0; i--) {
      car.powerUps[i].remaining -= dt
      if (car.powerUps[i].remaining <= 0) car.powerUps.splice(i, 1)
    }
  }

  for (let i = 0; i < state.cars.length; i++) {
    for (let j = i + 1; j < state.cars.length; j++) {
      carCollide(state.cars[i], state.cars[j], state.mode === 'team' || state.mode === 'ctf')
    }
  }
  for (const car of state.cars) {
    fenceBounce(car, state.arena, state.fieldWidth, state.fieldHeight)
    if (state.arena === 'maze') mazeBounce(car, state.mazeWalls)
  }

  state.powerUpSpawnTimer -= dt
  if (state.powerUpSpawnTimer <= 0 && state.powerUpItems.filter(p => p.active).length < 3) {
    const types = ['speed', 'shield', 'magnet', 'giant']
    state.powerUpItems.push({
      id: state.nextPowerUpId++,
      type: types[Math.floor(Math.random() * types.length)],
      x: 100 + Math.random() * (state.fieldWidth - 200),
      y: 100 + Math.random() * (state.fieldHeight - 200),
      active: true,
      respawnTimer: 15,
    })
    state.powerUpSpawnTimer = 6 + Math.random() * 5
  }
  for (const p of state.powerUpItems) {
    if (!p.active) continue
    p.respawnTimer -= dt
    if (p.respawnTimer <= 0) p.active = false
    for (const car of state.cars) {
      if (Math.hypot(p.x - car.x, p.y - car.y) < car.radius + 16) {
        p.active = false
        const dur = { speed: 3, shield: 5, magnet: 4, giant: 4 }
        car.powerUps.push({ type: p.type, remaining: dur[p.type] || 3 })
        if (p.type === 'giant') car.radius = car.baseRadius * 1.6
        else if (p.type === 'speed') car.maxSpeed = car.maxSpeed * 2
        break
      }
    }
  }
  for (const car of state.cars) {
    if (car.powerUps.some(p => p.type === 'magnet')) {
      for (const other of state.cars) {
        if (other.id === car.id) continue
        const dx = car.x - other.x, dy = car.y - other.y
        const d = Math.hypot(dx, dy)
        if (d < 140 && d > 5) {
          other.velocityX += (dx / d) * 0.15
          other.velocityY += (dy / d) * 0.15
        }
      }
    }
    if (!car.powerUps.some(p => p.type === 'giant') && car.radius !== car.baseRadius) {
      car.radius = car.baseRadius
    }
    if (!car.powerUps.some(p => p.type === 'speed')) {
      const ctcfg = getCarTypeCfg(car.carType)
      if (Math.abs(car.maxSpeed - ctcfg.maxSpeed) > 0.1) car.maxSpeed = ctcfg.maxSpeed
    }
  }

  if (state.mode === 'ctf') {
    for (const flag of state.flags) {
      if (!flag.carried) {
        for (const car of state.cars) {
          if (car.team !== flag.team && !car.hasFlag && Math.hypot(flag.x - car.x, flag.y - car.y) < car.radius + 14) {
            flag.carried = true
            flag._carrierId = car.id
            car.hasFlag = true
            car.score += 20
            break
          }
        }
      } else {
        const carrier = state.cars.find(c => c.id === flag._carrierId)
        if (carrier && carrier.hasFlag) {
          flag.x = carrier.x
          flag.y = carrier.y - carrier.radius - 10
          const bx = carrier.team === 1 ? 120 : state.fieldWidth - 120
          const by = state.fieldHeight / 2
          if (Math.hypot(bx - carrier.x, by - carrier.y) < 50) {
            carrier.score += 50
            carrier.hasFlag = false
            flag.carried = false
            flag._carrierId = 0
            flag.x = flag.homeX
            flag.y = flag.homeY
          }
        } else {
          flag.carried = false
          flag._carrierId = 0
          flag.x = flag.homeX
          flag.y = flag.homeY
        }
      }
    }
  }
}

function applyAccel(car, mul) {
  car.velocityX += Math.cos(car.angle) * car.acceleration * mul
  car.velocityY += Math.sin(car.angle) * car.acceleration * mul
}

function carCollide(a, b, isTeam) {
  const dx = b.x - a.x, dy = b.y - a.y
  const d = Math.hypot(dx, dy)
  const minD = a.radius + b.radius
  if (d >= minD || d === 0) return
  const nx = dx / d, ny = dy / d
  const overlap = minD - d
  const tm = a.mass + b.mass
  a.x -= nx * overlap * (b.mass / tm)
  a.y -= ny * overlap * (b.mass / tm)
  b.x += nx * overlap * (a.mass / tm)
  b.y += ny * overlap * (a.mass / tm)
  const k = 1.1
  const rvx = b.velocityX - a.velocityX, rvy = b.velocityY - a.velocityY
  const vn = rvx * nx + rvy * ny
  if (vn > 0) return
  const imp = -(1 + k) * vn / (1 / a.mass + 1 / b.mass)
  a.velocityX -= imp * nx / a.mass
  a.velocityY -= imp * ny / a.mass
  b.velocityX += imp * nx / b.mass
  b.velocityY += imp * ny / b.mass
  if (isTeam && a.team !== 0 && a.team === b.team) return
  const apA = -(a.velocityX * nx + a.velocityY * ny)
  const apB = b.velocityX * nx + b.velocityY * ny
  const relSpeed = Math.max(apA, apB)
  if (relSpeed > 1.5) {
    if (apA > apB) {
      if (!b.powerUps.some(p => p.type === 'shield')) { b.isStunned = true; b.stunTimer = 0.8 }
      a.score += Math.max(5, Math.round(relSpeed * 5) + (a.collisionBonus || 0))
    } else if (apB > apA) {
      if (!a.powerUps.some(p => p.type === 'shield')) { a.isStunned = true; a.stunTimer = 0.8 }
      b.score += Math.max(5, Math.round(relSpeed * 5) + (b.collisionBonus || 0))
    }
  }
}

function fenceBounce(car, arena, FW, FH) {
  const P = 50
  if (arena === 'circle') {
    const cx = FW / 2, cy = FH / 2
    const R = Math.min(cx, cy) - P
    const dx = car.x - cx, dy = car.y - cy
    const d = Math.hypot(dx, dy)
    if (d + car.radius > R) {
      const nx = dx / d, ny = dy / d
      car.x = cx + nx * (R - car.radius)
      car.y = cy + ny * (R - car.radius)
      const vn = car.velocityX * nx + car.velocityY * ny
      if (vn > 0) {
        car.velocityX -= 1.8 * vn * nx
        car.velocityY -= 1.8 * vn * ny
      }
    }
    return
  }
  if (car.x - car.radius < P) {
    car.x = P + car.radius
    if (car.velocityX < 0) car.velocityX = -car.velocityX * 0.8
  }
  if (car.x + car.radius > FW - P) {
    car.x = FW - P - car.radius
    if (car.velocityX > 0) car.velocityX = -car.velocityX * 0.8
  }
  if (car.y - car.radius < P) {
    car.y = P + car.radius
    if (car.velocityY < 0) car.velocityY = -car.velocityY * 0.8
  }
  if (car.y + car.radius > FH - P) {
    car.y = FH - P - car.radius
    if (car.velocityY > 0) car.velocityY = -car.velocityY * 0.8
  }
}

function mazeBounce(car, walls) {
  for (const w of walls) {
    const cx = Math.max(w.x, Math.min(car.x, w.x + w.width))
    const cy = Math.max(w.y, Math.min(car.y, w.y + w.height))
    const dx = car.x - cx, dy = car.y - cy
    const d2 = dx * dx + dy * dy
    if (d2 < car.radius * car.radius) {
      const d = Math.sqrt(d2) || 0.001
      const nx = dx / d, ny = dy / d
      const overlap = car.radius - d
      car.x += nx * overlap
      car.y += ny * overlap
      const vn = car.velocityX * nx + car.velocityY * ny
      if (vn < 0) {
        car.velocityX -= 1.8 * vn * nx
        car.velocityY -= 1.8 * vn * ny
      }
    }
  }
}

wss.on('connection', (ws) => {
  const id = 'p_' + Math.random().toString(36).slice(2, 10)
  wsMeta.set(ws, { id })
  console.log(`[WS] Connected ${id} (total: ${wss.clients.size})`)

  ws.on('message', (buf) => {
    try {
      const msg = JSON.parse(buf.toString())
      handleClientMessage(ws, msg)
    } catch (e) {
      console.warn('[WS] Parse error', e)
    }
  })

  ws.on('close', () => {
    const meta = wsMeta.get(ws)
    if (meta && meta.roomId) {
      leaveRoom(meta.roomId, meta.id)
    }
    wsMeta.delete(ws)
    console.log(`[WS] Disconnected ${id} (remaining: ${wss.clients.size})`)
  })
})

httpServer.listen(PORT, () => {
  console.log('=======================================')
  console.log('  疯狂碰碰车 - WebSocket Game Server')
  console.log('=======================================')
  console.log(` HTTP  : http://localhost:${PORT}/health`)
  console.log(` WS    : ws://localhost:${PORT}/game`)
  console.log(` LAN   : ws://<局域网IP>:${PORT}/game`)
  console.log('=======================================')
})
