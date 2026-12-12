import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_PRESET_ID,
  DENSITY_MODES,
  PALETTE_PRESETS,
  getPresetById,
} from '../utils/themeStorage'

/**
 * Top-right line spacing density toggle, Light/Dark switch, and 50-palette selector.
 */
function ThemeCustomizer({ themeState, onChangeTheme }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [shuffleTick, setShuffleTick] = useState(0)
  const containerRef = useRef(null)

  const { mode, presetId, density = 'normal' } = themeState
  const activePreset = getPresetById(presetId)
  const activeColors = activePreset[mode]

  useEffect(() => {
    if (!open) return undefined
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const filteredPresets = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return PALETTE_PRESETS
    return PALETTE_PRESETS.filter((p) => p.name.toLowerCase().includes(needle))
  }, [query])

  const setMode = (nextMode) => {
    onChangeTheme((prev) => ({ ...prev, mode: nextMode }))
  }

  const setDensity = (nextDensity) => {
    onChangeTheme((prev) => ({ ...prev, density: nextDensity }))
  }

  const selectPreset = (nextId) => {
    onChangeTheme((prev) => ({ ...prev, presetId: nextId }))
  }

  const resetPalette = () => {
    setQuery('')
    onChangeTheme((prev) => ({ ...prev, presetId: DEFAULT_PRESET_ID }))
  }

  const pickRandomPalette = () => {
    const candidates = PALETTE_PRESETS.filter((p) => p.id !== presetId)
    if (candidates.length === 0) return
    const picked = candidates[Math.floor(Math.random() * candidates.length)]
    setShuffleTick((tick) => tick + 1)
    onChangeTheme((prev) => ({ ...prev, presetId: picked.id }))
  }

  return (
    <div ref={containerRef} className="theme-controls">
      <div className="mode-toggle" role="group" aria-label="Line spacing density">
        {Object.entries(DENSITY_MODES).map(([key, spec]) => (
          <button
            key={key}
            type="button"
            className={`mode-btn ${density === key ? 'is-active' : ''}`}
            onClick={() => setDensity(key)}
            title={`Line spacing: ${spec.label}`}
          >
            {spec.label}
          </button>
        ))}
      </div>

      <div className="mode-toggle" role="group" aria-label="Theme mode">
        <button
          type="button"
          className={`mode-btn ${mode === 'light' ? 'is-active' : ''}`}
          onClick={() => setMode('light')}
        >
          Light
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === 'dark' ? 'is-active' : ''}`}
          onClick={() => setMode('dark')}
        >
          Dark
        </button>
      </div>

      <button
        type="button"
        className={`btn-ghost palette-trigger ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="swatch-pair" aria-hidden="true">
          <i style={{ background: activeColors.primary }} />
          <i style={{ background: activeColors.secondary }} />
        </span>
        <span>{activePreset.name}</span>
      </button>

      {open && (
        <div
          className="palette-popover"
          role="dialog"
          aria-label="Choose a color palette"
        >
          <div className="popover-head">
            <div>
              <strong>Color Palettes ({PALETTE_PRESETS.length})</strong>
              <span>Saved automatically for Light & Dark</span>
            </div>
            <div className="popover-actions">
              <button
                type="button"
                className="icon-action-btn"
                onClick={pickRandomPalette}
                title="Shuffle palette"
                aria-label="Shuffle palette"
              >
                <svg
                  key={shuffleTick}
                  className={`shuffle-icon ${shuffleTick > 0 ? 'is-animating' : ''}`}
                  viewBox="0 0 24 24"
                  width="15"
                  height="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="16 3 21 3 21 8" />
                  <line x1="4" y1="20" x2="21" y2="3" />
                  <polyline points="21 16 21 21 16 21" />
                  <line x1="15" y1="15" x2="21" y2="21" />
                  <line x1="4" y1="4" x2="9" y2="9" />
                </svg>
              </button>
              <button
                type="button"
                className="text-action"
                onClick={resetPalette}
              >
                Reset
              </button>
            </div>
          </div>

          <input
            type="search"
            className="palette-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search palettes (e.g. ocean, nordic, rose)…"
            aria-label="Search palettes"
          />

          <div className="preset-grid" aria-label="Predefined palettes">
            {filteredPresets.length === 0 ? (
              <p className="preset-empty">No palettes match "{query}".</p>
            ) : (
              filteredPresets.map((preset) => {
                const p = preset[mode]
                const isCurrent = preset.id === activePreset.id

                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`preset-chip ${isCurrent ? 'is-active' : ''}`}
                    onClick={() => selectPreset(preset.id)}
                    title={preset.name}
                  >
                    <span className="swatch-quad" aria-hidden="true">
                      <i style={{ background: p.bgCanvas }} />
                      <i style={{ background: p.bgSurface }} />
                      <i style={{ background: p.primary }} />
                      <i style={{ background: p.secondary }} />
                    </span>
                    <span className="preset-name">{preset.name}</span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ThemeCustomizer
