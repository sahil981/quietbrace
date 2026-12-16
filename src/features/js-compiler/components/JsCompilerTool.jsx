import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatedJsonMascot,
  ResizableSplit,
  renderSyntaxLine,
  useProcessedPulse,
} from '../../../shared'
import {
  applyCompletion,
  getAutocompleteContext,
  handleAutoPairBackspace,
  handleAutoPairKey,
  handleSmartEnter,
} from '../utils/jsAutocomplete'
import { executeJavaScript } from '../utils/jsRunner'
import { highlightJavaScript } from '../utils/jsSyntax'

const SAMPLE_JS = `// Modern JavaScript & async/await supported in an isolated Web Worker
const users = [
  { id: 1, name: 'Maya', role: 'admin', score: 94 },
  { id: 2, name: 'Liam', role: 'editor', score: 82 },
  { id: 3, name: 'Zoe', role: 'viewer', score: 71 },
];

const activeAdmins = users
  .filter((u) => u.score >= 80)
  .map(({ id, name, role }) => ({ id, name, role }));

console.log('Filtered users:', activeAdmins);
console.info('Total processed:', users.length);

const sum = users.reduce((acc, u) => acc + u.score, 0);
console.log('Average score:', Number((sum / users.length).toFixed(1)));

return { count: activeAdmins.length, average: Number((sum / users.length).toFixed(1)) };`

function renderConsoleValue(item, idx) {
  if (item.kind === 'json') {
    const lines = item.text.split('\n')
    return (
      <div key={idx} className="js-json-block">
        {lines.map((line, lineIdx) => (
          <div key={lineIdx} className="js-json-line">
            {renderSyntaxLine(line)}
          </div>
        ))}
      </div>
    )
  }

  return (
    <span key={idx} className={`js-val js-val-${item.valueType}`}>
      {item.text}
    </span>
  )
}

const AC_KIND_LABELS = {
  keyword: 'kw',
  function: 'fn',
  method: 'fn',
  class: 'cls',
  builtin: 'obj',
  var: 'var',
  prop: 'prop',
  snippet: 'snip',
}

let measureCanvas = null

function measureMonoTextWidth(text, font) {
  if (typeof document === 'undefined') return text.length * 8
  if (!measureCanvas) {
    measureCanvas = document.createElement('canvas')
  }
  const ctx = measureCanvas.getContext('2d')
  if (!ctx) return text.length * 8
  ctx.font = font
  return ctx.measureText(text).width
}

function computeCaretCoords(textarea, text, cursorPos, itemCount) {
  if (!textarea) return { top: 28, left: 14 }
  const style = window.getComputedStyle(textarea)
  const fontSize = parseFloat(style.fontSize) || 13
  const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.5
  const paddingTop = parseFloat(style.paddingTop) || 12
  const paddingLeft = parseFloat(style.paddingLeft) || 14
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`

  const before = text.slice(0, cursorPos)
  const lines = before.split('\n')
  const lineIndex = Math.max(0, lines.length - 1)
  const colText = lines[lineIndex].replace(/\t/g, '  ')
  const textWidth = measureMonoTextWidth(colText, font)

  const menuWidth = 268
  const estHeight = Math.min(itemCount, 6) * 28 + 26
  const rawLeft = paddingLeft + textWidth - textarea.scrollLeft
  const maxLeft = Math.max(8, textarea.clientWidth - menuWidth - 8)
  const left = Math.max(8, Math.min(rawLeft, maxLeft))

  const caretBottom = paddingTop + (lineIndex + 1) * lineHeight - textarea.scrollTop + 4
  const caretTop = paddingTop + lineIndex * lineHeight - textarea.scrollTop
  const fitsBelow = caretBottom + estHeight <= textarea.clientHeight - 4

  const top = fitsBelow
    ? Math.max(4, caretBottom)
    : Math.max(4, caretTop - estHeight - 4)

  return { top, left }
}

/**
 * Sandboxed JavaScript Compiler / Runner with syntax highlighting, autocomplete,
 * auto-pairing, console output, timing telemetry, and draggable horizontal split.
 */
function JsCompilerTool({ themeSlot }) {
  const gutterRef = useRef(null)
  const highlightRef = useRef(null)
  const editorRef = useRef(null)
  const acListRef = useRef(null)
  const fileInputRef = useRef(null)
  const runIdRef = useRef(0)

  const [code, setCode] = useState('')
  const [autoRun, setAutoRun] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [result, setResult] = useState(null)
  const [runCounter, setRunCounter] = useState(0)
  const [logFilter, setLogFilter] = useState('all')
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedOut, setCopiedOut] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [acState, setAcState] = useState(null)
  const [acIndex, setAcIndex] = useState(0)
  const [acCoords, setAcCoords] = useState({ top: 28, left: 14 })

  const justRan = useProcessedPulse(runCounter)
  const lineCount = code ? code.split('\n').length : 1

  const runCode = async (sourceCode = code) => {
    const trimmed = sourceCode.trim()
    if (!trimmed) {
      setResult(null)
      return
    }

    const currentRunId = (runIdRef.current += 1)
    setIsRunning(true)
    const res = await executeJavaScript(sourceCode, { timeoutMs: 3000 })
    if (runIdRef.current !== currentRunId) return

    setIsRunning(false)
    setResult(res)
    setRunCounter((c) => c + 1)
  }

  useEffect(() => {
    if (!autoRun || !code.trim()) return undefined
    const timer = setTimeout(() => {
      runCode(code)
    }, 550)
    return () => clearTimeout(timer)
  }, [autoRun, code]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!acState || !acListRef.current) return
    const activeEl = acListRef.current.children[acIndex]
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' })
    }
  }, [acIndex, acState])

  const updateAutocomplete = (sourceText, cursorPos, options = {}) => {
    const nextCtx = getAutocompleteContext(sourceText, cursorPos, options)
    if (!nextCtx) {
      setAcState(null)
      setAcIndex(0)
      return
    }
    setAcCoords(computeCaretCoords(editorRef.current, sourceText, cursorPos, nextCtx.items.length))
    setAcState(nextCtx)
    setAcIndex(0)
  }

  const acceptCompletion = (item) => {
    if (!acState || !item) return
    const { nextCode, cursorPos } = applyCompletion(code, acState, item)
    setCode(nextCode)
    setAcState(null)
    setAcIndex(0)
    requestAnimationFrame(() => {
      const target = editorRef.current
      if (!target) return
      target.focus()
      target.selectionStart = cursorPos
      target.selectionEnd = cursorPos
    })
  }

  const setCodeWithSelection = (nextCode, selStart, selEnd = selStart, reopenAc = false) => {
    setCode(nextCode)
    if (!reopenAc) {
      setAcState(null)
      setAcIndex(0)
    }
    requestAnimationFrame(() => {
      const target = editorRef.current
      if (!target) return
      target.selectionStart = selStart
      target.selectionEnd = selEnd
      if (reopenAc) {
        updateAutocomplete(nextCode, selEnd)
      }
    })
  }

  const handleLoadSample = () => {
    setCode(SAMPLE_JS)
    setLogFilter('all')
    setAcState(null)
    runCode(SAMPLE_JS)
  }

  const handleClear = () => {
    runIdRef.current += 1
    setIsRunning(false)
    setCode('')
    setResult(null)
    setLogFilter('all')
    setAcState(null)
  }

  const handleCopyCode = async () => {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 1200)
    } catch {
      // Ignore if clipboard is unavailable.
    }
  }

  const handleCopyOutput = async () => {
    if (!result) return
    const lines = result.entries.map(
      (e) =>
        `[${e.level.toUpperCase()}] ${e.items.map((i) => i.text).join(' ')}`,
    )
    if (result.hasReturn && result.returnItem) {
      lines.push(`[RETURN] ${result.returnItem.text}`)
    }
    if (!result.ok && result.error) {
      lines.push(`[ERROR] ${result.error.name}: ${result.error.message}`)
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopiedOut(true)
      setTimeout(() => setCopiedOut(false), 1200)
    } catch {
      // Ignore if clipboard is unavailable.
    }
  }

  const handleEditorKeyDown = (e) => {
    const target = e.target
    const start = target.selectionStart
    const end = target.selectionEnd

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      setAcState(null)
      runCode(code)
      return
    }

    if ((e.ctrlKey || e.metaKey) && (e.code === 'Space' || e.key === ' ')) {
      e.preventDefault()
      updateAutocomplete(code, start, { force: true })
      return
    }

    if (acState && acState.items.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setAcIndex((prev) => (prev + 1) % acState.items.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setAcIndex((prev) => (prev - 1 + acState.items.length) % acState.items.length)
        return
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault()
        acceptCompletion(acState.items[acIndex] || acState.items[0])
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setAcState(null)
        setAcIndex(0)
        return
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
        setAcState(null)
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault()
      setCodeWithSelection(`${code.slice(0, start)}  ${code.slice(end)}`, start + 2)
      return
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const res = handleSmartEnter(code, start, end)
      setCodeWithSelection(res.nextCode, res.cursorPos)
      return
    }

    if (e.key === 'Backspace') {
      const pairDelete = handleAutoPairBackspace(code, start, end)
      if (pairDelete) {
        e.preventDefault()
        setCodeWithSelection(pairDelete.nextCode, pairDelete.cursorPos)
      }
      return
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
      const pair = handleAutoPairKey(code, start, end, e.key)
      if (pair) {
        e.preventDefault()
        setCodeWithSelection(pair.nextCode, pair.cursorStart, pair.cursorEnd)
      }
    }
  }

  const handleEditorChange = (e) => {
    const nextValue = e.target.value
    const cursorPos = e.target.selectionStart
    setCode(nextValue)
    updateAutocomplete(nextValue, cursorPos)
  }

  const readFileText = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCode(reader.result)
      }
    }
    reader.readAsText(file)
  }

  const counts = useMemo(() => {
    if (!result) return { logs: 0, warns: 0, errors: 0 }
    let logs = 0
    let warns = 0
    let errors = result.ok ? 0 : 1
    for (const entry of result.entries) {
      if (entry.level === 'warn') warns += 1
      else if (entry.level === 'error') errors += 1
      else logs += 1
    }
    return { logs, warns, errors }
  }, [result])

  const filteredEntries = useMemo(() => {
    if (!result) return []
    return result.entries.filter((entry) => {
      if (logFilter === 'logs') return entry.level === 'log' || entry.level === 'info'
      if (logFilter === 'errors') return entry.level === 'error' || entry.level === 'warn'
      return true
    })
  }, [result, logFilter])

  const highlightedCode = useMemo(() => highlightJavaScript(code), [code])

  const editorStatus = !code.trim()
    ? 'empty'
    : result
      ? result.ok
        ? 'valid'
        : 'invalid'
      : 'empty'

  const leftPane = (
    <section
      className={`pane-card pane-primary ${dragging ? 'is-dragging' : ''} ${editorStatus === 'invalid' ? 'is-invalid' : ''}`}
      aria-labelledby="js-editor-label"
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        readFileText(e.dataTransfer?.files?.[0])
      }}
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span className={`status-dot dot-${editorStatus}`} aria-hidden="true" />
          <label id="js-editor-label" htmlFor="js-editor" className="pane-label">
            Script
          </label>
          <span className="pane-meta">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>
        </div>

        <div className="pane-actions">
          <button
            type="button"
            className={`pill-btn ${autoRun ? 'is-active' : ''}`}
            onClick={() => setAutoRun((prev) => !prev)}
            aria-pressed={autoRun}
            title="Automatically run code after typing"
          >
            Auto-run
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".js,.mjs,.txt,text/javascript,text/plain"
            className="sr-only"
            onChange={(e) => {
              readFileText(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button
            type="button"
            className="text-action"
            onClick={() => fileInputRef.current?.click()}
          >
            Import
          </button>
          <button
            type="button"
            className="text-action"
            onClick={handleCopyCode}
            disabled={!code}
          >
            {copiedCode ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="text-action"
            onClick={handleClear}
            disabled={!code}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="editor-wrap">
        <div ref={gutterRef} className="editor-gutter" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, idx) => (
            <span key={idx + 1}>{idx + 1}</span>
          ))}
        </div>
        <div className="js-editor-stage">
          <pre
            ref={highlightRef}
            className="js-highlight-layer"
            aria-hidden="true"
          >
            {highlightedCode}
            {'\n'}
          </pre>
          <textarea
            ref={editorRef}
            id="js-editor"
            className="editor-textarea js-input-layer"
            value={code}
            onChange={handleEditorChange}
            onKeyDown={handleEditorKeyDown}
            onClick={() => setAcState(null)}
            onBlur={() => setAcState(null)}
            onScroll={(e) => {
              if (gutterRef.current) {
                gutterRef.current.scrollTop = e.target.scrollTop
              }
              if (highlightRef.current) {
                highlightRef.current.scrollTop = e.target.scrollTop
                highlightRef.current.scrollLeft = e.target.scrollLeft
              }
              if (acState) {
                setAcState(null)
              }
            }}
            placeholder={'// Write JavaScript here · Ctrl+Space for autocomplete · Ctrl+Enter to run\nconsole.log("Hello, JsonDev!");'}
            spellCheck={false}
          />
          {acState && acState.items.length > 0 && (
            <div
              className="js-ac-menu"
              role="listbox"
              aria-label="JavaScript autocomplete suggestions"
              style={{ top: `${acCoords.top}px`, left: `${acCoords.left}px` }}
            >
              <div ref={acListRef} className="js-ac-list">
                {acState.items.map((item, idx) => {
                  const isActive = idx === acIndex
                  const badge = AC_KIND_LABELS[item.kind] || 'id'
                  return (
                    <button
                      key={`${item.kind}-${item.label}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`js-ac-item ${isActive ? 'is-selected' : ''}`}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        acceptCompletion(item)
                      }}
                    >
                      <span className={`js-ac-badge js-ac-kind-${item.kind}`}>
                        {badge}
                      </span>
                      <span className="js-ac-label">{item.label}</span>
                      {item.detail && (
                        <span className="js-ac-detail">{item.detail}</span>
                      )}
                    </button>
                  )
                })}
              </div>
              <div className="js-ac-hint">
                <span>↑↓ select</span>
                <span>Tab / Enter accept</span>
                <span>Esc</span>
              </div>
            </div>
          )}
        </div>
        {dragging && <div className="drop-mask">Drop JS file</div>}
      </div>
    </section>
  )

  const rightPane = (
    <section
      className="pane-card pane-secondary formatter-output-card"
      aria-labelledby="js-console-label"
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot dot-${result ? (result.ok ? 'valid' : 'invalid') : 'empty'}`}
            aria-hidden="true"
          />
          <span id="js-console-label" className="pane-label">
            Console
          </span>
          {result && (
            <span
              className={`processed-pill ${justRan ? 'is-fresh' : ''} ${!result.ok ? 'is-err-pill' : ''}`}
            >
              {result.ok
                ? `✓ ${result.durationMs.toFixed(1)}ms`
                : `✕ ${result.error?.name || 'Error'}`}
            </span>
          )}
        </div>

        <div className="pane-actions">
          <button
            type="button"
            className="text-action"
            onClick={handleCopyOutput}
            disabled={!result}
          >
            {copiedOut ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="text-action"
            onClick={() => setResult(null)}
            disabled={!result}
          >
            Clear
          </button>
        </div>
      </div>

      {result && (
        <div className="formatter-subbar">
          <div className="indent-group" role="group" aria-label="Filter console output">
            <button
              type="button"
              className={`pill-btn ${logFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setLogFilter('all')}
            >
              All ({result.entries.length})
            </button>
            <button
              type="button"
              className={`pill-btn ${logFilter === 'logs' ? 'is-active' : ''}`}
              onClick={() => setLogFilter('logs')}
            >
              Logs ({counts.logs})
            </button>
            {(counts.warns > 0 || counts.errors > 0) && (
              <button
                type="button"
                className={`pill-btn ${logFilter === 'errors' ? 'is-active' : ''}`}
                onClick={() => setLogFilter('errors')}
              >
                Warn/Err ({counts.warns + counts.errors})
              </button>
            )}
          </div>
          <span className="pane-meta">Sandboxed Web Worker</span>
        </div>
      )}

      <div className="formatter-output-viewport js-console-viewport">
        {!result ? (
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p>
              Write JavaScript on the left and click <strong>Run</strong> (or
              press <code>Ctrl+Enter</code>).
            </p>
          </div>
        ) : (
          <div className="js-console-list">
            {filteredEntries.map((entry, idx) => (
              <div
                key={idx}
                className={`js-console-row level-${entry.level}`}
              >
                <span className="js-row-index">{idx + 1}</span>
                <span className={`js-level-tag level-tag-${entry.level}`}>
                  {entry.level.toUpperCase()}
                </span>
                <div className="js-row-values">
                  {entry.items.map((item, itemIdx) =>
                    renderConsoleValue(item, itemIdx),
                  )}
                </div>
              </div>
            ))}

            {result.ok && result.hasReturn && result.returnItem && (
              <div className="js-console-row level-return">
                <span className="js-row-index">↳</span>
                <span className="js-level-tag level-tag-return">RETURN</span>
                <div className="js-row-values">
                  {renderConsoleValue(result.returnItem, 0)}
                </div>
              </div>
            )}

            {!result.ok && result.error && (
              <div className="js-console-row level-error">
                <span className="js-row-index">!</span>
                <span className="js-level-tag level-tag-error">
                  {result.error.name}
                </span>
                <div className="js-row-values">
                  <span className="js-val js-val-error">
                    {result.error.message}
                  </span>
                </div>
              </div>
            )}

            {result.ok &&
              filteredEntries.length === 0 &&
              !result.hasReturn && (
                <div className="formatter-empty">
                  <p>
                    Script completed in {result.durationMs.toFixed(1)}ms with no
                    console output.
                  </p>
                </div>
              )}
          </div>
        )}
      </div>
    </section>
  )

  return (
    <div className="tool-workspace formatter-workspace">
      <header className="page-header">
        <div className="brand">
          <h1>JS Compiler</h1>
          <p>Execute modern JavaScript and async code safely in a local sandbox.</p>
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
              disabled={!code && !result}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn-solid"
              onClick={() => runCode(code)}
              disabled={!code.trim() || isRunning}
              title="Run script (Ctrl+Enter)"
            >
              {isRunning ? 'Running…' : 'Run'}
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

      <ResizableSplit
        left={leftPane}
        right={rightPane}
        defaultRatio={45}
        minRatio={18}
        maxRatio={76}
        storageKey="devkit.split.js"
        ariaLabel="JavaScript compiler workspace"
      />

      {result && (
        <section className="collapsed-summary compact-metrics" aria-label="Execution summary">
          <div className="summary-left">
            <AnimatedJsonMascot mode={result.ok ? 'happy' : 'scanning'} compact />
            <div className="summary-copy">
              <p className="summary-status-sub">
                <strong>{result.ok ? 'Execution Succeeded' : 'Execution Failed'}</strong>
                {' · '}
                {result.ok
                  ? `Completed in ${result.durationMs.toFixed(1)}ms inside isolated Web Worker`
                  : `${result.error?.name}: ${result.error?.message}`}
              </p>
            </div>
          </div>

          <div className="summary-right">
            <div className="stat-grid">
              <div className="stat-item">
                <span className="stat-val">{counts.logs}</span>
                <span className="stat-lbl">Logs</span>
              </div>
              <div className="stat-item">
                <span className="stat-val val-changed">{counts.warns}</span>
                <span className="stat-lbl">Warn</span>
              </div>
              <div className="stat-item">
                <span className="stat-val val-removed">{counts.errors}</span>
                <span className="stat-lbl">Errors</span>
              </div>
              <div className="stat-item">
                <span className="stat-val val-added">
                  {result.durationMs.toFixed(1)}ms
                </span>
                <span className="stat-lbl">Time</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default JsCompilerTool
