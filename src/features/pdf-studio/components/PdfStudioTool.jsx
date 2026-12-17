import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatedJsonMascot,
  ResizableSplit,
  renderSyntaxLine,
  useProcessedPulse,
} from '../../../shared'
import {
  buildExtractedJsonPayload,
  buildMergedPdf,
  createSamplePdfFiles,
  formatBytes,
  getEffectivePageText,
  inspectAndLoadPdfFiles,
  parsePageRangeSelection,
  renderPageToCanvas,
} from '../utils/pdfStudioEngine'

const RIGHT_TABS = [
  { id: 'preview', label: 'Preview' },
  { id: 'edit', label: 'Edit' },
  { id: 'text', label: 'Text' },
  { id: 'json', label: 'JSON' },
  { id: 'info', label: 'Info' },
]

const EDIT_TOOLS = [
  { id: 'select', label: 'Edit Text' },
  { id: 'add-text', label: '+ Add Text' },
  { id: 'whiteout', label: 'Whiteout' },
  { id: 'highlight', label: 'Highlight' },
]

const EDIT_COLORS = [
  { id: '#18181b', label: 'Ink' },
  { id: '#078080', label: 'Teal' },
  { id: '#c43b28', label: 'Coral' },
  { id: '#1d4ed8', label: 'Blue' },
]

/**
 * Browser-local All-in-One PDF Studio: merge multiple PDFs, split by checkbox or page range,
 * reorder/rotate pages, inspect live page previews, and extract plain Text or structured JSON.
 */
function PdfStudioTool({ themeSlot }) {
  const fileInputRef = useRef(null)
  const previewCanvasRef = useRef(null)
  const copyTimerRef = useRef(null)

  const [sources, setSources] = useState([])
  const [pages, setPages] = useState([])
  const [focusedUid, setFocusedUid] = useState('')
  const [rightTab, setRightTab] = useState('preview')
  const [zoom, setZoom] = useState(1.15)
  const [rangeInput, setRangeInput] = useState('')
  const [exportName, setExportName] = useState('jsondev-merged.pdf')
  const [textQuery, setTextQuery] = useState('')

  const [busyMessage, setBusyMessage] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [dragging, setDragging] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')
  const [renderMeta, setRenderMeta] = useState(null)

  const [editTool, setEditTool] = useState('select')
  const [selectedEditTarget, setSelectedEditTarget] = useState(null) // { kind: 'run'|'ann', id }
  const [findQuery, setFindQuery] = useState('')
  const [replaceValue, setReplaceValue] = useState('')

  const selectedPages = useMemo(
    () => pages.filter((p) => p.selected),
    [pages],
  )

  const focusedIndex = useMemo(() => {
    if (pages.length === 0) return -1
    const found = pages.findIndex((p) => p.uid === focusedUid)
    return found >= 0 ? found : 0
  }, [pages, focusedUid])

  const focusedPage = focusedIndex >= 0 ? pages[focusedIndex] : null

  const totalSourceBytes = useMemo(
    () => sources.reduce((acc, s) => acc + (s.sizeBytes || 0), 0),
    [sources],
  )

  const totalEditCount = useMemo(
    () =>
      pages.reduce(
        (sum, p) =>
          sum +
          (p.editRuns || []).filter((r) => r.deleted || r.text !== r.originalText)
            .length +
          (p.annotations || []).length,
        0,
      ),
    [pages],
  )

  const pulseSig = `${pages.length}|${selectedPages.length}|${totalEditCount}|${pages.map((p) => p.uid + p.rotationDeg).join(',')}`
  const justUpdated = useProcessedPulse(pages.length > 0 ? pulseSig : '')

  // Keep right-pane high-res Preview / Edit canvas rendered for focused page with live edits
  useEffect(() => {
    if (
      (rightTab !== 'preview' && rightTab !== 'edit') ||
      !focusedPage ||
      !previewCanvasRef.current
    ) {
      return undefined
    }
    let cancelled = false
    renderPageToCanvas({
      sourceBytes: focusedPage.sourceBytes,
      sourcePageIndex: focusedPage.sourcePageIndex,
      rotationDeg: focusedPage.rotationDeg,
      scale: zoom,
      canvas: previewCanvasRef.current,
      editRuns: focusedPage.editRuns || [],
      annotations: focusedPage.annotations || [],
    })
      .then((dims) => {
        if (!cancelled && dims) setRenderMeta(dims)
      })
      .catch(() => {
        if (!cancelled) setRenderMeta(null)
      })
    return () => {
      cancelled = true
    }
  }, [rightTab, focusedPage, zoom])

  const appendPdfInputs = async (fileItems) => {
    if (!fileItems || fileItems.length === 0) return
    setBusyMessage('Inspecting PDF pages...')
    setErrorMsg('')
    try {
      const result = await inspectAndLoadPdfFiles(fileItems)
      setSources((prev) => [...prev, ...result.sources])
      setPages((prev) => {
        const next = [...prev, ...result.pages]
        if (!focusedUid && next.length > 0) {
          setFocusedUid(next[0].uid)
        }
        return next
      })
      if (result.sources.length === 1 && sources.length === 0) {
        const base = result.sources[0].name.replace(/\.pdf$/i, '')
        setExportName(`${base}-edited.pdf`)
      } else if (sources.length + result.sources.length > 1) {
        setExportName('jsondev-merged.pdf')
      }
    } catch (err) {
      setErrorMsg(
        err?.message || 'Unable to parse one or more PDF files. Ensure they are valid unencrypted PDFs.',
      )
    } finally {
      setBusyMessage('')
    }
  }

  const handleFileList = async (fileList) => {
    const pdfs = Array.from(fileList || []).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name),
    )
    if (pdfs.length === 0) {
      setErrorMsg('Choose valid .pdf files to open in PDF Studio.')
      return
    }
    const items = await Promise.all(
      pdfs.map(async (f) => ({
        name: f.name,
        bytes: new Uint8Array(await f.arrayBuffer()),
      })),
    )
    await appendPdfInputs(items)
  }

  const handleLoadSample = async () => {
    setBusyMessage('Generating sample PDFs...')
    setErrorMsg('')
    try {
      const samples = await createSamplePdfFiles()
      const result = await inspectAndLoadPdfFiles(samples)
      setSources(result.sources)
      setPages(result.pages)
      setFocusedUid(result.pages[0]?.uid || '')
      setExportName('jsondev-merged.pdf')
      setRangeInput('')
    } catch (err) {
      setErrorMsg(err?.message || 'Could not generate sample PDFs.')
    } finally {
      setBusyMessage('')
    }
  }

  const handleClear = () => {
    setSources([])
    setPages([])
    setFocusedUid('')
    setRangeInput('')
    setTextQuery('')
    setErrorMsg('')
    setRenderMeta(null)
  }

  const handleToggleSelect = (uid) => {
    setPages((prev) =>
      prev.map((p) => (p.uid === uid ? { ...p, selected: !p.selected } : p)),
    )
  }

  const handleRotatePage = (uid, delta = 90) => {
    setPages((prev) =>
      prev.map((p) =>
        p.uid === uid
          ? { ...p, rotationDeg: (p.rotationDeg + delta + 360) % 360 }
          : p,
      ),
    )
  }

  const handleRotateAll = () => {
    setPages((prev) =>
      prev.map((p) => ({ ...p, rotationDeg: (p.rotationDeg + 90) % 360 })),
    )
  }

  const handleMovePage = (idx, dir) => {
    const targetIdx = idx + dir
    if (targetIdx < 0 || targetIdx >= pages.length) return
    setPages((prev) => {
      const next = [...prev]
      const [item] = next.splice(idx, 1)
      next.splice(targetIdx, 0, item)
      return next
    })
  }

  const handleRemovePage = (uid) => {
    setPages((prev) => {
      const filtered = prev.filter((p) => p.uid !== uid)
      if (focusedUid === uid) {
        setFocusedUid(filtered[0]?.uid || '')
      }
      return filtered
    })
  }

  const handleApplyRange = () => {
    const parsed = parsePageRangeSelection(rangeInput, pages.length)
    if (!parsed) {
      setErrorMsg('Enter a valid 1-based range like "1-2, 4".')
      return
    }
    setErrorMsg('')
    setPages((prev) =>
      prev.map((p, idx) => ({ ...p, selected: parsed.has(idx) })),
    )
  }

  const handleExportPdf = async () => {
    if (selectedPages.length === 0) {
      setErrorMsg('Select at least one page before exporting.')
      return
    }
    setBusyMessage('Building PDF...')
    setErrorMsg('')
    try {
      const bytes = await buildMergedPdf(selectedPages, {
        title: exportName.replace(/\.pdf$/i, ''),
      })
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const safeName = (exportName.trim() || 'jsondev-output.pdf').replace(
        /(\.pdf)?$/i,
        '.pdf',
      )
      a.href = url
      a.download = safeName
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to build exported PDF.')
    } finally {
      setBusyMessage('')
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

  const extractedJsonString = useMemo(() => {
    if (pages.length === 0) return ''
    return JSON.stringify(buildExtractedJsonPayload({ sources, pages }), null, 2)
  }, [sources, pages])

  const extractedJsonLines = useMemo(
    () => (extractedJsonString ? extractedJsonString.split('\n') : []),
    [extractedJsonString],
  )

  const allTextJoined = useMemo(
    () =>
      pages
        .map(
          (p, i) =>
            `--- Page ${i + 1} (${p.sourceName} #${p.sourcePageNumber}) ---\n${getEffectivePageText(p) || '(No text layer found)'}`,
        )
        .join('\n\n'),
    [pages],
  )

  const filteredTextPages = useMemo(() => {
    const q = textQuery.trim().toLowerCase()
    const mapped = pages.map((p, idx) => ({
      page: p,
      studioNum: idx + 1,
      liveText: getEffectivePageText(p),
    }))
    if (!q) return mapped
    return mapped.filter(
      ({ page, liveText }) =>
        liveText.toLowerCase().includes(q) ||
        page.sourceName.toLowerCase().includes(q),
    )
  }, [pages, textQuery])

  const selectedEditItem = useMemo(() => {
    if (!focusedPage || !selectedEditTarget) return null
    if (selectedEditTarget.kind === 'run') {
      const run = (focusedPage.editRuns || []).find(
        (r) => r.id === selectedEditTarget.id,
      )
      return run ? { kind: 'run', item: run } : null
    }
    const ann = (focusedPage.annotations || []).find(
      (a) => a.id === selectedEditTarget.id,
    )
    return ann ? { kind: 'ann', item: ann } : null
  }, [focusedPage, selectedEditTarget])

  const handleUpdateRun = (pageUid, runId, patch) => {
    setPages((prev) =>
      prev.map((p) =>
        p.uid !== pageUid
          ? p
          : {
              ...p,
              editRuns: (p.editRuns || []).map((r) =>
                r.id === runId ? { ...r, ...patch } : r,
              ),
            },
      ),
    )
  }

  const handleUpdateAnnotation = (pageUid, annId, patch) => {
    setPages((prev) =>
      prev.map((p) =>
        p.uid !== pageUid
          ? p
          : {
              ...p,
              annotations: (p.annotations || []).map((a) =>
                a.id === annId ? { ...a, ...patch } : a,
              ),
            },
      ),
    )
  }

  const handleRemoveAnnotation = (pageUid, annId) => {
    setPages((prev) =>
      prev.map((p) =>
        p.uid !== pageUid
          ? p
          : {
              ...p,
              annotations: (p.annotations || []).filter((a) => a.id !== annId),
            },
      ),
    )
    setSelectedEditTarget((prev) =>
      prev?.kind === 'ann' && prev.id === annId ? null : prev,
    )
  }

  const handleResetPageEdits = (pageUid) => {
    setPages((prev) =>
      prev.map((p) =>
        p.uid !== pageUid
          ? p
          : {
              ...p,
              editRuns: (p.editRuns || []).map((r) => ({
                ...r,
                text: r.originalText,
                deleted: false,
                colorHex: '#18181b',
                patchColor: '#ffffff',
              })),
              annotations: [],
            },
      ),
    )
    setSelectedEditTarget(null)
  }

  const handleFindReplace = (scope) => {
    const query = findQuery
    if (!query || !focusedPage) return
    setPages((prev) =>
      prev.map((p) => {
        if (scope === 'page' && p.uid !== focusedPage.uid) return p
        return {
          ...p,
          editRuns: (p.editRuns || []).map((r) => {
            if (r.deleted || !r.text.includes(query)) return r
            return {
              ...r,
              text: r.text.split(query).join(replaceValue),
            }
          }),
        }
      }),
    )
  }

  const handleEditCanvasClick = (e) => {
    if (!focusedPage || editTool === 'select' || !renderMeta?.toPdfPoint) return
    const canvas = previewCanvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const vx = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width))
    const vy = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height))
    const [pdfX, pdfY] = renderMeta.toPdfPoint(vx, vy)

    const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    let newAnn
    if (editTool === 'add-text') {
      newAnn = {
        id,
        type: 'text',
        x: Math.round(pdfX),
        y: Math.round(pdfY),
        text: 'Edited note',
        fontSize: 13,
        fontFamily: 'sans',
        bold: false,
        colorHex: '#078080',
      }
    } else if (editTool === 'whiteout') {
      newAnn = {
        id,
        type: 'whiteout',
        x: Math.round(pdfX - 60),
        y: Math.round(pdfY - 10),
        width: 140,
        height: 22,
        colorHex: '#ffffff',
      }
    } else {
      newAnn = {
        id,
        type: 'highlight',
        x: Math.round(pdfX - 70),
        y: Math.round(pdfY - 9),
        width: 150,
        height: 20,
        colorHex: '#f59e0b',
      }
    }

    setPages((prev) =>
      prev.map((p) =>
        p.uid !== focusedPage.uid
          ? p
          : { ...p, annotations: [...(p.annotations || []), newAnn] },
      ),
    )
    setSelectedEditTarget({ kind: 'ann', id })
    setEditTool('select')
  }

  const handleDownloadSidecar = (content, filename, mime) => {
    if (!content) return
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const leftPane = (
    <section
      className={`pane-card pane-primary ${dragging ? 'is-dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        handleFileList(e.dataTransfer.files)
      }}
    >
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot ${pages.length > 0 ? 'dot-valid' : ''}`}
            aria-hidden="true"
          />
          <span className="pane-label">Pages &amp; Merge</span>
          <span className="pane-meta">
            {pages.length > 0
              ? `${selectedPages.length}/${pages.length} kept · ${formatBytes(totalSourceBytes)}`
              : 'Drop .pdf files'}
          </span>
        </div>

        <div className="pane-actions">
          <button
            type="button"
            className="text-action"
            onClick={() => fileInputRef.current?.click()}
          >
            + Add PDF
          </button>
          {pages.length > 0 && (
            <>
              <button
                type="button"
                className="text-action"
                onClick={() =>
                  setPages((prev) => prev.map((p) => ({ ...p, selected: true })))
                }
              >
                All
              </button>
              <button
                type="button"
                className="text-action"
                onClick={() =>
                  setPages((prev) => prev.map((p) => ({ ...p, selected: false })))
                }
              >
                None
              </button>
              <button
                type="button"
                className="text-action"
                onClick={handleRotateAll}
                title="Rotate every page by +90°"
              >
                Rotate All
              </button>
            </>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        hidden
        onChange={(e) => {
          handleFileList(e.target.files)
          e.target.value = ''
        }}
      />

      {pages.length > 0 && (
        <div className="pdf-toolbar-strip">
          <div className="pdf-range-box">
            <input
              type="text"
              className="codec-input-box pdf-range-input"
              value={rangeInput}
              onChange={(e) => setRangeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyRange()
              }}
              placeholder="Range split: e.g. 1-2, 4"
              aria-label="Page range selection"
              spellCheck={false}
            />
            <button
              type="button"
              className="pill-btn"
              onClick={handleApplyRange}
              disabled={!rangeInput.trim()}
            >
              Select Range
            </button>
          </div>
          <input
            type="text"
            className="codec-input-box pdf-name-input"
            value={exportName}
            onChange={(e) => setExportName(e.target.value)}
            placeholder="output.pdf"
            aria-label="Exported PDF filename"
            spellCheck={false}
          />
        </div>
      )}

      <div className="pdf-pages-viewport">
        {pages.length === 0 ? (
          <div className="pdf-drop-empty">
            <p className="pdf-drop-title">Drop one or multiple PDF files here</p>
            <p className="pdf-drop-sub">
              Reorder or rotate pages, split page ranges, merge multiple documents,
              and inspect text &amp; JSON — completely in your browser.
            </p>
            <div className="pdf-empty-actions">
              <button
                type="button"
                className="btn-solid"
                onClick={() => fileInputRef.current?.click()}
              >
                Choose PDF Files
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={handleLoadSample}
              >
                Load Sample PDFs
              </button>
            </div>
          </div>
        ) : (
          <div className="pdf-pages-grid">
            {pages.map((page, idx) => {
              const isFocused = focusedIndex === idx
              return (
                <div
                  key={page.uid}
                  className={`pdf-page-card ${isFocused ? 'is-focused' : ''} ${!page.selected ? 'is-excluded' : ''}`}
                >
                  <div className="pdf-page-card-top">
                    <label className="pdf-page-check">
                      <input
                        type="checkbox"
                        checked={page.selected}
                        onChange={() => handleToggleSelect(page.uid)}
                        aria-label={`Include page ${idx + 1}`}
                      />
                      <span>P{idx + 1}</span>
                      {(page.editRuns || []).some(
                        (r) => r.deleted || r.text !== r.originalText,
                      ) || (page.annotations || []).length > 0 ? (
                        <span className="pdf-edited-dot" title="Contains edits" />
                      ) : null}
                    </label>
                    <span className="pdf-page-src" title={page.sourceName}>
                      {page.sourceName} · #{page.sourcePageNumber}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="pdf-thumb-btn"
                    onClick={() => setFocusedUid(page.uid)}
                    title={`Preview page ${idx + 1}`}
                  >
                    {page.thumbUrl ? (
                      <img
                        src={page.thumbUrl}
                        alt={`Thumbnail of page ${idx + 1}`}
                        className="pdf-thumb-img"
                        style={{
                          transform: `rotate(${page.rotationDeg}deg)`,
                        }}
                      />
                    ) : (
                      <span className="pdf-thumb-fallback">Page {idx + 1}</span>
                    )}
                  </button>

                  <div className="pdf-page-actions">
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => handleMovePage(idx, -1)}
                      disabled={idx === 0}
                      title="Move earlier"
                      aria-label={`Move page ${idx + 1} earlier`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => handleMovePage(idx, 1)}
                      disabled={idx === pages.length - 1}
                      title="Move later"
                      aria-label={`Move page ${idx + 1} later`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => handleRotatePage(page.uid, 90)}
                      title="Rotate +90 degrees"
                    >
                      ↻ {page.rotationDeg ? `${page.rotationDeg}°` : ''}
                    </button>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => handleRemovePage(page.uid)}
                      title="Remove page"
                      aria-label={`Remove page ${idx + 1}`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )

  const rightPane = (
    <section className="pane-card pane-secondary formatter-output-card">
      <div className="pane-bar">
        <div className="pane-title-wrap">
          <span
            className={`status-dot ${pages.length > 0 ? 'dot-valid' : ''}`}
            aria-hidden="true"
          />
          <span className="pane-label">Studio Output</span>
          {pages.length > 0 && (
            <span className={`processed-pill ${justUpdated ? 'is-fresh' : ''}`}>
              {selectedPages.length} kept
              {totalEditCount > 0 ? ` · ${totalEditCount} edits` : ''}
            </span>
          )}
          {busyMessage && <span className="pane-meta">{busyMessage}</span>}
        </div>

        <div className="pane-actions">
          <div
            className="output-view-switch"
            role="group"
            aria-label="PDF studio output view"
          >
            {RIGHT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill-btn ${rightTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setRightTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {rightTab === 'text' && pages.length > 0 && (
            <>
              <button
                type="button"
                className="text-action"
                onClick={() => handleCopy('all-text', allTextJoined)}
              >
                {copiedKey === 'all-text' ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                className="text-action"
                onClick={() =>
                  handleDownloadSidecar(
                    allTextJoined,
                    'pdf-extracted.txt',
                    'text/plain;charset=utf-8',
                  )
                }
              >
                Download
              </button>
            </>
          )}

          {rightTab === 'json' && pages.length > 0 && (
            <>
              <button
                type="button"
                className="text-action"
                onClick={() => handleCopy('all-json', extractedJsonString)}
              >
                {copiedKey === 'all-json' ? 'Copied' : 'Copy JSON'}
              </button>
              <button
                type="button"
                className="text-action"
                onClick={() =>
                  handleDownloadSidecar(
                    extractedJsonString,
                    'pdf-extracted.json',
                    'application/json;charset=utf-8',
                  )
                }
              >
                Download
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="error-strip" role="alert">
          {errorMsg}
        </div>
      )}

      {pages.length === 0 ? (
        <div className="formatter-output-viewport">
          <div className="formatter-empty">
            <AnimatedJsonMascot mode="logo" size="lg" />
            <p>
              Add one or more PDF files on the left — or click{' '}
              <strong>Sample</strong> to explore merge, split, rotate, preview, and
              text/JSON extraction.
            </p>
          </div>
        </div>
      ) : rightTab === 'preview' ? (
        <div className="pdf-preview-wrap">
          <div className="formatter-subbar">
            <div className="indent-group">
              <button
                type="button"
                className="pill-btn"
                disabled={focusedIndex <= 0}
                onClick={() => setFocusedUid(pages[focusedIndex - 1].uid)}
              >
                Prev
              </button>
              <span className="pane-meta">
                Page {focusedIndex + 1} / {pages.length}
              </span>
              <button
                type="button"
                className="pill-btn"
                disabled={focusedIndex >= pages.length - 1}
                onClick={() => setFocusedUid(pages[focusedIndex + 1].uid)}
              >
                Next
              </button>
            </div>

            <div className="indent-group">
              <button
                type="button"
                className="pill-btn"
                onClick={() =>
                  setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))
                }
              >
                -
              </button>
              <span className="pane-meta">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="pill-btn"
                onClick={() =>
                  setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))
                }
              >
                +
              </button>
              {focusedPage && (
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => handleRotatePage(focusedPage.uid, 90)}
                >
                  Rotate +90°
                </button>
              )}
            </div>
          </div>

          <div className="formatter-output-viewport pdf-canvas-stage">
            <div className="pdf-canvas-frame">
              <canvas ref={previewCanvasRef} className="pdf-preview-canvas" />
            </div>
            {focusedPage && (
              <p className="pdf-preview-caption">
                {focusedPage.sourceName} · Source page #{focusedPage.sourcePageNumber}{' '}
                ({focusedPage.widthPt}×{focusedPage.heightPt} pt
                {renderMeta ? ` · ${renderMeta.width}×${renderMeta.height}px` : ''})
              </p>
            )}
          </div>
        </div>
      ) : rightTab === 'edit' ? (
        <div className="pdf-preview-wrap">
          <div className="formatter-subbar pdf-edit-bar">
            <div className="indent-group" role="group" aria-label="PDF edit mode">
              {EDIT_TOOLS.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  className={`pill-btn ${editTool === tool.id ? 'is-active' : ''}`}
                  onClick={() => setEditTool(tool.id)}
                >
                  {tool.label}
                </button>
              ))}
            </div>
            {focusedPage && (
              <div className="indent-group">
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => handleResetPageEdits(focusedPage.uid)}
                >
                  Reset Page
                </button>
              </div>
            )}
          </div>

          <div className="pdf-find-replace-bar">
            <input
              type="text"
              className="codec-input-box pdf-find-input"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Find text in PDF..."
              aria-label="Find text in PDF"
              spellCheck={false}
            />
            <input
              type="text"
              className="codec-input-box pdf-find-input"
              value={replaceValue}
              onChange={(e) => setReplaceValue(e.target.value)}
              placeholder="Replace with..."
              aria-label="Replacement text"
              spellCheck={false}
            />
            <button
              type="button"
              className="pill-btn"
              disabled={!findQuery}
              onClick={() => handleFindReplace('page')}
            >
              Replace Page
            </button>
            <button
              type="button"
              className="pill-btn"
              disabled={!findQuery}
              onClick={() => handleFindReplace('all')}
            >
              Replace All
            </button>
          </div>

          <div className="formatter-output-viewport pdf-edit-viewport">
            {selectedEditItem && focusedPage && (
              <div className="pdf-inspector-editor">
                {selectedEditItem.kind === 'run' ? (
                  <>
                    <div className="pdf-editor-head">
                      <span className="idgen-label">
                        Editing Line{' '}
                        {selectedEditItem.item.deleted ? '(Hidden / Whiteout)' : ''}
                      </span>
                      <div className="indent-group">
                        <button
                          type="button"
                          className={`pill-btn ${selectedEditItem.item.bold ? 'is-active' : ''}`}
                          onClick={() =>
                            handleUpdateRun(
                              focusedPage.uid,
                              selectedEditItem.item.id,
                              { bold: !selectedEditItem.item.bold },
                            )
                          }
                        >
                          B
                        </button>
                        {['sans', 'mono', 'serif'].map((fam) => (
                          <button
                            key={fam}
                            type="button"
                            className={`pill-btn ${selectedEditItem.item.fontFamily === fam ? 'is-active' : ''}`}
                            onClick={() =>
                              handleUpdateRun(
                                focusedPage.uid,
                                selectedEditItem.item.id,
                                { fontFamily: fam },
                              )
                            }
                          >
                            {fam}
                          </button>
                        ))}
                        <input
                          type="number"
                          min={6}
                          max={72}
                          className="idgen-num-input pdf-size-input"
                          value={selectedEditItem.item.fontSize}
                          onChange={(e) =>
                            handleUpdateRun(
                              focusedPage.uid,
                              selectedEditItem.item.id,
                              {
                                fontSize: Math.max(
                                  6,
                                  Math.min(72, Number(e.target.value) || 12),
                                ),
                              },
                            )
                          }
                          aria-label="Font size in points"
                        />
                      </div>
                    </div>

                    <div className="pdf-editor-controls">
                      <input
                        type="text"
                        className="codec-input-box pdf-edit-text-input"
                        value={selectedEditItem.item.text}
                        disabled={selectedEditItem.item.deleted}
                        onChange={(e) =>
                          handleUpdateRun(
                            focusedPage.uid,
                            selectedEditItem.item.id,
                            { text: e.target.value },
                          )
                        }
                        aria-label="Edited PDF line text"
                        spellCheck={false}
                      />
                      <div className="indent-group">
                        {EDIT_COLORS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className={`pdf-color-dot ${selectedEditItem.item.colorHex === c.id ? 'is-active' : ''}`}
                            style={{ backgroundColor: c.id }}
                            title={c.label}
                            aria-label={`Color ${c.label}`}
                            onClick={() =>
                              handleUpdateRun(
                                focusedPage.uid,
                                selectedEditItem.item.id,
                                { colorHex: c.id },
                              )
                            }
                          />
                        ))}
                        <button
                          type="button"
                          className={`pill-btn ${selectedEditItem.item.deleted ? 'is-active' : ''}`}
                          onClick={() =>
                            handleUpdateRun(
                              focusedPage.uid,
                              selectedEditItem.item.id,
                              { deleted: !selectedEditItem.item.deleted },
                            )
                          }
                        >
                          {selectedEditItem.item.deleted ? 'Restore' : 'Whiteout'}
                        </button>
                        <button
                          type="button"
                          className="pill-btn"
                          onClick={() =>
                            handleUpdateRun(
                              focusedPage.uid,
                              selectedEditItem.item.id,
                              {
                                text: selectedEditItem.item.originalText,
                                deleted: false,
                                colorHex: '#18181b',
                              },
                            )
                          }
                        >
                          Revert
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="pdf-editor-head">
                      <span className="idgen-label">
                        Added {selectedEditItem.item.type}
                      </span>
                      <div className="indent-group">
                        {selectedEditItem.item.type === 'text' ? (
                          <input
                            type="number"
                            min={6}
                            max={72}
                            className="idgen-num-input pdf-size-input"
                            value={selectedEditItem.item.fontSize}
                            onChange={(e) =>
                              handleUpdateAnnotation(
                                focusedPage.uid,
                                selectedEditItem.item.id,
                                {
                                  fontSize: Math.max(
                                    6,
                                    Math.min(72, Number(e.target.value) || 13),
                                  ),
                                },
                              )
                            }
                            aria-label="Added text size"
                          />
                        ) : (
                          <>
                            <input
                              type="number"
                              min={16}
                              max={600}
                              className="idgen-num-input pdf-size-input"
                              value={selectedEditItem.item.width}
                              onChange={(e) =>
                                handleUpdateAnnotation(
                                  focusedPage.uid,
                                  selectedEditItem.item.id,
                                  {
                                    width: Math.max(
                                      16,
                                      Math.min(600, Number(e.target.value) || 140),
                                    ),
                                  },
                                )
                              }
                              aria-label="Box width"
                            />
                            <input
                              type="number"
                              min={8}
                              max={400}
                              className="idgen-num-input pdf-size-input"
                              value={selectedEditItem.item.height}
                              onChange={(e) =>
                                handleUpdateAnnotation(
                                  focusedPage.uid,
                                  selectedEditItem.item.id,
                                  {
                                    height: Math.max(
                                      8,
                                      Math.min(400, Number(e.target.value) || 20),
                                    ),
                                  },
                                )
                              }
                              aria-label="Box height"
                            />
                          </>
                        )}
                        <button
                          type="button"
                          className="pill-btn"
                          onClick={() =>
                            handleRemoveAnnotation(
                              focusedPage.uid,
                              selectedEditItem.item.id,
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {selectedEditItem.item.type === 'text' && (
                      <div className="pdf-editor-controls">
                        <input
                          type="text"
                          className="codec-input-box pdf-edit-text-input"
                          value={selectedEditItem.item.text}
                          onChange={(e) =>
                            handleUpdateAnnotation(
                              focusedPage.uid,
                              selectedEditItem.item.id,
                              { text: e.target.value },
                            )
                          }
                          aria-label="Added text content"
                          spellCheck={false}
                        />
                        <div className="indent-group">
                          {EDIT_COLORS.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              className={`pdf-color-dot ${selectedEditItem.item.colorHex === c.id ? 'is-active' : ''}`}
                              style={{ backgroundColor: c.id }}
                              title={c.label}
                              onClick={() =>
                                handleUpdateAnnotation(
                                  focusedPage.uid,
                                  selectedEditItem.item.id,
                                  { colorHex: c.id },
                                )
                              }
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="pdf-edit-canvas-stage">
              <div
                className={`pdf-canvas-frame pdf-edit-frame ${editTool !== 'select' ? 'is-placing' : ''}`}
                onClick={handleEditCanvasClick}
              >
                <canvas ref={previewCanvasRef} className="pdf-preview-canvas" />
                {renderMeta && (
                  <div className="pdf-edit-overlay" aria-hidden={editTool !== 'select'}>
                    {(renderMeta.runBoxes || []).map((box) => {
                      const run = (focusedPage?.editRuns || []).find(
                        (r) => r.id === box.id,
                      )
                      const isModified =
                        run && (run.deleted || run.text !== run.originalText)
                      const isSel =
                        selectedEditTarget?.kind === 'run' &&
                        selectedEditTarget.id === box.id
                      return (
                        <button
                          key={box.id}
                          type="button"
                          className={`pdf-hit-box ${isModified ? 'is-modified' : ''} ${isSel ? 'is-selected' : ''}`}
                          style={{
                            left: `${(box.left / Math.max(1, renderMeta.width)) * 100}%`,
                            top: `${(box.top / Math.max(1, renderMeta.height)) * 100}%`,
                            width: `${(box.width / Math.max(1, renderMeta.width)) * 100}%`,
                            height: `${(box.height / Math.max(1, renderMeta.height)) * 100}%`,
                          }}
                          onClick={(ev) => {
                            if (editTool !== 'select') return
                            ev.stopPropagation()
                            setSelectedEditTarget({ kind: 'run', id: box.id })
                          }}
                          title={run ? `Edit: ${run.text}` : 'Edit text'}
                        />
                      )
                    })}

                    {(renderMeta.annBoxes || []).map((box) => {
                      const isSel =
                        selectedEditTarget?.kind === 'ann' &&
                        selectedEditTarget.id === box.id
                      return (
                        <button
                          key={box.id}
                          type="button"
                          className={`pdf-hit-box is-ann ${isSel ? 'is-selected' : ''}`}
                          style={{
                            left: `${(box.left / Math.max(1, renderMeta.width)) * 100}%`,
                            top: `${(box.top / Math.max(1, renderMeta.height)) * 100}%`,
                            width: `${(box.width / Math.max(1, renderMeta.width)) * 100}%`,
                            height: `${(box.height / Math.max(1, renderMeta.height)) * 100}%`,
                          }}
                          onClick={(ev) => {
                            if (editTool !== 'select') return
                            ev.stopPropagation()
                            setSelectedEditTarget({ kind: 'ann', id: box.id })
                          }}
                          title="Edit annotation"
                        />
                      )
                    })}
                  </div>
                )}
              </div>
              <p className="pdf-preview-caption">
                {editTool === 'select'
                  ? 'Click any highlighted line on the page (or pick from the list below) to edit text.'
                  : `Click anywhere on the PDF page to place ${editTool}.`}
              </p>
            </div>

            {focusedPage && (focusedPage.editRuns || []).length > 0 && (
              <div className="pdf-lines-drawer">
                <div className="codec-card-head">
                  <span className="codec-card-title">
                    Page {focusedIndex + 1} Text Lines ({focusedPage.editRuns.length})
                  </span>
                </div>
                <div className="pdf-lines-list">
                  {focusedPage.editRuns.map((run) => {
                    const isMod = run.deleted || run.text !== run.originalText
                    const isSel =
                      selectedEditTarget?.kind === 'run' &&
                      selectedEditTarget.id === run.id
                    return (
                      <button
                        key={run.id}
                        type="button"
                        className={`pdf-line-pick ${isSel ? 'is-selected' : ''} ${isMod ? 'is-modified' : ''}`}
                        onClick={() => {
                          setEditTool('select')
                          setSelectedEditTarget({ kind: 'run', id: run.id })
                        }}
                      >
                        <code>{run.deleted ? '[Whiteout]' : run.text}</code>
                        {isMod && <span className="codec-badge">edited</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : rightTab === 'text' ? (
        <div className="pdf-preview-wrap">
          <div className="formatter-subbar">
            <input
              type="search"
              className="codec-input-box pdf-text-search"
              value={textQuery}
              onChange={(e) => setTextQuery(e.target.value)}
              placeholder="Search extracted text across all pages..."
              aria-label="Search extracted PDF text"
            />
            <span className="pane-meta">
              {filteredTextPages.length} / {pages.length} pages shown
            </span>
          </div>
          <div className="formatter-output-viewport pdf-text-list">
            {filteredTextPages.map(({ page, studioNum, liveText }) => (
              <div key={page.uid} className="codec-card">
                <div className="codec-card-head">
                  <div className="codec-card-title-wrap">
                    <span className="codec-card-title">
                      Page {studioNum} · {page.sourceName} (#{page.sourcePageNumber})
                    </span>
                    <span className="codec-badge">
                      {liveText
                        ? `${liveText.trim().split(/\s+/).filter(Boolean).length} words`
                        : '0 words'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => handleCopy(`txt-${page.uid}`, liveText)}
                    disabled={!liveText}
                  >
                    {copiedKey === `txt-${page.uid}` ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="codec-value is-multiline pdf-extracted-pre">
                  {liveText || '(No selectable text layer on this page)'}
                </pre>
              </div>
            ))}
          </div>
        </div>
      ) : rightTab === 'json' ? (
        <div className="formatter-output-viewport pdf-json-viewport">
          <div className="code-view">
            {extractedJsonLines.map((line, i) => (
              <div key={i} className="code-line">
                <span className="line-num">{i + 1}</span>
                <span className="line-code">{renderSyntaxLine(line)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="formatter-output-viewport pdf-info-list">
          <div className="codec-card">
            <div className="codec-card-head">
              <span className="codec-card-title">Loaded PDF Files ({sources.length})</span>
            </div>
            <div className="codec-param-table">
              {sources.map((src) => (
                <div key={src.id} className="pdf-info-row">
                  <div>
                    <strong>{src.name}</strong>
                    <div className="pane-meta">
                      {src.pageCount} pages · {formatBytes(src.sizeBytes)}
                      {src.pdfVersion ? ` · PDF ${src.pdfVersion}` : ''}
                      {src.title ? ` · "${src.title}"` : ''}
                      {src.author ? ` by ${src.author}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="codec-card">
            <div className="codec-card-head">
              <span className="codec-card-title">Page Dimensions &amp; State</span>
            </div>
            <div className="codec-param-table">
              {pages.map((p, idx) => (
                <div key={p.uid} className="codec-param-row">
                  <span className="codec-param-key">Page {idx + 1}</span>
                  <span className="codec-param-val">
                    {p.sourceName} #{p.sourcePageNumber} · {p.widthPt}×{p.heightPt} pt
                    {p.rotationDeg ? ` · +${p.rotationDeg}°` : ''}
                  </span>
                  <span className="codec-badge">
                    {p.selected ? 'Included' : 'Excluded'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )

  return (
    <>
      <header className="page-header">
        <div className="brand">
          <h1>PDF Studio</h1>
          <p>
            Merge, split, reorder, and rotate PDFs, preview pages, or extract text &amp;
            JSON locally.
          </p>
        </div>

        <div className="header-right-group">
          <div className="header-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => fileInputRef.current?.click()}
            >
              Add PDFs
            </button>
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
              disabled={pages.length === 0}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn-solid"
              onClick={handleExportPdf}
              disabled={selectedPages.length === 0 || Boolean(busyMessage)}
            >
              Export PDF ({selectedPages.length})
            </button>
          </div>
          <span className="header-divider" aria-hidden="true" />
          {themeSlot}
        </div>
      </header>

      <ResizableSplit
        storageKey="pdf-studio"
        leftAriaLabel="PDF pages and merge organizer"
        rightAriaLabel="PDF preview, text, and JSON output"
        left={leftPane}
        right={rightPane}
      />
    </>
  )
}

export default PdfStudioTool
