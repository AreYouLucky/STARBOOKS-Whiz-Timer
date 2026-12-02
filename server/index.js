import 'dotenv/config'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { Server } from 'socket.io'

const durations = ['VITE_TIME_1', 'VITE_TIME_2', 'VITE_TIME_3', 'VITE_TIME_4'].map((key, index) => {
  const value = Number(process.env[key] ?? [15, 30, 45, 120][index])
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${key} must be a positive number of seconds`)
  return value
})
if (new Set(durations).size !== durations.length) throw new Error('Timer durations must be distinct')

const port = Number(process.env.TIMER_PORT ?? 3001)
const httpServer = createServer()
const allowedOrigins = new Set(
  (process.env.TIMER_CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
)
for (const addresses of Object.values(networkInterfaces())) {
  for (const address of addresses ?? []) {
    if (address.family === 'IPv4' && !address.internal) {
      allowedOrigins.add(`http://${address.address}:5173`)
    }
  }
}
const io = new Server(httpServer, {
  cors: { origin: [...allowedOrigins] },
})

let state = { duration: durations[0], remaining: durations[0], status: 'idle', endAt: null }
let completionTimeout = null

function clearCompletion() {
  if (completionTimeout !== null) clearTimeout(completionTimeout)
  completionTimeout = null
}

function finishIfDue() {
  if (state.status !== 'running' || state.endAt === null || Date.now() < state.endAt) return false
  clearCompletion()
  state = { ...state, remaining: 0, status: 'finished', endAt: null }
  io.emit('timer:state', snapshot())
  return true
}

function scheduleCompletion() {
  clearCompletion()
  if (state.status !== 'running' || state.endAt === null) return
  const targetEnd = state.endAt
  completionTimeout = setTimeout(() => {
    if (state.endAt !== targetEnd) return
    if (!finishIfDue()) scheduleCompletion()
  }, Math.max(1, targetEnd - Date.now()))
}

function snapshot() {
  return { ...state, serverNow: Date.now() }
}

function broadcast() {
  io.emit('timer:state', snapshot())
}

io.on('connection', (socket) => {
  socket.on('timer:get-state', () => {
    if (!finishIfDue()) socket.emit('timer:state', snapshot())
  })

  socket.on('timer:set-duration', (duration) => {
    finishIfDue()
    if (state.status !== 'idle' || !durations.includes(duration)) return
    state = { duration, remaining: duration, status: 'idle', endAt: null }
    broadcast()
  })

  socket.on('timer:start', () => {
    finishIfDue()
    if (state.status === 'running' || state.status === 'finished') return
    clearCompletion()
    state = { ...state, status: 'running', endAt: Date.now() + state.remaining * 1000 }
    scheduleCompletion()
    broadcast()
  })

  socket.on('timer:stop', () => {
    if (finishIfDue() || state.status !== 'running' || state.endAt === null) return
    clearCompletion()
    state = {
      ...state,
      remaining: Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000)),
      status: 'paused',
      endAt: null,
    }
    broadcast()
  })

  // Silences the time's up sound on every display; the timer state is unchanged.
  socket.on('timer:stop-sound', () => {
    io.emit('timer:stop-sound')
  })

  socket.on('timer:reset', () => {
    clearCompletion()
    state = { ...state, remaining: state.duration, status: 'idle', endAt: null }
    broadcast()
  })
})

httpServer.listen(port, () => {
  console.log(`Timer Socket.IO server listening on port ${port}`)
})
