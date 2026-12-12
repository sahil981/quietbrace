const JS_KEYWORDS = new Set([
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'export',
  'extends',
  'finally',
  'for',
  'from',
  'function',
  'get',
  'if',
  'import',
  'in',
  'instanceof',
  'let',
  'new',
  'of',
  'return',
  'set',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'yield',
])

const JS_LITERALS = new Set([
  'true',
  'false',
  'null',
  'undefined',
  'NaN',
  'Infinity',
])

const JS_BUILTINS = new Set([
  'console',
  'Math',
  'JSON',
  'Date',
  'Promise',
  'Array',
  'Object',
  'String',
  'Number',
  'Boolean',
  'Map',
  'Set',
  'WeakMap',
  'WeakSet',
  'RegExp',
  'Error',
  'TypeError',
  'SyntaxError',
  'Symbol',
  'BigInt',
  'performance',
  'setTimeout',
  'clearTimeout',
])

function scanQuoted(text, start, quote) {
  let i = start + 1
  const len = text.length
  while (i < len) {
    const ch = text[i]
    if (ch === '\\' && i + 1 < len) {
      i += 2
      continue
    }
    if (quote !== '`' && ch === '\n') {
      return i
    }
    if (ch === quote) {
      return i + 1
    }
    i += 1
  }
  return len
}

/**
 * Tokenizes JavaScript source into syntax-colored React spans highlighting
 * keywords, functions, classes, strings, comments, numbers, and bracket pairs.
 */
export function highlightJavaScript(code) {
  if (!code) return null

  const tokens = []
  let i = 0
  let bracketDepth = 0
  let prevKeyword = null
  const len = code.length

  while (i < len) {
    const ch = code[i]

    // Line comment
    if (ch === '/' && code[i + 1] === '/') {
      let end = i + 2
      while (end < len && code[end] !== '\n') end += 1
      tokens.push(
        <span key={i} className="js-tok-comment">
          {code.slice(i, end)}
        </span>,
      )
      i = end
      continue
    }

    // Block comment
    if (ch === '/' && code[i + 1] === '*') {
      let end = i + 2
      while (end < len && !(code[end] === '*' && code[end + 1] === '/')) {
        end += 1
      }
      end = Math.min(len, end + 2)
      tokens.push(
        <span key={i} className="js-tok-comment">
          {code.slice(i, end)}
        </span>,
      )
      i = end
      continue
    }

    // Strings & template literals
    if (ch === '"' || ch === "'" || ch === '`') {
      const end = scanQuoted(code, i, ch)
      tokens.push(
        <span key={i} className="js-tok-string">
          {code.slice(i, end)}
        </span>,
      )
      prevKeyword = null
      i = end
      continue
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      const numMatch = code
        .slice(i)
        .match(/^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?\d+)?n?)/)
      if (numMatch) {
        tokens.push(
          <span key={i} className="js-tok-number">
            {numMatch[0]}
          </span>,
        )
        prevKeyword = null
        i += numMatch[0].length
        continue
      }
    }

    // Identifiers, keywords, functions, and classes
    if (/[A-Za-z_$]/.test(ch)) {
      const idMatch = code.slice(i).match(/^[A-Za-z_$][A-Za-z0-9_$]*/)
      const word = idMatch[0]
      const end = i + word.length

      let after = end
      while (after < len && (code[after] === ' ' || code[after] === '\t')) {
        after += 1
      }
      const nextChar = code[after]

      let cls = 'js-tok-ident'
      if (JS_KEYWORDS.has(word)) {
        cls = 'js-tok-keyword'
        prevKeyword = word
      } else if (JS_LITERALS.has(word)) {
        cls = 'js-tok-boolean'
        prevKeyword = null
      } else if (
        prevKeyword === 'class' ||
        prevKeyword === 'extends' ||
        prevKeyword === 'new' ||
        /^[A-Z][A-Za-z0-9_$]*$/.test(word)
      ) {
        cls = 'js-tok-class'
        prevKeyword = null
      } else if (prevKeyword === 'function' || nextChar === '(') {
        cls = 'js-tok-function'
        prevKeyword = null
      } else if (JS_BUILTINS.has(word)) {
        cls = 'js-tok-builtin'
        prevKeyword = null
      } else {
        prevKeyword = null
      }

      tokens.push(
        <span key={i} className={cls}>
          {word}
        </span>,
      )
      i = end
      continue
    }

    // Colored brackets
    if (ch === '{' || ch === '[' || ch === '(') {
      const colorIdx = bracketDepth % 4
      bracketDepth += 1
      prevKeyword = null
      tokens.push(
        <span key={i} className={`bracket-tok bracket-${colorIdx}`}>
          {ch}
        </span>,
      )
      i += 1
      continue
    }

    if (ch === '}' || ch === ']' || ch === ')') {
      bracketDepth = Math.max(0, bracketDepth - 1)
      const colorIdx = bracketDepth % 4
      prevKeyword = null
      tokens.push(
        <span key={i} className={`bracket-tok bracket-${colorIdx}`}>
          {ch}
        </span>,
      )
      i += 1
      continue
    }

    // Whitespace (preserve exact layout without changing prevKeyword for newlines/spaces)
    if (/\s/.test(ch)) {
      let end = i + 1
      while (end < len && /\s/.test(code[end])) end += 1
      tokens.push(code.slice(i, end))
      i = end
      continue
    }

    // Operators / punctuation
    prevKeyword = null
    tokens.push(
      <span key={i} className="js-tok-op">
        {ch}
      </span>,
    )
    i += 1
  }

  return tokens
}
