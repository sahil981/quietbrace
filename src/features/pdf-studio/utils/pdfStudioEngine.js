import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

let pdfjsPromise = null
let pdfLibPromise = null

async function getPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = workerSrc
      return mod
    })
  }
  return pdfjsPromise
}

async function getPdfLib() {
  if (!pdfLibPromise) {
    pdfLibPromise = import('pdf-lib')
  }
  return pdfLibPromise
}

function reconstructTextFromItems(items) {
  if (!Array.isArray(items) || items.length === 0) return ''
  const lines = []
  let currentLine = ''
  let lastY = null

  for (const item of items) {
    if (!item || typeof item.str !== 'string') continue
    const y = Array.isArray(item.transform) ? item.transform[5] : null
    if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
      if (currentLine.trim()) lines.push(currentLine.trimEnd())
      currentLine = item.str
    } else {
      if (
        currentLine &&
        !currentLine.endsWith(' ') &&
        item.str &&
        !item.str.startsWith(' ')
      ) {
        currentLine += ' '
      }
      currentLine += item.str
    }
    if (item.hasEOL) {
      if (currentLine.trim()) lines.push(currentLine.trimEnd())
      currentLine = ''
      lastY = null
    } else if (y !== null) {
      lastY = y
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trimEnd())
  return lines.join('\n')
}

async function disposePdfDocument(pdfDoc, loadingTask) {
  try {
    if (typeof pdfDoc?.destroy === 'function') {
      await pdfDoc.destroy()
      return
    }
    if (typeof pdfDoc?.cleanup === 'function') {
      await pdfDoc.cleanup()
    }
    if (typeof loadingTask?.destroy === 'function') {
      await loadingTask.destroy()
    }
  } catch {
    // Ignore cleanup errors on already-disposed tasks.
  }
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Generates two sample multi-page PDF files in memory using `pdf-lib`
 * so users can test Merge, Split, Rotate, Preview, and Text/JSON extraction with zero uploads.
 */
export async function createSamplePdfFiles() {
  const { PDFDocument, StandardFonts, rgb } = await getPdfLib()

  const buildDoc = async (title, author, pagesSpec) => {
    const doc = await PDFDocument.create()
    doc.setTitle(title)
    doc.setAuthor(author)
    doc.setSubject('JsonDev PDF Studio Demo Document')
    doc.setCreator('JsonDev Browser-Local PDF Studio')

    const fontRegular = await doc.embedFont(StandardFonts.Helvetica)
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold)
    const fontMono = await doc.embedFont(StandardFonts.Courier)

    for (const spec of pagesSpec) {
      const page = doc.addPage([612, 792])
      page.drawRectangle({
        x: 44,
        y: 722,
        width: 524,
        height: 2,
        color: rgb(0.03, 0.5, 0.5),
      })
      page.drawText('JsonDev · Browser-Local PDF Studio', {
        x: 44,
        y: 734,
        size: 10,
        font: fontBold,
        color: rgb(0.03, 0.5, 0.5),
      })
      page.drawText(spec.heading, {
        x: 44,
        y: 678,
        size: 20,
        font: fontBold,
        color: rgb(0.14, 0.14, 0.14),
      })

      let y = 636
      for (const line of spec.body) {
        page.drawText(line, {
          x: 44,
          y,
          size: 12,
          font: line.startsWith('{') || line.startsWith(' ') ? fontMono : fontRegular,
          color: rgb(0.2, 0.22, 0.22),
        })
        y -= 22
      }

      page.drawText(spec.footer, {
        x: 44,
        y: 44,
        size: 9,
        font: fontRegular,
        color: rgb(0.45, 0.48, 0.48),
      })
    }

    const bytes = await doc.save()
    return new Uint8Array(bytes)
  }

  const fileA = await buildDoc('JsonDev API Release Summary', 'JsonDev Team', [
    {
      heading: '1. Platform Overview',
      body: [
        'All PDF merge, split, rotate, preview, and extraction steps run locally.',
        'Files never leave your device — zero server uploads or tracking scripts.',
        '',
        'Sample API Endpoint Metadata:',
        '{ "service": "orders-api", "version": "2.4.0", "status": "healthy" }',
      ],
      footer: 'api-release-summary.pdf · Page 1',
    },
    {
      heading: '2. Extracted Schema Metrics',
      body: [
        'Use the Text or JSON tab to copy structured page text immediately.',
        'Select page subsets or type a range such as "1, 3" to split outputs.',
        '',
        '{ "latencyP95Ms": 29, "region": "us-east", "rateLimit": 1200 }',
      ],
      footer: 'api-release-summary.pdf · Page 2',
    },
  ])

  const fileB = await buildDoc('Appendix & Migration Checklist', 'DevOps Notes', [
    {
      heading: 'Appendix A · Environment Checklist',
      body: [
        'Drag or add multiple PDF files to merge them cleanly in one document.',
        'Rotate individual pages by 90 degrees or reorder pages before export.',
        'Check exported file metadata in the Info tab.',
      ],
      footer: 'appendix-checklist.pdf · Page 1',
    },
  ])

  return [
    { name: 'api-release-summary.pdf', bytes: fileA },
    { name: 'appendix-checklist.pdf', bytes: fileB },
  ]
}

/**
 * Loads one or more `{ name, bytes }` PDFs, renders compact thumbnail images,
 * and extracts document metadata + per-page text via pdfjs-dist.
 */
export async function inspectAndLoadPdfFiles(inputs) {
  const pdfjs = await getPdfJs()
  const loadedSources = []
  const pages = []

  for (const item of inputs) {
    const rawBytes =
      item.bytes instanceof Uint8Array ? item.bytes : new Uint8Array(item.bytes)
    // Pass a copied Uint8Array to pdf.js because its worker transfers/detaches the buffer.
    const loadingTask = pdfjs.getDocument({
      data: rawBytes.slice(),
      verbosity: 0,
    })
    const pdfDoc = await loadingTask.promise
    let metaResult = null
    try {
      metaResult = await pdfDoc.getMetadata()
    } catch {
      metaResult = null
    }

    const info = metaResult?.info || {}
    const sourceId = `${item.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const sourceMeta = {
      id: sourceId,
      name: item.name,
      sizeBytes: rawBytes.byteLength,
      pageCount: pdfDoc.numPages,
      title: info.Title || '',
      author: info.Author || '',
      subject: info.Subject || '',
      creator: info.Creator || '',
      producer: info.Producer || '',
      pdfVersion: info.PDFFormatVersion || '',
    }
    loadedSources.push(sourceMeta)

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum)
      const baseViewport = page.getViewport({ scale: 1 })

      // Render crisp small thumbnail (~180px wide)
      const thumbScale = Math.min(0.45, 180 / Math.max(1, baseViewport.width))
      const thumbViewport = page.getViewport({ scale: thumbScale })
      let thumbUrl = ''
      if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(thumbViewport.width))
        canvas.height = Math.max(1, Math.round(thumbViewport.height))
        const ctx = canvas.getContext('2d')
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport: thumbViewport }).promise
          thumbUrl = canvas.toDataURL('image/jpeg', 0.82)
        }
      }

      let extractedText = ''
      let editRuns = []
      try {
        const textContent = await page.getTextContent()
        extractedText = reconstructTextFromItems(textContent.items)
        editRuns = extractEditableTextRuns(textContent, `${sourceId}-p${pageNum}`)
      } catch {
        extractedText = ''
        editRuns = []
      }

      pages.push({
        uid: `${sourceId}-p${pageNum}`,
        sourceId,
        sourceName: item.name,
        sourceBytes: rawBytes,
        sourcePageIndex: pageNum - 1,
        sourcePageNumber: pageNum,
        widthPt: Math.round(baseViewport.width),
        heightPt: Math.round(baseViewport.height),
        baseRotation: page.rotate || 0,
        rotationDeg: 0,
        selected: true,
        text: extractedText,
        editRuns,
        annotations: [],
        thumbUrl,
      })
    }

    await disposePdfDocument(pdfDoc, loadingTask)
  }

  return { sources: loadedSources, pages }
}

function parseHexToRgbFloat(hex) {
  const clean = String(hex || '#18181b').replace('#', '')
  if (!/^[0-9a-f]{6}$/i.test(clean)) return [0.09, 0.09, 0.11]
  return [
    Number.parseInt(clean.slice(0, 2), 16) / 255,
    Number.parseInt(clean.slice(2, 4), 16) / 255,
    Number.parseInt(clean.slice(4, 6), 16) / 255,
  ]
}

function sanitizeForWinAnsi(text) {
  return String(text ?? '')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2013/g, '-')
    .replace(/[^\x20-\xFF\n]/g, '?')
}

function inferFontStyle(fontName, styles) {
  const style = styles?.[fontName]
  const raw = `${fontName || ''} ${style?.fontFamily || ''}`.toLowerCase()
  const bold = /bold|black|heavy|semibold|demi/.test(raw)
  let fontFamily = 'sans'
  if (/mono|courier|consolas|code|fixed/.test(raw)) fontFamily = 'mono'
  else if (/sans|helvetica|arial|inter|roboto/.test(raw)) fontFamily = 'sans'
  else if (/serif|times|georgia|garamond/.test(raw)) fontFamily = 'serif'
  return { fontFamily, bold }
}

function canvasFontSpec({ fontFamily, bold, fontSizePx }) {
  const weight = bold ? '700 ' : ''
  const family =
    fontFamily === 'mono'
      ? '"Courier New", Courier, monospace'
      : fontFamily === 'serif'
        ? 'Georgia, "Times New Roman", serif'
        : 'Helvetica, Arial, sans-serif'
  return `${weight}${fontSizePx}px ${family}`
}

/**
 * Groups pdf.js `getTextContent()` spans into line-level editable text runs
 * preserving PDF user-space baseline `(x, y)`, bounding box, font size, and family clues.
 */
export function extractEditableTextRuns(textContent, pageUid) {
  const items = textContent?.items || []
  const styles = textContent?.styles || {}
  const runs = []

  for (const item of items) {
    if (!item || typeof item.str !== 'string' || !item.str.trim()) continue
    const tr = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 1, 0, 0]
    const tx = tr[4] || 0
    const ty = tr[5] || 0
    const fontSize = Math.max(6, Math.min(72, Math.hypot(tr[2] || 0, tr[3] || 12) || item.height || 12))
    const width = Math.max(4, Number(item.width) || fontSize * 0.5 * item.str.length)
    const { fontFamily, bold } = inferFontStyle(item.fontName, styles)

    const prev = runs[runs.length - 1]
    const sameBaseline = prev && Math.abs(ty - prev.y) <= Math.max(2.5, fontSize * 0.28)
    const similarSize = prev && Math.abs(fontSize - prev.fontSize) <= 2.2
    const gap = prev ? tx - (prev.x + prev.width) : 999
    const closeHorizontally = gap >= -fontSize * 0.45 && gap <= fontSize * 1.45

    if (prev && sameBaseline && similarSize && closeHorizontally) {
      const needsSpace =
        gap > fontSize * 0.16 &&
        !prev.originalText.endsWith(' ') &&
        !item.str.startsWith(' ')
      prev.originalText += (needsSpace ? ' ' : '') + item.str
      prev.text = prev.originalText
      prev.width = Math.max(prev.width, tx + width - prev.x)
      continue
    }

    runs.push({
      id: `${pageUid}-r${runs.length + 1}`,
      originalText: item.str,
      text: item.str,
      x: Number(tx.toFixed(2)),
      y: Number(ty.toFixed(2)),
      width: Number(width.toFixed(2)),
      height: Number((fontSize * 1.25).toFixed(2)),
      fontSize: Number(fontSize.toFixed(1)),
      fontFamily,
      bold,
      colorHex: '#18181b',
      patchColor: '#ffffff',
      deleted: false,
    })
  }

  return runs
}

function drawEditsOntoCanvas({
  ctx,
  viewport,
  totalRotation,
  editRuns = [],
  annotations = [],
}) {
  const angleRad = ((totalRotation || 0) * Math.PI) / 180

  const drawTextAtPdfPoint = (text, xPdf, yPdf, fontSize, fontFamily, bold, colorHex) => {
    const [vx, vy] = viewport.convertToViewportPoint(xPdf, yPdf)
    ctx.save()
    ctx.translate(vx, vy)
    if (angleRad) ctx.rotate(angleRad)
    ctx.fillStyle = colorHex || '#18181b'
    ctx.font = canvasFontSpec({
      fontFamily,
      bold,
      fontSizePx: fontSize * viewport.scale,
    })
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(String(text || ''), 0, 0)
    ctx.restore()
  }

  // 1. Existing text run replacements / deletions
  for (const run of editRuns) {
    const isModified = run.deleted || run.text !== run.originalText
    if (!isModified) continue
    const padX = 2
    const boxBottomY = run.y - run.fontSize * 0.28
    const boxTopY = run.y + run.fontSize * 0.96
    const [x1, y1] = viewport.convertToViewportPoint(run.x - padX, boxBottomY)
    const [x2, y2] = viewport.convertToViewportPoint(
      run.x + Math.max(run.width, 16) + padX * 2,
      boxTopY,
    )
    const minX = Math.min(x1, x2)
    const minY = Math.min(y1, y2)
    const w = Math.abs(x2 - x1)
    const h = Math.abs(y2 - y1)

    ctx.save()
    ctx.fillStyle = run.patchColor || '#ffffff'
    ctx.fillRect(minX, minY, w, h)
    ctx.restore()

    if (!run.deleted && run.text) {
      drawTextAtPdfPoint(
        run.text,
        run.x,
        run.y,
        run.fontSize,
        run.fontFamily,
        run.bold,
        run.colorHex,
      )
    }
  }

  // 2. Added freeform text / whiteout / highlight annotations
  for (const ann of annotations) {
    if (ann.type === 'highlight' || ann.type === 'whiteout') {
      const [x1, y1] = viewport.convertToViewportPoint(ann.x, ann.y)
      const [x2, y2] = viewport.convertToViewportPoint(
        ann.x + (ann.width || 140),
        ann.y + (ann.height || 18),
      )
      ctx.save()
      if (ann.type === 'highlight') {
        ctx.globalAlpha = 0.28
        ctx.fillStyle = ann.colorHex || '#f59e0b'
      } else {
        ctx.fillStyle = ann.colorHex || '#ffffff'
      }
      ctx.fillRect(
        Math.min(x1, x2),
        Math.min(y1, y2),
        Math.abs(x2 - x1),
        Math.abs(y2 - y1),
      )
      ctx.restore()
    } else if (ann.type === 'text' && ann.text) {
      drawTextAtPdfPoint(
        ann.text,
        ann.x,
        ann.y,
        ann.fontSize || 13,
        ann.fontFamily || 'sans',
        Boolean(ann.bold),
        ann.colorHex || '#078080',
      )
    }
  }
}

/**
 * Renders a single PDF page cleanly onto a target HTMLCanvasElement at the requested zoom + delta rotation,
 * overlaying live text edits & annotations and returning viewport box positions for hit-testing.
 */
export async function renderPageToCanvas({
  sourceBytes,
  sourcePageIndex,
  rotationDeg = 0,
  scale = 1.25,
  canvas,
  editRuns = [],
  annotations = [],
}) {
  if (!canvas || !sourceBytes) return null
  const pdfjs = await getPdfJs()
  const loadingTask = pdfjs.getDocument({
    data: sourceBytes.slice(),
    verbosity: 0,
  })
  const pdfDoc = await loadingTask.promise
  try {
    const page = await pdfDoc.getPage(sourcePageIndex + 1)
    const totalRotation = ((page.rotate || 0) + rotationDeg) % 360
    const viewport = page.getViewport({ scale, rotation: totalRotation })
    canvas.width = Math.max(1, Math.round(viewport.width))
    canvas.height = Math.max(1, Math.round(viewport.height))
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    await page.render({ canvasContext: ctx, viewport }).promise

    drawEditsOntoCanvas({
      ctx,
      viewport,
      totalRotation,
      editRuns,
      annotations,
    })

    const runBoxes = editRuns.map((run) => {
      const [x1, y1] = viewport.convertToViewportPoint(
        run.x - 2,
        run.y - run.fontSize * 0.25,
      )
      const [x2, y2] = viewport.convertToViewportPoint(
        run.x + Math.max(run.width, 20) + 4,
        run.y + run.fontSize * 0.95,
      )
      return {
        id: run.id,
        left: Math.min(x1, x2),
        top: Math.min(y1, y2),
        width: Math.max(16, Math.abs(x2 - x1)),
        height: Math.max(12, Math.abs(y2 - y1)),
      }
    })

    const annBoxes = annotations.map((ann) => {
      const wPdf = ann.width || Math.max(60, (ann.text?.length || 8) * (ann.fontSize || 13) * 0.56)
      const hPdf = ann.height || (ann.fontSize || 13) * 1.25
      const yBottom = ann.type === 'text' ? ann.y - (ann.fontSize || 13) * 0.25 : ann.y
      const [x1, y1] = viewport.convertToViewportPoint(ann.x, yBottom)
      const [x2, y2] = viewport.convertToViewportPoint(ann.x + wPdf, yBottom + hPdf)
      return {
        id: ann.id,
        left: Math.min(x1, x2),
        top: Math.min(y1, y2),
        width: Math.max(20, Math.abs(x2 - x1)),
        height: Math.max(14, Math.abs(y2 - y1)),
      }
    })

    return {
      width: canvas.width,
      height: canvas.height,
      runBoxes,
      annBoxes,
      toPdfPoint: (vx, vy) => viewport.convertToPdfPoint(vx, vy),
    }
  } finally {
    await disposePdfDocument(pdfDoc, loadingTask)
  }
}

/**
 * Parses 1-based page range strings like "1-3, 5, 7-8" into a Set of 0-based page indices.
 */
export function parsePageRangeSelection(rangeStr, totalPages) {
  const clean = String(rangeStr || '').trim()
  if (!clean) return null
  const selected = new Set()
  const parts = clean.split(',')
  for (const part of parts) {
    const token = part.trim()
    if (!token) continue
    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/)
    if (rangeMatch) {
      const start = Math.max(1, Number(rangeMatch[1]))
      const end = Math.min(totalPages, Number(rangeMatch[2]))
      for (let i = Math.min(start, end); i <= Math.max(start, end); i += 1) {
        if (i >= 1 && i <= totalPages) selected.add(i - 1)
      }
    } else if (/^\d+$/.test(token)) {
      const num = Number(token)
      if (num >= 1 && num <= totalPages) selected.add(num - 1)
    } else {
      return null
    }
  }
  return selected
}

/**
 * Builds and merges a new PDF document from ordered page items using `pdf-lib`,
 * preserving selected pages, applying per-page delta rotation, and baking text edits & annotations.
 */
export async function buildMergedPdf(pageItems, { title = '' } = {}) {
  if (!Array.isArray(pageItems) || pageItems.length === 0) {
    throw new Error('Select at least one page to export.')
  }
  const { PDFDocument, StandardFonts, degrees, rgb } = await getPdfLib()
  const outDoc = await PDFDocument.create()
  if (title.trim()) {
    outDoc.setTitle(title.trim())
  }
  outDoc.setCreator('JsonDev Browser-Local PDF Studio')

  const fontCache = new Map()
  const getFont = async (fontFamily, bold) => {
    const key = `${fontFamily || 'sans'}-${bold ? 'b' : 'r'}`
    if (fontCache.has(key)) return fontCache.get(key)
    let stdFont = StandardFonts.Helvetica
    if (fontFamily === 'mono') {
      stdFont = bold ? StandardFonts.CourierBold : StandardFonts.Courier
    } else if (fontFamily === 'serif') {
      stdFont = bold ? StandardFonts.TimesRomanBold : StandardFonts.TimesRoman
    } else if (bold) {
      stdFont = StandardFonts.HelveticaBold
    }
    const embedded = await outDoc.embedFont(stdFont)
    fontCache.set(key, embedded)
    return embedded
  }

  const srcCache = new Map()
  for (const item of pageItems) {
    let srcDoc = srcCache.get(item.sourceId)
    if (!srcDoc) {
      srcDoc = await PDFDocument.load(item.sourceBytes)
      srcCache.set(item.sourceId, srcDoc)
    }
    const [copiedPage] = await outDoc.copyPages(srcDoc, [item.sourcePageIndex])

    // Bake modified/deleted existing text runs in original PDF coordinate space
    for (const run of item.editRuns || []) {
      const isModified = run.deleted || run.text !== run.originalText
      if (!isModified) continue
      const [pr, pg, pb] = parseHexToRgbFloat(run.patchColor || '#ffffff')
      copiedPage.drawRectangle({
        x: run.x - 2,
        y: run.y - run.fontSize * 0.28,
        width: Math.max(run.width, 16) + 6,
        height: run.fontSize * 1.28,
        color: rgb(pr, pg, pb),
      })
      if (!run.deleted && run.text) {
        const font = await getFont(run.fontFamily, run.bold)
        const [tr, tg, tb] = parseHexToRgbFloat(run.colorHex || '#18181b')
        copiedPage.drawText(sanitizeForWinAnsi(run.text), {
          x: run.x,
          y: run.y,
          size: run.fontSize || 12,
          font,
          color: rgb(tr, tg, tb),
        })
      }
    }

    // Bake added text notes, whiteout boxes & highlights
    for (const ann of item.annotations || []) {
      if (ann.type === 'whiteout' || ann.type === 'highlight') {
        const [ar, ag, ab] = parseHexToRgbFloat(
          ann.colorHex || (ann.type === 'highlight' ? '#f59e0b' : '#ffffff'),
        )
        copiedPage.drawRectangle({
          x: ann.x,
          y: ann.y,
          width: ann.width || 140,
          height: ann.height || 18,
          color: rgb(ar, ag, ab),
          opacity: ann.type === 'highlight' ? 0.28 : 1,
        })
      } else if (ann.type === 'text' && ann.text) {
        const font = await getFont(ann.fontFamily, ann.bold)
        const [tr, tg, tb] = parseHexToRgbFloat(ann.colorHex || '#078080')
        copiedPage.drawText(sanitizeForWinAnsi(ann.text), {
          x: ann.x,
          y: ann.y,
          size: ann.fontSize || 13,
          font,
          color: rgb(tr, tg, tb),
        })
      }
    }

    const existingAngle = copiedPage.getRotation().angle || 0
    if (item.rotationDeg) {
      copiedPage.setRotation(degrees((existingAngle + item.rotationDeg) % 360))
    }
    outDoc.addPage(copiedPage)
  }

  const saved = await outDoc.save()
  return new Uint8Array(saved)
}

export function getEffectivePageText(page) {
  const runs = page?.editRuns
  if (Array.isArray(runs) && runs.length > 0) {
    const editedText = runs
      .filter((r) => !r.deleted && r.text)
      .map((r) => r.text)
      .join('\n')
    const addedNotes = (page.annotations || [])
      .filter((a) => a.type === 'text' && a.text)
      .map((a) => a.text)
    return addedNotes.length > 0
      ? `${editedText}\n${addedNotes.join('\n')}`
      : editedText
  }
  return page?.text || ''
}

export function buildExtractedJsonPayload({ sources, pages }) {
  return {
    generatedAt: new Date().toISOString(),
    fileCount: sources.length,
    totalPages: pages.length,
    selectedPages: pages.filter((p) => p.selected).length,
    files: sources.map((s) => ({
      name: s.name,
      sizeBytes: s.sizeBytes,
      pageCount: s.pageCount,
      pdfVersion: s.pdfVersion || null,
      title: s.title || null,
      author: s.author || null,
    })),
    pages: pages.map((p, idx) => {
      const liveText = getEffectivePageText(p)
      return {
        studioPage: idx + 1,
        sourceFile: p.sourceName,
        sourcePage: p.sourcePageNumber,
        included: p.selected,
        widthPt: p.widthPt,
        heightPt: p.heightPt,
        rotationDeg: (p.baseRotation + p.rotationDeg) % 360,
        editCount:
          (p.editRuns || []).filter((r) => r.deleted || r.text !== r.originalText)
            .length + (p.annotations || []).length,
        wordCount: liveText
          ? liveText.trim().split(/\s+/).filter(Boolean).length
          : 0,
        text: liveText,
      }
    }),
  }
}
