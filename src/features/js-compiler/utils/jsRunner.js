const WORKER_SCRIPT = `
function safeSerialize(val, seen = new WeakSet(), depth = 0) {
  if (val === undefined) return { kind: 'primitive', text: 'undefined', valueType: 'undefined' };
  if (val === null) return { kind: 'primitive', text: 'null', valueType: 'null' };
  if (typeof val === 'string') return { kind: 'string', text: val, valueType: 'string' };
  if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'bigint') {
    return { kind: 'primitive', text: String(val), valueType: typeof val };
  }
  if (typeof val === 'symbol') return { kind: 'primitive', text: val.toString(), valueType: 'symbol' };
  if (typeof val === 'function') {
    return { kind: 'primitive', text: '[Function: ' + (val.name || 'anonymous') + ']', valueType: 'function' };
  }
  if (val instanceof Error) {
    return {
      kind: 'error',
      text: (val.name || 'Error') + ': ' + (val.message || ''),
      stack: val.stack || '',
      valueType: 'error',
    };
  }
  if (val instanceof Date) {
    return { kind: 'primitive', text: val.toISOString(), valueType: 'date' };
  }
  if (val instanceof RegExp) {
    return { kind: 'primitive', text: val.toString(), valueType: 'regexp' };
  }
  if (typeof val === 'object') {
    if (seen.has(val)) return { kind: 'primitive', text: '[Circular]', valueType: 'circular' };
    if (depth > 5) return { kind: 'primitive', text: Array.isArray(val) ? '[Array]' : '[Object]', valueType: 'object' };
    seen.add(val);
    try {
      let normalized = val;
      if (val instanceof Map) normalized = Object.fromEntries(val.entries());
      else if (val instanceof Set) normalized = Array.from(val.values());
      const json = JSON.stringify(normalized, (k, v) => {
        if (typeof v === 'bigint') return v.toString() + 'n';
        if (typeof v === 'function') return '[Function: ' + (v.name || 'anonymous') + ']';
        if (v === undefined) return '[undefined]';
        return v;
      }, 2);
      return { kind: 'json', text: json || String(val), valueType: Array.isArray(val) ? 'array' : 'object' };
    } catch {
      return { kind: 'primitive', text: String(val), valueType: 'object' };
    }
  }
  return { kind: 'primitive', text: String(val), valueType: typeof val };
}

self.onmessage = async (event) => {
  const { code } = event.data;
  const entries = [];
  const timers = new Map();

  const emit = (level, args) => {
    entries.push({
      level,
      items: args.map((arg) => safeSerialize(arg)),
    });
  };

  const sandboxConsole = {
    log: (...args) => emit('log', args),
    info: (...args) => emit('info', args),
    warn: (...args) => emit('warn', args),
    error: (...args) => emit('error', args),
    debug: (...args) => emit('log', args),
    dir: (arg) => emit('log', [arg]),
    table: (arg) => emit('log', [arg]),
    time: (label = 'default') => timers.set(label, performance.now()),
    timeEnd: (label = 'default') => {
      const start = timers.get(label);
      if (start !== undefined) {
        const ms = (performance.now() - start).toFixed(2);
        emit('info', [label + ': ' + ms + 'ms']);
        timers.delete(label);
      }
    },
    clear: () => {
      entries.length = 0;
    },
  };

  const startTime = performance.now();
  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const runner = new AsyncFunction('console', code);
    const returnValue = await runner(sandboxConsole);
    const durationMs = performance.now() - startTime;
    self.postMessage({
      ok: true,
      entries,
      hasReturn: returnValue !== undefined,
      returnItem: returnValue !== undefined ? safeSerialize(returnValue) : null,
      durationMs,
    });
  } catch (err) {
    const durationMs = performance.now() - startTime;
    self.postMessage({
      ok: false,
      entries,
      error: {
        name: err && err.name ? err.name : 'Error',
        message: err && err.message ? err.message : String(err),
        stack: err && err.stack ? String(err.stack) : '',
      },
      durationMs,
    });
  }
};
`

/**
 * Executes JavaScript code inside an isolated Web Worker with timeout protection,
 * capturing console output, return values, runtime errors, and execution duration.
 */
export function executeJavaScript(code, { timeoutMs = 3000 } = {}) {
  return new Promise((resolve) => {
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
      resolve({
        ok: false,
        entries: [],
        error: {
          name: 'EnvironmentError',
          message: 'Web Worker execution is not available in this environment.',
          stack: '',
        },
        durationMs: 0,
      })
      return
    }

    const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' })
    const workerUrl = URL.createObjectURL(blob)
    const worker = new Worker(workerUrl)

    let settled = false
    const cleanup = () => {
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(workerUrl)
    }

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      cleanup()
      resolve({
        ok: false,
        entries: [],
        error: {
          name: 'TimeoutError',
          message: `Execution timed out after ${timeoutMs}ms (possible infinite loop).`,
          stack: '',
        },
        durationMs: timeoutMs,
      })
    }, timeoutMs)

    worker.onmessage = (event) => {
      if (settled) return
      settled = true
      cleanup()
      resolve(event.data)
    }

    worker.onerror = (event) => {
      if (settled) return
      settled = true
      cleanup()
      resolve({
        ok: false,
        entries: [],
        error: {
          name: 'SyntaxError',
          message: event.message || 'Script failed to parse or execute.',
          stack: event.lineno ? `Line ${event.lineno}` : '',
        },
        durationMs: 0,
      })
    }

    worker.postMessage({ code })
  })
}
