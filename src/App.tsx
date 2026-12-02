import { useEffect, useRef, useState } from 'react'
import { useRealtimeTimer } from './hooks/useRealtimeTimer'
import { socket } from './lib/socket'
import { durationOptions, formatCountdown, formatTime, usesClockFormat } from './lib/timer'
import './App.css'

function TimerDisplay() {
  const { timerState, displaySeconds } = useRealtimeTimer()
  const timerDuration = timerState?.duration ?? durationOptions[0].seconds
  // Minute-long timers (the 2-minute one) end silently on screen: sound plays, no "TIME'S UP!" text.
  const showTimesUpText = !usesClockFormat(timerDuration)
  const tickAudioRef = useRef<HTMLAudioElement | null>(null)
  const timesUpAudioRef = useRef<HTMLAudioElement | null>(null)
  const [soundBlocked, setSoundBlocked] = useState(false)
  const previousSoundState = useRef<{
    status: string | null
    endAt: number | null
    lowestSecond: number | null
    lastTickAt: number
  }>({
    status: null,
    endAt: null,
    lowestSecond: null,
    lastTickAt: 0,
  })

  useEffect(() => {
    const status = timerState?.status ?? null
    const endAt = timerState?.endAt ?? null
    const previous = previousSoundState.current
    const sameRun =
      status === 'running' &&
      endAt !== null &&
      previous.status === 'running' &&
      previous.endAt === endAt
    const lowestSecond = sameRun
      ? Math.min(previous.lowestSecond ?? displaySeconds, displaySeconds)
      : status === 'running'
        ? displaySeconds
        : null
    let lastTickAt = sameRun ? previous.lastTickAt : 0

    if (status === 'running' && !sameRun) {
      const tick = tickAudioRef.current
      if (tick && tick.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
        tick.load()
      }
    }

    if (
      sameRun &&
      previous.lowestSecond !== null &&
      displaySeconds < previous.lowestSecond &&
      displaySeconds > 0
    ) {
      const now = performance.now()
      if (now - lastTickAt >= 900) {
        const tick = tickAudioRef.current
        if (tick) {
          lastTickAt = now
          tick.currentTime = 0
          void tick
            .play()
            .then(() => setSoundBlocked(false))
            .catch(() => setSoundBlocked(true))
        }
      }
    }

    if (status !== 'running' && previous.status === 'running') {
      const tick = tickAudioRef.current
      if (tick) {
        tick.pause()
        tick.currentTime = 0
      }
    }

    // Leaving the finished state (reset/start) cuts off any time's up sound still playing.
    if (status !== 'finished' && previous.status === 'finished') {
      const timesUp = timesUpAudioRef.current
      if (timesUp) {
        timesUp.pause()
        timesUp.currentTime = 0
      }
    }

    if (status === 'finished' && previous.status === 'running') {
      const timesUp = timesUpAudioRef.current
      void timesUp
        ?.play()
        .then(() => setSoundBlocked(false))
        .catch(() => setSoundBlocked(true))
    }

    previousSoundState.current = {
      status,
      endAt,
      lowestSecond,
      lastTickAt,
    }
  }, [timerState?.status, timerState?.endAt, displaySeconds])

  useEffect(() => {
    const stopTimesUp = () => {
      const timesUp = timesUpAudioRef.current
      if (!timesUp) return
      timesUp.pause()
      timesUp.currentTime = 0
    }
    socket.on('timer:stop-sound', stopTimesUp)
    return () => {
      socket.off('timer:stop-sound', stopTimesUp)
    }
  }, [])

  const enableSound = () => {
    const audio =
      timerState?.status === 'finished'
        ? timesUpAudioRef.current
        : tickAudioRef.current
    if (!audio) return
    audio.currentTime = 0
    void audio
      .play()
      .then(() => setSoundBlocked(false))
      .catch(() => setSoundBlocked(true))
  }

  return (
    <main className="display-page">
      <audio ref={tickAudioRef} src="/sfx/tick-once.mp3" preload="auto" />
      <audio ref={timesUpAudioRef} src="/sfx/timesup.mp3" preload="auto" />
      <div className="display-content">
        <div
          className={`display-time ${usesClockFormat(timerDuration) ? 'is-clock' : ''}`}
          role="timer"
          aria-label={`${displaySeconds} seconds remaining`}
        >
          {formatCountdown(displaySeconds, timerDuration)}
        </div>
        <div
          className={`display-message ${timerState?.status === 'finished' ? 'is-finished' : ''}`}
          aria-live="polite"
        >
          {timerState?.status === 'finished'
            ? showTimesUpText ? "TIME'S UP!" : ''
            : timerState?.status === 'paused'
              ? 'PAUSED'
              : ''}
        </div>
      </div>
      {soundBlocked && (
        <button className="enable-sound" type="button" onClick={enableSound}>
          Enable sound
        </button>
      )}
    </main>
  )
}

function TimerController() {
  const {
    timerState,
    displaySeconds,
    connected,
    setDuration,
    start,
    stop,
    reset,
    stopSound,
  } = useRealtimeTimer()
  const status = timerState?.status ?? 'idle'
  const duration = timerState?.duration ?? durationOptions[0].seconds
  const canSelect = connected && timerState !== null && status === 'idle'

  return (
    <main className="controller-page">
      <div className="controller-content">
        <header className="section-heading">
          <div className="heading-copy">
            <div className="brand">
              WHIZBEE <span>TIMER</span>
            </div>
            <p className="subtitle">
              Choose a duration, then control the timer on every screen.
            </p>
          </div>
          <div className="connection-status">
            <a
              className="display-link"
              href="/timer"
              target="_blank"
              rel="noreferrer"
            >
              Open display <span aria-hidden="true">↗</span>
            </a>
            <span className={`connection ${connected ? 'online' : ''}`}>
              {connected ? 'CONNECTED' : 'CONNECTING'}
            </span>
          </div>
        </header>
        <div className="console-grid">
          <section className="panel preview-panel" aria-label="Timer preview">
            <div className="panel-heading">
              <span>LIVE PREVIEW</span>
              <span className="status-tag">{status.toUpperCase()}</span>
            </div>
            <div
              className={`preview-time ${usesClockFormat(duration) ? 'is-clock' : ''}`}
              role="timer"
              aria-label={`${displaySeconds} seconds remaining`}
            >
              {formatCountdown(displaySeconds, duration)}
            </div>
            <div className="preview-note">SYNCHRONIZED WITH DISPLAY</div>
          </section>
          <section className="panel settings-panel" aria-label="Timer settings">
            <h2>Set the countdown</h2>
            <p className="panel-copy">Select one of the preset times.</p>
            <fieldset className="duration-options" disabled={!canSelect}>
              <legend className="sr-only">Timer duration</legend>
              {durationOptions.map((option) => (
                <label
                  className={`duration-option ${duration === option.seconds ? 'selected' : ''}`}
                  key={option.key}
                >
                  <input
                    type="radio"
                    name="duration"
                    value={option.seconds}
                    checked={duration === option.seconds}
                    onChange={() => setDuration(option.seconds)}
                  />
                  <span>{option.label}</span>
                  <span className="option-time">
                    {formatTime(option.seconds)}
                  </span>
                </label>
              ))}
            </fieldset>
          </section>
        </div>
        <section className="panel controls-panel" aria-label="Timer controls">
          <div className="control-buttons">
            <button
              className="control-button start"
              onClick={start}
              disabled={
                !connected ||
                timerState === null ||
                status === 'running' ||
                status === 'finished'
              }
            >
              START <span aria-hidden="true">▶</span>
            </button>
            <button
              className="control-button stop"
              onClick={stop}
              disabled={!connected || status !== 'running'}
            >
              STOP <span aria-hidden="true">Ⅱ</span>
            </button>
            <button
              className="control-button reset"
              onClick={reset}
              disabled={!connected || timerState === null}
            >
              RESET <span aria-hidden="true">↺</span>
            </button>
            <button
              className="control-button stop-sound"
              onClick={stopSound}
              disabled={!connected || status !== 'finished'}
            >
              STOP SOUND <span aria-hidden="true">🔇</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  )
}

export default function App() {
  return window.location.pathname === '/timer' ? (
    <TimerDisplay />
  ) : (
    <TimerController />
  )
}
