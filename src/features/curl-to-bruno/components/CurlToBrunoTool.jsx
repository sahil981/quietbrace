import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatedJsonMascot,
  ResizableSplit,
  renderSyntaxLine,
  useProcessedPulse,
} from '../../../shared'
import { renderBruLine, renderCurlLine } from '../utils/bruSyntax'
import {
  buildParameterizedCurlOutput,
  parseCurlCommand,
  suggestEnvVariables,
} from '../utils/curlToBruno'

const SAMPLE_CURL = `curl -X POST "https://api.jsondev.dev/v2/users/1042/orders?dryRun=false&source=cli" \\
  -H "Content-Type: application/json" \\
  -H "User-Agent: Mozilla/5.0 Chrome/131.0" \\
  -H "Authorization: Bearer sk_live_jsondev_98a7f1c2" \\
  -H "X-API-Key: key_dev_4421" \\
  -d '{"orderId":"ord_1092","customer":{"name":"Maya Chen","plan":"pro"},"amount":4900,"currency":"USD"}'`

const VIEW_TABS = [
  { id: 'curl', label: 'cURL {{vars}}' },
  { id: 'envBru', label: 'Bruno Env' },
  { id: 'envPostman', label: 'Postman Env' },
]

/**
 * Parameterizes raw cURL commands with `{{variable}}` placeholders ready to paste
 * into Bruno or Postman, alongside exportable Bruno `.bru` and Postman JSON envs.
 */
function CurlToBrunoTool({ themeSlot }) {
  const gutterRef = useRef(null)
  const fileInputRef = useRef(null)

  const [curlInput, setCurlInput] = useState('')
  const [viewTab, setViewTab] = useState('curl')
  const [envName, setEnvName] = useState('dev')
  const [multilineCurl, setMultilineCurl] = useState(true)
  const [envVars, setEnvVars] = useState([])
  const [showEnvEditor, setShowEnvEditor] = useState(true)
  const [newVarName, setNewVarName] = useState('')
  const [newVarMatch, setNewVarMatch] = useState('')
  const [copiedOutput, setCopiedOutput] = useState(false)
  const [copiedInput, setCopiedInput] = useState(false)
  const [dragging, setDragging] = useState(false)

  const parsed = useMemo(() => parseCurlCommand(curlInput), [curlInput])
  const isValid = parsed.status === 'valid'
  const justProcessed = useProcessedPulse(isValid ? curlInput : '')
  const lineCount = curlInput ? curlInput.split('\n').length : 1

  // Sync suggested env variables while preserving user edits & custom replacements.
  useEffect(() => {
    if (!isValid) {
      setEnvVars((prev) => prev.filter((v) => v.isCustom))
      return
    }
    const suggested = suggestEnvVariables(parsed)
    setEnvVars((prev) => {
      const prevById = new Map(prev.map((v) => [v.id, v]))
      const mergedSuggested = suggested.map((s) => {
        const existing = prevById.get(s.id)
        if (!existing) return s
        return {
          ...s,
          name: existing.name,
          enabled: existing.enabled,
          removed: existing.removed,
          secret: existing.secret,
          value: existing.valueModified ? existing.value : s.value,
          valueModified: existing.valueModified,
        }
      })
      const customVars = prev.filter((v) => v.isCustom)
      return [...mergedSuggested, ...customVars]
    })
  }, [isValid, parsed])

  const output = useMemo(
    () =>
      buildParameterizedCurlOutput(parsed, envVars, {
        envName,
        multiline: multilineCurl,
      }),
    [parsed, envVars, envName, multilineCurl],
  )

  const activeText =
    viewTab === 'envBru'
      ? output.envBru
      : viewTab === 'envPostman'
        ? output.postmanEnvJson
        : output.curlCommand

  const activeFileName =
    viewTab === 'envBru'
      ? output.envFileName
      : viewTab === 'envPostman'
        ? output.postmanFileName
        : output.curlFileName

  const outputLines = useMemo(
    () => (activeText ? activeText.replace(/\n$/, '').split('\n') : []),
    [activeText],
  )

  const visibleVars = useMemo(
    () => envVars.filter((v) => !v.removed),
    [envVars],
  )

  const removedCount = useMemo(
    () => envVars.filter((v) => v.removed).length,
    [envVars],
  )

  const noiseCount = useMemo(
    () => envVars.filter((v) => !v.removed && v.isNoise).length,
    [envVars],
  )

  const activeVarCount = useMemo(
    () => envVars.filter((v) => !v.removed && v.enabled && v.name.trim()).length,
    [envVars],
  )

  const handleLoadSample = () => {
    setCurlInput(SAMPLE_CURL)
    setEnvName('dev')
    setViewTab('curl')
    setShowEnvEditor(true)
  }

  const handleClear = () => {
    setCurlInput('')
    setEnvVars([])
    setNewVarName('')
    setNewVarMatch('')
  }

  const handleCopyInput = async () => {
    if (!curlInput) return
    try {
      await navigator.clipboard.writeText(curlInput)
      setCopiedInput(true)
      setTimeout(() => setCopiedInput(false), 1200)
    } catch {
      // Ignore if clipboard is unavailable.
    }
  }

  const handleCopyOutput = async () => {
    if (!activeText) return
    try {
      await navigator.clipboard.writeText(activeText.trimEnd())
      setCopiedOutput(true)
      setTimeout(() => setCopiedOutput(false), 1200)
    } catch {
      // Ignore if clipboard is unavailable.
    }
  }

  const handleDownloadOutput = () => {
    if (!activeText) return
    const blob = new Blob([activeText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = activeFileName
    link.click()
    URL.revokeObjectURL(url)
  }

  const updateVarField = (id, patch) => {
    setEnvVars((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    )
  }

  const handleAddCustomVar = (e) => {
    e.preventDefault()
    const cleanName = newVarName.trim().replace(/[^A-Za-z0-9_]/g, '_')
    const cleanMatch = newVarMatch.trim()
    if (!cleanName || !cleanMatch) return

    setEnvVars((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}-${cleanName}`,
        name: cleanName,
        value: cleanMatch,
        matchText: cleanMatch,
        enabled: true,
        secret: false,
        source: 'Custom match',
        isCustom: true,
      },
    ])
    setNewVarName('')
    setNewVarMatch('')
  }

  const handleRemoveVar = (item) => {
    if (item.isCustom) {
      setEnvVars((prev) => prev.filter((v) => v.id !== item.id))
      return
    }
    setEnvVars((prev) =>
      prev.map((v) => (v.id === item.id ? { ...v, removed: true } : v)),
    )
  }

  const handleStripNoise = () => {
    setEnvVars((prev) =>
      prev.map((v) => (v.isNoise ? { ...v, removed: true } : v)),
    )
  }

  const handleRestoreAll = () => {
    setEnvVars((prev) => prev.map((v) => ({ ...v, removed: false })))
  }

  const readFileText = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCurlInput(reader.result)
      }
    }
    reader.readAsText(file)
  }

  const leftPane = (
    <section
      className={`pane-card pane-primary ${dragging ? 'is-dragging' : ''} ${parsed.status === 'invalid' ? 'is-invalid' : ''}`}
      aria-labelledby="curl-input-label"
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
          <span
            className={`status-dot dot-${parsed.status}`}
            aria-hidden="true"
          />
          <label id="curl-input-label" htmlFor="curl-input" className="pane-label">
            Raw cURL
          </label>
          <span className="pane-meta">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>
        </div>

        <div className="pane-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".sh,.txt,.curl,text/plain"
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
            onClick={handleCopyInput}
            disabled={!curlInput}
          >
            {copiedInput ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="text-action"
            onClick={handleClear}
            disabled={!curlInput}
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
          id="curl-input"
          className="editor-textarea codec-input-editor"
          value={curlInput}
          onChange={(e) => setCurlInput(e.target.value)}
          onScroll={(e) => {
            if (gutterRef.current) {
              gutterRef.current.scrollTop = e.target.scrollTop
            }
          }}
          placeholder={
            'Paste any cURL command (from Chrome DevTools or terminal)…\n\ncurl -X POST "https://api.example.com/v1/items" \\\n  -H "Authorization: Bearer token_123" \\\n  -d \'{"name":"demo"}\''
          }
          spellCheck={false}
        />
        {dragging && <div className="drop-mask">Drop cURL script</div>}
      </div>
    </section>
  )

  const rightPane = (
    <section
      className={`pane-card pane-secondary formatter-output-card ${justProcessed ? 'is-processed' : ''}`}
      aria-labelledby="bruno-output-label"
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot dot-${parsed.status}`}
            aria-hidden="true"
          />
          <span id="bruno-output-label" className="pane-label">
            Output
          </span>
          {isValid && (
            <span className={`processed-pill ${justProcessed ? 'is-fresh' : ''}`}>
              ✓ {parsed.method.toUpperCase()} · {activeVarCount}{' '}
              {activeVarCount === 1 ? 'var' : 'vars'}
            </span>
          )}
          <div className="output-view-switch" role="group" aria-label="Output format">
            {VIEW_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill-btn ${viewTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setViewTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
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
            title={isValid ? `Download ${activeFileName}` : undefined}
          >
            Download
          </button>
        </div>
      </div>

      {isValid && (
        <div className="formatter-subbar bru-config-bar">
          <div className="bru-meta-inputs">
            <label className="bru-inline-field">
              <span>Env</span>
              <input
                type="text"
                className="bru-env-name-input"
                value={envName}
                onChange={(e) => setEnvName(e.target.value)}
                placeholder="dev"
                spellCheck={false}
              />
            </label>
            <span className="pane-meta">
              Paste cURL directly into Bruno or Postman Import
            </span>
          </div>

          <div className="indent-group">
            {viewTab === 'curl' && (
              <button
                type="button"
                className={`pill-btn ${multilineCurl ? 'is-active' : ''}`}
                onClick={() => setMultilineCurl((prev) => !prev)}
                aria-pressed={multilineCurl}
                title="Format output cURL across multiple lines or a single line"
              >
                Multi-line
              </button>
            )}
            <button
              type="button"
              className={`pill-btn ${showEnvEditor ? 'is-active' : ''}`}
              onClick={() => setShowEnvEditor((prev) => !prev)}
              aria-pressed={showEnvEditor}
            >
              Env Vars ({activeVarCount})
            </button>
          </div>
        </div>
      )}

      {isValid && showEnvEditor && (
        <div className="bru-env-drawer" aria-label="Environment variables and request fields">
          {(visibleVars.length > 0 || removedCount > 0) && (
            <>
              <div className="bru-env-toolbar">
                <span className="pane-meta">
                  Fields ({visibleVars.length}) · ✓ = <code>{'{{var}}'}</code> · × = remove from request
                </span>
                <div className="indent-group">
                  {noiseCount > 0 && (
                    <button
                      type="button"
                      className="pill-btn"
                      onClick={handleStripNoise}
                      title="Remove browser-generated headers like User-Agent, sec-ch-ua, sec-fetch-*"
                    >
                      Strip Noise ({noiseCount})
                    </button>
                  )}
                  {removedCount > 0 && (
                    <button
                      type="button"
                      className="text-action"
                      onClick={handleRestoreAll}
                    >
                      Restore ({removedCount})
                    </button>
                  )}
                  <button
                    type="button"
                    className="text-action"
                    onClick={() =>
                      setEnvVars((prev) => prev.map((v) => ({ ...v, enabled: true })))
                    }
                  >
                    All
                  </button>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() =>
                      setEnvVars((prev) =>
                        prev.map((v) => ({
                          ...v,
                          enabled:
                            v.source === 'origin' ||
                            v.source === 'path' ||
                            v.source === 'auth' ||
                            v.secret ||
                            v.isCustom,
                        })),
                      )
                    }
                  >
                    Auth/URL
                  </button>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() =>
                      setEnvVars((prev) => prev.map((v) => ({ ...v, enabled: false })))
                    }
                  >
                    None
                  </button>
                </div>
              </div>
              <div className="bru-var-list">
                {visibleVars.map((v) => (
                  <div
                    key={v.id}
                    className={`bru-var-row ${!v.enabled ? 'is-disabled' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={v.enabled}
                      onChange={(e) =>
                        updateVarField(v.id, { enabled: e.target.checked })
                      }
                      aria-label={`Use {{${v.name}}} variable`}
                      title="Check to replace with {{variable}} (uncheck to keep literal value)"
                    />
                    <span className="bru-var-scope">{v.source || 'var'}</span>
                    <input
                      type="text"
                      className="bru-var-name"
                      value={v.name}
                      onChange={(e) =>
                        updateVarField(v.id, { name: e.target.value })
                      }
                      placeholder="varName"
                      aria-label="Variable name"
                      spellCheck={false}
                      disabled={!v.enabled}
                    />
                    <span className="bru-var-eq">=</span>
                    <input
                      type="text"
                      className="bru-var-val"
                      value={v.value}
                      onChange={(e) =>
                        updateVarField(v.id, {
                          value: e.target.value,
                          valueModified: true,
                        })
                      }
                      placeholder="value"
                      aria-label="Variable value"
                      spellCheck={false}
                    />
                    <button
                      type="button"
                      className={`pill-btn bru-secret-btn ${v.secret ? 'is-active' : ''}`}
                      onClick={() => updateVarField(v.id, { secret: !v.secret })}
                      aria-pressed={v.secret}
                      title="Mark as secret in Bruno vars:secret / Postman env"
                    >
                      Secret
                    </button>
                    {v.scope !== 'origin' && (
                      <button
                        type="button"
                        className="bru-remove-field-btn"
                        onClick={() => handleRemoveVar(v)}
                        aria-label={`Remove ${v.name} from request`}
                        title="Remove this field/header from output cURL"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          <form className="bru-add-var-form" onSubmit={handleAddCustomVar}>
            <input
              type="text"
              className="bru-var-name"
              value={newVarName}
              onChange={(e) => setNewVarName(e.target.value)}
              placeholder="varName (orderId)"
              aria-label="Custom variable name"
              spellCheck={false}
            />
            <input
              type="text"
              className="bru-var-val"
              value={newVarMatch}
              onChange={(e) => setNewVarMatch(e.target.value)}
              placeholder="Exact text in URL / header / body to replace with {{var}}"
              aria-label="Value to extract into environment variable"
              spellCheck={false}
            />
            <button
              type="submit"
              className="pill-btn"
              disabled={!newVarName.trim() || !newVarMatch.trim()}
            >
              + Add Var
            </button>
          </form>
        </div>
      )}

      <div className="formatter-output-viewport">
        {parsed.status === 'empty' ? (
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p>
              Paste a <code>curl</code> command on the left to parameterize it
              with <code>{'{{variables}}'}</code> for Bruno or Postman.
            </p>
          </div>
        ) : parsed.status === 'invalid' ? (
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="scanning" size="lg" />
            <p className="formatter-error-title">Could not parse cURL command</p>
            <p className="formatter-error-hint">{parsed.error}</p>
          </div>
        ) : (
          <div className="lines-track">
            {outputLines.map((line, idx) => (
              <div key={idx} className="code-line">
                <span className="line-num">{idx + 1}</span>
                <span className="line-sign" />
                <code className="line-code">
                  {viewTab === 'envPostman'
                    ? renderSyntaxLine(line)
                    : viewTab === 'envBru'
                      ? renderBruLine(line)
                      : renderCurlLine(line)}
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
          <h1>cURL Env Parameterizer</h1>
          <p>
            Turn raw cURL commands into <code>{'{{var}}'}</code> cURL + Bruno/Postman environments.
          </p>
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
              disabled={!curlInput}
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

      <ResizableSplit
        left={leftPane}
        right={rightPane}
        defaultRatio={40}
        minRatio={18}
        maxRatio={76}
        storageKey="devkit.split.bruno"
        ariaLabel="cURL variable parameterizer workspace"
      />

      {isValid && (
        <section
          className="collapsed-summary compact-metrics"
          aria-label="cURL parameter summary"
        >
          <div className="summary-left">
            <AnimatedJsonMascot mode="happy" compact />
            <div className="summary-copy">
              <p className="summary-status-sub">
                <strong>
                  {parsed.method.toUpperCase()} {parsed.urlInfo.pathname || '/'}
                </strong>
                {' · '}
                {`${activeVarCount} {{variable}} substitutions ready to paste into Bruno or Postman`}
              </p>
            </div>
          </div>

          <div className="summary-right">
            <div className="stat-grid">
              <div className="stat-item">
                <span className="stat-val val-added">{activeVarCount}</span>
                <span className="stat-lbl">Env Vars</span>
              </div>
              <div className="stat-item">
                <span className="stat-val">{parsed.headers.length}</span>
                <span className="stat-lbl">Headers</span>
              </div>
              <div className="stat-item">
                <span className="stat-val">
                  {parsed.urlInfo.queryParams.length}
                </span>
                <span className="stat-lbl">Params</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default CurlToBrunoTool
