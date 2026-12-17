const NANOID_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-'
const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const BASE62_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const KSUID_EPOCH_SECONDS = 1400000000

export const UUID_NAMESPACES = [
  { id: 'dns', label: 'DNS', uuid: '6ba7b810-9dad-11d1-80b4-00c04fd430c8' },
  { id: 'url', label: 'URL', uuid: '6ba7b811-9dad-11d1-80b4-00c04fd430c8' },
  { id: 'oid', label: 'OID', uuid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8' },
  { id: 'x500', label: 'X.500', uuid: '6ba7b814-9dad-11d1-80b4-00c04fd430c8' },
  { id: 'custom', label: 'Custom', uuid: '' },
]

export const ID_FORMATS = [
  {
    id: 'uuidv4',
    label: 'UUID v4',
    tag: 'Random · RFC 9562',
    desc: '128-bit cryptographically random identifier.',
  },
  {
    id: 'uuidv7',
    label: 'UUID v7',
    tag: 'Time-Ordered · RFC 9562',
    desc: 'Unix ms timestamp prefix + monotonic random tail for index-friendly DB keys.',
  },
  {
    id: 'uuidv5',
    label: 'UUID v5',
    tag: 'Deterministic · SHA-1',
    desc: 'Namespace + name hashed with SHA-1 so identical inputs always yield the same UUID.',
  },
  {
    id: 'uuidv3',
    label: 'UUID v3',
    tag: 'Deterministic · MD5',
    desc: 'Legacy namespace + name UUID derived via MD5.',
  },
  {
    id: 'ulid',
    label: 'ULID',
    tag: '26-char Crockford Base32',
    desc: 'Lexicographically sortable, case-insensitive, URL-safe time + 80-bit random ID.',
  },
  {
    id: 'nanoid',
    label: 'NanoID',
    tag: 'Compact URL-safe',
    desc: 'Short, URL-safe cryptographic IDs with configurable length and prefix.',
  },
  {
    id: 'ksuid',
    label: 'KSUID',
    tag: '27-char Base62',
    desc: 'K-Sortable Unique Identifier with 1-second timestamp precision + 128-bit entropy.',
  },
  {
    id: 'objectid',
    label: 'ObjectId',
    tag: '24-char BSON Hex',
    desc: '12-byte MongoDB-style ID: 4B epoch seconds + 5B process + 3B counter.',
  },
  {
    id: 'token',
    label: 'Secret Token',
    tag: 'Base64URL / Hex Key',
    desc: 'High-entropy API keys, webhook secrets, or session tokens.',
  },
]

function getRandomBytes(length) {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}

function bytesToHex(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0')
  }
  return out
}

export function formatUuidBytes(bytes) {
  const hex = bytesToHex(bytes)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

export function isValidUuid(str) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(str || '').trim(),
  )
}

export function parseUuidBytes(uuidStr) {
  const clean = String(uuidStr || '')
    .trim()
    .replace(/^urn:uuid:/i, '')
    .replace(/^\{|\}$/g, '')
    .replace(/-/g, '')
  if (!/^[0-9a-f]{32}$/i.test(clean)) return null
  const out = new Uint8Array(16)
  for (let i = 0; i < 16; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

// Pure JS RFC 1321 MD5 for UUID v3 (browser Web Crypto omits MD5)
function md5Bytes(inputBytes) {
  const K = new Uint32Array([
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a,
    0xa8304613, 0xfd469501, 0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be,
    0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821, 0xf61e2562, 0xc040b340,
    0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8,
    0x676f02d9, 0x8d2a4c8a, 0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c,
    0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70, 0x289b7ec6, 0xeaa127fa,
    0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92,
    0xffeff47d, 0x85845dd1, 0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1,
    0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
  ])
  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5,
    9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11,
    16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10,
    15, 21,
  ]

  const bitLen = inputBytes.length * 8
  const paddedLen = Math.ceil((inputBytes.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(inputBytes)
  padded[inputBytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLen - 8, bitLen >>> 0, true)
  view.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true)

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  for (let offset = 0; offset < paddedLen; offset += 64) {
    const M = new Uint32Array(16)
    for (let j = 0; j < 16; j += 1) {
      M[j] = view.getUint32(offset + j * 4, true)
    }
    let A = a0
    let B = b0
    let C = c0
    let D = d0

    for (let i = 0; i < 64; i += 1) {
      let F
      let g
      if (i < 16) {
        F = (B & C) | (~B & D)
        g = i
      } else if (i < 32) {
        F = (D & B) | (~D & C)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        F = B ^ C ^ D
        g = (3 * i + 5) % 16
      } else {
        F = C ^ (B | ~D)
        g = (7 * i) % 16
      }
      const temp = D
      D = C
      C = B
      const sum = (A + F + K[i] + M[g]) >>> 0
      const rot = (sum << S[i]) | (sum >>> (32 - S[i]))
      B = (B + rot) >>> 0
      A = temp
    }

    a0 = (a0 + A) >>> 0
    b0 = (b0 + B) >>> 0
    c0 = (c0 + C) >>> 0
    d0 = (d0 + D) >>> 0
  }

  const out = new Uint8Array(16)
  const outView = new DataView(out.buffer)
  outView.setUint32(0, a0, true)
  outView.setUint32(4, b0, true)
  outView.setUint32(8, c0, true)
  outView.setUint32(12, d0, true)
  return out
}

export function generateUuidV4() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  const bytes = getRandomBytes(16)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return formatUuidBytes(bytes)
}

// Monotonic state for UUID v7 & ULID batch generation
let v7LastMs = -1
let v7RandA = 0

export function generateUuidV7() {
  let nowMs = Date.now()
  if (nowMs <= v7LastMs) {
    v7RandA += 1
    if (v7RandA > 0x0fff) {
      v7LastMs += 1
      v7RandA = 0
    }
    nowMs = v7LastMs
  } else {
    v7LastMs = nowMs
    const seed = getRandomBytes(2)
    v7RandA = ((seed[0] << 8) | seed[1]) & 0x0fff
  }

  const bytes = getRandomBytes(16)
  const msBig = BigInt(nowMs)
  bytes[0] = Number((msBig >> 40n) & 0xffn)
  bytes[1] = Number((msBig >> 32n) & 0xffn)
  bytes[2] = Number((msBig >> 24n) & 0xffn)
  bytes[3] = Number((msBig >> 16n) & 0xffn)
  bytes[4] = Number((msBig >> 8n) & 0xffn)
  bytes[5] = Number(msBig & 0xffn)

  bytes[6] = 0x70 | ((v7RandA >> 8) & 0x0f)
  bytes[7] = v7RandA & 0xff
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return formatUuidBytes(bytes)
}

export async function generateNamedUuid(version, namespaceUuid, name) {
  const nsBytes = parseUuidBytes(namespaceUuid)
  if (!nsBytes) {
    throw new Error('Namespace must be a valid 36-character UUID.')
  }
  const nameBytes = new TextEncoder().encode(String(name ?? ''))
  const payload = new Uint8Array(nsBytes.length + nameBytes.length)
  payload.set(nsBytes, 0)
  payload.set(nameBytes, nsBytes.length)

  let hash16
  if (version === 3) {
    hash16 = md5Bytes(payload)
  } else {
    const digest = await globalThis.crypto.subtle.digest('SHA-1', payload)
    hash16 = new Uint8Array(digest, 0, 16)
  }

  hash16[6] = (hash16[6] & 0x0f) | (version === 3 ? 0x30 : 0x50)
  hash16[8] = (hash16[8] & 0x3f) | 0x80
  return formatUuidBytes(hash16)
}

let ulidLastMs = -1
let ulidLastRand = 0n
const ULID_MAX_RAND = (1n << 80n) - 1n

export function generateUlid() {
  let nowMs = Date.now()
  if (nowMs <= ulidLastMs) {
    ulidLastRand += 1n
    if (ulidLastRand > ULID_MAX_RAND) {
      ulidLastMs += 1
      ulidLastRand = 0n
    }
    nowMs = ulidLastMs
  } else {
    ulidLastMs = nowMs
    const randBytes = getRandomBytes(10)
    let val = 0n
    for (let i = 0; i < 10; i += 1) {
      val = (val << 8n) | BigInt(randBytes[i])
    }
    ulidLastRand = val
  }

  let timeChars = ''
  let t = BigInt(nowMs)
  for (let i = 0; i < 10; i += 1) {
    timeChars = CROCKFORD_ALPHABET[Number(t & 31n)] + timeChars
    t >>= 5n
  }

  let randChars = ''
  let r = ulidLastRand
  for (let i = 0; i < 16; i += 1) {
    randChars = CROCKFORD_ALPHABET[Number(r & 31n)] + randChars
    r >>= 5n
  }

  return timeChars + randChars
}

export function generateNanoId(size = 21) {
  const len = Math.max(4, Math.min(64, Number(size) || 21))
  const bytes = getRandomBytes(len)
  let out = ''
  for (let i = 0; i < len; i += 1) {
    out += NANOID_ALPHABET[bytes[i] & 63]
  }
  return out
}

export function generateKsuid() {
  const bytes = new Uint8Array(20)
  const ts = Math.max(0, Math.floor(Date.now() / 1000) - KSUID_EPOCH_SECONDS)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, ts >>> 0, false)
  bytes.set(getRandomBytes(16), 4)

  let n = 0n
  for (let i = 0; i < 20; i += 1) {
    n = (n << 8n) | BigInt(bytes[i])
  }

  const chars = new Array(27).fill('0')
  for (let i = 26; i >= 0 && n > 0n; i -= 1) {
    chars[i] = BASE62_ALPHABET[Number(n % 62n)]
    n /= 62n
  }
  return chars.join('')
}

const OBJECTID_PROCESS = getRandomBytes(5)
let objectIdCounter =
  ((getRandomBytes(3)[0] << 16) |
    (getRandomBytes(3)[1] << 8) |
    getRandomBytes(3)[2]) &
  0xffffff

export function generateObjectId() {
  const bytes = new Uint8Array(12)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, Math.floor(Date.now() / 1000) >>> 0, false)
  bytes.set(OBJECTID_PROCESS, 4)
  objectIdCounter = (objectIdCounter + 1) & 0xffffff
  bytes[9] = (objectIdCounter >> 16) & 0xff
  bytes[10] = (objectIdCounter >> 8) & 0xff
  bytes[11] = objectIdCounter & 0xff
  return bytesToHex(bytes)
}

export function generateSecretToken(byteLength = 32, encoding = 'base64url') {
  const len = Math.max(8, Math.min(64, Number(byteLength) || 32))
  const bytes = getRandomBytes(len)
  if (encoding === 'hex') {
    return bytesToHex(bytes)
  }
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function applyIdTransforms(id, { uppercase, hyphens, prefix }, formatId) {
  let value = id
  if (
    (formatId === 'uuidv4' ||
      formatId === 'uuidv7' ||
      formatId === 'uuidv5' ||
      formatId === 'uuidv3') &&
    !hyphens
  ) {
    value = value.replace(/-/g, '')
  }
  if (formatId !== 'nanoid' && formatId !== 'ksuid' && formatId !== 'token') {
    value = uppercase ? value.toUpperCase() : value.toLowerCase()
  }
  return prefix ? `${prefix}${value}` : value
}

export async function generateSingleKindValue(formatId, options) {
  const {
    uppercase = false,
    hyphens = true,
    prefix = '',
    nanoSize = 21,
    tokenBytes = 24,
    tokenEncoding = 'base64url',
    namespaceUuid = UUID_NAMESPACES[0].uuid,
    nameInput = 'api.jsondev.dev',
  } = options

  let raw
  if (formatId === 'uuidv4') raw = generateUuidV4()
  else if (formatId === 'uuidv7') raw = generateUuidV7()
  else if (formatId === 'uuidv5')
    raw = await generateNamedUuid(5, namespaceUuid, nameInput)
  else if (formatId === 'uuidv3')
    raw = await generateNamedUuid(3, namespaceUuid, nameInput)
  else if (formatId === 'ulid') raw = generateUlid()
  else if (formatId === 'nanoid') raw = generateNanoId(nanoSize)
  else if (formatId === 'ksuid') raw = generateKsuid()
  else if (formatId === 'objectid') raw = generateObjectId()
  else if (formatId === 'token')
    raw = generateSecretToken(tokenBytes, tokenEncoding)
  else raw = generateUuidV4()

  return applyIdTransforms(raw, { uppercase, hyphens, prefix }, formatId)
}

export async function generateAllIdKinds(options) {
  const { namespaceUuid = UUID_NAMESPACES[0].uuid } = options
  const hasValidNs = isValidUuid(namespaceUuid)

  const results = []
  for (const fmt of ID_FORMATS) {
    const isDeterministic = fmt.id === 'uuidv5' || fmt.id === 'uuidv3'
    if (isDeterministic && !hasValidNs) {
      results.push({
        id: fmt.id,
        label: fmt.label,
        tag: fmt.tag,
        desc: fmt.desc,
        deterministic: true,
        value: '',
        error: 'Invalid namespace UUID',
      })
      continue
    }
    const value = await generateSingleKindValue(fmt.id, options)
    results.push({
      id: fmt.id,
      label: fmt.label,
      tag: fmt.tag,
      desc: fmt.desc,
      deterministic: isDeterministic,
      value,
      error: '',
    })
  }
  return results
}

export function formatAllKindsAs(rows, exportFormat) {
  const validRows = rows.filter((r) => Boolean(r.value))
  if (exportFormat === 'json') {
    const obj = {}
    for (const r of validRows) {
      obj[r.id] = r.value
    }
    return JSON.stringify(obj, null, 2)
  }
  if (exportFormat === 'env') {
    return validRows
      .map((r) => `${r.id.toUpperCase()}=${r.value}`)
      .join('\n')
  }
  if (exportFormat === 'code') {
    const lines = validRows.map(
      (r) => `  ${r.id}: '${r.value.replace(/'/g, "\\'")}',`,
    )
    return `export const GENERATED_IDS = {\n${lines.join('\n')}\n}`
  }
  return validRows.map((r) => `${r.label}: ${r.value}`).join('\n')
}

export function inspectIdString(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return null

  const uuidBytes = parseUuidBytes(trimmed)
  if (uuidBytes) {
    const canonical = formatUuidBytes(uuidBytes)
    const isNil = canonical === '00000000-0000-0000-0000-000000000000'
    const isMax = canonical === 'ffffffff-ffff-ffff-ffff-ffffffffffff'
    const version = (uuidBytes[6] >> 4) & 0x0f
    const variantBits = (uuidBytes[8] >> 6) & 0x03

    let variant = 'Unknown'
    if (isNil) variant = 'Nil UUID (all zeros)'
    else if (isMax) variant = 'Max UUID (all ones)'
    else if ((uuidBytes[8] & 0x80) === 0) variant = 'NCS backward compatibility'
    else if (variantBits === 2) variant = 'RFC 9562 / RFC 4122'
    else if (variantBits === 3) variant = 'Microsoft COM / DCOM'

    let timestampIso = null
    if (version === 7) {
      let ms = 0n
      for (let i = 0; i < 6; i += 1) {
        ms = (ms << 8n) | BigInt(uuidBytes[i])
      }
      const d = new Date(Number(ms))
      if (!Number.isNaN(d.getTime())) timestampIso = d.toISOString()
    } else if (version === 1) {
      const timeLow =
        ((uuidBytes[0] << 24) |
          (uuidBytes[1] << 16) |
          (uuidBytes[2] << 8) |
          uuidBytes[3]) >>>
        0
      const timeMid = ((uuidBytes[4] << 8) | uuidBytes[5]) >>> 0
      const timeHi = (((uuidBytes[6] & 0x0f) << 8) | uuidBytes[7]) >>> 0
      const ticks =
        (BigInt(timeHi) << 48n) | (BigInt(timeMid) << 32n) | BigInt(timeLow)
      // 100ns intervals from 1582-10-15 to 1970-01-01 = 122192928000000000
      const ms = Number((ticks - 122192928000000000n) / 10000n)
      const d = new Date(ms)
      if (!Number.isNaN(d.getTime())) timestampIso = d.toISOString()
    }

    const kindLabel = isNil
      ? 'Nil UUID'
      : isMax
        ? 'Max UUID'
        : `UUID v${version}`

    return {
      kind: kindLabel,
      variant,
      timestampIso,
      formats: [
        { label: 'Canonical', value: canonical },
        { label: 'Uppercase', value: canonical.toUpperCase() },
        { label: 'Compact Hex', value: canonical.replace(/-/g, '') },
        { label: 'URN', value: `urn:uuid:${canonical}` },
      ],
    }
  }

  // ULID (26 Crockford Base32 chars, first char 0..7)
  if (/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i.test(trimmed)) {
    const upper = trimmed.toUpperCase()
    let ms = 0n
    for (let i = 0; i < 10; i += 1) {
      const idx = CROCKFORD_ALPHABET.indexOf(upper[i])
      ms = (ms << 5n) | BigInt(idx)
    }
    const d = new Date(Number(ms))
    return {
      kind: 'ULID',
      variant: 'Crockford Base32 (128-bit)',
      timestampIso: Number.isNaN(d.getTime()) ? null : d.toISOString(),
      formats: [
        { label: 'Canonical', value: upper },
        { label: 'Lowercase', value: upper.toLowerCase() },
      ],
    }
  }

  // KSUID (27 Base62 chars)
  if (/^[0-9A-Za-z]{27}$/.test(trimmed)) {
    let n = 0n
    for (let i = 0; i < 27; i += 1) {
      n = n * 62n + BigInt(BASE62_ALPHABET.indexOf(trimmed[i]))
    }
    const ksuidTs = Number(n >> 128n)
    const unixMs = (ksuidTs + KSUID_EPOCH_SECONDS) * 1000
    const d = new Date(unixMs)
    return {
      kind: 'KSUID',
      variant: 'Base62 (160-bit)',
      timestampIso: Number.isNaN(d.getTime()) ? null : d.toISOString(),
      formats: [{ label: 'KSUID', value: trimmed }],
    }
  }

  // MongoDB ObjectId (24 hex chars)
  if (/^[0-9a-f]{24}$/i.test(trimmed)) {
    const sec = Number.parseInt(trimmed.slice(0, 8), 16)
    const d = new Date(sec * 1000)
    return {
      kind: 'ObjectId',
      variant: 'MongoDB / BSON (12-byte Hex)',
      timestampIso: Number.isNaN(d.getTime()) ? null : d.toISOString(),
      formats: [
        { label: 'Lowercase', value: trimmed.toLowerCase() },
        { label: 'Uppercase', value: trimmed.toUpperCase() },
      ],
    }
  }

  return {
    kind: 'Custom / Opaque ID',
    variant: `${trimmed.length} chars`,
    timestampIso: null,
    formats: [
      { label: 'Length', value: `${trimmed.length} characters` },
    ],
  }
}
