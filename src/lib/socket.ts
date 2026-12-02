import { io, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '../types/timer'

const configuredUrl = import.meta.env.VITE_SOCKET_URL?.trim()
const configuredPort = import.meta.env.VITE_SOCKET_PORT?.trim() || '3001'
const socketUrl = configuredUrl ||
  `${window.location.protocol}//${window.location.hostname}:${configuredPort}`

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(
  socketUrl,
  { autoConnect: false },
)
