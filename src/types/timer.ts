export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished'

export interface TimerState {
  duration: number
  remaining: number
  status: TimerStatus
  endAt: number | null
  serverNow: number
}

export interface ServerToClientEvents {
  'timer:state': (state: TimerState) => void
  'timer:stop-sound': () => void
}

export interface ClientToServerEvents {
  'timer:get-state': () => void
  'timer:set-duration': (seconds: number) => void
  'timer:start': () => void
  'timer:stop': () => void
  'timer:reset': () => void
  'timer:stop-sound': () => void
}
