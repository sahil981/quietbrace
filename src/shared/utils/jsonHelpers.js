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
