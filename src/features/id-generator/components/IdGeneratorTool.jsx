import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatedJsonMascot,
  ResizableSplit,
  useProcessedPulse,
} from '../../../shared'
import {
  UUID_NAMESPACES,
  formatAllKindsAs,
  generateAllIdKinds,
  generateSingleKindValue,
  inspectIdString,
  isValidUuid,
} from '../utils/idGenerator'

const NANO_LENGTH_PRESETS = [12, 16, 21, 32]
const TOKEN_BYTE_PRESETS = [16, 24, 32]

const EXPORT_VIEWS = [
  { id: 'list', label: 'All IDs', ext: 'txt', mime: 'text/plain;charset=utf-8' },
  { id: 'json', label: 'JSON', ext: 'json', mime: 'application/json;charset=utf-8' },
  { id: 'env', label: '.env', ext: 'env', mime: 'text/plain;charset=utf-8' },
  { id: 'code', label: 'JS/TS', ext: 'ts', mime: 'text/typescript;charset=utf-8' },
]

/**
 * Generates one fresh identifier across every standard developer ID format
 * (UUID v4, v7, v5, v3, ULID, NanoID, KSUID, ObjectId, Secret Token) in one click,
 * alongside an inline timestamp/version ID Inspector.
 */
function IdGeneratorTool({ themeSlot }) {
  const [uppercase, setUppercase] = useState(false)
  const [hyphens, setHyphens] = useState(true)
  const [prefix, setPrefix] = useState('')
  const [nanoSize, setNanoSize] = useState(21)
  const [tokenBytes, setTokenBytes] = useState(24)
  const [tokenEncoding, setTokenEncoding] = useState('base64url')
  const [namespaceId, setNamespaceId] = useState('dns')
  const [customNamespace, setCustomNamespace] = useState(UUID_NAMESPACES[0].uuid)
  const [nameInput, setNameInput] = useState('api.jsondev.dev')

  const [exportView, setExportView] = useState('list')
  const [generateTick, setGenerateTick] = useState(0)
  const [rows, setRows] = useState([])

  const [inspectInput, setInspectInput] = useState('')
  const [copiedKey, setCopiedKey] = useState('')
  const copyTimerRef = useRef(null)

  const effectiveNamespace = useMemo(() => {
    if (namespaceId === 'custom') return customNamespace.trim()
    return (
      UUID_NAMESPACES.find((ns) => ns.id === namespaceId)?.uuid ||
      UUID_NAMESPACES[0].uuid
    )
  }, [namespaceId, customNamespace])

  const nsValid = isValidUuid(effectiveNamespace)

  const genOptions = useMemo(
    () => ({
      uppercase,
      hyphens,
      prefix,
      nanoSize,
      tokenBytes,
      tokenEncoding,
      namespaceUuid: effectiveNamespace,
      nameInput,
    }),
    [
      uppercase,
      hyphens,
      prefix,
      nanoSize,
      tokenBytes,
      tokenEncoding,
      effectiveNamespace,
      nameInput,
    ],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const next = await generateAllIdKinds(genOptions)
      if (!cancelled) {
        setRows(next)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [genOptions, generateTick])

  // Seed inspector once on initial generation
  useEffect(() => {
    if (!inspectInput && rows.length > 0) {
      const v7Row = rows.find((r) => r.id === 'uuidv7' && r.value) || rows[0]
      if (v7Row?.value) setInspectInput(v7Row.value)
    }
  }, [rows, inspectInput])

  const pulseSignature = `${generateTick}|${rows[0]?.value || ''}|${rows[1]?.value || ''}`
  const justGenerated = useProcessedPulse(rows.length > 0 ? pulseSignature : '')

  const exportedText = useMemo(
    () => formatAllKindsAs(rows, exportView),
    [rows, exportView],
  )

  const inspected = useMemo(
    () => inspectIdString(inspectInput),
    [inspectInput],
  )

  const handleRegenerateSingle = async (rowId) => {
    try {
      const nextValue = await generateSingleKindValue(rowId, genOptions)
      setRows((prev) =>
        prev.map((row) =>
          row.id === rowId ? { ...row, value: nextValue, error: '' } : row,
        ),
      )
    } catch {
      // Ignore invalid namespace errors handled inline.
    }
  }

  const handleCopy = async (key, text) => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(''), 1400)
    } catch {
      // Ignore clipboard failures.
    }
  }

  const handleDownload = () => {
    if (rows.length === 0) return
    const view =
      EXPORT_VIEWS.find((v) => v.id === exportView) || EXPORT_VIEWS[0]
    const blob = new Blob([exportedText], { type: view.mime })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `jsondev-ids.${view.ext}`
    link.click()
    URL.revokeObjectURL(url)
  }

  const leftPane = (
    <section className="pane-card pane-primary">
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot ${nsValid ? 'dot-valid' : 'dot-invalid'}`}
            aria-hidden="true"
          />
          <span className="pane-label">Options &amp; Inspector</span>
          <span className="pane-meta">{rows.length || 9} formats</span>
        </div>
        <div className="pane-actions">
          <button
            type="button"
            className="text-action"
            onClick={() => setGenerateTick((t) => t + 1)}
          >
            Generate
          </button>
        </div>
      </div>

      <div className="idgen-left-body">
        <div className="idgen-section">
          <span className="idgen-label">Formatting</span>
          <div className="idgen-options-row">
            <input
              type="text"
              className="codec-input-box idgen-prefix-input"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="Optional prefix (e.g. usr_)"
              aria-label="Optional ID prefix"
              spellCheck={false}
            />
            <button
              type="button"
              className={`pill-btn ${hyphens ? 'is-active' : ''}`}
              onClick={() => setHyphens((h) => !h)}
              title="Toggle hyphens on UUIDs"
            >
              Hyphens: {hyphens ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              className={`pill-btn ${uppercase ? 'is-active' : ''}`}
              onClick={() => setUppercase((u) => !u)}
              title="Toggle hex/Base32 letter case"
            >
              {uppercase ? 'UPPER' : 'lower'}
            </button>
          </div>
        </div>

        <div className="idgen-section">
          <div className="idgen-section-head">
            <span className="idgen-label">
              UUID v5 &amp; v3 Seed <small>(deterministic SHA-1 / MD5)</small>
            </span>
          </div>
          <div className="idgen-pill-row">
            {UUID_NAMESPACES.map((ns) => (
              <button
                key={ns.id}
                type="button"
                className={`pill-btn ${namespaceId === ns.id ? 'is-active' : ''}`}
                onClick={() => setNamespaceId(ns.id)}
              >
                {ns.label}
              </button>
            ))}
          </div>
          {namespaceId === 'custom' ? (
            <input
              type="text"
              className={`codec-input-box ${!nsValid ? 'is-invalid-input' : ''}`}
              value={customNamespace}
              onChange={(e) => setCustomNamespace(e.target.value)}
              placeholder="6ba7b810-9dad-11d1-80b4-00c04fd430c8"
              aria-label="Custom namespace UUID"
              spellCheck={false}
            />
          ) : (
            <div className="idgen-ns-readonly">
              <code>{effectiveNamespace}</code>
            </div>
          )}
          <input
            type="text"
            className="codec-input-box"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Name seed (e.g. api.jsondev.dev)"
            aria-label="Seed name for UUID v5 and v3"
            spellCheck={false}
          />
        </div>

        <div className="idgen-section">
          <div className="idgen-row-split">
            <span className="idgen-label">NanoID Length ({nanoSize})</span>
            <div className="idgen-pill-row">
              {NANO_LENGTH_PRESETS.map((len) => (
                <button
                  key={len}
                  type="button"
                  className={`pill-btn ${nanoSize === len ? 'is-active' : ''}`}
                  onClick={() => setNanoSize(len)}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>

          <div className="idgen-row-split">
            <span className="idgen-label">Secret Token</span>
            <div className="idgen-pill-row">
              {TOKEN_BYTE_PRESETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`pill-btn ${tokenBytes === b ? 'is-active' : ''}`}
                  onClick={() => setTokenBytes(b)}
                >
                  {b}B
                </button>
              ))}
              <button
                type="button"
                className={`pill-btn ${tokenEncoding === 'base64url' ? 'is-active' : ''}`}
                onClick={() => setTokenEncoding('base64url')}
              >
                B64
              </button>
              <button
                type="button"
                className={`pill-btn ${tokenEncoding === 'hex' ? 'is-active' : ''}`}
                onClick={() => setTokenEncoding('hex')}
              >
                Hex
              </button>
            </div>
          </div>
        </div>

        <div className="idgen-inspector-box">
          <div className="idgen-row-split">
            <span className="idgen-label">ID Inspector</span>
            {inspected && (
              <span className="codec-detected-pill">{inspected.kind}</span>
            )}
          </div>
          <input
            type="text"
            className="codec-input-box"
            value={inspectInput}
            onChange={(e) => setInspectInput(e.target.value)}
            placeholder="Paste any UUID, ULID, KSUID, or ObjectId to decode..."
            aria-label="Inspect ID"
            spellCheck={false}
          />
          {inspected && (
            <div className="idgen-inspect-meta">
              <div className="idgen-inspect-kv">
                <span>Spec / Variant</span>
                <code>{inspected.variant}</code>
              </div>
              {inspected.timestampIso && (
                <div className="idgen-inspect-kv">
                  <span>Timestamp (UTC)</span>
                  <code>{inspected.timestampIso}</code>
                </div>
              )}
              <div className="idgen-inspect-formats">
                {inspected.formats.map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    className="pill-btn"
                    title={f.value}
                    onClick={() => handleCopy(`insp-${f.label}`, f.value)}
                  >
                    {copiedKey === `insp-${f.label}`
                      ? `Copied ${f.label}`
                      : f.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )

  const rightPane = (
    <section className="pane-card pane-secondary formatter-output-card">
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot ${rows.length > 0 ? 'dot-valid' : ''}`}
            aria-hidden="true"
          />
          <span className="pane-label">All Generated IDs</span>
          {rows.length > 0 && (
            <span className={`processed-pill ${justGenerated ? 'is-fresh' : ''}`}>
              {rows.length} formats
            </span>
          )}
        </div>

        <div className="pane-actions">
          <div
            className="output-view-switch"
            role="group"
            aria-label="Output format"
          >
            {EXPORT_VIEWS.map((view) => (
              <button
                key={view.id}
                type="button"
                className={`pill-btn ${exportView === view.id ? 'is-active' : ''}`}
                onClick={() => setExportView(view.id)}
              >
                {view.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="text-action"
            onClick={() => handleCopy('all', exportedText)}
            disabled={rows.length === 0}
          >
            {copiedKey === 'all' ? 'Copied' : 'Copy All'}
          </button>
          <button
            type="button"
            className="text-action"
            onClick={handleDownload}
            disabled={rows.length === 0}
          >
            Download
          </button>
        </div>
      </div>

      <div className="formatter-output-viewport idgen-output-viewport">
        {rows.length === 0 ? (
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p>Click Generate to mint fresh identifiers across every standard.</p>
          </div>
        ) : exportView === 'list' ? (
          <div className="idgen-list">
            {rows.map((row) => {
              const rowKey = `row-${row.id}`
              return (
                <div key={row.id} className="idgen-row idgen-kind-row">
                  <div className="idgen-kind-col">
                    <span className="idgen-kind-badge">{row.label}</span>
                    <span className="idgen-kind-tag">{row.tag}</span>
                  </div>

                  <div className="idgen-row-main">
                    {row.error ? (
                      <span className="idgen-row-err">{row.error}</span>
                    ) : (
                      <code className="idgen-row-val">{row.value}</code>
                    )}
                  </div>

                  <div className="idgen-row-actions">
                    {!row.deterministic && (
                      <button
                        type="button"
                        className="text-action"
                        onClick={() => handleRegenerateSingle(row.id)}
                        title={`Generate a new ${row.label}`}
                      >
                        New
                      </button>
                    )}
                    {row.value && (
                      <>
                        <button
                          type="button"
                          className="text-action"
                          onClick={() => setInspectInput(row.value)}
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          className="text-action"
                          onClick={() => handleCopy(rowKey, row.value)}
                        >
                          {copiedKey === rowKey ? 'Copied' : 'Copy'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <pre className="idgen-code-pre">
            <code>{exportedText}</code>
          </pre>
        )}
      </div>
    </section>
  )

  return (
    <>
      <header className="page-header">
        <div className="brand">
          <h1>UUID &amp; ID Generator</h1>
          <p>
            Click Generate to mint UUID v4, v7, v5, v3, ULID, NanoID, KSUID,
            ObjectId, and a Secret Token at once.
          </p>
        </div>

        <div className="header-right-group">
          <div className="header-actions">
            <button
              type="button"
              className="btn-solid"
              onClick={() => setGenerateTick((t) => t + 1)}
            >
              Generate
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => handleCopy('all', exportedText)}
              disabled={rows.length === 0}
            >
              {copiedKey === 'all' ? 'Copied All' : 'Copy All'}
            </button>
          </div>
          <span className="header-divider" aria-hidden="true" />
          {themeSlot}
        </div>
      </header>

      <ResizableSplit
        storageKey="uuid-generator"
        leftAriaLabel="ID options and inspector"
        rightAriaLabel="Generated identifiers across all formats"
        left={leftPane}
        right={rightPane}
      />
    </>
  )
}

export default IdGeneratorTool
