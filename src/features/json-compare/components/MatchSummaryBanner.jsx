import { AnimatedJsonMascot } from '../../../shared'

/**
 * Compact white summary banner shown when input panes collapse after clicking Compare.
 */
function MatchSummaryBanner({ stats, activeIdKey, onEditInputs }) {
  if (!stats) return null

  const isPerfectMatch = stats.diffLines === 0
  const total = Math.max(stats.totalLines, 1)

  return (
    <section className="collapsed-summary" aria-label="Comparison summary">
      <div className="summary-left">
        <AnimatedJsonMascot mode={isPerfectMatch ? 'happy' : 'scanning'} />

        <div className="summary-copy">
          <div className="summary-headline-row">
            <span className="match-big">{stats.matchPercent}%</span>
            <div>
              <h2 className="summary-status-title">
                {isPerfectMatch
                  ? 'Exact JSON Match'
                  : `${stats.diffLines} ${stats.diffLines === 1 ? 'line differs' : 'lines differ'}`}
              </h2>
              <p className="summary-status-sub">
                {isPerfectMatch
                  ? `All ${stats.unchangedLines} aligned lines match across both payloads.`
                  : activeIdKey && activeIdKey !== '__index__'
                    ? `Aligned and sorted by "${activeIdKey}" · unchanged shown first.`
                    : 'Aligned line-by-line · unchanged entries shown first.'}
              </p>
            </div>
          </div>

          <div className="summary-bar" aria-hidden="true">
            <span
              className="summary-seg seg-match"
              style={{ width: `${(stats.unchangedLines / total) * 100}%` }}
            />
            <span
              className="summary-seg seg-changed"
              style={{ width: `${(stats.changedLines / total) * 100}%` }}
            />
            <span
              className="summary-seg seg-added"
              style={{ width: `${(stats.addedLines / total) * 100}%` }}
            />
            <span
              className="summary-seg seg-removed"
              style={{ width: `${(stats.removedLines / total) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="summary-right">
        <div className="stat-grid">
          <div className="stat-item">
            <span className="stat-val">{stats.unchangedLines}</span>
            <span className="stat-lbl">Matched</span>
          </div>
          <div className="stat-item">
            <span className="stat-val val-changed">{stats.changedLines}</span>
            <span className="stat-lbl">Changed</span>
          </div>
          <div className="stat-item">
            <span className="stat-val val-added">{stats.addedLines}</span>
            <span className="stat-lbl">Added</span>
          </div>
          <div className="stat-item">
            <span className="stat-val val-removed">{stats.removedLines}</span>
            <span className="stat-lbl">Removed</span>
          </div>
        </div>

        <button
          type="button"
          className="btn-ghost"
          onClick={onEditInputs}
        >
          Edit Inputs
        </button>
      </div>
    </section>
  )
}

export default MatchSummaryBanner
