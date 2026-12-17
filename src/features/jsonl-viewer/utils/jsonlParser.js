import {
  countDirectChildContainers,
  isPlainObject,
  parseJsonWithUnescape,
} from '../../../shared/utils/jsonHelpers.js'

/**
 * Parses JSONL (newline-delimited JSON) line by line so valid records remain
 * inspectable even when individual lines contain syntax errors, automatically
 * unescaping outer or nested escaped JSON strings when `autoUnescape` is enabled.
 */
export function parseJsonlInput(text, { autoUnescape = true } = {}) {
  const trimmed = text.trim()
  if (!trimmed) {
    return {
      status: 'empty',
      records: [],
      validCount: 0,
      invalidCount: 0,
      totalCount: 0,
      unescapedCount: 0,
      error: null,
    }
  }

  const rawLines = text.split(/\r?\n/)
  const records = []
  let validCount = 0
  let invalidCount = 0
  let totalUnescaped = 0
  let firstError = null

  rawLines.forEach((line, idx) => {
    const clean = line.trim()
    if (!clean) return
    const lineNumber = idx + 1

    const parsedLine = parseJsonWithUnescape(clean, { autoUnescape })
    if (parsedLine.status === 'valid') {
      validCount += 1
      totalUnescaped += parsedLine.unescapedCount || 0
      records.push({
        lineNumber,
        raw: clean,
        status: 'valid',
        value: parsedLine.value,
        unescapedCount: parsedLine.unescapedCount || 0,
        error: null,
        childStats: countDirectChildContainers(parsedLine.value),
      })
    } else {
      invalidCount += 1
      const message = parsedLine.error || 'Invalid JSON'
      if (!firstError) {
        firstError = `Line ${lineNumber}: ${message}`
      }
      records.push({
        lineNumber,
        raw: clean,
        status: 'invalid',
        value: undefined,
        unescapedCount: 0,
        error: message,
        childStats: { objects: 0, arrays: 0, total: 0 },
      })
    }
  })

  if (records.length === 0) {
    return {
      status: 'empty',
      records: [],
      validCount: 0,
      invalidCount: 0,
      totalCount: 0,
      unescapedCount: 0,
      error: null,
    }
  }

  return {
    status: invalidCount === 0 ? 'valid' : 'invalid',
    records,
    validCount,
    invalidCount,
    totalCount: records.length,
    unescapedCount: totalUnescaped,
    error: firstError,
  }
}

/**
 * Produces a concise one-line preview for a parsed JSONL record header.
 */
export function summarizeJsonlRecord(value) {
  if (isPlainObject(value)) {
    const entries = Object.entries(value).slice(0, 3)
    if (entries.length === 0) return '{}'
    const preview = entries
      .map(([k, v]) => {
        if (isPlainObject(v)) return `${k}: {…}`
        if (Array.isArray(v)) return `${k}: [${v.length}]`
        return `${k}: ${JSON.stringify(v)}`
      })
      .join(' · ')
    return Object.keys(value).length > 3 ? `${preview} · …` : preview
  }
  if (Array.isArray(value)) {
    return `[${value.length} ${value.length === 1 ? 'item' : 'items'}]`
  }
  return JSON.stringify(value)
}

/**
 * Collects unique column keys across valid plain-object records for Table view.
 */
export function collectJsonlColumns(records, maxColumns = 20) {
  const cols = []
  const seen = new Set()

  for (const rec of records) {
    if (rec.status !== 'valid' || !isPlainObject(rec.value)) continue
    for (const key of Object.keys(rec.value)) {
      if (!seen.has(key)) {
        seen.add(key)
        cols.push(key)
        if (cols.length >= maxColumns) return cols
      }
    }
  }
  return cols
}

/**
 * Formats a JSON value concisely for a JSONL table cell.
 */
export function formatTableCell(value) {
  if (value === undefined) return '—'
  if (value === null) return 'null'
  if (typeof value === 'object') return JSON.stringify(value)
  if (typeof value === 'string') return value
  return String(value)
}
