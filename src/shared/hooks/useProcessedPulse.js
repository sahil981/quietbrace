import { useEffect, useState } from 'react'

/**
 * Returns `true` briefly whenever `triggerKey` changes to a truthy value,
 * providing an instant, non-blocking visual confirmation without a loader.
 */
export function useProcessedPulse(triggerKey, durationMs = 700) {
  const [pulsing, setPulsing] = useState(false)

  useEffect(() => {
    if (!triggerKey) {
      setPulsing(false)
      return undefined
    }
    setPulsing(true)
    const timer = setTimeout(() => setPulsing(false), durationMs)
    return () => clearTimeout(timer)
  }, [triggerKey, durationMs])

  return pulsing
}
