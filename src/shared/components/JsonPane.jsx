import { useRef, useState } from 'react'

function getStructureSummary(parsed) {
  if (parsed.status !== 'valid') return null
  const val = parsed.value
  if (Array.isArray(val)) return `${val.length} items`
  if (val && typeof val === 'object') return `${Object.keys(val).length} keys`
  return typeof val
}

/**
 * Minimal editor pane with single header bar, line gutter, and drag-and-drop import.
 */
function JsonPane({
  id,
  title,
  accentRole = 'primary',
  value,
  parsed,
  summaryText,
  fileAccept = '.json,application/json,text/plain',
  dropLabel = 'Drop JSON file',
  placeholder,
  onChange,
  onFormat,
  onClear,
}) {
  const gutterRef = useRef(null)
  const fileInputRef = useRef(null)
  const [copied, setCopied] = useState(false)
  const [dragging, setDragging] = useState(false)

  const lineCount = value ? value.split('\n').length : 1
  const summary =
    summaryText !== undefined ? summaryText : getStructureSummary(parsed)

  const handleScroll = (e) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.target.scrollTop
    }
  }

  const handleCopy = async () => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }

  const readFileText = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result)
      }
    }
    reader.readAsText(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    readFileText(e.dataTransfer?.files?.[0])
  }

  return (
    <section
      className={`pane-card pane-${accentRole} ${dragging ? 'is-dragging' : ''} ${parsed.status === 'invalid' ? 'has-invalid is-invalid' : ''}`}
      aria-labelledby={`${id}-label`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot dot-${parsed.status}`}
            aria-hidden="true"
          />
          <label id={`${id}-label`} htmlFor={id} className="pane-label">
            {title}
          </label>
          {summary && <span className="pane-meta">{summary}</span>}
        </div>

        <div className="pane-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept={fileAccept}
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
            onClick={handleCopy}
            disabled={!value}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          {onFormat && (
            <button
              type="button"
              className="text-action"
              onClick={onFormat}
              disabled={parsed.status !== 'valid'}
            >
              Format
            </button>
          )}
          <button
            type="button"
            className="text-action"
            onClick={onClear}
            disabled={!value}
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
        <textarea
          id={id}
          className="editor-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          placeholder={placeholder}
          spellCheck={false}
          aria-invalid={parsed.status === 'invalid'}
        />
        {dragging && <div className="drop-mask">{dropLabel}</div>}
      </div>

      {parsed.error && (
        <p className="pane-error" role="alert">
          {parsed.error}
        </p>
      )}
    </section>
  )
}

export default JsonPane
