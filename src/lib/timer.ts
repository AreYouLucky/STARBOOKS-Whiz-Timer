const defaults = [15, 30, 45, 120]
const values = [import.meta.env.VITE_TIME_1, import.meta.env.VITE_TIME_2, import.meta.env.VITE_TIME_3, import.meta.env.VITE_TIME_4]

export const durationOptions = values.map((raw, index) => {
  const seconds = Number(raw ?? defaults[index])
  if (!Number.isInteger(seconds) || seconds <= 0) throw new Error(`VITE_TIME_${index + 1} must be a positive number of seconds`)
  return { key: `time_${index + 1}`, seconds, label: formatLabel(seconds) }
})

function formatLabel(seconds: number): string {
  if (seconds % 60 === 0) {
    const minutes = seconds / 60
    return `${minutes} ${minutes === 1 ? 'Minute' : 'Minutes'}`
  }
  return `${seconds} Seconds`
}

/** Timers of a minute or longer count down as m:ss (2:00); shorter ones show plain seconds. */
export function usesClockFormat(duration: number): boolean {
  return duration >= 60
}

export function formatCountdown(seconds: number, duration: number): string {
  if (!usesClockFormat(duration)) return String(seconds)
  const safe = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}

export function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
