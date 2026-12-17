import { useEffect, useMemo, useState } from 'react'
import {
  AnimatedJsonMascot,
  CollapsibleJsonLines,
  HistoryDrawer,
  JsonPane,
  ResizableSplit,
  buildCollapsibleJsonLines,
  buildPreviewSnippet,
  clearHistory,
  collectCollapsiblePaths,
  loadHistory,
  parseJsonWithUnescape,
  pushHistoryItem,
  removeHistoryItem,
  renderSyntaxLine,
  useProcessedPulse,
} from '../../../shared'
import {
  computeJsonMetrics,
  formatParsedJson,
  jsonToTypeScript,
  tryRepairJson,
} from '../utils/jsonFormatter'

const FORMATTER_HISTORY_KEY = 'devkit.history.formatter.v1'

const SAMPLE_RAW =
  '{"service":"checkout-api","version":2,"enabled":true,"endpoints":[{"method":"POST","path":"/v2/orders","rateLimit":120,"auth":{"required":true,"scopes":["orders:write"]}},{"method":"GET","path":"/v2/orders/:id","rateLimit":600,"auth":{"required":true,"scopes":["orders:read"]}}],"owner":{"team":"payments","onCall":"primary","channels":{"slack":"#pay-ops","pagerduty":"pd-checkout"}}}'

const INDENT_OPTIONS = [
  { id: '2', label: '2 sp' },
  { id: '4', label: '4 sp' },
  { id: 'tab', label: 'Tab' },
  { id: 'min', label: 'Minify' },
]

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

/**
 * JSON Formatter tool with a draggable horizontal split between Input and Formatted Output,
 * Collapse All / Expand All, and per-object/array collapse controls with child counts.
 */
function JsonFormatterTool({ themeSlot }) {
  const [inputText, setInputText] = useState('')
  const [indentMode, setIndentMode] = useState('2')
  const [sortKeys, setSortKeys] = useState(false)
  const [autoUnescape, setAutoUnescape] = useState(true)
  const [outputView, setOutputView] = useState('json')
  const [collapsedPaths, setCollapsedPaths] = useState(() => new Set())
  const [copiedOutput, setCopiedOutput] = useState(false)
  const [repairFailed, setRepairFailed] = useState(false)
  const [history, setHistory] = useState(() => loadHistory(FORMATTER_HISTORY_KEY))

  const parsed = useMemo(
    () => parseJsonWithUnescape(inputText, { autoUnescape }),
    [inputText, autoUnescape],
  )
  const isValid = parsed.status === 'valid'
  const justProcessed = useProcessedPulse(isValid ? inputText : '')

  const formattedJson = useMemo(() => {
    if (!isValid) return ''
    return formatParsedJson(parsed.value, { indentMode, sortKeys })
  }, [isValid, parsed.value, indentMode, sortKeys])

  const tsOutput = useMemo(() => {
    if (!isValid || outputView !== 'ts') return ''
    return jsonToTypeScript(parsed.value, 'Root')
  }, [isValid, outputView, parsed.value])

  const collapsibleLines = useMemo(() => {
    if (!isValid || outputView !== 'json' || indentMode === 'min') {
      return null
    }
    return buildCollapsibleJsonLines(parsed.value, {
      indentMode,
      sortKeys,
      collapsedPaths,
    })
  }, [isValid, outputView, indentMode, parsed.value, sortKeys, collapsedPaths])

  const allCollapsiblePaths = useMemo(() => {
    if (!isValid) return []
    return collectCollapsiblePaths(parsed.value, { sortKeys, minDepth: 1 })
  }, [isValid, parsed.value, sortKeys])

  const displayedOutput = outputView === 'ts' ? tsOutput : formattedJson
  const plainOutputLines = useMemo(
    () => (displayedOutput ? displayedOutput.split('\n') : []),
    [displayedOutput],
  )

  const metrics = useMemo(() => {
    if (!isValid) return null
    return computeJsonMetrics(parsed.value, inputText, formattedJson)
  }, [isValid, parsed.value, inputText, formattedJson])

  // Record valid JSON payloads to localStorage history (max 10, deduplicated).
  useEffect(() => {
    if (!isValid || !metrics) return undefined
    const timer = setTimeout(() => {
      const meta = `${metrics.keyCount} ${metrics.keyCount === 1 ? 'key' : 'keys'} · ${formatBytes(metrics.inputBytes)}`
      setHistory(
        pushHistoryItem(FORMATTER_HISTORY_KEY, {
          raw: inputText,
          preview: buildPreviewSnippet(formattedJson || inputText),
          meta,
        }),
      )
    }, 500)
    return () => clearTimeout(timer)
  }, [isValid, inputText, formattedJson, metrics])

  const handleLoadHistoryItem = (item) => {
    setInputText(item.raw)
    setCollapsedPaths(new Set())
    setRepairFailed(false)
  }

  const handleRemoveHistoryItem = (id) => {
    setHistory(removeHistoryItem(FORMATTER_HISTORY_KEY, id))
  }

  const handleClearHistory = () => {
    setHistory(clearHistory(FORMATTER_HISTORY_KEY))
  }

  const handleLoadSample = () => {
    setInputText(SAMPLE_RAW)
    setIndentMode('2')
    setOutputView('json')
    setCollapsedPaths(new Set())
    setRepairFailed(false)
  }

  const handleClear = () => {
    setInputText('')
    setCollapsedPaths(new Set())
    setRepairFailed(false)
  }

  const handleApplyToInput = () => {
    if (!isValid) return
    setInputText(formattedJson)
  }

  const handleAutoFix = () => {
    try {
      const fixed = tryRepairJson(inputText)
      setRepairFailed(false)
      setInputText(fixed)
    } catch {
      setRepairFailed(true)
    }
  }

  const toggleNodePath = (path) => {
    setCollapsedPaths((prev) => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }

  const handleCollapseAll = () => {
    if (indentMode === 'min') setIndentMode('2')
    setCollapsedPaths(new Set(allCollapsiblePaths))
  }

  const handleExpandAll = () => {
    setCollapsedPaths(new Set())
  }

  const handleCopyOutput = async () => {
    if (!displayedOutput) return
    try {
      await navigator.clipboard.writeText(displayedOutput)
      setCopiedOutput(true)
      setTimeout(() => setCopiedOutput(false), 1200)
    } catch {
      // Ignore if clipboard API is unavailable.
    }
  }

  const handleDownloadOutput = () => {
    if (!displayedOutput) return
    const isTs = outputView === 'ts'
    const blob = new Blob([displayedOutput], {
      type: isTs ? 'text/typescript;charset=utf-8' : 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = isTs ? 'types.ts' : 'formatted.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const sizeDeltaLabel = useMemo(() => {
    if (!metrics || metrics.inputBytes === 0) return null
    const diff = metrics.outputBytes - metrics.inputBytes
    if (diff === 0) return 'Same size'
    const pct = Math.round((Math.abs(diff) / metrics.inputBytes) * 100)
    return diff < 0 ? `${pct}% smaller` : `${pct}% expanded`
  }, [metrics])

  const leftPane = (
    <JsonPane
      id="formatter-input"
      title="Input"
      accentRole="primary"
      value={inputText}
      parsed={parsed}
      placeholder='Paste raw, minified, or slightly broken JSON here…'
      onChange={(val) => {
        setInputText(val)
        setCollapsedPaths(new Set())
        setRepairFailed(false)
      }}
      onFormat={handleApplyToInput}
      onClear={handleClear}
    />
  )

  const rightPane = (
    <section
      className={`pane-card pane-secondary formatter-output-card ${justProcessed ? 'is-processed' : ''}`}
      aria-labelledby="formatter-output-label"
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot dot-${parsed.status}`}
            aria-hidden="true"
          />
          <span id="formatter-output-label" className="pane-label">
            Formatted Output
          </span>
          {isValid && (
            <span
              className={`processed-pill ${justProcessed ? 'is-fresh' : ''}`}
            >
              ✓ Ready
              {parsed.unescapedCount > 0
                ? ` · Unescaped (${parsed.unescapedCount})`
                : ''}
            </span>
          )}
          <div className="output-view-switch" role="group" aria-label="Output format">
            <button
              type="button"
              className={`pill-btn ${outputView === 'json' ? 'is-active' : ''}`}
              onClick={() => setOutputView('json')}
            >
              JSON
            </button>
            <button
              type="button"
              className={`pill-btn ${outputView === 'ts' ? 'is-active' : ''}`}
              onClick={() => setOutputView('ts')}
            >
              TypeScript
            </button>
          </div>
        </div>

        <div className="pane-actions">
          <button
            type="button"
            className="text-action"
            onClick={handleCopyOutput}
            disabled={!isValid}
          >
            {copiedOutput ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="text-action"
            onClick={handleDownloadOutput}
            disabled={!isValid}
          >
            Download
          </button>
        </div>
      </div>

      {outputView === 'json' && (
        <div className="formatter-subbar">
          <div className="indent-group" role="group" aria-label="Indentation">
            {INDENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pill-btn ${indentMode === opt.id ? 'is-active' : ''}`}
                onClick={() => setIndentMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              className={`pill-btn ${sortKeys ? 'is-active' : ''}`}
              onClick={() => setSortKeys((prev) => !prev)}
              aria-pressed={sortKeys}
            >
              Sort A–Z
            </button>
            <button
              type="button"
              className={`pill-btn ${autoUnescape ? 'is-active' : ''}`}
              onClick={() => setAutoUnescape((prev) => !prev)}
              aria-pressed={autoUnescape}
              title="Automatically unescape outer and nested escaped JSON strings"
            >
              Auto-Unescape
            </button>
          </div>

          {isValid && indentMode !== 'min' && allCollapsiblePaths.length > 0 && (
            <div className="collapse-actions">
              <button
                type="button"
                className="text-action"
                onClick={handleCollapseAll}
                disabled={collapsedPaths.size >= allCollapsiblePaths.length}
              >
                Collapse All
              </button>
              <button
                type="button"
                className="text-action"
                onClick={handleExpandAll}
                disabled={collapsedPaths.size === 0}
              >
                Expand All
              </button>
            </div>
          )}
        </div>
      )}

      <div className="formatter-output-viewport">
        {parsed.status === 'empty' ? (
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p>Paste JSON on the left to format and inspect.</p>
          </div>
        ) : parsed.status === 'invalid' ? (
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="scanning" size="lg" />
            <p className="formatter-error-title">Cannot format invalid JSON</p>
            <p className="formatter-error-hint">
              {repairFailed
                ? 'Could not auto-repair this syntax automatically. Check the highlighted line or quotes.'
                : 'Trailing commas, single quotes, unquoted keys, or comments? Try Auto-Fix.'}
            </p>
            {!repairFailed && (
              <button
                type="button"
                className="btn-solid"
                onClick={handleAutoFix}
              >
                Try Auto-Fix
              </button>
            )}
          </div>
        ) : collapsibleLines ? (
          <CollapsibleJsonLines
            lines={collapsibleLines}
            onTogglePath={toggleNodePath}
          />
        ) : (
          <div className="lines-track">
            {plainOutputLines.map((line, idx) => (
              <div key={idx} className="code-line">
                <span className="line-num">{idx + 1}</span>
                <span className="line-sign" />
                <code className="line-code">
                  {outputView === 'json'
                    ? renderSyntaxLine(line)
                    : line || '\u00A0'}
                </code>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )

  return (
    <div className="tool-workspace formatter-workspace">
      <header className="page-header">
        <div className="brand">
          <h1>JSON Formatter</h1>
          <p>Beautify, minify, collapse nested objects/arrays, or export TypeScript types.</p>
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
            {parsed.status === 'invalid' && (
              <button
                type="button"
                className="btn-ghost"
                onClick={handleAutoFix}
              >
                Auto-Fix
              </button>
            )}
            <button
              type="button"
              className="btn-ghost"
              onClick={handleClear}
              disabled={!inputText}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn-solid"
              onClick={handleApplyToInput}
              disabled={!isValid}
            >
              {indentMode === 'min' ? 'Minify Input' : 'Beautify Input'}
            </button>
          </div>
          {themeSlot && (
            <>
              <span className="header-divider" aria-hidden="true" />
              {themeSlot}
            </>
          )}
        </div>
      </header>

      <div className="workspace-with-history">
        <div className="workspace-main-split">
          <ResizableSplit
            left={leftPane}
            right={rightPane}
            defaultRatio={38}
            minRatio={18}
            maxRatio={76}
            ariaLabel="JSON formatter workspace"
          />
        </div>

        <HistoryDrawer
          items={history}
          currentRaw={inputText}
          onSelect={handleLoadHistoryItem}
          onRemove={handleRemoveHistoryItem}
          onClearAll={handleClearHistory}
          collapseKey="devkit.history.formatter.collapsed"
          emptyHint="Valid JSON payloads you format are saved here (up to 10)."
        />
      </div>

      {parsed.status !== 'empty' && (
        <section className="collapsed-summary compact-metrics" aria-label="JSON metrics">
          <div className="summary-left">
            <AnimatedJsonMascot mode={isValid ? 'happy' : 'scanning'} compact />
            <div className="summary-copy">
              <p className="summary-status-sub">
                <strong>{isValid ? 'Valid JSON' : 'Syntax Error'}</strong>
                {' · '}
                {isValid
                  ? outputView === 'ts'
                    ? 'Showing inferred TypeScript interfaces'
                    : `${indentMode === 'min' ? 'Minified' : indentMode === 'tab' ? 'Tab-indented' : `${indentMode}-space indented`}${sortKeys ? ' · sorted A–Z' : ''}${sizeDeltaLabel ? ` · ${sizeDeltaLabel}` : ''}`
                  : parsed.error}
              </p>
            </div>
          </div>

          {metrics && (
            <div className="summary-right">
              <div className="stat-grid">
                <div className="stat-item">
                  <span className="stat-val">{metrics.keyCount}</span>
                  <span className="stat-lbl">Keys</span>
                </div>
                <div className="stat-item">
                  <span className="stat-val">{metrics.maxDepth}</span>
                  <span className="stat-lbl">Depth</span>
                </div>
                <div className="stat-item">
                  <span className="stat-val">{formatBytes(metrics.inputBytes)}</span>
                  <span className="stat-lbl">Input</span>
                </div>
                <div className="stat-item">
                  <span className="stat-val val-added">
                    {formatBytes(metrics.outputBytes)}
                  </span>
                  <span className="stat-lbl">Output</span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default JsonFormatterTool
