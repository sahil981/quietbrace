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
  pushHistoryItem,
  removeHistoryItem,
  useProcessedPulse,
} from '../../../shared'
import {
  collectJsonlColumns,
  formatTableCell,
  parseJsonlInput,
  summarizeJsonlRecord,
} from '../utils/jsonlParser'

const JSONL_HISTORY_KEY = 'devkit.history.jsonl.v1'

const SAMPLE_JSONL = [
  '{"id":101,"timestamp":"2026-12-11T09:12:04Z","level":"info","service":"auth-api","latencyMs":24,"user":{"id":"u_19","plan":"pro"},"tags":["login","passkey"]}',
  '{"id":102,"timestamp":"2026-12-11T09:12:19Z","level":"warn","service":"billing","latencyMs":182,"user":{"id":"u_42","plan":"team"},"retry":{"attempt":2,"backoffMs":500}}',
  '{"id":103,"timestamp":"2026-12-11T09:13:02Z","level":"error","service":"checkout","latencyMs":940,"error":{"code":"GATEWAY_TIMEOUT","retryable":true},"items":[{"sku":"PRO-YR","qty":1}]}',
  '{"id":104,"timestamp":"2026-12-11T09:13:45Z","level":"info","service":"webhooks","latencyMs":15,"delivery":{"status":200,"region":"us-east"}}',
].join('\n')

const INDENT_OPTIONS = [
  { id: '2', label: '2 sp' },
  { id: '4', label: '4 sp' },
]

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

function JsonlRecordCard({
  record,
  indentMode,
  sortKeys,
  isRecordCollapsed,
  onToggleRecord,
}) {
  const [nestedCollapsed, setNestedCollapsed] = useState(() => new Set())
  const [copied, setCopied] = useState(false)

  const lines = useMemo(() => {
    if (record.status !== 'valid' || isRecordCollapsed) return []
    return buildCollapsibleJsonLines(record.value, {
      indentMode,
      sortKeys,
      collapsedPaths: nestedCollapsed,
    })
  }, [record.status, record.value, isRecordCollapsed, indentMode, sortKeys, nestedCollapsed])

  const toggleNested = (path) => {
    setNestedCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }

  const handleCopyRecord = async () => {
    const text =
      record.status === 'valid'
        ? JSON.stringify(record.value, null, indentMode === '4' ? 4 : 2)
        : record.raw
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      // Ignore if clipboard API is unavailable.
    }
  }

  return (
    <article
      className={`jsonl-record-card ${record.status === 'invalid' ? 'is-record-error' : ''}`}
    >
      <header className="jsonl-record-head">
        <div className="jsonl-record-id">
          <button
            type="button"
            className="tree-toggle-btn"
            onClick={() => onToggleRecord(record.lineNumber)}
            aria-expanded={!isRecordCollapsed}
            aria-label={
              isRecordCollapsed
                ? `Expand line ${record.lineNumber}`
                : `Collapse line ${record.lineNumber}`
            }
          >
            {isRecordCollapsed ? '▸' : '▾'}
          </button>
          <span className="jsonl-line-badge">Line {record.lineNumber}</span>
          {record.status === 'valid' ? (
            <span className="jsonl-record-preview">
              {summarizeJsonlRecord(record.value)}
            </span>
          ) : (
            <span className="jsonl-error-tag">Syntax Error</span>
          )}
        </div>

        <button
          type="button"
          className="text-action"
          onClick={handleCopyRecord}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </header>

      {!isRecordCollapsed && (
        <div className="jsonl-record-body">
          {record.status === 'valid' ? (
            <CollapsibleJsonLines lines={lines} onTogglePath={toggleNested} />
          ) : (
            <div className="jsonl-record-err-box">
              <p className="jsonl-err-msg">{record.error}</p>
              <pre className="jsonl-err-raw">{record.raw}</pre>
            </div>
          )}
        </div>
      )}
    </article>
  )
}

/**
 * JSONL Viewer with a draggable horizontal split between JSONL Input and Stream Viewer,
 * supporting Stream, Table, and JSON Array views.
 */
function JsonlViewerTool({ themeSlot }) {
  const [inputText, setInputText] = useState('')
  const [viewMode, setViewMode] = useState('stream')
  const [indentMode, setIndentMode] = useState('2')
  const [sortKeys, setSortKeys] = useState(false)
  const [autoUnescape, setAutoUnescape] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [collapsedRecords, setCollapsedRecords] = useState(() => new Set())
  const [arrayCollapsedPaths, setArrayCollapsedPaths] = useState(() => new Set())
  const [copiedAll, setCopiedAll] = useState(false)
  const [history, setHistory] = useState(() => loadHistory(JSONL_HISTORY_KEY))

  const parsed = useMemo(
    () => parseJsonlInput(inputText, { autoUnescape }),
    [inputText, autoUnescape],
  )
  const hasRecords = parsed.totalCount > 0
  const justProcessed = useProcessedPulse(hasRecords ? inputText : '')

  const filteredRecords = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase()
    return parsed.records.filter((rec) => {
      if (statusFilter === 'valid' && rec.status !== 'valid') return false
      if (statusFilter === 'invalid' && rec.status !== 'invalid') return false
      if (needle) {
        const lineMatch = `line ${rec.lineNumber}`.includes(needle)
        const rawMatch = rec.raw.toLowerCase().includes(needle)
        if (!lineMatch && !rawMatch) return false
      }
      return true
    })
  }, [parsed.records, statusFilter, searchQuery])

  const validValues = useMemo(
    () =>
      filteredRecords
        .filter((r) => r.status === 'valid')
        .map((r) => r.value),
    [filteredRecords],
  )

  const tableColumns = useMemo(
    () => (viewMode === 'table' ? collectJsonlColumns(filteredRecords) : []),
    [viewMode, filteredRecords],
  )

  const arrayLines = useMemo(() => {
    if (viewMode !== 'array' || validValues.length === 0) return []
    return buildCollapsibleJsonLines(validValues, {
      indentMode,
      sortKeys,
      collapsedPaths: arrayCollapsedPaths,
    })
  }, [viewMode, validValues, indentMode, sortKeys, arrayCollapsedPaths])

  const allArrayPaths = useMemo(() => {
    if (viewMode !== 'array' || validValues.length === 0) return []
    return collectCollapsiblePaths(validValues, { sortKeys, minDepth: 1 })
  }, [viewMode, validValues, sortKeys])

  const byteSize = useMemo(
    () => new TextEncoder().encode(inputText).length,
    [inputText],
  )

  // Save valid JSONL streams to localStorage history (max 10, deduplicated).
  useEffect(() => {
    if (parsed.validCount === 0) return undefined
    const timer = setTimeout(() => {
      const meta = `${parsed.validCount} ${parsed.validCount === 1 ? 'record' : 'records'} · ${formatBytes(byteSize)}`
      setHistory(
        pushHistoryItem(JSONL_HISTORY_KEY, {
          raw: inputText,
          preview: buildPreviewSnippet(inputText),
          meta,
        }),
      )
    }, 500)
    return () => clearTimeout(timer)
  }, [parsed.validCount, inputText, byteSize])

  const handleLoadHistoryItem = (item) => {
    setInputText(item.raw)
    setCollapsedRecords(new Set())
    setArrayCollapsedPaths(new Set())
    setStatusFilter('all')
    setSearchQuery('')
  }

  const handleRemoveHistoryItem = (id) => {
    setHistory(removeHistoryItem(JSONL_HISTORY_KEY, id))
  }

  const handleClearHistory = () => {
    setHistory(clearHistory(JSONL_HISTORY_KEY))
  }

  const handleLoadSample = () => {
    setInputText(SAMPLE_JSONL)
    setCollapsedRecords(new Set())
    setArrayCollapsedPaths(new Set())
    setStatusFilter('all')
    setSearchQuery('')
  }

  const handleClear = () => {
    setInputText('')
    setCollapsedRecords(new Set())
    setArrayCollapsedPaths(new Set())
    setSearchQuery('')
    setStatusFilter('all')
  }

  const toggleRecord = (lineNumber) => {
    setCollapsedRecords((prev) => {
      const next = new Set(prev)
      if (next.has(lineNumber)) {
        next.delete(lineNumber)
      } else {
        next.add(lineNumber)
      }
      return next
    })
  }

  const toggleArrayPath = (path) => {
    setArrayCollapsedPaths((prev) => {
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
    if (viewMode === 'array') {
      setArrayCollapsedPaths(new Set(allArrayPaths))
    } else {
      setCollapsedRecords(new Set(filteredRecords.map((r) => r.lineNumber)))
    }
  }

  const handleExpandAll = () => {
    if (viewMode === 'array') {
      setArrayCollapsedPaths(new Set())
    } else {
      setCollapsedRecords(new Set())
    }
  }

  const getExportText = () => {
    if (viewMode === 'array') {
      return JSON.stringify(validValues, null, indentMode === '4' ? 4 : 2)
    }
    return parsed.records
      .filter((r) => r.status === 'valid')
      .map((r) => JSON.stringify(r.value))
      .join('\n')
  }

  const handleCopyAll = async () => {
    if (parsed.validCount === 0) return
    try {
      await navigator.clipboard.writeText(getExportText())
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 1200)
    } catch {
      // Ignore if clipboard API is unavailable.
    }
  }

  const handleDownload = () => {
    if (parsed.validCount === 0) return
    const isArray = viewMode === 'array'
    const blob = new Blob([getExportText()], {
      type: isArray
        ? 'application/json;charset=utf-8'
        : 'application/x-ndjson;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = isArray ? 'records.json' : 'records.jsonl'
    link.click()
    URL.revokeObjectURL(url)
  }

  const summaryText = hasRecords
    ? parsed.invalidCount > 0
      ? `${parsed.validCount} valid · ${parsed.invalidCount} err`
      : `${parsed.totalCount} ${parsed.totalCount === 1 ? 'line' : 'lines'}`
    : null

  const allCollapsed =
    viewMode === 'array'
      ? allArrayPaths.length > 0 && arrayCollapsedPaths.size >= allArrayPaths.length
      : filteredRecords.length > 0 &&
        filteredRecords.every((r) => collapsedRecords.has(r.lineNumber))

  const noneCollapsed =
    viewMode === 'array'
      ? arrayCollapsedPaths.size === 0
      : collapsedRecords.size === 0

  const leftPane = (
    <JsonPane
      id="jsonl-input"
      title="JSONL Input"
      accentRole="primary"
      value={inputText}
      parsed={parsed}
      summaryText={summaryText}
      fileAccept=".jsonl,.ndjson,.json,.txt,application/json,text/plain"
      dropLabel="Drop JSONL file"
      placeholder={'Paste one JSON object per line…\n{"id": 1, "event": "open"}\n{"id": 2, "event": "click"}'}
      onChange={(val) => {
        setInputText(val)
        setCollapsedRecords(new Set())
        setArrayCollapsedPaths(new Set())
      }}
      onClear={handleClear}
    />
  )

  const rightPane = (
    <section
      className={`pane-card pane-secondary formatter-output-card ${justProcessed ? 'is-processed' : ''}`}
      aria-labelledby="jsonl-output-label"
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot dot-${parsed.status}`}
            aria-hidden="true"
          />
          <span id="jsonl-output-label" className="pane-label">
            Stream Viewer
          </span>
          {hasRecords && (
            <span
              className={`processed-pill ${justProcessed ? 'is-fresh' : ''}`}
            >
              ✓ {parsed.validCount} parsed
              {parsed.unescapedCount > 0
                ? ` · Unescaped (${parsed.unescapedCount})`
                : ''}
            </span>
          )}
          <div
            className="output-view-switch"
            role="group"
            aria-label="JSONL view mode"
          >
            <button
              type="button"
              className={`pill-btn ${viewMode === 'stream' ? 'is-active' : ''}`}
              onClick={() => setViewMode('stream')}
            >
              Stream
            </button>
            <button
              type="button"
              className={`pill-btn ${viewMode === 'table' ? 'is-active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              Table
            </button>
            <button
              type="button"
              className={`pill-btn ${viewMode === 'array' ? 'is-active' : ''}`}
              onClick={() => setViewMode('array')}
            >
              JSON Array
            </button>
          </div>
        </div>

        <div className="pane-actions">
          <button
            type="button"
            className="text-action"
            onClick={handleCopyAll}
            disabled={parsed.validCount === 0}
          >
            {copiedAll
              ? 'Copied'
              : viewMode === 'array'
                ? 'Copy JSON'
                : 'Copy JSONL'}
          </button>
          <button
            type="button"
            className="text-action"
            onClick={handleDownload}
            disabled={parsed.validCount === 0}
          >
            Download
          </button>
        </div>
      </div>

      <div className="formatter-subbar jsonl-subbar">
        <div className="jsonl-filter-row">
          <input
            type="search"
            className="jsonl-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter lines or values…"
            aria-label="Filter JSONL records"
          />
          <div className="indent-group" role="group" aria-label="Filter by status">
            <button
              type="button"
              className={`pill-btn ${statusFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All ({parsed.totalCount})
            </button>
            <button
              type="button"
              className={`pill-btn ${statusFilter === 'valid' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('valid')}
            >
              Valid ({parsed.validCount})
            </button>
            {parsed.invalidCount > 0 && (
              <button
                type="button"
                className={`pill-btn ${statusFilter === 'invalid' ? 'is-active' : ''}`}
                onClick={() => setStatusFilter('invalid')}
              >
                Errors ({parsed.invalidCount})
              </button>
            )}
          </div>
        </div>

        {viewMode !== 'table' && hasRecords && (
          <div className="jsonl-view-actions">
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

            <div className="collapse-actions">
              <button
                type="button"
                className="text-action"
                onClick={handleCollapseAll}
                disabled={allCollapsed}
              >
                Collapse All
              </button>
              <button
                type="button"
                className="text-action"
                onClick={handleExpandAll}
                disabled={noneCollapsed}
              >
                Expand All
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="formatter-output-viewport">
        {!hasRecords ? (
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p>
              Paste or drop a <code>.jsonl</code> / <code>.ndjson</code> stream
              on the left to inspect every record.
            </p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="formatter-empty">
            <p>No JSONL records match your current filter.</p>
          </div>
        ) : viewMode === 'stream' ? (
          <div className="jsonl-stream-list">
            {filteredRecords.map((rec) => (
              <JsonlRecordCard
                key={rec.lineNumber}
                record={rec}
                indentMode={indentMode}
                sortKeys={sortKeys}
                isRecordCollapsed={collapsedRecords.has(rec.lineNumber)}
                onToggleRecord={toggleRecord}
              />
            ))}
          </div>
        ) : viewMode === 'table' ? (
          tableColumns.length === 0 ? (
            <div className="formatter-empty">
              <p>Table view requires valid JSON object lines.</p>
            </div>
          ) : (
            <div className="jsonl-table-wrap">
              <table className="jsonl-table">
                <thead>
                  <tr>
                    <th>#</th>
                    {tableColumns.map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords
                    .filter((r) => r.status === 'valid')
                    .map((rec) => (
                      <tr key={rec.lineNumber}>
                        <td className="jsonl-table-num">{rec.lineNumber}</td>
                        {tableColumns.map((col) => (
                          <td key={col}>
                            {formatTableCell(
                              typeof rec.value === 'object' &&
                                rec.value !== null
                                ? rec.value[col]
                                : undefined,
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )
        ) : validValues.length === 0 ? (
          <div className="formatter-empty">
            <p>No valid JSON records to display as an array.</p>
          </div>
        ) : (
          <CollapsibleJsonLines
            lines={arrayLines}
            onTogglePath={toggleArrayPath}
          />
        )}
      </div>
    </section>
  )

  return (
    <div className="tool-workspace formatter-workspace">
      <header className="page-header">
        <div className="brand">
          <h1>JSONL Viewer</h1>
          <p>Inspect newline-delimited JSON streams line by line, in a table, or as an array.</p>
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
              onClick={handleClear}
              disabled={!inputText}
            >
              Clear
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
            ariaLabel="JSONL viewer workspace"
          />
        </div>

        <HistoryDrawer
          items={history}
          currentRaw={inputText}
          onSelect={handleLoadHistoryItem}
          onRemove={handleRemoveHistoryItem}
          onClearAll={handleClearHistory}
          collapseKey="devkit.history.jsonl.collapsed"
          emptyHint="Valid JSONL streams you format are saved here (up to 10)."
        />
      </div>

      {hasRecords && (
        <section className="collapsed-summary compact-metrics" aria-label="JSONL stream metrics">
          <div className="summary-left">
            <AnimatedJsonMascot
              mode={parsed.invalidCount === 0 ? 'happy' : 'scanning'}
              compact
            />
            <div className="summary-copy">
              <p className="summary-status-sub">
                <strong>
                  {parsed.invalidCount === 0
                    ? `${parsed.totalCount} Valid ${parsed.totalCount === 1 ? 'Record' : 'Records'}`
                    : `${parsed.validCount} Valid · ${parsed.invalidCount} Errors`}
                </strong>
                {' · '}
                {parsed.invalidCount === 0
                  ? 'Drag the center divider to resize input and viewer width'
                  : parsed.error}
              </p>
            </div>
          </div>

          <div className="summary-right">
            <div className="stat-grid">
              <div className="stat-item">
                <span className="stat-val">{parsed.totalCount}</span>
                <span className="stat-lbl">Lines</span>
              </div>
              <div className="stat-item">
                <span className="stat-val val-added">{parsed.validCount}</span>
                <span className="stat-lbl">Valid</span>
              </div>
              <div className="stat-item">
                <span className="stat-val val-removed">
                  {parsed.invalidCount}
                </span>
                <span className="stat-lbl">Errors</span>
              </div>
              <div className="stat-item">
                <span className="stat-val">{formatBytes(byteSize)}</span>
                <span className="stat-lbl">Size</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default JsonlViewerTool
