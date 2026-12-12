const KEYWORDS = [
  'const',
  'let',
  'var',
  'function',
  'async',
  'await',
  'return',
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'default',
  'break',
  'continue',
  'try',
  'catch',
  'finally',
  'throw',
  'class',
  'extends',
  'new',
  'this',
  'super',
  'static',
  'get',
  'set',
  'typeof',
  'instanceof',
  'in',
  'of',
  'delete',
  'void',
  'yield',
  'import',
  'export',
  'from',
]

const LITERALS = ['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']

const BUILTINS = [
  { label: 'console', kind: 'builtin', detail: 'Console API' },
  { label: 'Math', kind: 'builtin', detail: 'Math namespace' },
  { label: 'JSON', kind: 'builtin', detail: 'JSON namespace' },
  { label: 'Promise', kind: 'class', detail: 'Promise constructor' },
  { label: 'Array', kind: 'class', detail: 'Array constructor' },
  { label: 'Object', kind: 'class', detail: 'Object constructor' },
  { label: 'String', kind: 'class', detail: 'String constructor' },
  { label: 'Number', kind: 'class', detail: 'Number constructor' },
  { label: 'Boolean', kind: 'class', detail: 'Boolean constructor' },
  { label: 'Date', kind: 'class', detail: 'Date constructor' },
  { label: 'Map', kind: 'class', detail: 'Map collection' },
  { label: 'Set', kind: 'class', detail: 'Set collection' },
  { label: 'WeakMap', kind: 'class', detail: 'WeakMap collection' },
  { label: 'WeakSet', kind: 'class', detail: 'WeakSet collection' },
  { label: 'RegExp', kind: 'class', detail: 'RegExp constructor' },
  { label: 'Error', kind: 'class', detail: 'Error constructor' },
  { label: 'TypeError', kind: 'class', detail: 'TypeError constructor' },
  { label: 'Symbol', kind: 'builtin', detail: 'Symbol primitive' },
  { label: 'BigInt', kind: 'builtin', detail: 'BigInt primitive' },
  { label: 'performance', kind: 'builtin', detail: 'High-res timer' },
  {
    label: 'setTimeout',
    kind: 'function',
    detail: 'setTimeout(fn, ms)',
    insertText: 'setTimeout()',
    cursorBack: 1,
  },
  {
    label: 'clearTimeout',
    kind: 'function',
    detail: 'clearTimeout(id)',
    insertText: 'clearTimeout()',
    cursorBack: 1,
  },
  {
    label: 'parseInt',
    kind: 'function',
    detail: 'parseInt(str, radix)',
    insertText: 'parseInt()',
    cursorBack: 1,
  },
  {
    label: 'parseFloat',
    kind: 'function',
    detail: 'parseFloat(str)',
    insertText: 'parseFloat()',
    cursorBack: 1,
  },
  {
    label: 'isNaN',
    kind: 'function',
    detail: 'isNaN(value)',
    insertText: 'isNaN()',
    cursorBack: 1,
  },
  {
    label: 'isFinite',
    kind: 'function',
    detail: 'isFinite(value)',
    insertText: 'isFinite()',
    cursorBack: 1,
  },
]

const SNIPPETS = [
  {
    label: 'clg',
    kind: 'snippet',
    detail: 'console.log(...)',
    insertText: 'console.log()',
    cursorBack: 1,
  },
  {
    label: 'fn',
    kind: 'snippet',
    detail: 'function declaration',
    insertText: 'function name() {\n  \n}',
    cursorOffset: 9,
  },
  {
    label: 'afn',
    kind: 'snippet',
    detail: 'async function declaration',
    insertText: 'async function name() {\n  \n}',
    cursorOffset: 15,
  },
  {
    label: 'fori',
    kind: 'snippet',
    detail: 'for (let i = 0; ...)',
    insertText: 'for (let i = 0; i < len; i++) {\n  \n}',
    cursorBack: 2,
  },
  {
    label: 'tryc',
    kind: 'snippet',
    detail: 'try / catch block',
    insertText: 'try {\n  \n} catch (err) {\n  console.error(err)\n}',
    cursorOffset: 8,
  },
]

function m(label, detail, args = true) {
  return {
    label,
    kind: 'method',
    detail: detail || `${label}()`,
    insertText: `${label}()`,
    cursorBack: args ? 1 : 0,
  }
}

function prop(label, detail) {
  return {
    label,
    kind: 'prop',
    detail: detail || 'property',
    insertText: label,
    cursorBack: 0,
  }
}

const DOT_COMPLETIONS = {
  console: [
    m('log', 'console.log(...data)'),
    m('info', 'console.info(...data)'),
    m('warn', 'console.warn(...data)'),
    m('error', 'console.error(...data)'),
    m('table', 'console.table(data)'),
    m('dir', 'console.dir(obj)'),
    m('time', 'console.time(label)'),
    m('timeEnd', 'console.timeEnd(label)'),
    m('clear', 'console.clear()', false),
  ],
  Math: [
    m('abs', 'Math.abs(x)'),
    m('ceil', 'Math.ceil(x)'),
    m('floor', 'Math.floor(x)'),
    m('round', 'Math.round(x)'),
    m('max', 'Math.max(...values)'),
    m('min', 'Math.min(...values)'),
    m('random', 'Math.random()', false),
    m('pow', 'Math.pow(base, exp)'),
    m('sqrt', 'Math.sqrt(x)'),
    m('trunc', 'Math.trunc(x)'),
    m('sign', 'Math.sign(x)'),
    prop('PI', '3.141592653589793'),
  ],
  JSON: [
    m('stringify', 'JSON.stringify(value, replacer?, space?)'),
    m('parse', 'JSON.parse(text)'),
  ],
  Promise: [
    m('all', 'Promise.all(iterable)'),
    m('race', 'Promise.race(iterable)'),
    m('allSettled', 'Promise.allSettled(iterable)'),
    m('any', 'Promise.any(iterable)'),
    m('resolve', 'Promise.resolve(value)'),
    m('reject', 'Promise.reject(reason)'),
  ],
  Object: [
    m('keys', 'Object.keys(obj)'),
    m('values', 'Object.values(obj)'),
    m('entries', 'Object.entries(obj)'),
    m('assign', 'Object.assign(target, ...sources)'),
    m('freeze', 'Object.freeze(obj)'),
    m('fromEntries', 'Object.fromEntries(entries)'),
    m('hasOwn', 'Object.hasOwn(obj, prop)'),
  ],
  Array: [
    m('isArray', 'Array.isArray(value)'),
    m('from', 'Array.from(iterable, mapFn?)'),
    m('of', 'Array.of(...items)'),
  ],
  Number: [
    m('isFinite', 'Number.isFinite(value)'),
    m('isInteger', 'Number.isInteger(value)'),
    m('isNaN', 'Number.isNaN(value)'),
    m('parseInt', 'Number.parseInt(str, radix)'),
    m('parseFloat', 'Number.parseFloat(str)'),
  ],
  String: [
    m('fromCharCode', 'String.fromCharCode(...codes)'),
    m('fromCodePoint', 'String.fromCodePoint(...codes)'),
  ],
  Date: [
    m('now', 'Date.now()', false),
    m('parse', 'Date.parse(dateString)'),
    m('UTC', 'Date.UTC(year, month, ...)'),
  ],
  performance: [m('now', 'performance.now()', false)],
}

const INSTANCE_MEMBERS = [
  prop('length', 'number'),
  prop('size', 'number'),
  m('map', 'arr.map(fn)'),
  m('filter', 'arr.filter(fn)'),
  m('reduce', 'arr.reduce(fn, init)'),
  m('forEach', 'arr.forEach(fn)'),
  m('find', 'arr.find(fn)'),
  m('findIndex', 'arr.findIndex(fn)'),
  m('some', 'arr.some(fn)'),
  m('every', 'arr.every(fn)'),
  m('includes', 'includes(item)'),
  m('indexOf', 'indexOf(item)'),
  m('slice', 'slice(start, end?)'),
  m('splice', 'splice(start, deleteCount, ...)'),
  m('push', 'push(...items)'),
  m('pop', 'pop()', false),
  m('shift', 'shift()', false),
  m('unshift', 'unshift(...items)'),
  m('join', 'join(separator)'),
  m('sort', 'sort(compareFn?)'),
  m('reverse', 'reverse()', false),
  m('flat', 'flat(depth?)'),
  m('flatMap', 'flatMap(fn)'),
  m('split', 'split(separator)'),
  m('trim', 'trim()', false),
  m('replace', 'replace(pattern, replacement)'),
  m('replaceAll', 'replaceAll(pattern, replacement)'),
  m('startsWith', 'startsWith(prefix)'),
  m('endsWith', 'endsWith(suffix)'),
  m('toLowerCase', 'toLowerCase()', false),
  m('toUpperCase', 'toUpperCase()', false),
  m('toFixed', 'toFixed(digits)'),
  m('then', 'promise.then(onFulfilled)'),
  m('catch', 'promise.catch(onRejected)'),
  m('finally', 'promise.finally(onFinally)'),
  m('get', 'map.get(key)'),
  m('set', 'map.set(key, val)'),
  m('has', 'has(key)'),
  m('add', 'set.add(val)'),
  m('delete', 'delete(key)'),
  m('clear', 'clear()', false),
  m('keys', 'keys()', false),
  m('values', 'values()', false),
  m('entries', 'entries()', false),
  m('toString', 'toString()', false),
]

const KEYWORD_ITEMS = [
  ...KEYWORDS.map((kw) => ({ label: kw, kind: 'keyword', detail: 'keyword' })),
  ...LITERALS.map((lit) => ({ label: lit, kind: 'keyword', detail: 'literal' })),
]

const SKIP_SYMBOLS = new Set([...KEYWORDS, ...LITERALS])

/**
 * Checks whether the caret sits inside a JS comment or quoted string literal.
 */
export function isInsideCommentOrString(code, cursor) {
  let i = 0
  let state = 'code' // 'code' | 'line' | 'block' | 'sq' | 'dq' | 'tpl'
  const tplBraces = []

  while (i < cursor) {
    const ch = code[i]
    const next = code[i + 1]

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'line'
        i += 2
        continue
      }
      if (ch === '/' && next === '*') {
        state = 'block'
        i += 2
        continue
      }
      if (ch === "'") {
        state = 'sq'
        i += 1
        continue
      }
      if (ch === '"') {
        state = 'dq'
        i += 1
        continue
      }
      if (ch === '`') {
        state = 'tpl'
        i += 1
        continue
      }
      if (tplBraces.length > 0) {
        if (ch === '{') {
          tplBraces[tplBraces.length - 1] += 1
        } else if (ch === '}') {
          tplBraces[tplBraces.length - 1] -= 1
          if (tplBraces[tplBraces.length - 1] === 0) {
            tplBraces.pop()
            state = 'tpl'
          }
        }
      }
      i += 1
      continue
    }

    if (state === 'line') {
      if (ch === '\n') state = 'code'
      i += 1
      continue
    }

    if (state === 'block') {
      if (ch === '*' && next === '/') {
        state = 'code'
        i += 2
        continue
      }
      i += 1
      continue
    }

    if (state === 'sq' || state === 'dq') {
      if (ch === '\\') {
        i += 2
        continue
      }
      if ((state === 'sq' && ch === "'") || (state === 'dq' && ch === '"') || ch === '\n') {
        state = 'code'
      }
      i += 1
      continue
    }

    if (state === 'tpl') {
      if (ch === '\\') {
        i += 2
        continue
      }
      if (ch === '$' && next === '{') {
        tplBraces.push(1)
        state = 'code'
        i += 2
        continue
      }
      if (ch === '`') {
        state = 'code'
      }
      i += 1
    }
  }

  return state !== 'code'
}

/**
 * Extracts classes, functions, parameters, and variables declared in the script.
 */
export function extractDocumentSymbols(code) {
  const map = new Map()
  const add = (label, kind, detail, extra = {}) => {
    if (!label || SKIP_SYMBOLS.has(label)) return
    if (!map.has(label)) {
      map.set(label, { label, kind, detail, ...extra })
    }
  }

  const classRegex = /\bclass\s+([A-Za-z_$][A-Za-z0-9_$]*)/g
  let match
  while ((match = classRegex.exec(code)) !== null) {
    add(match[1], 'class', 'class')
  }

  const fnRegex = /\b(?:async\s+)?function\s*\*?\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\(([^)]*)\)/g
  while ((match = fnRegex.exec(code)) !== null) {
    add(match[1], 'function', 'function', { insertText: `${match[1]}()`, cursorBack: 1 })
    for (const rawParam of match[2].split(',')) {
      const paramName = rawParam.trim().split(/[=\s:]/)[0].replace(/^\.\.\./, '')
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(paramName)) {
        add(paramName, 'var', 'param')
      }
    }
  }

  const arrowVarRegex =
    /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_$][A-Za-z0-9_$]*)\s*=>/g
  while ((match = arrowVarRegex.exec(code)) !== null) {
    add(match[1], 'function', 'arrow fn', { insertText: `${match[1]}()`, cursorBack: 1 })
  }

  const varRegex = /\b(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g
  while ((match = varRegex.exec(code)) !== null) {
    add(match[1], 'var', 'variable')
  }

  const destructRegex = /\b(?:const|let|var)\s+\{([^}]+)\}/g
  while ((match = destructRegex.exec(code)) !== null) {
    for (const part of match[1].split(',')) {
      const cleaned = part.trim().split(':').pop().trim().split('=')[0].trim()
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(cleaned)) {
        add(cleaned, 'var', 'variable')
      }
    }
  }

  return Array.from(map.values())
}

function rankAndFilter(candidates, query, limit = 12) {
  const qLower = query.toLowerCase()
  const kindRank = {
    var: 0,
    function: 1,
    class: 1,
    method: 1,
    prop: 2,
    snippet: 2,
    builtin: 3,
    keyword: 4,
  }

  const scored = []
  for (const item of candidates) {
    const label = item.label
    if (!qLower) {
      scored.push({ item, matchScore: 0 })
      continue
    }
    const lower = label.toLowerCase()
    let matchScore = -1
    if (label.startsWith(query)) matchScore = 0
    else if (lower.startsWith(qLower)) matchScore = 1
    else if (lower.includes(qLower)) matchScore = 2

    if (matchScore >= 0) {
      scored.push({ item, matchScore })
    }
  }

  scored.sort((a, b) => {
    if (a.matchScore !== b.matchScore) return a.matchScore - b.matchScore
    const krA = kindRank[a.item.kind] ?? 5
    const krB = kindRank[b.item.kind] ?? 5
    if (krA !== krB) return krA - krB
    return a.item.label.localeCompare(b.item.label)
  })

  return scored.slice(0, limit).map((entry) => entry.item)
}

/**
 * Returns active autocomplete candidates for the cursor position, or null when inactive.
 */
export function getAutocompleteContext(code, cursor, { force = false } = {}) {
  if (cursor < 0 || cursor > code.length) return null
  if (!force && isInsideCommentOrString(code, cursor)) return null

  const before = code.slice(0, cursor)

  // Dot-access completion: receiver.prefix
  const dotMatch = before.match(/([A-Za-z_$][A-Za-z0-9_$]*)\.([A-Za-z_$][A-Za-z0-9_$]*)?$/)
  if (dotMatch) {
    const receiver = dotMatch[1]
    const prefix = dotMatch[2] || ''
    const pool = DOT_COMPLETIONS[receiver] || INSTANCE_MEMBERS
    const items = rankAndFilter(pool, prefix, 14)
    if (items.length === 0) return null
    if (
      !force &&
      items.length === 1 &&
      items[0].label === prefix &&
      (items[0].insertText || items[0].label) === prefix
    ) {
      return null
    }
    return {
      replaceStart: cursor - prefix.length,
      replaceEnd: cursor,
      query: prefix,
      isDot: true,
      items,
    }
  }

  // Identifier / keyword / snippet completion
  const identMatch = before.match(/(?:^|[^A-Za-z0-9_$.])([A-Za-z_$][A-Za-z0-9_$]*)$/)
  const prefix = identMatch ? identMatch[1] : ''

  if (!force && prefix.length < 1) return null

  const docSymbols = extractDocumentSymbols(code)
  const seen = new Set()
  const merged = []
  for (const group of [docSymbols, SNIPPETS, BUILTINS, KEYWORD_ITEMS]) {
    for (const item of group) {
      if (!seen.has(item.label)) {
        seen.add(item.label)
        merged.push(item)
      }
    }
  }

  const items = rankAndFilter(merged, prefix, 12)
  if (items.length === 0) return null

  // Hide popup once user has typed an exact standalone word with no alternative insertText.
  if (
    !force &&
    prefix &&
    items.length === 1 &&
    items[0].label === prefix &&
    (items[0].insertText || items[0].label) === prefix
  ) {
    return null
  }

  return {
    replaceStart: cursor - prefix.length,
    replaceEnd: cursor,
    query: prefix,
    isDot: false,
    items,
  }
}

/**
 * Applies the selected completion item and returns next source code + cursor position.
 */
export function applyCompletion(code, acState, item) {
  const insertText = item.insertText ?? item.label
  const before = code.slice(0, acState.replaceStart)
  const after = code.slice(acState.replaceEnd)

  // Avoid duplicating trailing `()` if the user already has `(` immediately after the cursor.
  let finalInsert = insertText
  let cursorPos
  if (insertText.endsWith('()') && after.startsWith('(')) {
    finalInsert = insertText.slice(0, -2)
    cursorPos = before.length + finalInsert.length + 1
  } else if (typeof item.cursorOffset === 'number') {
    cursorPos = before.length + item.cursorOffset
  } else {
    cursorPos = before.length + finalInsert.length - (item.cursorBack || 0)
  }

  return {
    nextCode: `${before}${finalInsert}${after}`,
    cursorPos,
  }
}

const AUTO_PAIRS = {
  '(': ')',
  '[': ']',
  '{': '}',
  '"': '"',
  "'": "'",
  '`': '`',
}

const CLOSING_CHARS = new Set([')', ']', '}', '"', "'", '`'])

/**
 * Handles auto-closing pairs and closing-delimiter skip-over on single-char input.
 */
export function handleAutoPairKey(code, start, end, key) {
  if (start === end && CLOSING_CHARS.has(key) && code[start] === key) {
    // Skip over matching quote/bracket unless typing an opening quote with unbalanced state.
    if (key !== '"' && key !== "'" && key !== '`') {
      return { nextCode: code, cursorStart: start + 1, cursorEnd: start + 1 }
    }
    return { nextCode: code, cursorStart: start + 1, cursorEnd: start + 1 }
  }

  const close = AUTO_PAIRS[key]
  if (!close) return null

  const selected = code.slice(start, end)
  const before = code.slice(0, start)
  const after = code.slice(end)

  // Avoid auto-closing quotes immediately after an identifier/word char (e.g. apostrophe in text).
  if ((key === "'" || key === '"') && start === end && /[A-Za-z0-9_$]/.test(code[start - 1] || '')) {
    return null
  }

  const nextCode = `${before}${key}${selected}${close}${after}`
  if (selected.length > 0) {
    return {
      nextCode,
      cursorStart: start + 1,
      cursorEnd: end + 1,
    }
  }
  return {
    nextCode,
    cursorStart: start + 1,
    cursorEnd: start + 1,
  }
}

/**
 * Handles deleting an empty auto-pair when pressing Backspace between matching delimiters.
 */
export function handleAutoPairBackspace(code, start, end) {
  if (start !== end || start === 0) return null
  const prev = code[start - 1]
  const next = code[start]
  if (AUTO_PAIRS[prev] && AUTO_PAIRS[prev] === next) {
    return {
      nextCode: `${code.slice(0, start - 1)}${code.slice(start + 1)}`,
      cursorPos: start - 1,
    }
  }
  return null
}

/**
 * Computes auto-indented newline insertion (and splits `{|}` cleanly across 3 lines).
 */
export function handleSmartEnter(code, start, end) {
  const before = code.slice(0, start)
  const after = code.slice(end)
  const lineStart = before.lastIndexOf('\n') + 1
  const currentLineBefore = before.slice(lineStart)
  const baseIndent = (currentLineBefore.match(/^[ \t]*/) || [''])[0]
  const prevChar = before.trimEnd().slice(-1)
  const nextChar = after.trimStart().slice(0, 1)

  const opensBlock = prevChar === '{' || prevChar === '[' || prevChar === '('
  const closesSameBlock =
    (prevChar === '{' && nextChar === '}') ||
    (prevChar === '[' && nextChar === ']') ||
    (prevChar === '(' && nextChar === ')')

  if (opensBlock && closesSameBlock) {
    const leadingWsInAfter = (after.match(/^[ \t]*/) || [''])[0].length
    const trimmedAfter = after.slice(leadingWsInAfter)
    const innerIndent = `${baseIndent}  `
    const nextCode = `${before}\n${innerIndent}\n${baseIndent}${trimmedAfter}`
    const cursorPos = before.length + 1 + innerIndent.length
    return { nextCode, cursorPos }
  }

  const extraIndent = opensBlock ? '  ' : ''
  const nextCode = `${before}\n${baseIndent}${extraIndent}${after}`
  const cursorPos = before.length + 1 + baseIndent.length + extraIndent.length
  return { nextCode, cursorPos }
}
