export const MAX_HISTORY_ITEMS = 10
const MAX_ENTRY_CHARS = 150_000

function hashSnippet(text) {
  let hash = 2166136261
  const len = Math.min(text.length, 4096)
  for (let i = 0; i < len; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

export function buildPreviewSnippet(text, maxLen = 110) {
  const singleLine = text.replace(/\s+/g, ' ').trim()
  if (singleLine.length <= maxLen) return singleLine
  return `${singleLine.slice(0, maxLen - 1)}…`
}

export function formatRelativeTime(ts, now = Date.now()) {
  const diffSec = Math.max(0, Math.round((now - ts) / 1000))
  if (diffSec < 45) return 'Just now'
  if (diffSec < 3600) return `${Math.max(1, Math.floor(diffSec / 60))}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  if (diffSec < 172800) return 'Yesterday'
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function loadHistory(storageKey) {
  if (typeof window === 'undefined' || !storageKey) return []
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item) => item && typeof item.raw === 'string' && item.raw.trim())
      .slice(0, MAX_HISTORY_ITEMS)
  } catch {
    return []
  }
}

function persistHistory(storageKey, items) {
  if (typeof window === 'undefined' || !storageKey) return items
  let candidate = items.slice(0, MAX_HISTORY_ITEMS)
  while (candidate.length > 0) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(candidate))
      return candidate
    } catch {
      // Trim oldest item if localStorage quota is exceeded.
      candidate = candidate.slice(0, -1)
    }
  }
  try {
    window.localStorage.removeItem(storageKey)
  } catch {
    // Ignore storage unavailability.
  }
  return []
}

/**
 * Adds or promotes a formatted payload to the top of localStorage history,
 * deduplicating identical trimmed content and keeping at most 10 items.
 */
export function pushHistoryItem(storageKey, { raw, preview, meta }) {
  const existing = loadHistory(storageKey)
  const trimmed = (raw || '').trim()
  if (!trimmed || raw.length > MAX_ENTRY_CHARS) {
    return existing
  }

  const nextItem = {
    id: `${hashSnippet(trimmed)}-${trimmed.length}`,
    raw,
    preview: preview || buildPreviewSnippet(trimmed),
    meta: meta || '',
    savedAt: Date.now(),
  }

  const deduped = existing.filter((item) => item.raw.trim() !== trimmed)
  const next = [nextItem, ...deduped].slice(0, MAX_HISTORY_ITEMS)
  return persistHistory(storageKey, next)
}

export function removeHistoryItem(storageKey, id) {
  const existing = loadHistory(storageKey)
  const next = existing.filter((item) => item.id !== id)
  return persistHistory(storageKey, next)
}

export function clearHistory(storageKey) {
  if (typeof window !== 'undefined' && storageKey) {
    try {
      window.localStorage.removeItem(storageKey)
    } catch {
      // Ignore storage unavailability.
    }
  }
  return []
}
