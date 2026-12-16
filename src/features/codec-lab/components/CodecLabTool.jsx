import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatedJsonMascot,
  CollapsibleJsonLines,
  ResizableSplit,
  buildCollapsibleJsonLines,
  useProcessedPulse,
} from '../../../shared'
import {
  computeHashes,
  decodeBase64,
  detectCodecKind,
  encodeBase64,
  encodeHex,
  getUtf8ByteLength,
  inspectUrlInput,
  matchExpectedHash,
} from '../utils/codecLab'

const PRESET_SAMPLES = [
  {
    id: 'url',
    label: 'URL + Query',
    value:
      'https://api.jsondev.dev/v2/orders?status=paid&owner=maya%20chen&tags=priority%2Cexpress&limit=25#summary',
  },
  {
    id: 'base64',
    label: 'Base64 JSON',
    value:
      'eyJzZXJ2aWNlIjoiYmlsbGluZy1hcGkiLCJwbGFuIjoicHJvIiwiY3VycmVuY3kiOiJVU0QiLCJmZWF0dXJlcyI6WyJkaWZmIiwiZm9ybWF0IiwiaGFzaCJdfQ==',
  },
  {
    id: 'jwt',
    label: 'JWT Token',
    value:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEwMSIsIm5hbWUiOiJNYXlhIENoZW4iLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3MzM5MjAwMDAsImV4cCI6MTg5MzQ1NjAwMH0.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
  },
  {
    id: 'hmac',
    label: 'Webhook Payload',
    value: '{"event":"invoice.paid","id":"inv_9042","amount":4900,"currency":"usd"}',
    secret: 'whsec_jsondev_demo_key',
  },
]

const MODE_OPTIONS = [
  { id: 'smart', label: 'Smart' },
  { id: 'base64', label: 'Base64' },
  { id: 'url', label: 'URL' },
  { id: 'hash', label: 'Hash' },
]

function OutputRowCard({
  title,
  badge,
  value,
  rowKey,
  copiedKey,
  onCopy,
  onApply,
  multiline = false,
  children,
}) {
  const isCopied = copiedKey === rowKey
  return (
    <div className="codec-card">
      <div className="codec-card-head">
        <div className="codec-card-title-wrap">
          <span className="codec-card-title">{title}</span>
          {badge && <span className="codec-badge">{badge}</span>}
        </div>
        <div className="pane-actions">
          {onApply && value && (
            <button
              type="button"
              className="text-action"
              onClick={() => onApply(value)}
              title="Load this output back into the Input editor"
            >
              Use as Input
            </button>
          )}
          {value !== undefined && value !== null && value !== '' && (
            <button
              type="button"
              className="text-action"
              onClick={() => onCopy(rowKey, value)}
            >
              {isCopied ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>
      </div>
      {children || (
        <pre className={`codec-value ${multiline ? 'is-multiline' : ''}`}>
          {value}
        </pre>
      )}
    </div>
  )
}

function JsonTreePreview({ value, collapsedPaths, onTogglePath }) {
  const lines = useMemo(
    () =>
      buildCollapsibleJsonLines(value, {
        indentMode: '2',
        sortKeys: false,
        collapsedPaths,
      }),
    [value, collapsedPaths],
  )

  return (
    <div className="codec-json-box">
      <CollapsibleJsonLines
        lines={lines}
        collapsedPaths={collapsedPaths}
        onTogglePath={onTogglePath}
      />
    </div>
  )
}

/**
 * Smart Base64 / Base64URL, URL / Query parser, JWT inspector, and Web Crypto
 * SHA / HMAC-SHA256 lab running 100% locally in the browser.
 */
function CodecLabTool({ themeSlot }) {
  const gutterRef = useRef(null)
  const fileInputRef = useRef(null)

  const [input, setInput] = useState('')
  const [mode, setMode] = useState('smart')
  const [sampleIndex, setSampleIndex] = useState(0)
  const [urlSafeB64, setUrlSafeB64] = useState(false)
  const [upperHex, setUpperHex] = useState(false)
  const [hmacSecret, setHmacSecret] = useState('')
  const [expectedHash, setExpectedHash] = useState('')
  const [hashes, setHashes] = useState({ supported: true, digests: [], hmacSha256: null })
  const [collapsedPaths, setCollapsedPaths] = useState(() => new Set())
  const [copiedKey, setCopiedKey] = useState(null)
  const [dragging, setDragging] = useState(false)

  const hasInput = input.trim().length > 0
  const justProcessed = useProcessedPulse(hasInput ? `${mode}:${input}` : '')
  const lineCount = input ? input.split('\n').length : 1
  const byteLength = useMemo(() => getUtf8ByteLength(input), [input])

  const detected = useMemo(() => detectCodecKind(input), [input])
  const base64Encoded = useMemo(
    () => (hasInput ? encodeBase64(input, { urlSafe: urlSafeB64 }) : ''),
    [hasInput, input, urlSafeB64],
  )
  const base64Standard = useMemo(
    () => (hasInput ? encodeBase64(input, { urlSafe: false }) : ''),
    [hasInput, input],
  )
  const base64UrlOnly = useMemo(
    () => (hasInput ? encodeBase64(input, { urlSafe: true }) : ''),
    [hasInput, input],
  )
  const base64Decoded = useMemo(
    () => (hasInput ? decodeBase64(input) : { ok: false }),
    [hasInput, input],
  )
  const urlInfo = useMemo(() => inspectUrlInput(input), [input])
  const hexValue = useMemo(
    () => (hasInput ? encodeHex(input, upperHex) : ''),
    [hasInput, input, upperHex],
  )
  const basicAuthHeader = useMemo(() => {
    if (!hasInput || !/^[^\s:]+:[^\r\n]+$/.test(input.trim())) return null
    return `Authorization: Basic ${encodeBase64(input.trim())}`
  }, [hasInput, input])

  useEffect(() => {
    let active = true
    if (!hasInput) {
      setHashes({ supported: true, digests: [], hmacSha256: null })
      return undefined
    }
    computeHashes(input, { hmacSecret, uppercase: upperHex }).then((res) => {
      if (active) setHashes(res)
    })
    return () => {
      active = false
    }
  }, [hasInput, input, hmacSecret, upperHex])

  const hashMatch = useMemo(
    () => matchExpectedHash(expectedHash, hashes),
    [expectedHash, hashes],
  )

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 1200)
    } catch {
      // Ignore if clipboard is unavailable.
    }
  }

  const handleLoadPreset = (preset) => {
    setInput(preset.value)
    setCollapsedPaths(new Set())
    if (preset.secret) {
      setHmacSecret(preset.secret)
      setMode('hash')
    } else if (preset.id === 'url') {
      setMode('smart')
    } else if (preset.id === 'base64' || preset.id === 'jwt') {
      setMode('smart')
    }
  }

  const handleCycleSample = () => {
    const preset = PRESET_SAMPLES[sampleIndex % PRESET_SAMPLES.length]
    handleLoadPreset(preset)
    setSampleIndex((idx) => (idx + 1) % PRESET_SAMPLES.length)
  }

  const handleClear = () => {
    setInput('')
    setHmacSecret('')
    setExpectedHash('')
    setCollapsedPaths(new Set())
  }

  const handleToggleJsonPath = (path) => {
    setCollapsedPaths((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const readFileText = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInput(reader.result)
        setCollapsedPaths(new Set())
      }
    }
    reader.readAsText(file)
  }

  const leftPane = (
    <section
      className={`pane-card pane-primary ${dragging ? 'is-dragging' : ''}`}
      aria-labelledby="codec-input-label"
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
            className={`status-dot dot-${hasInput ? 'valid' : 'empty'}`}
            aria-hidden="true"
          />
          <label id="codec-input-label" htmlFor="codec-input" className="pane-label">
            Input
          </label>
          <span className="pane-meta">
            {input.length} {input.length === 1 ? 'char' : 'chars'} · {byteLength} B
          </span>
        </div>

        <div className="pane-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.json,.jwt,.log,text/plain"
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
            onClick={() => handleCopy('input', input)}
            disabled={!input}
          >
            {copiedKey === 'input' ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="text-action"
            onClick={handleClear}
            disabled={!input}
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
          id="codec-input"
          className="editor-textarea codec-input-editor"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setCollapsedPaths(new Set())
          }}
          onScroll={(e) => {
            if (gutterRef.current) {
              gutterRef.current.scrollTop = e.target.scrollTop
            }
          }}
          placeholder={
            'Paste any text, Base64/Base64URL, JWT, URL (?query=...), or payload to hash…'
          }
          spellCheck={false}
        />
        {dragging && <div className="drop-mask">Drop text or payload file</div>}
      </div>
    </section>
  )

  const renderBase64Section = (compactSmart = false) => (
    <>
      {base64Decoded.ok && (
        <OutputRowCard
          title="Decoded Base64"
          badge={
            base64Decoded.dataUriMime
              ? `${base64Decoded.dataUriMime} · ${base64Decoded.byteLength} B`
              : `${base64Decoded.isUrlSafe ? 'Base64URL' : 'UTF-8'} · ${base64Decoded.byteLength} B`
          }
          value={
            base64Decoded.jsonValue
              ? JSON.stringify(base64Decoded.jsonValue, null, 2)
              : base64Decoded.text
          }
          rowKey="b64-decoded"
          copiedKey={copiedKey}
          onCopy={handleCopy}
          onApply={(val) => setInput(val)}
          multiline
        >
          {base64Decoded.jsonValue ? (
            <JsonTreePreview
              value={base64Decoded.jsonValue}
              collapsedPaths={collapsedPaths}
              onTogglePath={handleToggleJsonPath}
            />
          ) : (
            <pre className="codec-value is-multiline">{base64Decoded.text}</pre>
          )}
        </OutputRowCard>
      )}

      {!compactSmart || !base64Decoded.ok ? (
        <>
          <OutputRowCard
            title="Base64 (Standard)"
            badge={`${base64Standard.length} chars`}
            value={base64Standard}
            rowKey="b64-std"
            copiedKey={copiedKey}
            onCopy={handleCopy}
            onApply={(val) => setInput(val)}
          />
          <OutputRowCard
            title="Base64URL (JWT / URL-safe)"
            badge="No = padding"
            value={base64UrlOnly}
            rowKey="b64-url"
            copiedKey={copiedKey}
            onCopy={handleCopy}
            onApply={(val) => setInput(val)}
          />
        </>
      ) : null}

      {basicAuthHeader && (
        <OutputRowCard
          title="Basic Auth Header"
          badge="RFC 7617"
          value={basicAuthHeader}
          rowKey="basic-auth"
          copiedKey={copiedKey}
          onCopy={handleCopy}
        />
      )}

      {mode === 'base64' && !base64Decoded.ok && (
        <div className="codec-note">
          Decode status: {base64Decoded.error} — showing UTF-8 Base64 encodings above.
        </div>
      )}
    </>
  )

  const renderUrlSection = () => (
    <>
      {urlInfo.isUrlLike && (
        <div className="codec-card">
          <div className="codec-card-head">
            <div className="codec-card-title-wrap">
              <span className="codec-card-title">URL Anatomy</span>
              <span className="codec-badge">
                {urlInfo.params.length}{' '}
                {urlInfo.params.length === 1 ? 'param' : 'params'}
              </span>
            </div>
            {urlInfo.params.length > 0 && (
              <button
                type="button"
                className="text-action"
                onClick={() =>
                  handleCopy('url-json', JSON.stringify(urlInfo.paramsObject, null, 2))
                }
              >
                {copiedKey === 'url-json' ? 'Copied' : 'Copy JSON'}
              </button>
            )}
          </div>

          {(urlInfo.origin || urlInfo.pathname || urlInfo.hash) && (
            <div className="codec-meta-grid">
              {urlInfo.protocol && (
                <div>
                  <span className="codec-meta-k">Protocol</span>
                  <code>{urlInfo.protocol}</code>
                </div>
              )}
              {urlInfo.host && (
                <div>
                  <span className="codec-meta-k">Host</span>
                  <code>{urlInfo.host}</code>
                </div>
              )}
              {urlInfo.pathname && (
                <div>
                  <span className="codec-meta-k">Path</span>
                  <code>{urlInfo.pathname}</code>
                </div>
              )}
              {urlInfo.hash && (
                <div>
                  <span className="codec-meta-k">Hash</span>
                  <code>{urlInfo.hash}</code>
                </div>
              )}
            </div>
          )}

          {urlInfo.params.length > 0 && (
            <div className="codec-param-table">
              {urlInfo.params.map((p, idx) => (
                <div key={`${p.key}-${idx}`} className="codec-param-row">
                  <span className="codec-param-key">{p.key}</span>
                  <span className="codec-param-val">{p.value || '(empty)'}</span>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => handleCopy(`param-${idx}`, p.value)}
                  >
                    {copiedKey === `param-${idx}` ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {urlInfo.params.length > 0 && (
        <OutputRowCard
          title="Query Params as JSON"
          badge="Decoded"
          value={JSON.stringify(urlInfo.paramsObject, null, 2)}
          rowKey="url-params-json"
          copiedKey={copiedKey}
          onCopy={handleCopy}
          onApply={(val) => setInput(val)}
        >
          <JsonTreePreview
            value={urlInfo.paramsObject}
            collapsedPaths={collapsedPaths}
            onTogglePath={handleToggleJsonPath}
          />
        </OutputRowCard>
      )}

      {urlInfo.decodedComponent !== null &&
        urlInfo.decodedComponent !== input.trim() && (
          <OutputRowCard
            title="URL Decoded (decodeURIComponent)"
            value={urlInfo.decodedComponent}
            rowKey="url-decoded"
            copiedKey={copiedKey}
            onCopy={handleCopy}
            onApply={(val) => setInput(val)}
            multiline
          />
        )}

      <OutputRowCard
        title="URL Encoded (encodeURIComponent)"
        value={urlInfo.encodedComponent}
        rowKey="url-encoded"
        copiedKey={copiedKey}
        onCopy={handleCopy}
        onApply={(val) => setInput(val)}
      />
    </>
  )

  const renderJwtSection = (jwt) => (
    <>
      <OutputRowCard
        title="JWT Header"
        badge={jwt.header.alg || 'JWT'}
        value={JSON.stringify(jwt.header, null, 2)}
        rowKey="jwt-header"
        copiedKey={copiedKey}
        onCopy={handleCopy}
      >
        <JsonTreePreview
          value={jwt.header}
          collapsedPaths={collapsedPaths}
          onTogglePath={handleToggleJsonPath}
        />
      </OutputRowCard>

      <OutputRowCard
        title="JWT Payload"
        badge={jwt.expiryStatus ? jwt.expiryStatus.label : 'Claims'}
        value={JSON.stringify(jwt.payload, null, 2)}
        rowKey="jwt-payload"
        copiedKey={copiedKey}
        onCopy={handleCopy}
        onApply={(val) => setInput(val)}
      >
        <JsonTreePreview
          value={jwt.payload}
          collapsedPaths={collapsedPaths}
          onTogglePath={handleToggleJsonPath}
        />
      </OutputRowCard>
    </>
  )

  const renderHashSection = (full = true) => (
    <>
      {full && (
        <div className="codec-verify-grid">
          <label className="codec-field">
            <span className="codec-field-label">HMAC-SHA256 Secret (optional)</span>
            <input
              type="text"
              className="codec-input-box"
              value={hmacSecret}
              onChange={(e) => setHmacSecret(e.target.value)}
              placeholder="e.g. whsec_... for webhook signing"
              spellCheck={false}
            />
          </label>
          <label className="codec-field">
            <span className="codec-field-label">
              Verify Expected Checksum
              {hashMatch && (
                <span
                  className={`codec-match-pill ${hashMatch.matched ? 'is-ok' : 'is-bad'}`}
                >
                  {hashMatch.matched
                    ? `✓ Matches ${hashMatch.algorithm}`
                    : '✕ No match'}
                </span>
              )}
            </span>
            <input
              type="text"
              className="codec-input-box"
              value={expectedHash}
              onChange={(e) => setExpectedHash(e.target.value)}
              placeholder="Paste SHA-256 / HMAC hex to verify…"
              spellCheck={false}
            />
          </label>
        </div>
      )}

      {!hashes.supported ? (
        <div className="codec-note">
          Web Crypto (`crypto.subtle`) requires a secure context (`https://` or `localhost`).
        </div>
      ) : (
        <>
          {hashes.hmacSha256 && (
            <OutputRowCard
              title="HMAC-SHA256"
              badge="256-bit keyed"
              value={hashes.hmacSha256}
              rowKey="hmac-256"
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
          )}

          {(full ? hashes.digests : hashes.digests.filter((d) => d.id === 'SHA-256' || d.id === 'SHA-512')).map(
            (d) => (
              <OutputRowCard
                key={d.id}
                title={d.id}
                badge={`${d.bits}-bit`}
                value={d.hex}
                rowKey={`hash-${d.id}`}
                copiedKey={copiedKey}
                onCopy={handleCopy}
              />
            ),
          )}
        </>
      )}
    </>
  )

  const rightPane = (
    <section
      className={`pane-card pane-secondary formatter-output-card ${justProcessed ? 'is-processed' : ''}`}
      aria-labelledby="codec-output-label"
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot dot-${hasInput ? 'valid' : 'empty'}`}
            aria-hidden="true"
          />
          <span id="codec-output-label" className="pane-label">
            Lab Output
          </span>
          {hasInput && (
            <span className={`processed-pill ${justProcessed ? 'is-fresh' : ''}`}>
              ✓ {detected.label}
            </span>
          )}
        </div>

        <div className="pane-actions">
          {(mode === 'smart' || mode === 'base64') && (
            <button
              type="button"
              className={`pill-btn ${urlSafeB64 ? 'is-active' : ''}`}
              onClick={() => setUrlSafeB64((prev) => !prev)}
              aria-pressed={urlSafeB64}
            >
              URL-safe
            </button>
          )}
          {(mode === 'smart' || mode === 'hash') && (
            <button
              type="button"
              className={`pill-btn ${upperHex ? 'is-active' : ''}`}
              onClick={() => setUpperHex((prev) => !prev)}
              aria-pressed={upperHex}
            >
              UPPER hex
            </button>
          )}
        </div>
      </div>

      <div className="formatter-subbar">
        <div className="indent-group" role="group" aria-label="Lab mode">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`pill-btn ${mode === opt.id ? 'is-active' : ''}`}
              onClick={() => setMode(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {hasInput ? (
          <span className="codec-detected-pill">Auto: {detected.label}</span>
        ) : (
          <span className="pane-meta">Auto-detect active</span>
        )}
      </div>

      <div className="formatter-output-viewport codec-viewport">
        {!hasInput ? (
          <div className="formatter-empty codec-empty">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p>
              Paste any <strong>URL</strong>, <strong>Base64</strong>, <strong>JWT</strong>, or{' '}
              <strong>text</strong> — or pick a quick example:
            </p>
            <div className="codec-preset-row">
              {PRESET_SAMPLES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="pill-btn"
                  onClick={() => handleLoadPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        ) : mode === 'base64' ? (
          renderBase64Section(false)
        ) : mode === 'url' ? (
          renderUrlSection()
        ) : mode === 'hash' ? (
          renderHashSection(true)
        ) : (
          // Smart mode: prioritizes what the pasted payload actually is
          <>
            {detected.kind === 'jwt' && renderJwtSection(detected.jwt)}
            {(detected.kind === 'url' || detected.kind === 'url-encoded') &&
              renderUrlSection()}
            {detected.kind === 'base64' && renderBase64Section(true)}
            {detected.kind === 'text' && (
              <>
                <OutputRowCard
                  title={urlSafeB64 ? 'Base64URL' : 'Base64 (UTF-8)'}
                  badge={`${base64Encoded.length} chars`}
                  value={base64Encoded}
                  rowKey="smart-b64"
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                  onApply={(val) => setInput(val)}
                />
                {basicAuthHeader && (
                  <OutputRowCard
                    title="Basic Auth Header"
                    badge="RFC 7617"
                    value={basicAuthHeader}
                    rowKey="smart-basic"
                    copiedKey={copiedKey}
                    onCopy={handleCopy}
                  />
                )}
                <OutputRowCard
                  title="URL Encoded"
                  value={urlInfo.encodedComponent}
                  rowKey="smart-url"
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                  onApply={(val) => setInput(val)}
                />
                <OutputRowCard
                  title="Hex (UTF-8 Bytes)"
                  badge={`${byteLength} B`}
                  value={hexValue}
                  rowKey="smart-hex"
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              </>
            )}
            {detected.kind !== 'url' &&
              detected.kind !== 'url-encoded' &&
              urlInfo.isUrlLike &&
              renderUrlSection()}
            {renderHashSection(false)}
          </>
        )}
      </div>
    </section>
  )

  return (
    <div className="tool-workspace formatter-workspace">
      <header className="page-header">
        <div className="brand">
          <h1>Base64 / URL / Hash Lab</h1>
          <p>Decode Base64, JWTs, URLs, and compute Web Crypto hashes locally.</p>
        </div>

        <div className="header-right-group">
          <div className="header-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={handleCycleSample}
              title="Cycle through URL, Base64 JSON, JWT, and HMAC examples"
            >
              Sample
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleClear}
              disabled={!input && !hmacSecret && !expectedHash}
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
        defaultRatio={42}
        minRatio={18}
        maxRatio={76}
        storageKey="devkit.split.codec"
        ariaLabel="Base64, URL, and Hash workspace"
      />

      {hasInput && (
        <section className="collapsed-summary compact-metrics" aria-label="Codec telemetry">
          <div className="summary-left">
            <AnimatedJsonMascot mode="happy" compact />
            <div className="summary-copy">
              <p className="summary-status-sub">
                <strong>{detected.label}</strong>
                {' · '}
                {`Processed ${byteLength} UTF-8 bytes (${input.length} chars) in ${mode.toUpperCase()} mode`}
              </p>
            </div>
          </div>

          <div className="summary-right">
            <div className="stat-grid">
              <div className="stat-item">
                <span className="stat-val">{input.length}</span>
                <span className="stat-lbl">Chars</span>
              </div>
              <div className="stat-item">
                <span className="stat-val">{byteLength}</span>
                <span className="stat-lbl">Bytes</span>
              </div>
              <div className="stat-item">
                <span className="stat-val val-added">
                  {hashes.digests.length + (hashes.hmacSha256 ? 1 : 0)}
                </span>
                <span className="stat-lbl">Hashes</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default CodecLabTool
