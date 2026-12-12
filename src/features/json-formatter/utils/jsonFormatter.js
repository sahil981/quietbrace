import { isPlainObject } from '../../../shared/utils/jsonHelpers.js'

/**
 * Recursively sorts plain object keys alphabetically while preserving array order.
 */
export function sortObjectKeysDeep(value) {
  if (Array.isArray(value)) {
    return value.map(sortObjectKeysDeep)
  }
  if (isPlainObject(value)) {
    const sorted = {}
    for (const key of Object.keys(value).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortObjectKeysDeep(value[key])
    }
    return sorted
  }
  return value
}

/**
 * Formats a parsed JSON value using indent ('2' | '4' | 'tab' | 'min') and optional key sorting.
 */
export function formatParsedJson(value, { indentMode = '2', sortKeys = false } = {}) {
  const normalized = sortKeys ? sortObjectKeysDeep(value) : value
  if (indentMode === 'min') {
    return JSON.stringify(normalized)
  }
  const space = indentMode === 'tab' ? '\t' : indentMode === '4' ? 4 : 2
  return JSON.stringify(normalized, null, space)
}

/**
 * Computes structural metrics (total keys, max depth, byte sizes) for a parsed JSON value.
 */
export function computeJsonMetrics(value, rawText = '', formattedText = '') {
  let keyCount = 0
  let nodeCount = 0

  function walk(node, depth) {
    nodeCount += 1
    if (Array.isArray(node)) {
      if (node.length === 0) return depth
      let maxD = depth
      for (const item of node) {
        maxD = Math.max(maxD, walk(item, depth + 1))
      }
      return maxD
    }
    if (isPlainObject(node)) {
      const keys = Object.keys(node)
      keyCount += keys.length
      if (keys.length === 0) return depth
      let maxD = depth
      for (const key of keys) {
        maxD = Math.max(maxD, walk(node[key], depth + 1))
      }
      return maxD
    }
    return depth
  }

  const maxDepth = walk(value, 1)
  const encoder = new TextEncoder()
  const inputBytes = encoder.encode(rawText).length
  const outputBytes = encoder.encode(formattedText).length

  return {
    keyCount,
    nodeCount,
    maxDepth,
    inputBytes,
    outputBytes,
  }
}

function readDoubleQuotedString(text, startIndex) {
  let i = startIndex + 1
  const len = text.length
  while (i < len) {
    const c = text[i]
    if (c === '\\' && i + 1 < len) {
      i += 2
      continue
    }
    if (c === '"') {
      return { token: text.slice(startIndex, i + 1), nextIndex: i + 1 }
    }
    i += 1
  }
  return { token: text.slice(startIndex), nextIndex: len }
}

/**
 * Attempts to repair common JSON syntax quirks (comments, single quotes,
 * unquoted object keys, trailing commas) and returns formatted valid JSON if successful.
 */
export function tryRepairJson(rawText) {
  let out = ''
  let i = 0
  const len = rawText.length

  while (i < len) {
    const ch = rawText[i]

    if (ch === '"') {
      const { token, nextIndex } = readDoubleQuotedString(rawText, i)
      out += token
      i = nextIndex
      continue
    }

    // Convert single-quoted strings to valid double-quoted strings.
    if (ch === "'") {
      let content = ''
      i += 1
      while (i < len) {
        const c = rawText[i]
        if (c === '\\' && i + 1 < len) {
          const next = rawText[i + 1]
          content += next === "'" ? "'" : `\\${next}`
          i += 2
          continue
        }
        if (c === '"') {
          content += '\\"'
          i += 1
          continue
        }
        if (c === "'") {
          i += 1
          break
        }
        content += c
        i += 1
      }
      out += `"${content}"`
      continue
    }

    // Strip line comments.
    if (ch === '/' && rawText[i + 1] === '/') {
      i += 2
      while (i < len && rawText[i] !== '\n') {
        i += 1
      }
      continue
    }

    // Strip block comments.
    if (ch === '/' && rawText[i + 1] === '*') {
      i += 2
      while (i < len && !(rawText[i] === '*' && rawText[i + 1] === '/')) {
        i += 1
      }
      i += 2
      continue
    }

    out += ch
    i += 1
  }

  out = quoteUnquotedKeys(out)
  out = stripTrailingCommas(out)

  const parsed = JSON.parse(out)
  return JSON.stringify(parsed, null, 2)
}

function quoteUnquotedKeys(text) {
  let result = ''
  let i = 0
  const len = text.length

  while (i < len) {
    const ch = text[i]
    if (ch === '"') {
      const { token, nextIndex } = readDoubleQuotedString(text, i)
      result += token
      i = nextIndex
      continue
    }

    if ((ch === '{' || ch === ',') && i + 1 < len) {
      result += ch
      i += 1
      while (i < len && /\s/.test(text[i])) {
        result += text[i]
        i += 1
      }
      const keyMatch = text.slice(i).match(/^([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/)
      if (keyMatch) {
        result += `${JSON.stringify(keyMatch[1])}${keyMatch[2]}`
        i += keyMatch[0].length
      }
      continue
    }

    result += ch
    i += 1
  }

  return result
}

function stripTrailingCommas(text) {
  let result = ''
  let i = 0
  const len = text.length

  while (i < len) {
    const ch = text[i]
    if (ch === '"') {
      const { token, nextIndex } = readDoubleQuotedString(text, i)
      result += token
      i = nextIndex
      continue
    }

    if (ch === ',') {
      let j = i + 1
      while (j < len && /\s/.test(text[j])) {
        j += 1
      }
      if (text[j] === '}' || text[j] === ']') {
        i += 1
        continue
      }
    }

    result += ch
    i += 1
  }

  return result
}

function toPascalCase(str) {
  const cleaned = str
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  return cleaned || 'Item'
}

/**
 * Generates clean TypeScript interface/type definitions from a parsed JSON value.
 */
export function jsonToTypeScript(value, rootName = 'Root') {
  const interfaces = []
  const seenNames = new Set()

  function uniqueName(base) {
    let candidate = toPascalCase(base)
    if (/^\d/.test(candidate)) candidate = `T${candidate}`
    let name = candidate
    let n = 2
    while (seenNames.has(name)) {
      name = `${candidate}${n}`
      n += 1
    }
    seenNames.add(name)
    return name
  }

  function inferType(val, hint) {
    if (val === null) return 'null'
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]'
      const elementTypes = [...new Set(val.map((item) => inferType(item, `${hint}Item`)))]
      if (elementTypes.length === 1) {
        return `${elementTypes[0]}[]`
      }
      return `(${elementTypes.join(' | ')})[]`
    }
    if (isPlainObject(val)) {
      const ifaceName = uniqueName(hint)
      const lines = Object.entries(val).map(([k, v]) => {
        const safeProp = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k)
          ? k
          : JSON.stringify(k)
        return `  ${safeProp}: ${inferType(v, k)};`
      })
      interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`)
      return ifaceName
    }
    return typeof val
  }

  const rootType = inferType(value, rootName)
  if (!isPlainObject(value)) {
    return [
      ...interfaces,
      `export type ${toPascalCase(rootName)} = ${rootType};`,
    ].join('\n\n')
  }
  return interfaces.reverse().join('\n\n')
}
