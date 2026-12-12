import { useEffect, useRef, useState } from 'react'

function readSavedRatio(storageKey, fallback, min, max) {
  if (!storageKey) return fallback
  try {
    const raw = window.localStorage.getItem(storageKey)
    const num = Number(raw)
    if (Number.isFinite(num) && num >= min && num <= max) {
      return num
    }
  } catch {
    // Ignore storage access errors.
  }
  return fallback
}

/**
 * Horizontal split container with a draggable divider so the user can smoothly
 * trade width between the left (input) and right (output/viewer) panels.
 */
function ResizableSplit({
  left,
  right,
  defaultRatio = 38,
  minRatio = 15,
  maxRatio = 75,
  storageKey,
  ariaLabel,
}) {
  const containerRef = useRef(null)
  const [ratio, setRatio] = useState(() =>
    readSavedRatio(storageKey, defaultRatio, minRatio, maxRatio),
  )
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (!storageKey) return
    try {
      window.localStorage.setItem(storageKey, String(Math.round(ratio * 10) / 10))
    } catch {
      // Ignore storage access errors.
    }
  }, [ratio, storageKey])

  useEffect(() => {
    if (!isDragging) return undefined

    const handlePointerMove = (e) => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) return
      const pct = ((e.clientX - rect.left) / rect.width) * 100
      const clamped = Math.min(maxRatio, Math.max(minRatio, pct))
      setRatio(clamped)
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
  }, [isDragging, minRatio, maxRatio])

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setRatio((prev) => Math.max(minRatio, prev - 2))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      setRatio((prev) => Math.min(maxRatio, prev + 2))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setRatio(defaultRatio)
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
        onDoubleClick={() => setRatio(defaultRatio)}
        onKeyDown={handleKeyDown}
      >
        <span className="split-grip" aria-hidden="true" />
      </div>

      <div className="split-pane">{right}</div>
    </section>
  )
}

export default ResizableSplit
