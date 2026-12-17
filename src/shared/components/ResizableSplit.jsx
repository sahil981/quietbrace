import { useCallback, useEffect, useRef, useState } from 'react'

export const SHARED_SPLIT_STORAGE_KEY = 'devkit.split.shared.v1'
const SPLIT_SYNC_EVENT = 'devkit:split-change'

function clampRatio(val, min, max) {
  return Math.min(max, Math.max(min, val))
}

function readSavedRatio(storageKey, fallback, min, max) {
  if (typeof window === 'undefined' || !storageKey) return fallback
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (raw === null) return fallback
    const num = Number(raw)
    if (Number.isFinite(num)) {
      return clampRatio(num, min, max)
    }
  } catch {
    // Ignore storage access errors.
  }
  return fallback
}

/**
 * Horizontal split container with a draggable divider synced across all tools
 * sharing the same `storageKey` (`devkit.split.shared.v1` by default).
 */
function ResizableSplit({
  left,
  right,
  defaultRatio = 38,
  minRatio = 15,
  maxRatio = 75,
  storageKey = SHARED_SPLIT_STORAGE_KEY,
  ariaLabel,
}) {
  const containerRef = useRef(null)
  const [ratio, setRatio] = useState(() =>
    readSavedRatio(storageKey, defaultRatio, minRatio, maxRatio),
  )
  const [isDragging, setIsDragging] = useState(false)

  const commitRatio = useCallback(
    (nextRaw) => {
      const clamped = clampRatio(nextRaw, minRatio, maxRatio)
      const rounded = Math.round(clamped * 10) / 10
      setRatio(rounded)
      if (typeof window === 'undefined' || !storageKey) return
      try {
        window.localStorage.setItem(storageKey, String(rounded))
      } catch {
        // Ignore storage access errors.
      }
      window.dispatchEvent(
        new CustomEvent(SPLIT_SYNC_EVENT, {
          detail: { storageKey, ratio: rounded },
        }),
      )
    },
    [minRatio, maxRatio, storageKey],
  )

  // Keep multiple tools and browser tabs synchronized to the shared split width.
  useEffect(() => {
    if (!storageKey) return undefined

    setRatio(readSavedRatio(storageKey, defaultRatio, minRatio, maxRatio))

    const handleSync = (e) => {
      if (e.detail?.storageKey !== storageKey) return
      const next = Number(e.detail.ratio)
      if (Number.isFinite(next)) {
        setRatio(clampRatio(next, minRatio, maxRatio))
      }
    }

    const handleStorage = (e) => {
      if (e.key !== storageKey || e.newValue === null) return
      const next = Number(e.newValue)
      if (Number.isFinite(next)) {
        setRatio(clampRatio(next, minRatio, maxRatio))
      }
    }

    window.addEventListener(SPLIT_SYNC_EVENT, handleSync)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(SPLIT_SYNC_EVENT, handleSync)
      window.removeEventListener('storage', handleStorage)
    }
  }, [storageKey, defaultRatio, minRatio, maxRatio])

  useEffect(() => {
    if (!isDragging) return undefined

    const handlePointerMove = (e) => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) return
      const pct = ((e.clientX - rect.left) / rect.width) * 100
      commitRatio(pct)
    }

    const stopDragging = () => {
      setIsDragging(false)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', stopDragging)
    window.addEventListener('pointercancel', stopDragging)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', stopDragging)
      window.removeEventListener('pointercancel', stopDragging)
    }
  }, [isDragging, commitRatio])

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      commitRatio(ratio - 2)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      commitRatio(ratio + 2)
    } else if (e.key === 'Home') {
      e.preventDefault()
      commitRatio(defaultRatio)
    }
  }

  return (
    <section
      ref={containerRef}
      className={`resizable-split ${isDragging ? 'is-resizing' : ''}`}
      style={{ '--left-pane-pct': `${ratio}%` }}
      aria-label={ariaLabel}
    >
      <div className="split-pane">{left}</div>

      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Drag to resize input and output width"
        aria-valuemin={minRatio}
        aria-valuemax={maxRatio}
        aria-valuenow={Math.round(ratio)}
        className="split-resizer"
        title="Drag to resize · Double-click to reset"
        onPointerDown={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDoubleClick={() => commitRatio(defaultRatio)}
        onKeyDown={handleKeyDown}
      >
        <span className="split-grip" aria-hidden="true" />
      </div>

      <div className="split-pane">{right}</div>
    </section>
  )
}

export default ResizableSplit
