/**
 * Client-side cURL command tokenizer/parser, smart Bruno environment variable
 * extractor, and Bruno `.bru` + `environments/<env>.bru` generator.
 */

/**
 * Splits a multi-line bash/zsh/PowerShell-escaped cURL command into shell tokens.
 */
export function tokenizeShellArgs(raw) {
  // Normalize backslash line continuations (both \r\n and \n) and PowerShell backtick continuations
  const input = raw
    .replace(/\\\r?\n/g, ' ')
    .replace(/`\r?\n/g, ' ')
    .trim()

  const tokens = []
  let current = ''
  let inToken = false
  let quote = null // null | "'" | '"'
  let i = 0
  const len = input.length

  while (i < len) {
    const ch = input[i]

    if (quote === "'") {
      if (ch === "'") {
        quote = null
      } else {
        current += ch
      }
      i += 1
      continue
    }

    if (quote === '"') {
      if (ch === '\\' && i + 1 < len) {
        const next = input[i + 1]
        if (next === '"' || next === '\\' || next === '$' || next === '`') {
          current += next
          i += 2
          continue
        }
      }
      if (ch === '"') {
        quote = null
      } else {
        current += ch
      }
      i += 1
      continue
    }

    // Outside quotes
    if (/\s/.test(ch)) {
      if (inToken) {
        tokens.push(current)
        current = ''
        inToken = false
      }
      i += 1
      continue
    }

    // ANSI-C quoting: $'...'
    if (ch === '$' && input[i + 1] === "'") {
      inToken = true
      i += 2
      while (i < len && input[i] !== "'") {
        if (input[i] === '\\' && i + 1 < len) {
          const esc = input[i + 1]
          const map = { n: '\n', r: '\r', t: '\t', '\\': '\\', "'": "'" }
          current += map[esc] ?? esc
          i += 2
        } else {
          current += input[i]
          i += 1
        }
      }
      i += 1
      continue
    }

    if (ch === "'" || ch === '"') {
      inToken = true
      quote = ch
      i += 1
      continue
    }

    if (ch === '\\' && i + 1 < len) {
      inToken = true
      current += input[i + 1]
      i += 2
      continue
    }

    inToken = true
    current += ch
    i += 1
  }

  if (inToken) {
    tokens.push(current)
  }

  return tokens
}

function parseUrlParts(rawUrl) {
  let candidate = rawUrl.trim()
  if (!candidate) {
    return {
      ok: false,
      rawUrl: '',
      origin: '',
      basePath: '',
      queryParams: [],
    }
  }

  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    candidate = `https://${candidate}`
  }

  try {
    const u = new URL(candidate)
    const queryParams = []
    u.searchParams.forEach((value, key) => {
      queryParams.push({ key, value })
    })
    return {
      ok: true,
      rawUrl: rawUrl.trim(),
      origin: u.origin,
      host: u.host,
      basePath: `${u.pathname}${u.hash || ''}`,
      pathname: u.pathname,
      queryParams,
    }
  } catch {
    return {
      ok: false,
      rawUrl: rawUrl.trim(),
      origin: '',
      basePath: rawUrl.trim(),
      pathname: '',
      queryParams: [],
    }
  }
}

const VALUE_FLAGS = new Set([
  '-X',
  '--request',
  '-H',
  '--header',
  '-d',
  '--data',
  '--data-raw',
  '--data-binary',
  '--data-ascii',
  '--data-urlencode',
  '-F',
  '--form',
  '-u',
  '--user',
  '-A',
  '--user-agent',
  '-e',
  '--referer',
  '-b',
  '--cookie',
  '--url',
  '-m',
  '--max-time',
  '--connect-timeout',
  '-x',
  '--proxy',
  '-o',
  '--output',
])

/**
 * Parses a cURL command into structured HTTP request metadata.
 */
export function parseCurlCommand(raw) {
  const trimmed = (raw || '').trim()
  if (!trimmed) {
    return { status: 'empty', error: null }
  }

  const tokens = tokenizeShellArgs(trimmed)
  if (tokens.length === 0) {
    return { status: 'empty', error: null }
  }

  let idx = 0
  const first = tokens[0].toLowerCase()
  if (first === 'curl' || first === 'curl.exe') {
    idx = 1
  } else if (!trimmed.includes('http://') && !trimmed.includes('https://') && !tokens[0].startsWith('-')) {
    return {
      status: 'invalid',
      error: 'Input should start with `curl` or a valid request URL.',
    }
  }

  let explicitMethod = null
  let forceGet = false
  let rawUrl = ''
  const headers = []
  const dataParts = []
  const formParts = []
  let basicAuth = null

  while (idx < tokens.length) {
    let tok = tokens[idx]
    let inlineVal = null

    // Handle combined long flag `--header=...` or short `-XPOST`
    if (tok.startsWith('--') && tok.includes('=')) {
      const eqPos = tok.indexOf('=')
      inlineVal = tok.slice(eqPos + 1)
      tok = tok.slice(0, eqPos)
    } else if (/^-[XHuAdebo][^-]/.test(tok) && tok.length > 2) {
      inlineVal = tok.slice(2)
      tok = tok.slice(0, 2)
    }

    const consumeVal = () => {
      if (inlineVal !== null) return inlineVal
      if (idx + 1 < tokens.length) {
        idx += 1
        return tokens[idx]
      }
      return ''
    }

    if (tok === '-X' || tok === '--request') {
      explicitMethod = consumeVal().toUpperCase()
    } else if (tok === '-G' || tok === '--get') {
      forceGet = true
    } else if (tok === '--url') {
      rawUrl = consumeVal()
    } else if (tok === '-H' || tok === '--header') {
      const h = consumeVal()
      const colon = h.indexOf(':')
      if (colon > 0) {
        headers.push({
          key: h.slice(0, colon).trim(),
          value: h.slice(colon + 1).trim(),
        })
      }
    } else if (tok === '-A' || tok === '--user-agent') {
      headers.push({ key: 'User-Agent', value: consumeVal() })
    } else if (tok === '-e' || tok === '--referer') {
      headers.push({ key: 'Referer', value: consumeVal() })
    } else if (tok === '-b' || tok === '--cookie') {
      headers.push({ key: 'Cookie', value: consumeVal() })
    } else if (tok === '-u' || tok === '--user') {
      const creds = consumeVal()
      const colon = creds.indexOf(':')
      if (colon >= 0) {
        basicAuth = {
          username: creds.slice(0, colon),
          password: creds.slice(colon + 1),
        }
      } else {
        basicAuth = { username: creds, password: '' }
      }
    } else if (
      tok === '-d' ||
      tok === '--data' ||
      tok === '--data-raw' ||
      tok === '--data-binary' ||
      tok === '--data-ascii' ||
      tok === '--data-urlencode'
    ) {
      dataParts.push(consumeVal())
    } else if (tok === '-F' || tok === '--form') {
      const f = consumeVal()
      const eq = f.indexOf('=')
      if (eq > 0) {
        formParts.push({
          key: f.slice(0, eq).trim(),
          value: f.slice(eq + 1).trim(),
        })
      }
    } else if (VALUE_FLAGS.has(tok)) {
      consumeVal()
    } else if (!tok.startsWith('-') && !rawUrl) {
      rawUrl = tok
    }

    idx += 1
  }

  if (!rawUrl) {
    return {
      status: 'invalid',
      error: 'Could not find a target URL in this cURL command.',
    }
  }

  const urlInfo = parseUrlParts(rawUrl)
  const hasBodyInput = dataParts.length > 0 || formParts.length > 0
  const method = (
    forceGet
      ? 'GET'
      : explicitMethod || (hasBodyInput ? 'POST' : 'GET')
  ).toLowerCase()

  // Extract Bearer or Basic from Authorization header cleanly
  let bearerToken = null
  const authHeaderIdx = headers.findIndex(
    (h) => h.key.toLowerCase() === 'authorization',
  )
  if (authHeaderIdx >= 0) {
    const val = headers[authHeaderIdx].value
    const bearerMatch = val.match(/^Bearer\s+(.+)$/i)
    if (bearerMatch) {
      bearerToken = bearerMatch[1].trim()
    }
  }

  // Classify body
  const contentTypeHeader =
    headers.find((h) => h.key.toLowerCase() === 'content-type')?.value || ''
  let bodyType = 'none' // 'none' | 'json' | 'form-urlencoded' | 'multipart-form' | 'xml' | 'text'
  let bodyRaw = ''
  let formEntries = []

  if (forceGet && dataParts.length > 0) {
    for (const part of dataParts) {
      const sp = new URLSearchParams(part)
      sp.forEach((v, k) => urlInfo.queryParams.push({ key: k, value: v }))
    }
  } else if (formParts.length > 0) {
    bodyType = 'multipart-form'
    formEntries = formParts
  } else if (dataParts.length > 0) {
    bodyRaw = dataParts.join('&')
    const looksForm =
      contentTypeHeader.toLowerCase().includes('x-www-form-urlencoded') ||
      (!contentTypeHeader.toLowerCase().includes('json') &&
        !bodyRaw.trim().startsWith('{') &&
        !bodyRaw.trim().startsWith('[') &&
        /^[^=\s]+=[^&]*(&[^=\s]+=[^&]*)*$/.test(bodyRaw.trim()))

    let parsedJson = null
    try {
      const p = JSON.parse(bodyRaw)
      if (typeof p === 'object' && p !== null) parsedJson = p
    } catch {
      // Not valid JSON
    }

    if (parsedJson) {
      bodyType = 'json'
      bodyRaw = JSON.stringify(parsedJson, null, 2)
    } else if (looksForm) {
      bodyType = 'form-urlencoded'
      const sp = new URLSearchParams(bodyRaw)
      sp.forEach((v, k) => formEntries.push({ key: k, value: v }))
    } else if (contentTypeHeader.toLowerCase().includes('xml') || bodyRaw.trim().startsWith('<')) {
      bodyType = 'xml'
    } else {
      bodyType = 'text'
    }

    return buildValidParsed({
      method,
      urlInfo,
      headers,
      bearerToken,
      basicAuth,
      bodyType,
      bodyRaw,
      parsedJson,
      formEntries,
    })
  }

  return buildValidParsed({
    method,
    urlInfo,
    headers,
    bearerToken,
    basicAuth,
    bodyType,
    bodyRaw,
    parsedJson: null,
    formEntries,
  })
}

function buildValidParsed({
  method,
  urlInfo,
  headers,
  bearerToken,
  basicAuth,
  bodyType,
  bodyRaw,
  parsedJson,
  formEntries,
}) {
  // Derive default request name from HTTP method + path
  const segs = (urlInfo.pathname || '')
    .split('/')
    .filter(Boolean)
    .slice(-2)
  const defaultName = segs.length
    ? `${method.toUpperCase()} ${segs.join('/')}`
    : `${method.toUpperCase()} Request`

  return {
    status: 'valid',
    error: null,
    method,
    urlInfo,
    headers,
    bearerToken,
    basicAuth,
    bodyType,
    bodyRaw,
    parsedJson,
    formEntries,
    defaultName,
  }
}

function toCamelCase(str) {
  const cleaned = (str || '').trim()
  if (/^[a-z][A-Za-z0-9]*$/.test(cleaned)) return cleaned
  return cleaned
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+([a-z0-9])/g, (_, ch) => ch.toUpperCase())
    .replace(/[^a-zA-Z0-9_$]/g, '')
}

const SENSITIVE_HEADER_NAMES = new Set([
  'x-api-key',
  'api-key',
  'x-auth-token',
  'x-access-token',
  'x-secret-key',
  'authorization',
  'cookie',
])

const BROWSER_NOISE_HEADERS = [
  /^sec-ch-ua/i,
  /^sec-fetch-/i,
  /^accept-language$/i,
  /^accept-encoding$/i,
  /^priority$/i,
  /^upgrade-insecure-requests$/i,
  /^dnt$/i,
  /^user-agent$/i,
  /^referer$/i,
  /^origin$/i,
  /^cache-control$/i,
  /^pragma$/i,
]

export function isBrowserNoiseHeader(headerName) {
  return BROWSER_NOISE_HEADERS.some((re) => re.test((headerName || '').trim()))
}

const GENERIC_KEYS = new Set(['id', 'name', 'type', 'value', 'status', 'key', 'code'])
const MAX_BODY_VARS = 24

const STATIC_VERSION_RE = /^(?:api|v\d+(?:\.\d+)?|oauth2|s3)$/i

function isLikelyPathParam(segment) {
  if (!segment || segment.startsWith(':') || segment.startsWith('{')) return false
  if (STATIC_VERSION_RE.test(segment)) return false
  if (/^\d+$/.test(segment)) return true
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment)) {
    return true
  }
  if (/^[0-9a-f]{12,}$/i.test(segment)) return true
  if (/^[a-z]{1,6}_[A-Za-z0-9]{3,}$/i.test(segment)) return true
  if (/^(?=.*\d)[A-Za-z0-9][A-Za-z0-9_.-]{1,}$/.test(segment)) return true
  return false
}

function singularizeResource(segment) {
  const lower = segment.toLowerCase()
  if (lower.endsWith('ies') && lower.length > 3) return `${segment.slice(0, -3)}y`
  if (/(?:ches|shes|xes|zes|sses)$/i.test(lower)) return segment.slice(0, -2)
  if (lower.endsWith('s') && !lower.endsWith('ss') && lower.length > 2) {
    return segment.slice(0, -1)
  }
  return segment
}

function derivePathParamName(segments, index) {
  for (let i = index - 1; i >= 0; i -= 1) {
    const seg = segments[i]
    if (!seg || STATIC_VERSION_RE.test(seg) || isLikelyPathParam(seg)) continue
    const singular = toCamelCase(singularizeResource(seg))
    if (!singular) continue
    return singular.toLowerCase().endsWith('id') ? singular : `${singular}Id`
  }
  return 'pathId'
}

function buildJsonLeafVarName(parents, leafKey) {
  const cleanLeaf = toCamelCase(leafKey)
  if (parents.length > 0 && GENERIC_KEYS.has(cleanLeaf.toLowerCase())) {
    const parent = parents[parents.length - 1]
    const combined = toCamelCase(`${parent}_${leafKey}`)
    if (combined) return combined
  }
  return cleanLeaf || 'bodyVal'
}

/**
 * Extracts recommended Bruno/Postman environment variables (`baseUrl`, `token`,
 * sensitive headers, query parameters, and request body values) from a parsed cURL.
 */
export function suggestEnvVariables(parsed) {
  if (!parsed || parsed.status !== 'valid') return []

  const vars = []
  const usedNames = new Set()
  const addVar = ({
    name,
    value,
    matchText,
    enabled = true,
    secret = false,
    source,
    scope = 'custom',
    targetKey = null,
    targetIndex = null,
    targetPath = null,
    isNoise = false,
  }) => {
    if (value === undefined || value === null || value === '') return
    const strVal = String(value)
    const base = (name || 'var').replace(/[^A-Za-z0-9_]/g, '_') || 'var'
    let candidate = /^\d/.test(base) ? `v_${base}` : base
    let suffix = 2
    while (usedNames.has(candidate)) {
      candidate = `${base}${suffix}`
      suffix += 1
    }
    usedNames.add(candidate)
    vars.push({
      id: `${scope}-${targetPath ?? targetKey ?? candidate}-${targetIndex ?? 0}`,
      name: candidate,
      value: strVal,
      matchText: matchText ?? strVal,
      enabled,
      removed: false,
      secret,
      source,
      scope,
      targetKey,
      targetIndex,
      targetPath,
      isNoise,
      isCustom: false,
    })
  }

  if (parsed.urlInfo?.origin) {
    addVar({
      name: 'baseUrl',
      value: parsed.urlInfo.origin,
      secret: false,
      source: 'origin',
      scope: 'origin',
    })
  }

  if (parsed.bearerToken) {
    addVar({
      name: 'token',
      value: parsed.bearerToken,
      secret: true,
      source: 'auth',
      scope: 'bearer',
    })
  }

  if (parsed.basicAuth) {
    if (parsed.basicAuth.username) {
      addVar({
        name: 'basicUser',
        value: parsed.basicAuth.username,
        secret: false,
        source: 'auth',
        scope: 'basicUser',
      })
    }
    if (parsed.basicAuth.password) {
      addVar({
        name: 'basicPassword',
        value: parsed.basicAuth.password,
        secret: true,
        source: 'auth',
        scope: 'basicPass',
      })
    }
  }

  parsed.headers.forEach((h, idx) => {
    const lower = h.key.toLowerCase()
    if (lower === 'authorization' && parsed.bearerToken) return
    const isSensitive = SENSITIVE_HEADER_NAMES.has(lower)
    const varName =
      lower === 'x-api-key' || lower === 'api-key'
        ? 'apiKey'
        : toCamelCase(h.key) || `header${idx + 1}`
    addVar({
      name: varName,
      value: h.value,
      enabled: isSensitive,
      secret: isSensitive,
      source: 'header',
      scope: 'header',
      targetKey: lower,
      targetIndex: idx,
      isNoise: isBrowserNoiseHeader(lower),
    })
  })

  // Extract URL path parameters (e.g. /users/1042 -> {{userId}})
  if (parsed.urlInfo?.pathname) {
    const segments = parsed.urlInfo.pathname.split('/')
    segments.forEach((seg, idx) => {
      if (!isLikelyPathParam(seg)) return
      const varName = derivePathParamName(segments, idx)
      addVar({
        name: varName,
        value: decodeURIComponent(seg),
        secret: false,
        source: 'path',
        scope: 'path',
        targetKey: varName,
        targetIndex: idx,
      })
    })
  }

  // Extract URL query parameter values
  parsed.urlInfo.queryParams.forEach((q, idx) => {
    const baseName = toCamelCase(q.key) || `param${idx + 1}`
    addVar({
      name: baseName,
      value: q.value,
      secret: /token|key|secret|auth|pass/i.test(q.key),
      source: 'query',
      scope: 'query',
      targetKey: q.key,
      targetIndex: idx,
    })
  })

  // Extract JSON body primitive values cleanly by exact JSON path
  if (parsed.bodyType === 'json' && parsed.parsedJson) {
    let bodyCount = 0
    const walkJson = (node, path, parents, lastKey) => {
      if (bodyCount >= MAX_BODY_VARS || node === null) return
      if (Array.isArray(node)) {
        node.forEach((item, idx) =>
          walkJson(item, `${path}[${idx}]`, parents, lastKey || `item${idx + 1}`),
        )
        return
      }
      if (typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) {
          if (bodyCount >= MAX_BODY_VARS) break
          const nextParents = lastKey ? [...parents, lastKey] : parents
          walkJson(v, `${path}.${k}`, nextParents, k)
        }
        return
      }
      if (
        typeof node === 'string' ||
        typeof node === 'number' ||
        typeof node === 'boolean'
      ) {
        const keyHint = lastKey || 'value'
        const varName = buildJsonLeafVarName(parents, keyHint)
        bodyCount += 1
        addVar({
          name: varName,
          value: String(node),
          secret: /token|key|secret|password|pass/i.test(keyHint),
          source: 'body',
          scope: 'bodyJson',
          targetPath: path,
        })
      }
    }
    walkJson(parsed.parsedJson, '$', [], '')
  } else if (
    (parsed.bodyType === 'form-urlencoded' || parsed.bodyType === 'multipart-form') &&
    parsed.formEntries.length > 0
  ) {
    parsed.formEntries.forEach((f, idx) => {
      if (parsed.bodyType === 'multipart-form' && f.value.startsWith('@')) return
      const varName = toCamelCase(f.key) || `field${idx + 1}`
      addVar({
        name: varName,
        value: f.value,
        secret: /token|key|secret|password|pass/i.test(f.key),
        source: 'body',
        scope: 'form',
        targetKey: f.key,
        targetIndex: idx,
      })
    })
  }

  return vars
}

function applyCustomSubstitutions(text, customVars) {
  if (!text || customVars.length === 0) return text
  const sorted = [...customVars]
    .filter((v) => v.enabled && v.name && v.matchText)
    .sort((a, b) => b.matchText.length - a.matchText.length)

  let out = text
  for (const v of sorted) {
    if (out.includes(v.matchText)) {
      out = out.split(v.matchText).join(`{{${v.name}}}`)
    }
  }
  return out
}

function serializeJsonWithVars(
  node,
  jsonVarMap,
  removedJsonPaths,
  customVars,
  pretty = true,
  path = '$',
  depth = 0,
) {
  if (jsonVarMap.has(path)) {
    const v = jsonVarMap.get(path)
    const token = `{{${v.name}}}`
    // Strings stay quoted (`"{{orderId}}"`), numbers/booleans emit unquoted (`{{amount}}`)
    return typeof node === 'string' ? JSON.stringify(token) : token
  }

  if (node === null || typeof node !== 'object') {
    if (typeof node === 'string') {
      return JSON.stringify(applyCustomSubstitutions(node, customVars))
    }
    return JSON.stringify(node)
  }

  const indent = pretty ? '  '.repeat(depth) : ''
  const nextIndent = pretty ? '  '.repeat(depth + 1) : ''
  const sep = pretty ? ', ' : ','

  if (Array.isArray(node)) {
    const kept = node
      .map((item, idx) => ({ item, itemPath: `${path}[${idx}]` }))
      .filter(({ itemPath }) => !removedJsonPaths.has(itemPath))
    if (kept.length === 0) return '[]'
    const items = kept.map(({ item, itemPath }) =>
      serializeJsonWithVars(item, jsonVarMap, removedJsonPaths, customVars, pretty, itemPath, depth + 1),
    )
    if (!pretty) return `[${items.join(sep)}]`
    return `[\n${items.map((it) => `${nextIndent}${it}`).join(',\n')}\n${indent}]`
  }

  const entries = Object.entries(node).filter(
    ([k]) => !removedJsonPaths.has(`${path}.${k}`),
  )
  if (entries.length === 0) return '{}'
  const pairs = entries.map(([k, val]) => {
    const renderedVal = serializeJsonWithVars(
      val,
      jsonVarMap,
      removedJsonPaths,
      customVars,
      pretty,
      `${path}.${k}`,
      depth + 1,
    )
    return pretty
      ? `${nextIndent}${JSON.stringify(k)}: ${renderedVal}`
      : `${JSON.stringify(k)}:${renderedVal}`
  })

  if (!pretty) return `{${pairs.join(',')}}`
  return `{\n${pairs.join(',\n')}\n${indent}}`
}

function escapeShellSingleQuote(str) {
  return `'${str.replace(/'/g, `'\\''`)}'`
}

function quoteShellValue(str) {
  // Prefer single quotes (no $ expansion) when possible; fall back cleanly if needed.
  return escapeShellSingleQuote(str)
}

/**
 * Generates a Bruno & Postman-compatible cURL command with `{{variable}}`
 * placeholders, plus matching Bruno `.bru` and Postman JSON environment files.
 */
export function buildParameterizedCurlOutput(
  parsed,
  envVars = [],
  { envName = 'dev', multiline = true } = {},
) {
  if (!parsed || parsed.status !== 'valid') {
    return {
      curlCommand: '',
      envBru: '',
      postmanEnvJson: '',
      curlFileName: 'request.curl.sh',
      envFileName: 'dev.bru',
      postmanFileName: 'dev.postman_environment.json',
    }
  }

  const keptVars = envVars.filter((v) => !v.removed)
  const activeVars = keptVars.filter((v) => v.enabled && v.name.trim())
  const customVars = activeVars.filter((v) => v.isCustom || v.scope === 'custom')
  const originVar = activeVars.find((v) => v.scope === 'origin')
  const bearerVar = activeVars.find((v) => v.scope === 'bearer')
  const bearerRemoved = envVars.some((v) => v.scope === 'bearer' && v.removed)
  const basicUserVar = activeVars.find((v) => v.scope === 'basicUser')
  const basicPassVar = activeVars.find((v) => v.scope === 'basicPass')
  const basicRemoved =
    envVars.some((v) => v.scope === 'basicUser' && v.removed) &&
    envVars.some((v) => v.scope === 'basicPass' && v.removed)

  const headerVarMap = new Map()
  const removedHeaders = new Set()
  const pathVarMap = new Map()
  const removedPathIndices = new Set()
  const queryVarMap = new Map()
  const removedQueries = new Set()
  const formVarMap = new Map()
  const removedForms = new Set()
  const jsonVarMap = new Map()
  const removedJsonPaths = new Set()

  for (const v of envVars) {
    if (v.removed) {
      if (v.scope === 'header' && v.targetKey) removedHeaders.add(v.targetKey)
      else if (v.scope === 'path') removedPathIndices.add(v.targetIndex)
      else if (v.scope === 'query') removedQueries.add(v.targetIndex)
      else if (v.scope === 'form') removedForms.add(v.targetIndex)
      else if (v.scope === 'bodyJson' && v.targetPath) removedJsonPaths.add(v.targetPath)
      continue
    }
    if (!v.enabled || !v.name.trim()) continue
    if (v.scope === 'header' && v.targetKey) headerVarMap.set(v.targetKey, v)
    else if (v.scope === 'path') pathVarMap.set(v.targetIndex, v)
    else if (v.scope === 'query') queryVarMap.set(v.targetIndex, v)
    else if (v.scope === 'form') formVarMap.set(v.targetIndex, v)
    else if (v.scope === 'bodyJson' && v.targetPath) jsonVarMap.set(v.targetPath, v)
  }

  const subCustom = (str) => applyCustomSubstitutions(str, customVars)

  // Rebuild URL with {{baseUrl}}, {{pathParam}} segments, and query parameters
  const originOut = originVar
    ? `{{${originVar.name.trim()}}}`
    : subCustom(parsed.urlInfo.origin || '')

  let pathOut = ''
  if (parsed.urlInfo.pathname) {
    const rawSegments = parsed.urlInfo.pathname.split('/')
    const rebuiltSegments = []
    rawSegments.forEach((seg, idx) => {
      if (removedPathIndices.has(idx)) return
      const pVar = pathVarMap.get(idx)
      rebuiltSegments.push(pVar ? `{{${pVar.name.trim()}}}` : subCustom(seg))
    })
    const hashIdx = (parsed.urlInfo.basePath || '').indexOf('#')
    const hashPart = hashIdx >= 0 ? parsed.urlInfo.basePath.slice(hashIdx) : ''
    pathOut = `${rebuiltSegments.join('/') || '/'}${subCustom(hashPart)}`
  } else {
    pathOut = subCustom(parsed.urlInfo.basePath || parsed.urlInfo.rawUrl.split('?')[0])
  }
  let finalUrl = parsed.urlInfo.origin ? `${originOut}${pathOut}` : pathOut

  const keptQueryPairs = parsed.urlInfo.queryParams
    .map((q, idx) => ({ q, idx }))
    .filter(({ idx }) => !removedQueries.has(idx))

  if (keptQueryPairs.length > 0) {
    const queryStr = keptQueryPairs
      .map(({ q, idx }) => {
        const qVar = queryVarMap.get(idx)
        const valOut = qVar ? `{{${qVar.name.trim()}}}` : subCustom(q.value)
        return `${subCustom(q.key)}=${valOut}`
      })
      .join('&')
    finalUrl = `${finalUrl}?${queryStr}`
  }

  const parts = [`curl -X ${parsed.method.toUpperCase()} "${finalUrl}"`]

  for (const h of parsed.headers) {
    const lower = h.key.toLowerCase()
    if (lower === 'authorization' && parsed.bearerToken && bearerRemoved) continue
    if (removedHeaders.has(lower)) continue
    let valOut = subCustom(h.value)
    if (lower === 'authorization' && parsed.bearerToken && bearerVar) {
      valOut = `Bearer {{${bearerVar.name.trim()}}}`
    } else if (headerVarMap.has(lower)) {
      valOut = `{{${headerVarMap.get(lower).name.trim()}}}`
    }
    parts.push(`-H ${quoteShellValue(`${h.key}: ${valOut}`)}`)
  }

  if (parsed.basicAuth && !basicRemoved) {
    const userPart = basicUserVar
      ? `{{${basicUserVar.name.trim()}}}`
      : subCustom(parsed.basicAuth.username)
    const passPart = basicPassVar
      ? `{{${basicPassVar.name.trim()}}}`
      : subCustom(parsed.basicAuth.password)
    parts.push(`-u ${quoteShellValue(`${userPart}:${passPart}`)}`)
  }

  if (
    (parsed.bodyType === 'form-urlencoded' || parsed.bodyType === 'multipart-form') &&
    parsed.formEntries.length > 0
  ) {
    const keptForms = parsed.formEntries
      .map((f, idx) => ({ f, idx }))
      .filter(({ idx }) => !removedForms.has(idx))

    if (parsed.bodyType === 'multipart-form') {
      for (const { f, idx } of keptForms) {
        const fVar = formVarMap.get(idx)
        const val = f.value.startsWith('@')
          ? f.value
          : fVar
            ? `{{${fVar.name.trim()}}}`
            : subCustom(f.value)
        parts.push(`-F ${quoteShellValue(`${f.key}=${val}`)}`)
      }
    } else {
      for (const { f, idx } of keptForms) {
        const fVar = formVarMap.get(idx)
        const val = fVar ? `{{${fVar.name.trim()}}}` : subCustom(f.value)
        parts.push(`--data-urlencode ${quoteShellValue(`${f.key}=${val}`)}`)
      }
    }
  } else if (parsed.bodyType === 'json' && parsed.parsedJson) {
    const jsonBody = serializeJsonWithVars(
      parsed.parsedJson,
      jsonVarMap,
      removedJsonPaths,
      customVars,
      multiline,
    )
    parts.push(`-d ${quoteShellValue(jsonBody)}`)
  } else if (parsed.bodyRaw) {
    let bodyOut = subCustom(parsed.bodyRaw)
    if (!multiline) {
      bodyOut = bodyOut.replace(/\s*\r?\n\s*/g, ' ').trim()
    }
    parts.push(`-d ${quoteShellValue(bodyOut)}`)
  }

  const curlCommand = multiline
    ? parts.map((p, idx) => (idx === 0 ? p : `  ${p}`)).join(' \\\n')
    : parts.join(' ')

  // Bruno environment file: environments/<envName>.bru
  const publicVars = activeVars.filter((v) => !v.secret)
  const secretVars = activeVars.filter((v) => v.secret)
  const envBlocks = []

  if (publicVars.length > 0) {
    envBlocks.push(
      ['vars {', ...publicVars.map((v) => `  ${v.name}: ${v.value}`), '}'].join(
        '\n',
      ),
    )
  } else {
    envBlocks.push('vars {\n}')
  }

  if (secretVars.length > 0) {
    envBlocks.push(
      [
        'vars:secret [',
        ...secretVars.map((v, i) => `  ${v.name}${i < secretVars.length - 1 ? ',' : ''}`),
        ']',
      ].join('\n'),
    )
  }

  const cleanEnv =
    (envName || 'dev')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-') || 'dev'

  // Standard Postman Environment JSON schema (`_postman_variable_scope: "environment"`)
  const postmanEnvObj = {
    name: envName.trim() || 'dev',
    values: activeVars.map((v) => ({
      key: v.name.trim(),
      value: v.value,
      type: v.secret ? 'secret' : 'default',
      enabled: true,
    })),
    _postman_variable_scope: 'environment',
  }

  return {
    curlCommand: `${curlCommand}\n`,
    envBru: `${envBlocks.join('\n\n')}\n`,
    postmanEnvJson: `${JSON.stringify(postmanEnvObj, null, 2)}\n`,
    curlFileName: `${cleanEnv}-request.curl.sh`,
    envFileName: `${cleanEnv}.bru`,
    postmanFileName: `${cleanEnv}.postman_environment.json`,
  }
}
