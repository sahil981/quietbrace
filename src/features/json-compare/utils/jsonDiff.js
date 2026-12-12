import { isPlainObject } from '../../../shared/utils/jsonHelpers.js'

const PREFERRED_ID_KEYS = [
  'id',
  'uid',
  'uuid',
  '_id',
  'key',
  'code',
  'slug',
  'sku',
  'email',
  'username',
  'name',
]

function isPrimitiveId(val) {
  if (typeof val === 'number') return Number.isFinite(val)
  if (typeof val === 'string') return val.trim().length > 0
  return false
}

function isObjectArray(val) {
  return Array.isArray(val) && val.length > 0 && val.every(isPlainObject)
}

function compareNatural(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b
  }
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  })
}

function sortKeysWithIdPriority(keys) {
  return [...keys].sort((a, b) => {
    const aRank = PREFERRED_ID_KEYS.indexOf(a.toLowerCase())
    const bRank = PREFERRED_ID_KEYS.indexOf(b.toLowerCase())
    if (aRank !== -1 && bRank !== -1) return aRank - bRank
    if (aRank !== -1) return -1
    if (bRank !== -1) return 1
    return compareNatural(a, b)
  })
}

export function isDeepEqual(a, b) {
  if (Object.is(a, b)) return true
  if (typeof a !== typeof b || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false

  if (Array.isArray(a)) {
    if (a.length !== b.length) return false
    return a.every((item, idx) => isDeepEqual(item, b[idx]))
  }

  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a)
    const keysB = Object.keys(b)
    if (keysA.length !== keysB.length) return false
    return keysA.every(
      (k) => Object.hasOwn(b, k) && isDeepEqual(a[k], b[k]),
    )
  }

  return false
}

/**
 * Checks whether `key` holds unique non-empty primitive values across every object in `arr`.
 */
function isUniqueKeyInArray(arr, key) {
  const seen = new Set()
  for (const item of arr) {
    if (!Object.hasOwn(item, key)) return false
    const val = item[key]
    if (!isPrimitiveId(val)) return false
    const token = `${typeof val}:${String(val)}`
    if (seen.has(token)) return false
    seen.add(token)
  }
  return true
}

function getUniqueKeysForPair(leftArr, rightArr) {
  if (!isObjectArray(leftArr) || !isObjectArray(rightArr)) {
    return []
  }
  const sharedKeys = new Set()
  for (const key of Object.keys(leftArr[0])) {
    if (Object.hasOwn(rightArr[0], key)) {
      sharedKeys.add(key)
    }
  }
  return [...sharedKeys].filter(
    (key) => isUniqueKeyInArray(leftArr, key) && isUniqueKeyInArray(rightArr, key),
  )
}

/**
 * Detects candidate unique identifier keys across root or nested arrays of objects.
 * Returns `{ keys, defaultKey }` sorted with common ID fields prioritized.
 */
export function detectIdentifierKeys(left, right) {
  const candidateSets = []

  if (isObjectArray(left) && isObjectArray(right)) {
    candidateSets.push(getUniqueKeysForPair(left, right))
  } else if (isPlainObject(left) && isPlainObject(right)) {
    for (const key of Object.keys(left)) {
      if (
        Object.hasOwn(right, key) &&
        isObjectArray(left[key]) &&
        isObjectArray(right[key])
      ) {
        const pairKeys = getUniqueKeysForPair(left[key], right[key])
        if (pairKeys.length > 0) {
          candidateSets.push(pairKeys)
        }
      }
    }
  }

  if (candidateSets.length === 0) {
    return { keys: [], defaultKey: null }
  }

  const intersection = candidateSets.reduce((acc, set) =>
    acc.filter((k) => set.includes(k)),
  )
  const rawKeys =
    intersection.length > 0
      ? intersection
      : [...new Set(candidateSets.flat())]

  const sorted = sortKeysWithIdPriority(rawKeys)
  return { keys: sorted, defaultKey: sorted[0] ?? null }
}

function serializeWithIndent(value, indentLevel, comma = false) {
  const indent = '  '.repeat(indentLevel)
  const raw = JSON.stringify(value, null, 2)
  const lines = raw.split('\n')
  return lines.map((line, idx) => {
    const prefix = idx === 0 ? '' : indent
    const suffix = idx === lines.length - 1 && comma ? ',' : ''
    return `${prefix}${line}${suffix}`
  })
}

function pushAlignedLines(rows, leftLines, rightLines, leftStatus, rightStatus) {
  const maxLen = Math.max(leftLines.length, rightLines.length)
  for (let i = 0; i < maxLen; i += 1) {
    const hasLeft = i < leftLines.length
    const hasRight = i < rightLines.length
    rows.push({
      leftText: hasLeft ? leftLines[i] : '',
      rightText: hasRight ? rightLines[i] : '',
      leftStatus: hasLeft ? leftStatus : 'spacer',
      rightStatus: hasRight ? rightStatus : 'spacer',
    })
  }
}

function appendPropertyRows(
  rows,
  keyPrefix,
  leftVal,
  rightVal,
  hasLeft,
  hasRight,
  leftComma,
  rightComma,
  indentLevel,
  selectedIdKey,
) {
  const indent = '  '.repeat(indentLevel)

  if (hasLeft && hasRight) {
    if (isDeepEqual(leftVal, rightVal)) {
      const lines = serializeWithIndent(leftVal, indentLevel, leftComma)
      lines[0] = `${indent}${keyPrefix}${lines[0]}`
      const rightLines = serializeWithIndent(rightVal, indentLevel, rightComma)
      rightLines[0] = `${indent}${keyPrefix}${rightLines[0]}`
      pushAlignedLines(rows, lines, rightLines, 'unchanged', 'unchanged')
      return
    }

    const bothObjects = isPlainObject(leftVal) && isPlainObject(rightVal)
    const bothArrays = Array.isArray(leftVal) && Array.isArray(rightVal)

    if (bothObjects || bothArrays) {
      const openChar = bothObjects ? '{' : '['
      const closeChar = bothObjects ? '}' : ']'
      rows.push({
        leftText: `${indent}${keyPrefix}${openChar}`,
        rightText: `${indent}${keyPrefix}${openChar}`,
        leftStatus: 'unchanged',
        rightStatus: 'unchanged',
      })
      buildContainerRows(
        rows,
        leftVal,
        rightVal,
        indentLevel + 1,
        selectedIdKey,
      )
      rows.push({
        leftText: `${indent}${closeChar}${leftComma ? ',' : ''}`,
        rightText: `${indent}${closeChar}${rightComma ? ',' : ''}`,
        leftStatus: 'unchanged',
        rightStatus: 'unchanged',
      })
      return
    }

    const leftLines = serializeWithIndent(leftVal, indentLevel, leftComma)
    leftLines[0] = `${indent}${keyPrefix}${leftLines[0]}`
    const rightLines = serializeWithIndent(rightVal, indentLevel, rightComma)
    rightLines[0] = `${indent}${keyPrefix}${rightLines[0]}`
    pushAlignedLines(rows, leftLines, rightLines, 'changed', 'changed')
    return
  }

  if (hasLeft) {
    const leftLines = serializeWithIndent(leftVal, indentLevel, leftComma)
    leftLines[0] = `${indent}${keyPrefix}${leftLines[0]}`
    pushAlignedLines(rows, leftLines, [], 'removed', 'spacer')
    return
  }

  const rightLines = serializeWithIndent(rightVal, indentLevel, rightComma)
  rightLines[0] = `${indent}${keyPrefix}${rightLines[0]}`
  pushAlignedLines(rows, [], rightLines, 'spacer', 'added')
}

function buildContainerRows(rows, left, right, indentLevel, selectedIdKey) {
  const indent = '  '.repeat(indentLevel)

  if (isPlainObject(left) && isPlainObject(right)) {
    const allKeys = sortKeysWithIdPriority(
      new Set([...Object.keys(left), ...Object.keys(right)]),
    )

    const unchanged = []
    const changed = []
    const removed = []
    const added = []

    for (const key of allKeys) {
      const inLeft = Object.hasOwn(left, key)
      const inRight = Object.hasOwn(right, key)
      if (inLeft && inRight) {
        if (isDeepEqual(left[key], right[key])) {
          unchanged.push({ key, hasLeft: true, hasRight: true })
        } else {
          changed.push({ key, hasLeft: true, hasRight: true })
        }
      } else if (inLeft) {
        removed.push({ key, hasLeft: true, hasRight: false })
      } else {
        added.push({ key, hasLeft: false, hasRight: true })
      }
    }

    // Order: Unchanged first -> Differences -> Removed -> Added
    const ordered = [...unchanged, ...changed, ...removed, ...added]

    ordered.forEach((entry, idx) => {
      const leftComma =
        entry.hasLeft && ordered.slice(idx + 1).some((next) => next.hasLeft)
      const rightComma =
        entry.hasRight && ordered.slice(idx + 1).some((next) => next.hasRight)
      const keyPrefix = `${JSON.stringify(entry.key)}: `
      appendPropertyRows(
        rows,
        keyPrefix,
        left[entry.key],
        right[entry.key],
        entry.hasLeft,
        entry.hasRight,
        leftComma,
        rightComma,
        indentLevel,
        selectedIdKey,
      )
    })
    return
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    const canMatchById =
      selectedIdKey &&
      selectedIdKey !== '__index__' &&
      isObjectArray(left) &&
      isObjectArray(right) &&
      isUniqueKeyInArray(left, selectedIdKey) &&
      isUniqueKeyInArray(right, selectedIdKey)

    if (canMatchById) {
      const leftMap = new Map(left.map((item) => [item[selectedIdKey], item]))
      const rightMap = new Map(right.map((item) => [item[selectedIdKey], item]))
      const allIds = [...new Set([...leftMap.keys(), ...rightMap.keys()])].sort(
        compareNatural,
      )

      const unchanged = []
      const changed = []
      const removed = []
      const added = []

      for (const idVal of allIds) {
        const inLeft = leftMap.has(idVal)
        const inRight = rightMap.has(idVal)
        const lItem = leftMap.get(idVal)
        const rItem = rightMap.get(idVal)
        if (inLeft && inRight) {
          if (isDeepEqual(lItem, rItem)) {
            unchanged.push({ lItem, rItem, hasLeft: true, hasRight: true })
          } else {
            changed.push({ lItem, rItem, hasLeft: true, hasRight: true })
          }
        } else if (inLeft) {
          removed.push({ lItem, rItem: undefined, hasLeft: true, hasRight: false })
        } else {
          added.push({ lItem: undefined, rItem, hasLeft: false, hasRight: true })
        }
      }

      const ordered = [...unchanged, ...changed, ...removed, ...added]

      ordered.forEach((entry, idx) => {
        const leftComma =
          entry.hasLeft && ordered.slice(idx + 1).some((next) => next.hasLeft)
        const rightComma =
          entry.hasRight && ordered.slice(idx + 1).some((next) => next.hasRight)
        appendPropertyRows(
          rows,
          '',
          entry.lItem,
          entry.rItem,
          entry.hasLeft,
          entry.hasRight,
          leftComma,
          rightComma,
          indentLevel,
          selectedIdKey,
        )
      })
      return
    }

    const maxLen = Math.max(left.length, right.length)
    for (let i = 0; i < maxLen; i += 1) {
      const hasLeft = i < left.length
      const hasRight = i < right.length
      const leftComma = hasLeft && i < left.length - 1
      const rightComma = hasRight && i < right.length - 1
      appendPropertyRows(
        rows,
        '',
        hasLeft ? left[i] : undefined,
        hasRight ? right[i] : undefined,
        hasLeft,
        hasRight,
        leftComma,
        rightComma,
        indentLevel,
        selectedIdKey,
      )
    }
    return
  }

  const leftLines = serializeWithIndent(left, indentLevel, false)
  leftLines[0] = `${indent}${leftLines[0]}`
  const rightLines = serializeWithIndent(right, indentLevel, false)
  rightLines[0] = `${indent}${rightLines[0]}`
  pushAlignedLines(rows, leftLines, rightLines, 'changed', 'changed')
}

/**
 * Generates line-by-line aligned JSON rows for side-by-side synchronized scrolling.
 * Orders entries as: Unchanged -> Changed -> Removed -> Added, sorting arrays of objects
 * by `selectedIdKey` when available.
 */
export function buildAlignedJsonDiff(left, right, selectedIdKey = null) {
  const rawRows = []

  if (isDeepEqual(left, right)) {
    const leftLines = JSON.stringify(left, null, 2).split('\n')
    const rightLines = JSON.stringify(right, null, 2).split('\n')
    pushAlignedLines(rawRows, leftLines, rightLines, 'unchanged', 'unchanged')
  } else if (
    (isPlainObject(left) && isPlainObject(right)) ||
    (Array.isArray(left) && Array.isArray(right))
  ) {
    const openChar = Array.isArray(left) ? '[' : '{'
    const closeChar = Array.isArray(left) ? ']' : '}'
    rawRows.push({
      leftText: openChar,
      rightText: openChar,
      leftStatus: 'unchanged',
      rightStatus: 'unchanged',
    })
    buildContainerRows(rawRows, left, right, 1, selectedIdKey)
    rawRows.push({
      leftText: closeChar,
      rightText: closeChar,
      leftStatus: 'unchanged',
      rightStatus: 'unchanged',
    })
  } else {
    const leftLines = JSON.stringify(left, null, 2).split('\n')
    const rightLines = JSON.stringify(right, null, 2).split('\n')
    pushAlignedLines(rawRows, leftLines, rightLines, 'changed', 'changed')
  }

  let leftNum = 0
  let rightNum = 0
  let changedLines = 0
  let addedLines = 0
  let removedLines = 0
  let unchangedLines = 0

  const rows = rawRows.map((row, index) => {
    const leftLineNumber = row.leftStatus === 'spacer' ? null : (leftNum += 1)
    const rightLineNumber = row.rightStatus === 'spacer' ? null : (rightNum += 1)

    const rowHasChange =
      row.leftStatus !== 'unchanged' || row.rightStatus !== 'unchanged'

    if (row.leftStatus === 'changed' || row.rightStatus === 'changed') {
      changedLines += 1
    } else if (row.rightStatus === 'added') {
      addedLines += 1
    } else if (row.leftStatus === 'removed') {
      removedLines += 1
    } else {
      unchangedLines += 1
    }

    return {
      index,
      ...row,
      leftLineNumber,
      rightLineNumber,
      isDiff: rowHasChange,
    }
  })

  const totalLines = rows.length
  const matchPercent =
    totalLines === 0 ? 100 : Math.round((unchangedLines / totalLines) * 100)

  return {
    rows,
    stats: {
      totalLines,
      unchangedLines,
      changedLines,
      addedLines,
      removedLines,
      diffLines: changedLines + addedLines + removedLines,
      matchPercent,
    },
  }
}
