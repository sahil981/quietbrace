import { useMemo, useRef, useState } from 'react'
import { AnimatedJsonMascot, JsonPane, parseJsonInput } from '../../../shared'
import { buildAlignedJsonDiff, detectIdentifierKeys } from '../utils/jsonDiff'
import DiffExplorer from './DiffExplorer'
import MatchSummaryBanner from './MatchSummaryBanner'

const SAMPLE_LEFT = JSON.stringify(
  [
    {
      id: 102,
      code: 'AUTH-GATE',
      owner: 'maya',
      status: 'healthy',
      latencyMs: 42,
      replicas: 4,
    },
    {
      id: 101,
      code: 'BILLING-CORE',
      owner: 'liam',
      status: 'healthy',
      latencyMs: 85,
      replicas: 3,
    },
    {
      id: 103,
      code: 'LEGACY-SEARCH',
      owner: 'noah',
      status: 'degraded',
      latencyMs: 210,
      replicas: 2,
    },
  ],
  null,
  2,
)

const SAMPLE_RIGHT = JSON.stringify(
  [
    {
      id: 101,
      code: 'BILLING-CORE',
      owner: 'liam',
      status: 'healthy',
      latencyMs: 85,
      replicas: 3,
    },
    {
      id: 104,
      code: 'WEBHOOK-RELAY',
      owner: 'zoe',
      status: 'healthy',
      latencyMs: 19,
      replicas: 2,
    },
    {
      id: 102,
      code: 'AUTH-GATE',
      owner: 'maya',
      status: 'healthy',
      latencyMs: 29,
      replicas: 6,
    },
  ],
  null,
  2,
)

/**
 * Full JSON Compare workspace with collapsible input stage, summary banner,
 * and synchronized side-by-side JSON diff.
 */
function JsonCompareTool({ themeSlot }) {
  const diffSectionRef = useRef(null)

  const [leftText, setLeftText] = useState('')
  const [rightText, setRightText] = useState('')
  const [chosenIdKey, setChosenIdKey] = useState(null)
  const [hasCompared, setHasCompared] = useState(false)
  const [inputsCollapsed, setInputsCollapsed] = useState(false)

  const leftParsed = useMemo(() => parseJsonInput(leftText), [leftText])
  const rightParsed = useMemo(() => parseJsonInput(rightText), [rightText])

  const bothValid =
    leftParsed.status === 'valid' && rightParsed.status === 'valid'

  const identifierInfo = useMemo(() => {
    if (!bothValid) return { keys: [], defaultKey: null }
    return detectIdentifierKeys(leftParsed.value, rightParsed.value)
  }, [bothValid, leftParsed.value, rightParsed.value])

  const activeIdKey = useMemo(() => {
    if (!bothValid || identifierInfo.keys.length === 0) return null
    if (
      chosenIdKey === '__index__' ||
      (chosenIdKey && identifierInfo.keys.includes(chosenIdKey))
    ) {
      return chosenIdKey
    }
    return identifierInfo.defaultKey
  }, [bothValid, chosenIdKey, identifierInfo])

  const comparison = useMemo(() => {
    if (!bothValid || !hasCompared) return null
    return buildAlignedJsonDiff(leftParsed.value, rightParsed.value, activeIdKey)
  }, [bothValid, hasCompared, leftParsed.value, rightParsed.value, activeIdKey])

  const handleFormat = (text, parsed, setter) => {
    if (parsed.status === 'valid') {
      setter(JSON.stringify(parsed.value, null, 2))
    } else {
      setter(text)
    }
  }

  const handleFormatBoth = () => {
    handleFormat(leftText, leftParsed, setLeftText)
    handleFormat(rightText, rightParsed, setRightText)
  }

  const handleSwap = () => {
    setLeftText(rightText)
    setRightText(leftText)
  }

  const handleLoadSample = () => {
    setLeftText(SAMPLE_LEFT)
    setRightText(SAMPLE_RIGHT)
    setChosenIdKey(null)
    setHasCompared(false)
    setInputsCollapsed(false)
  }

  const handleClearAll = () => {
    setLeftText('')
    setRightText('')
    setChosenIdKey(null)
    setHasCompared(false)
    setInputsCollapsed(false)
  }

  const handleCompare = () => {
    if (!bothValid) return
    setHasCompared(true)
    setInputsCollapsed(true)
    requestAnimationFrame(() => {
      diffSectionRef.current?.focus({ preventScroll: true })
      diffSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
  }

  return (
    <div className="tool-workspace">
      <header className="page-header">
        <div className="brand">
          <h1>JSON Compare</h1>
          <p>Paste two JSON payloads to inspect differences side by side.</p>
        </div>

        <div className="header-right-group">
          <div className="header-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={handleLoadSample}
            >
              Sample
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleFormatBoth}
              disabled={
                leftParsed.status !== 'valid' && rightParsed.status !== 'valid'
              }
            >
              Format
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleClearAll}
              disabled={!leftText && !rightText}
            >
              Clear
            </button>
            {inputsCollapsed ? (
              <button
                type="button"
                className="btn-solid"
                onClick={() => setInputsCollapsed(false)}
              >
                Edit Inputs
              </button>
            ) : (
              <button
                type="button"
                className="btn-solid"
                onClick={handleCompare}
                disabled={!bothValid}
              >
                Compare
              </button>
            )}
          </div>
          {themeSlot && (
            <>
              <span className="header-divider" aria-hidden="true" />
              {themeSlot}
            </>
          )}
        </div>
      </header>

      <div
        className={`inputs-collapse-wrap ${inputsCollapsed ? 'is-collapsed' : 'is-open'}`}
        aria-hidden={inputsCollapsed}
      >
        <div className="inputs-collapse-inner">
          <section className="workbench" aria-label="JSON inputs">
            <JsonPane
              id="json-left"
              title="Baseline"
              accentRole="primary"
              value={leftText}
              parsed={leftParsed}
              placeholder='Paste or drop JSON here…'
              onChange={(val) => {
                setLeftText(val)
                setHasCompared(false)
              }}
              onFormat={() => handleFormat(leftText, leftParsed, setLeftText)}
              onClear={() => {
                setLeftText('')
                setHasCompared(false)
              }}
            />

            <div className="swap-divider">
              <button
                type="button"
                className="swap-btn"
                onClick={handleSwap}
                disabled={!leftText && !rightText}
                title="Swap Baseline and Candidate"
                aria-label="Swap left and right JSON"
              >
                ⇄
              </button>
            </div>

            <JsonPane
              id="json-right"
              title="Candidate"
              accentRole="secondary"
              value={rightText}
              parsed={rightParsed}
              placeholder='Paste or drop JSON here…'
              onChange={(val) => {
                setRightText(val)
                setHasCompared(false)
              }}
              onFormat={() => handleFormat(rightText, rightParsed, setRightText)}
              onClear={() => {
                setRightText('')
                setHasCompared(false)
              }}
            />
          </section>

          <div className="compare-cta-row">
            <button
              type="button"
              className="btn-solid btn-compare-main"
              onClick={handleCompare}
              disabled={!bothValid}
            >
              Compare JSON
            </button>
          </div>
        </div>
      </div>

      {inputsCollapsed && bothValid && comparison && (
        <MatchSummaryBanner
          stats={comparison.stats}
          activeIdKey={activeIdKey}
          onEditInputs={() => setInputsCollapsed(false)}
        />
      )}

      {hasCompared && bothValid && comparison ? (
        <DiffExplorer
          sectionRef={diffSectionRef}
          comparison={comparison}
          identifierKeys={identifierInfo.keys}
          activeIdKey={activeIdKey}
          onSelectIdKey={setChosenIdKey}
        />
      ) : (
        !inputsCollapsed && (
          <div className="formatter-empty compare-empty-state">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p className="quiet-prompt" aria-live="polite">
              {bothValid
                ? 'Both inputs are valid JSON. Click Compare JSON to inspect differences.'
                : 'Paste valid JSON into both panels to compare.'}
            </p>
          </div>
        )
      )}
    </div>
  )
}

export default JsonCompareTool
