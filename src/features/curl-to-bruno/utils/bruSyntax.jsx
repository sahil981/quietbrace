/**
 * Tokenizes a single Bruno `.bru` DSL line into syntax-colored React spans
 * highlighting block headers, braces, keys, `{{envVars}}`, and values.
 */
function renderValueWithVars(val, keyPrefix) {
  const parts = []
  const varRegex = /(\{\{[^}]+\}\})/g
  let last = 0
  let m
  let idx = 0

  while ((m = varRegex.exec(val)) !== null) {
    if (m.index > last) {
      parts.push(
        <span key={`${keyPrefix}-t-${idx++}`} className="tok-string">
          {val.slice(last, m.index)}
        </span>,
      )
    }
    parts.push(
      <span key={`${keyPrefix}-v-${idx++}`} className="bru-var-token">
        {m[1]}
      </span>,
    )
    last = m.index + m[0].length
  }

  if (last < val.length) {
    parts.push(
      <span key={`${keyPrefix}-t-${idx++}`} className="tok-string">
        {val.slice(last)}
      </span>,
    )
  }
  return parts.length > 0 ? parts : null
}

export function renderBruLine(line) {
  if (!line) return '\u00A0'

  // Comment
  if (/^\s*#/.test(line)) {
    return <span className="js-tok-comment">{line}</span>
  }

  // Block opening header: `meta {`, `body:json {`, `vars:secret [`
  const blockMatch = line.match(/^(\s*)([a-zA-Z0-9_:-]+)(\s*)([{\[])(\s*)$/)
  if (blockMatch) {
    return (
      <>
        {blockMatch[1]}
        <span className="js-tok-keyword">{blockMatch[2]}</span>
        {blockMatch[3]}
        <span className="bracket-tok bracket-0">{blockMatch[4]}</span>
      </>
    )
  }

  // Block closing brace/bracket
  const closeMatch = line.match(/^(\s*)([}\]])(\s*)$/)
  if (closeMatch) {
    return (
      <>
        {closeMatch[1]}
        <span className="bracket-tok bracket-0">{closeMatch[2]}</span>
      </>
    )
  }

  // Dictionary key: value
  const kvMatch = line.match(/^(\s*)(~?[A-Za-z0-9_.-]+)(:\s*)(.*)$/)
  if (kvMatch) {
    const isDisabled = kvMatch[2].startsWith('~')
    return (
      <>
        {kvMatch[1]}
        <span className={isDisabled ? 'js-tok-comment' : 'js-tok-function'}>
          {kvMatch[2]}
        </span>
        <span className="tok-punct">{kvMatch[3]}</span>
        {renderValueWithVars(kvMatch[4], 'kv')}
      </>
    )
  }

  // JSON or variable interpolation inside body/array blocks
  return renderValueWithVars(line, 'raw')
}

/**
 * Highlights a parameterized cURL line so `curl`, flags (`-X`, `-H`, `-d`),
 * and `{{envVars}}` stand out clearly.
 */
export function renderCurlLine(line) {
  if (!line) return '\u00A0'

  const parts = []
  const tokenRegex = /(^\s*curl\b|\s--?[A-Za-z-]+(?=\s|$)|\{\{[^}]+\}\}|\\$)/g
  let last = 0
  let m
  let idx = 0

  while ((m = tokenRegex.exec(line)) !== null) {
    if (m.index > last) {
      parts.push(
        <span key={`c-${idx++}`} className="tok-string">
          {line.slice(last, m.index)}
        </span>,
      )
    }
    const tok = m[0]
    if (tok.startsWith('{{')) {
      parts.push(
        <span key={`v-${idx++}`} className="bru-var-token">
          {tok}
        </span>,
      )
    } else if (tok === '\\') {
      parts.push(
        <span key={`s-${idx++}`} className="tok-punct">
          {tok}
        </span>,
      )
    } else if (tok.trim() === 'curl') {
      parts.push(
        <span key={`k-${idx++}`} className="js-tok-keyword">
          {tok}
        </span>,
      )
    } else {
      parts.push(
        <span key={`f-${idx++}`} className="js-tok-function">
          {tok}
        </span>,
      )
    }
    last = m.index + tok.length
  }

  if (last < line.length) {
    parts.push(
      <span key={`c-${idx++}`} className="tok-string">
        {line.slice(last)}
      </span>,
    )
  }

  return parts.length > 0 ? parts : line
}
