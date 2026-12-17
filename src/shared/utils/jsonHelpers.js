/**
 * Shared JSON parsing, type checks, and collapsible tree/line builders
 * used across multiple features (compare, formatter, jsonl-viewer).
 */

/**
 * Checks whether a value is a non-null plain JSON object (excluding arrays).
 */
export function isPlainObject(val) {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

/**
 * Parses a raw JSON string and returns status, parsed value, and optional error.
 */
export function parseJsonInput(text) {
  const trimmed = text.trim()
  if (!trimmed) {
    return { status: 'empty', value: undefined, error: null }
  }

  try {
    return { status: 'valid', value: JSON.parse(trimmed), error: null }
  } catch (err) {
    return {
      status: 'invalid',
      value: undefined,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    }
  }
}

function isContainer(val) {
  return isPlainObject(val) || Array.isArray(val)
}

/**
 * Attempts to unwrap a string containing escaped or serialized JSON object/array
 * data (handles single/double/triple-quoted JSON strings and raw `{\"k\":\"v\"}` snippets).
 */
export function tryParseEscapedContainerString(raw, depth = 0) {
  if (typeof raw !== 'string' || depth > 5) return { ok: false, value: null }
  const s = raw.trim()
  if (s.length < 2) return { ok: false, value: null }

  // 1. Standard JSON object/array string inside a JSON string property
  if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
    try {
      const parsed = JSON.parse(s)
      if (isContainer(parsed)) {
        return { ok: true, value: parsed }
      }
    } catch {
      // Fall through to unquoted-escaped handling below.
    }
  }

  // 2. Quoted JSON string wrapping escaped JSON (`"{\"a\":1}"`)
  if (s.startsWith('"') && s.endsWith('"')) {
    try {
      const inner = JSON.parse(s)
      if (isContainer(inner)) {
        return { ok: true, value: inner }
      }
      if (typeof inner === 'string') {
        return tryParseEscapedContainerString(inner, depth + 1)
      }
    } catch {
      // Fall through cleanly.
    }
  }

  // 3. Raw unquoted escaped JSON copied from logs: `{\"id\":1}` or `[{\"id\":1}]` or `\"{\\\"id\\\":1}\"`
  const looksEscapedUnquoted =
    s.includes('\\"') &&
    (s.startsWith('{\\"') ||
      s.startsWith('[\\"') ||
      s.startsWith('[{\\"') ||
      s.startsWith('{\\n') ||
      s.startsWith('\\"'))

  if (looksEscapedUnquoted) {
    try {
      const unwrapped = JSON.parse(`"${s}"`)
      if (typeof unwrapped === 'string') {
        const res = tryParseEscapedContainerString(unwrapped, depth + 1)
        if (res.ok) return res
      }
    } catch {
      // Fallback for log lines with mixed literal newlines/backslashes
      const manual = s.replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      if (manual !== s) {
        return tryParseEscapedContainerString(manual, depth + 1)
      }
    }
  }

  return { ok: false, value: null }
}

/**
 * Recursively walks a parsed JSON value and unescapes any nested string
 * attributes that contain embedded JSON objects or arrays.
 */
export function deepUnescapeJsonValue(value, { maxDepth = 6, depth = 0 } = {}) {
  if (depth >= maxDepth) {
    return { value, unescapedCount: 0 }
  }

  if (typeof value === 'string') {
    const inner = tryParseEscapedContainerString(value)
    if (inner.ok) {
      const rec = deepUnescapeJsonValue(inner.value, {
        maxDepth,
        depth: depth + 1,
      })
      return {
        value: rec.value,
        unescapedCount: 1 + rec.unescapedCount,
      }
    }
    return { value, unescapedCount: 0 }
  }

  if (Array.isArray(value)) {
    let count = 0
    const nextArr = value.map((item) => {
      const res = deepUnescapeJsonValue(item, { maxDepth, depth: depth + 1 })
      count += res.unescapedCount
      return res.value
    })
    return { value: nextArr, unescapedCount: count }
  }

  if (isPlainObject(value)) {
    let count = 0
    const nextObj = {}
    for (const [k, v] of Object.entries(value)) {
      const res = deepUnescapeJsonValue(v, { maxDepth, depth: depth + 1 })
      count += res.unescapedCount
      nextObj[k] = res.value
    }
    return { value: nextObj, unescapedCount: count }
  }

  return { value, unescapedCount: 0 }
}

/**
 * Parses JSON input and, when `autoUnescape` is enabled, automatically unescapes
 * double-encoded outer strings, raw log-escaped JSON, and nested child JSON strings.
 */
export function parseJsonWithUnescape(text, { autoUnescape = true } = {}) {
  const trimmed = text.trim()
  if (!trimmed) {
    return { status: 'empty', value: undefined, error: null, unescapedCount: 0 }
  }

  const base = parseJsonInput(trimmed)
  if (base.status === 'valid') {
    if (!autoUnescape) {
      return { ...base, unescapedCount: 0 }
    }
    const { value, unescapedCount } = deepUnescapeJsonValue(base.value)
    return {
      status: 'valid',
      value,
      error: null,
      unescapedCount,
    }
  }

  if (autoUnescape) {
    const unwrapped = tryParseEscapedContainerString(trimmed)
    if (unwrapped.ok) {
      const rec = deepUnescapeJsonValue(unwrapped.value)
      return {
        status: 'valid',
        value: rec.value,
        error: null,
        unescapedCount: 1 + rec.unescapedCount,
      }
    }
  }

  return { ...base, unescapedCount: 0 }
}

/**
 * Counts direct child containers (objects and arrays) inside an object or array,
 * intentionally excluding primitive attributes.
 */
export function countDirectChildContainers(node) {
  let objects = 0
  let arrays = 0

  const children = Array.isArray(node)
    ? node
    : isPlainObject(node)
      ? Object.values(node)
      : []

  for (const child of children) {
    if (isPlainObject(child)) {
      objects += 1
    } else if (Array.isArray(child)) {
      arrays += 1
    }
  }

  return { objects, arrays, total: objects + arrays }
}

/**
 * Collects collapsible container paths for "Collapse All" (at depth >= 1 by default
 * so top-level entries remain visible while all nested objects/arrays collapse).
 */
export function collectCollapsiblePaths(value, { sortKeys = false, minDepth = 1 } = {}) {
  const paths = []

  function walk(node, path, depth) {
    const isArr = Array.isArray(node)
    const isObj = isPlainObject(node)
    if (!isArr && !isObj) return

    const entries = isArr ? node : Object.keys(node)
    if (entries.length === 0) return

    if (depth >= minDepth) {
      paths.push(path)
    }

    if (isArr) {
      node.forEach((item, idx) => walk(item, `${path}[${idx}]`, depth + 1))
    } else {
      const keys = sortKeys
        ? Object.keys(node).sort((a, b) => a.localeCompare(b))
        : Object.keys(node)
      for (const key of keys) {
        walk(node[key], `${path}.${key}`, depth + 1)
      }
    }
  }

  walk(value, '$', 0)
  return paths
}

/**
 * Builds visible formatted JSON lines with per-node collapse state.
 */
export function buildCollapsibleJsonLines(
  value,
  { indentMode = '2', sortKeys = false, collapsedPaths = new Set() } = {},
) {
  const unit = indentMode === 'tab' ? '\t' : indentMode === '4' ? '    ' : '  '
  const lines = []

  function emitNode(node, path, keyPrefix, depth, hasComma) {
    const indent = unit.repeat(depth)
    const comma = hasComma ? ',' : ''
    const isArr = Array.isArray(node)
    const isObj = isPlainObject(node)

    if (!isArr && !isObj) {
      lines.push({
        id: `${path}-leaf`,
        lineNumber: lines.length + 1,
        depth,
        indentUnit: unit,
        text: `${indent}${keyPrefix}${JSON.stringify(node)}${comma}`,
        isCollapsible: false,
      })
      return
    }

    const keys = isObj
      ? sortKeys
        ? Object.keys(node).sort((a, b) => a.localeCompare(b))
        : Object.keys(node)
      : null
    const length = isArr ? node.length : keys.length
    const open = isArr ? '[' : '{'
    const close = isArr ? ']' : '}'

    if (length === 0) {
      lines.push({
        id: `${path}-empty`,
        lineNumber: lines.length + 1,
        depth,
        indentUnit: unit,
        text: `${indent}${keyPrefix}${open}${close}${comma}`,
        isCollapsible: false,
      })
      return
    }

    const isCollapsed = collapsedPaths.has(path)

    if (isCollapsed) {
      lines.push({
        id: `${path}-collapsed`,
        lineNumber: lines.length + 1,
        depth,
        indentUnit: unit,
        path,
        text: `${indent}${keyPrefix}${open} … ${close}${comma}`,
        isCollapsible: true,
        isCollapsed: true,
      })
      return
    }

    lines.push({
      id: `${path}-open`,
      lineNumber: lines.length + 1,
      depth,
      indentUnit: unit,
      path,
      text: `${indent}${keyPrefix}${open}`,
      isCollapsible: true,
      isCollapsed: false,
    })

    if (isArr) {
      node.forEach((item, idx) => {
        emitNode(item, `${path}[${idx}]`, '', depth + 1, idx < node.length - 1)
      })
    } else {
      keys.forEach((key, idx) => {
        emitNode(
          node[key],
          `${path}.${key}`,
          `${JSON.stringify(key)}: `,
          depth + 1,
          idx < keys.length - 1,
        )
      })
    }

    lines.push({
      id: `${path}-close`,
      lineNumber: lines.length + 1,
      depth,
      indentUnit: unit,
      text: `${indent}${close}${comma}`,
      isCollapsible: false,
    })
  }

  emitNode(value, '$', '', 0, false)
  return lines
}
