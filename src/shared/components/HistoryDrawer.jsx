import { useEffect, useState } from 'react'
import { MAX_HISTORY_ITEMS, formatRelativeTime } from '../utils/historyStorage'

function readCollapsedState(collapseKey) {
  if (typeof window === 'undefined' || !collapseKey) return false
  try {
    return window.localStorage.getItem(collapseKey) === '1'
  } catch {
    return false
  }
}

/**
 * Rightmost collapsible History drawer for JSON Formatter and JSONL Viewer.
 * Minimizes into a slim vertical rail or expands to show up to 10 saved payloads.
 */
function HistoryDrawer({
  items,
  currentRaw = '',
  onSelect,
  onRemove,
  onClearAll,
  collapseKey = 'devkit.history.drawer.collapsed',
  emptyHint = 'Valid payloads you format are saved here locally (max 10).',
}) {
  const [isMinimized, setIsMinimized] = useState(() => readCollapsedState(collapseKey))
  const activeTrimmed = currentRaw.trim()

  useEffect(() => {
    if (typeof window === 'undefined' || !collapseKey) return
    try {
      window.localStorage.setItem(collapseKey, isMinimized ? '1' : '0')
    } catch {
      // Ignore storage access errors.
    }
  }, [collapseKey, isMinimized])

  if (isMinimized) {
    return (
      <aside
        className="pane-card history-drawer is-minimized"
        aria-label="Formatting history (minimized)"
      >
        <button
          type="button"
          className="history-rail-btn"
          onClick={() => setIsMinimized(false)}
          aria-label="Expand history panel"
          title="Expand history panel"
        >
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="10 3.5 5.5 8 10 12.5" />
          </svg>
          {items.length > 0 && (
            <span className="history-rail-count">{items.length}</span>
          )}
          <span className="history-rail-label">History</span>
        </button>
      </aside>
    )
  }

  return (
    <aside className="pane-card history-drawer" aria-label="Formatting history">
      <div className="history-drawer-head">
        <div className="history-drawer-title">
          <span className="pane-label">History</span>
          <span className="history-drawer-count">
            {items.length}/{MAX_HISTORY_ITEMS}
          </span>
        </div>

        <div className="history-drawer-actions">
          {items.length > 0 && onClearAll && (
            <button
              type="button"
              className="text-action danger-text"
              onClick={onClearAll}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className="history-collapse-btn"
            onClick={() => setIsMinimized(true)}
            aria-label="Minimize history panel"
            title="Minimize history panel"
          >
            <svg
              viewBox="0 0 16 16"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="6 3.5 10.5 8 6 12.5" />
            </svg>
          </button>
        </div>
      </div>

      <div className="history-drawer-body">
        {items.length === 0 ? (
          <div className="history-drawer-empty">
            <p>{emptyHint}</p>
          </div>
        ) : (
          <div className="history-list" role="list">
            {items.map((item) => {
              const isCurrent =
                Boolean(activeTrimmed) && item.raw.trim() === activeTrimmed
              return (
                <div
                  key={item.id}
                  role="listitem"
                  className={`history-card ${isCurrent ? 'is-current' : ''}`}
                >
                  <button
                    type="button"
                    className="history-card-main"
                    onClick={() => onSelect(item)}
                    title="Load this payload into Input"
                  >
                    <div className="history-card-top">
                      <div className="history-card-meta-wrap">
                        {item.meta && (
                          <span className="history-meta-pill">{item.meta}</span>
                        )}
                        {isCurrent && (
                          <span className="history-current-badge">Active</span>
                        )}
                      </div>
                      <span className="history-time">
                        {formatRelativeTime(item.savedAt)}
                      </span>
                    </div>
                    <code className="history-preview">{item.preview}</code>
                  </button>

                  {onRemove && (
                    <button
                      type="button"
                      className="history-remove-btn"
                      onClick={() => onRemove(item.id)}
                      aria-label="Remove item from history"
                      title="Remove from history"
                    >
                      ×
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </aside>
  )
}

export default HistoryDrawer
