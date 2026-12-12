/**
 * Renders leading indent spaces as VS Code-style vertical indent-guide spans.
 */
function renderIndent(indent, depth, indentUnit) {
  if (!indent) return null
  if (!indentUnit || depth <= 0) return indent

  const guides = []
  for (let i = 0; i < depth; i += 1) {
    guides.push(
      <span key={`ig-${i}`} className="indent-guide-seg">
        {indentUnit}
      </span>,
    )
  }
  return guides
}

/**
 * Tokenizes a single JSON line safely (with optional VS Code indent guides and
 * depth-based bracket pair colorization).
 */
export function renderSyntaxLine(text, { depth = null, indentUnit = null } = {}) {
  if (!text) return '\u00A0'

  const leadingMatch = text.match(/^(\s*)(.*)$/)
  const indent = leadingMatch ? leadingMatch[1] : ''
  const content = leadingMatch ? leadingMatch[2] : text

  // Fast path for key-value lines when formatted line-by-line
  const kvMatch = content.match(/^("(?:\\.|[^"\\])*")(\s*:\s*)(.*)$/)
  if (kvMatch && !isSingleLineComplex(kvMatch[3])) {
    const [, keyToken, colon, rest] = kvMatch
    return (
      <>
        {renderIndent(indent, depth ?? 0, indentUnit)}
        <span className="tok-key">{keyToken}</span>
        <span className="tok-punct">{colon}</span>
        {renderValueFragment(rest, depth ?? 0)}
      </>
    )
  }

  // Inline / multi-bracket tokenizer (handles minified lines, collapsed `{ … }`, and `{` / `}` lines)
  return (
    <>
      {renderIndent(indent, depth ?? 0, indentUnit)}
      {tokenizeInlineJson(content, depth ?? 0)}
    </>
  )
}

function isSingleLineComplex(fragment) {
  const clean = fragment.replace(/,\s*$/, '')
  return (
    (clean.startsWith('{') && clean.length > 1 && clean !== '{}' && clean !== '{ … }') ||
    (clean.startsWith('[') && clean.length > 1 && clean !== '[]' && clean !== '[ … ]')
  )
}

function renderValueFragment(fragment, depth) {
  const commaMatch = fragment.match(/^(.*?)(,?)$/)
  const core = commaMatch ? commaMatch[1] : fragment
  const comma = commaMatch ? commaMatch[2] : ''

  if (core === '{' || core === '[' || core === '}' || core === ']') {
    return (
      <>
        <span className={`bracket-tok bracket-${depth % 4}`}>{core}</span>
        {comma && <span className="tok-punct">{comma}</span>}
      </>
    )
  }

  if (core === '{}' || core === '[]' || core === '{ … }' || core === '[ … ]') {
    const open = core[0]
    const close = core[core.length - 1]
    const mid = core.slice(1, -1)
    return (
      <>
        <span className={`bracket-tok bracket-${depth % 4}`}>{open}</span>
        {mid && <span className="tok-ellipsis">{mid}</span>}
        <span className={`bracket-tok bracket-${depth % 4}`}>{close}</span>
        {comma && <span className="tok-punct">{comma}</span>}
      </>
    )
  }

  let tokenClass = 'tok-punct'
  if (/^"(?:\\.|[^"\\])*"$/.test(core)) {
    tokenClass = 'tok-string'
  } else if (/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(core)) {
    tokenClass = 'tok-number'
  } else if (core === 'true' || core === 'false') {
    tokenClass = 'tok-boolean'
  } else if (core === 'null') {
    tokenClass = 'tok-null'
  }

  return (
    <>
      <span className={tokenClass}>{core}</span>
      {comma && <span className="tok-punct">{comma}</span>}
    </>
  )
}

function tokenizeInlineJson(text, baseDepth) {
  const parts = []
  let i = 0
  let currentDepth = baseDepth
  const len = text.length

  while (i < len) {
    const ch = text[i]

    if (ch === '"') {
      let j = i + 1
      while (j < len) {
        if (text[j] === '\\' && j + 1 < len) {
          j += 2
          continue
        }
        if (text[j] === '"') {
          j += 1
          break
        }
        j += 1
      }
      const strToken = text.slice(i, j)
      let after = j
      while (after < len && text[after] === ' ') after += 1
      const isKey = text[after] === ':'
      parts.push(
        <span key={`t-${i}`} className={isKey ? 'tok-key' : 'tok-string'}>
          {strToken}
        </span>,
      )
      i = j
      continue
    }

    if (ch === '{' || ch === '[') {
      const colorIdx = currentDepth % 4
      currentDepth += 1
      parts.push(
        <span key={`t-${i}`} className={`bracket-tok bracket-${colorIdx}`}>
          {ch}
        </span>,
      )
      i += 1
      continue
    }

    if (ch === '}' || ch === ']') {
      currentDepth = Math.max(0, currentDepth - 1)
      const colorIdx = currentDepth % 4
      parts.push(
        <span key={`t-${i}`} className={`bracket-tok bracket-${colorIdx}`}>
          {ch}
        </span>,
      )
      i += 1
      continue
    }

    if (ch === '…') {
      parts.push(
        <span key={`t-${i}`} className="tok-ellipsis">
          …
        </span>,
      )
      i += 1
      continue
    }

    const numMatch = text.slice(i).match(/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/)
    if (numMatch) {
      parts.push(
        <span key={`t-${i}`} className="tok-number">
          {numMatch[0]}
        </span>,
      )
      i += numMatch[0].length
      continue
    }

    const litMatch = text.slice(i).match(/^(?:true|false|null)\b/)
    if (litMatch) {
      const cls = litMatch[0] === 'null' ? 'tok-null' : 'tok-boolean'
      parts.push(
        <span key={`t-${i}`} className={cls}>
          {litMatch[0]}
        </span>,
      )
      i += litMatch[0].length
      continue
    }

    parts.push(
      <span key={`t-${i}`} className="tok-punct">
        {ch}
      </span>,
    )
    i += 1
  }

  return parts
}
