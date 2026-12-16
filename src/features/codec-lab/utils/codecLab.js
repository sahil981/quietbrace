/**
 * Client-side Base64 / Base64URL, URL & Query parser, JWT segment decoder,
 * Hex encoder, and Web Crypto SHA / HMAC-SHA256 engine.
 */

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder('utf-8', { fatal: true })

export function getUtf8ByteLength(text) {
  return textEncoder.encode(text).length
}

/**
 * Encodes UTF-8 text into Standard Base64 or URL-safe Base64URL.
 */
export function encodeBase64(text, { urlSafe = false } = {}) {
  const bytes = textEncoder.encode(text)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  const std = btoa(binary)
  if (!urlSafe) return std
  return std.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Decodes Standard Base64, Base64URL, or `data:*;base64,...` URIs into UTF-8 text.
 */
export function decodeBase64(raw) {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: 'Empty input' }
  }

  let dataUriMime = null
  let payload = trimmed
  const dataUriMatch = trimmed.match(/^data:([^;,]+)?(?:;[^,]*)?;base64,(.+)$/is)
  if (dataUriMatch) {
    dataUriMime = dataUriMatch[1] || 'application/octet-stream'
    payload = dataUriMatch[2]
  }

  const compact = payload.replace(/\s+/g, '')
  const isUrlSafe = /[-_]/.test(compact)
  let normalized = compact.replace(/-/g, '+').replace(/_/g, '/')

  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 === 1) {
    return { ok: false, error: 'Not valid Base64 characters or length' }
  }

  while (normalized.length % 4 !== 0) {
    normalized += '='
  }

  try {
    const binary = atob(normalized)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    const text = textDecoder.decode(bytes)
    let jsonValue = undefined
    try {
      const parsed = JSON.parse(text)
      if (typeof parsed === 'object' && parsed !== null) {
        jsonValue = parsed
      }
    } catch {
      // Decoded text is plain text rather than JSON.
    }

    return {
      ok: true,
      text,
      byteLength: bytes.length,
      isUrlSafe,
      dataUriMime,
      jsonValue,
    }
  } catch {
    return { ok: false, error: 'Decoded bytes are not valid UTF-8 text' }
  }
}

/**
 * Attempts to parse a 3-segment JWT without verifying its cryptographic signature.
 */
export function tryDecodeJwt(raw) {
  const trimmed = raw.trim().replace(/^Bearer\s+/i, '')
  const parts = trimmed.split('.')
  if (parts.length !== 3 || parts.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) {
    return null
  }

  const h = decodeBase64(parts[0])
  const p = decodeBase64(parts[1])
  if (!h.ok || !p.ok || !h.jsonValue || !p.jsonValue) {
    return null
  }

  let expiryStatus = null
  if (typeof p.jsonValue.exp === 'number') {
    const expMs = p.jsonValue.exp * 1000
    const diffSec = Math.round((expMs - Date.now()) / 1000)
    const abs = Math.abs(diffSec)
    const label =
      abs >= 86400
        ? `${Math.round(abs / 86400)}d`
        : abs >= 3600
          ? `${Math.round(abs / 3600)}h`
          : abs >= 60
            ? `${Math.round(abs / 60)}m`
            : `${abs}s`
    expiryStatus = {
      expired: diffSec < 0,
      label: diffSec < 0 ? `Expired ${label} ago` : `Expires in ${label}`,
      iso: new Date(expMs).toISOString(),
    }
  }

  return {
    header: h.jsonValue,
    payload: p.jsonValue,
    signature: parts[2],
    expiryStatus,
  }
}

export function encodeHex(text, uppercase = false) {
  const bytes = textEncoder.encode(text)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return uppercase ? hex.toUpperCase() : hex
}

export function safeDecodeUriComponent(text) {
  try {
    return { ok: true, value: decodeURIComponent(text.replace(/\+/g, ' ')) }
  } catch {
    try {
      return { ok: true, value: decodeURIComponent(text) }
    } catch {
      return { ok: false, value: null, error: 'Malformed percent-encoding' }
    }
  }
}

/**
 * Inspects URLs, relative paths with query strings, or bare query strings (`a=1&b=2`).
 */
export function inspectUrlInput(raw) {
  const trimmed = raw.trim()
  const decodedComp = safeDecodeUriComponent(trimmed)
  let encodedComp = trimmed
  try {
    encodedComp = encodeURIComponent(trimmed)
  } catch {
    encodedComp = ''
  }

  if (!trimmed) {
    return {
      isUrlLike: false,
      isBareQuery: false,
      encodedComponent: '',
      decodedComponent: '',
      decodeError: null,
      params: [],
      paramsObject: {},
    }
  }

  let urlObj = null
  let isFullUrl = false
  let isBareQuery = false

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    try {
      urlObj = new URL(trimmed)
      isFullUrl = true
    } catch {
      urlObj = null
    }
  } else if (trimmed.startsWith('?') || /^\/[^\s]*\?/.test(trimmed)) {
    try {
      urlObj = new URL(trimmed, 'https://placeholder.local')
    } catch {
      urlObj = null
    }
  } else if (
    !/^[A-Za-z0-9+/]+={1,2}$/.test(trimmed) &&
    /^[^\s=&?]+=[^&\s]*(&[^\s=&?]+=[^&\s]*)*$/.test(trimmed) &&
    (trimmed.includes('&') || !trimmed.endsWith('='))
  ) {
    try {
      urlObj = new URL(`?${trimmed}`, 'https://placeholder.local')
      isBareQuery = true
    } catch {
      urlObj = null
    }
  }

  const params = []
  const paramsObject = {}
  if (urlObj) {
    urlObj.searchParams.forEach((value, key) => {
      params.push({ key, value })
      if (Object.prototype.hasOwnProperty.call(paramsObject, key)) {
        const prev = paramsObject[key]
        paramsObject[key] = Array.isArray(prev) ? [...prev, value] : [prev, value]
      } else {
        paramsObject[key] = value
      }
    })
  }

  return {
    isUrlLike: Boolean(urlObj),
    isFullUrl,
    isBareQuery,
    protocol: isFullUrl && urlObj ? urlObj.protocol.replace(/:$/, '') : null,
    origin: isFullUrl && urlObj ? urlObj.origin : null,
    host: isFullUrl && urlObj ? urlObj.host : null,
    pathname: !isBareQuery && urlObj ? urlObj.pathname : null,
    hash: urlObj && urlObj.hash ? urlObj.hash : null,
    params,
    paramsObject,
    encodedComponent: encodedComp,
    decodedComponent: decodedComp.ok ? decodedComp.value : null,
    decodeError: decodedComp.ok ? null : decodedComp.error,
  }
}

/**
 * Classifies user input in Smart mode for instant context-aware output ordering.
 */
export function detectCodecKind(raw) {
  const trimmed = raw.trim()
  if (!trimmed) return { kind: 'empty', label: 'Waiting' }

  const jwt = tryDecodeJwt(trimmed)
  if (jwt) {
    return { kind: 'jwt', label: 'JWT Token', jwt }
  }

  const urlInfo = inspectUrlInput(trimmed)
  if (urlInfo.isUrlLike && !urlInfo.isBareQuery) {
    const pCount = urlInfo.params.length
    return {
      kind: 'url',
      label: pCount > 0 ? `URL · ${pCount} ${pCount === 1 ? 'param' : 'params'}` : 'URL',
    }
  }

  const b64 = decodeBase64(trimmed)
  if (b64.ok && trimmed.length >= 4 && !/^\d+$/.test(trimmed)) {
    const printableRatio =
      b64.text.replace(/[^\x20-\x7E\r\n\t]/g, '').length / Math.max(1, b64.text.length)
    if (b64.dataUriMime || b64.jsonValue || printableRatio > 0.85) {
      return {
        kind: 'base64',
        label: b64.jsonValue
          ? 'Base64 JSON'
          : b64.dataUriMime
            ? `Data URI (${b64.dataUriMime})`
            : 'Base64',
      }
    }
  }

  if (urlInfo.isUrlLike) {
    const pCount = urlInfo.params.length
    return {
      kind: 'url',
      label: pCount > 0 ? `URL · ${pCount} ${pCount === 1 ? 'param' : 'params'}` : 'URL',
    }
  }

  if (/%[0-9A-Fa-f]{2}/.test(trimmed)) {
    const dec = safeDecodeUriComponent(trimmed)
    if (dec.ok && dec.value !== trimmed) {
      return { kind: 'url-encoded', label: 'Percent-Encoded' }
    }
  }

  return { kind: 'text', label: 'Plain Text' }
}

function bufferToHex(buf, uppercase = false) {
  const bytes = new Uint8Array(buf)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return uppercase ? hex.toUpperCase() : hex
}

/**
 * Computes SHA-256, SHA-384, SHA-512, SHA-1, and optional HMAC-SHA256 digests
 * locally via the browser's Web Crypto API (`crypto.subtle`).
 */
export async function computeHashes(text, { hmacSecret = '', uppercase = false } = {}) {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    return { supported: false, digests: [], hmacSha256: null }
  }

  const data = textEncoder.encode(text)
  const algos = [
    { id: 'SHA-256', bits: 256 },
    { id: 'SHA-384', bits: 384 },
    { id: 'SHA-512', bits: 512 },
    { id: 'SHA-1', bits: 160 },
  ]

  const digests = await Promise.all(
    algos.map(async ({ id, bits }) => {
      const hashBuf = await subtle.digest(id, data)
      return {
        id,
        bits,
        hex: bufferToHex(hashBuf, uppercase),
      }
    }),
  )

  let hmacSha256 = null
  if (hmacSecret.length > 0) {
    const key = await subtle.importKey(
      'raw',
      textEncoder.encode(hmacSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const sig = await subtle.sign('HMAC', key, data)
    hmacSha256 = bufferToHex(sig, uppercase)
  }

  return { supported: true, digests, hmacSha256 }
}

/**
 * Compares a user-pasted checksum or webhook signature against computed digests.
 */
export function matchExpectedHash(expectedRaw, hashResult) {
  const cleaned = expectedRaw
    .trim()
    .replace(/^(sha256|sha384|sha512|sha1)=/i, '')
    .toLowerCase()
  if (!cleaned || !hashResult?.supported) return null

  if (hashResult.hmacSha256 && hashResult.hmacSha256.toLowerCase() === cleaned) {
    return { matched: true, algorithm: 'HMAC-SHA256' }
  }

  for (const d of hashResult.digests) {
    if (d.hex.toLowerCase() === cleaned) {
      return { matched: true, algorithm: d.id }
    }
  }

  return { matched: false, algorithm: null }
}
