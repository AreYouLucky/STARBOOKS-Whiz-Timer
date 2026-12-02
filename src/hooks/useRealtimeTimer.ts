import { useEffect, useState } from 'react'
import { socket } from '../lib/socket'
import { durationOptions } from '../lib/timer'
import type { TimerState } from '../types/timer'

let subscribers = 0

export function useRealtimeTimer() {
  const [timerState, setTimerState] = useState<TimerState | null>(null)
  const [connected, setConnected] = useState(socket.connected)
  const [clockOffset, setClockOffset] = useState(0)
  const [now, setNow] = useState(0)

  useEffect(() => {
    const onState = (state: TimerState) => {
      setClockOffset(state.serverNow - Date.now())
      setTimerState(state)
      setNow(Date.now())
    }
    const onConnect = () => {
      setConnected(true)
      socket.emit('timer:get-state')
    }
    const onDisconnect = () => setConnected(false)
    socket.on('timer:state', onState)
    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    subscribers += 1
    if (!socket.connected) socket.connect()
    else onConnect()
    return () => {
      socket.off('timer:state', onState)
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      subscribers -= 1
      if (subscribers === 0) socket.disconnect()
    }
  }, [])

  useEffect(() => {
    if (timerState?.status !== 'running') return
    const interval = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(interval)
  }, [timerState?.status])

  const displaySeconds = timerState?.status === 'running' && timerState.endAt !== null
    ? Math.max(0, Math.ceil((timerState.endAt - (now + clockOffset)) / 1000))
    : timerState?.remaining ?? durationOptions[0].seconds

  return {
    timerState,
    displaySeconds,
    connected,
    setDuration: (seconds: number) => socket.emit('timer:set-duration', seconds),
    start: () => socket.emit('timer:start'),
    stop: () => socket.emit('timer:stop'),
    reset: () => socket.emit('timer:reset'),
    stopSound: () => socket.emit('timer:stop-sound'),
  }
}
