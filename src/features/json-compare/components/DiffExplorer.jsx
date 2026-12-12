import { useMemo, useRef, useState } from 'react'
import { renderSyntaxLine } from '../../../shared'

function getMarker(status) {
  if (status === 'added') return '+'
  if (status === 'removed') return '−'
  if (status === 'changed') return '~'
  return ''
}

/**
 * Minimal synchronized side-by-side JSON diff viewer with focus-shift support.
 */
function DiffExplorer({
  sectionRef,
  comparison,
  identifierKeys,
  activeIdKey,
  onSelectIdKey,
}) {
  const leftScrollRef = useRef(null)
  const rightScrollRef = useRef(null)
  const syncingRef = useRef(null)

  const [activeDiffCursor, setActiveDiffCursor] = useState(0)
  const [copiedSide, setCopiedSide] = useState(null)

  const rows = comparison?.rows ?? []
  const stats = comparison?.stats

  const diffRowIndices = useMemo(
    () => rows.filter((r) => r.isDiff).map((r) => r.index),
    [rows],
  )

  const syncScroll = (sourceSide) => {
    if (syncingRef.current && syncingRef.current !== sourceSide) {
      return
    }
    const source =
      sourceSide === 'left' ? leftScrollRef.current : rightScrollRef.current
    const target =
      sourceSide === 'left' ? rightScrollRef.current : leftScrollRef.current
    if (!source || !target) return

    syncingRef.current = sourceSide
    target.scrollTop = source.scrollTop
    target.scrollLeft = source.scrollLeft
    requestAnimationFrame(() => {
      if (syncingRef.current === sourceSide) {
        syncingRef.current = null
      }
    })
  }

  const jumpToDiff = (direction) => {
    if (diffRowIndices.length === 0) return
    const nextCursor =
      (activeDiffCursor + direction + diffRowIndices.length) %
      diffRowIndices.length
    setActiveDiffCursor(nextCursor)

    const targetRowIdx = diffRowIndices[nextCursor]
    const rawLineH = getComputedStyle(document.documentElement).getPropertyValue('--code-line-height')
    const rowHeight = parseInt(rawLineH, 10) || 25
    const offsetTop = Math.max(0, targetRowIdx * rowHeight - 80)
    if (leftScrollRef.current) {
      leftScrollRef.current.scrollTo({ top: offsetTop, behavior: 'smooth' })
    }
    if (rightScrollRef.current) {
      rightScrollRef.current.scrollTo({ top: offsetTop, behavior: 'smooth' })
    }
  }

  const handleCopyAligned = async (side) => {
    if (!comparison) return
    const text = rows
      .filter((r) =>
        side === 'left'
          ? r.leftStatus !== 'spacer'
          : r.rightStatus !== 'spacer',
      )
      .map((r) => (side === 'left' ? r.leftText : r.rightText))
      .join('\n')

    try {
      await navigator.clipboard.writeText(text)
      setCopiedSide(side)
      setTimeout(() => setCopiedSide(null), 1200)
    } catch {
      // Ignore if clipboard API is restricted.
    }
  }

  const activeHighlightedRow =
    diffRowIndices.length > 0
      ? diffRowIndices[activeDiffCursor % diffRowIndices.length]
      : null

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      className="diff-section diff-section-enter"
      aria-live="polite"
    >
      <div className="diff-head">
        <div className="diff-summary">
          <h2>Comparison</h2>
          <span className="summary-stat">{stats.matchPercent}% match</span>
          <span className="summary-detail">
            {stats.diffLines === 0
              ? 'Identical payloads'
              : `${stats.changedLines} changed · ${stats.addedLines} added · ${stats.removedLines} removed`}
          </span>
        </div>

        <div className="diff-controls">
          {identifierKeys.length > 0 && (
            <div className="id-switcher" role="group" aria-label="Match sequence by">
              <span className="switcher-label">Match by</span>
              {identifierKeys.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`pill-btn ${activeIdKey === key ? 'is-active' : ''}`}
                  onClick={() => {
                    onSelectIdKey(key)
                    setActiveDiffCursor(0)
                  }}
                >
                  {key}
                </button>
              ))}
              <button
                type="button"
                className={`pill-btn ${activeIdKey === '__index__' ? 'is-active' : ''}`}
                onClick={() => {
                  onSelectIdKey('__index__')
                  setActiveDiffCursor(0)
                }}
              >
                Index
              </button>
            </div>
          )}

          {diffRowIndices.length > 0 && (
            <div className="diff-stepper">
              <span className="stepper-count">
                {(activeDiffCursor % diffRowIndices.length) + 1}/
                {diffRowIndices.length}
              </span>
              <button
                type="button"
                className="text-action"
                onClick={() => jumpToDiff(-1)}
                aria-label="Previous difference"
              >
                ↑ Prev
              </button>
              <button
                type="button"
                className="text-action"
                onClick={() => jumpToDiff(1)}
                aria-label="Next difference"
              >
                ↓ Next
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="sync-grid">
        {[
          { side: 'left', label: 'Baseline', refObj: leftScrollRef },
          { side: 'right', label: 'Candidate', refObj: rightScrollRef },
        ].map(({ side, label, refObj }) => (
          <div key={side} className="sync-col">
            <div className="sync-col-bar">
              <span className="sync-col-title">{label}</span>
              <button
                type="button"
                className="text-action"
                onClick={() => handleCopyAligned(side)}
              >
                {copiedSide === side ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div
              ref={refObj}
              className="sync-viewport"
              onScroll={() => syncScroll(side)}
            >
              <div className="lines-track">
                {rows.map((row) => {
                  const status =
                    side === 'left' ? row.leftStatus : row.rightStatus
                  const lineNumber =
                    side === 'left' ? row.leftLineNumber : row.rightLineNumber
                  const text = side === 'left' ? row.leftText : row.rightText

                  return (
                    <div
                      key={`${side}-${row.index}`}
                      className={`code-line line-${status} ${activeHighlightedRow === row.index && row.isDiff ? 'is-focused' : ''}`}
                    >
                      <span className="line-num">{lineNumber ?? ''}</span>
                      <span className="line-sign">{getMarker(status)}</span>
                      <code className="line-code">
                        {status === 'spacer'
                          ? '\u00A0'
                          : renderSyntaxLine(text)}
                      </code>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default DiffExplorer
