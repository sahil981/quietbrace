import { useEffect, useLayoutEffect, useState } from 'react'
import {
  ThemeCustomizer,
  applyThemeToRoot,
  loadThemeState,
  saveThemeState,
} from '../features/theme'
import { AnimatedJsonMascot } from '../shared'
import '../shared/styles/App.css'
import { TOOL_REGISTRY, getToolById, getToolFromPath } from './ToolRegistry'

const SIDEBAR_STORAGE_KEY = 'devkit.sidebar.collapsed.v1'

function readSidebarCollapsed() {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function updateHeadMeta(tagSelector, attrName, value) {
  const el = document.querySelector(tagSelector)
  if (el && value) {
    el.setAttribute(attrName, value)
  }
}

/**
 * Top-level application frame hosting SEO-friendly path routing, crawlable sidebar
 * links, dynamic per-tool document metadata, and persistent theme synchronization.
 */
function App() {
  const [activeTool, setActiveTool] = useState(() =>
    typeof window !== 'undefined'
      ? getToolFromPath(window.location.pathname).id
      : TOOL_REGISTRY[0].id,
  )
  const [themeState, setThemeState] = useState(() => loadThemeState())
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    readSidebarCollapsed(),
  )

  useLayoutEffect(() => {
    applyThemeToRoot(themeState)
    saveThemeState(themeState)
  }, [themeState])

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        sidebarCollapsed ? '1' : '0',
      )
    } catch {
      // Ignore storage access errors.
    }
  }, [sidebarCollapsed])

  // Keep browser address bar & SEO document metadata synchronized with active tool.
  useEffect(() => {
    const entry = getToolById(activeTool)
    document.title = entry.seoTitle

    const origin = window.location.origin
    const canonicalUrl = `${origin}${entry.path}`
    updateHeadMeta('meta[name="description"]', 'content', entry.seoDescription)
    updateHeadMeta('meta[property="og:title"]', 'content', entry.seoTitle)
    updateHeadMeta('meta[property="og:description"]', 'content', entry.seoDescription)
    updateHeadMeta('meta[property="og:url"]', 'content', canonicalUrl)
    updateHeadMeta('link[rel="canonical"]', 'href', canonicalUrl)

    if (window.location.pathname !== entry.path) {
      window.history.replaceState({ toolId: entry.id }, '', entry.path)
    }
  }, [activeTool])

  // Sync active tool on browser Back/Forward navigation.
  useEffect(() => {
    const handlePopState = () => {
      const matched = getToolFromPath(window.location.pathname)
      setActiveTool(matched.id)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const selectTool = (tool) => {
    if (tool.id === activeTool) return
    window.history.pushState({ toolId: tool.id }, '', tool.path)
    setActiveTool(tool.id)
  }

  const handleNavClick = (e, tool) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }
    e.preventDefault()
    selectTool(tool)
  }

  const activeEntry = getToolById(activeTool)
  const ActiveToolComponent = activeEntry.Component
  const themeSlot = (
    <ThemeCustomizer themeState={themeState} onChangeTheme={setThemeState} />
  )

  return (
    <div
      className={`app-frame ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}
    >
      <aside className="tool-sidebar" aria-label="Developer tools">
        <div className="sidebar-brand">
          <div className="sidebar-logo-row">
            <AnimatedJsonMascot mode="logo" compact />
            <span className="sidebar-logo">JsonDev</span>
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
            >
              <svg
                viewBox="0 0 16 16"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {sidebarCollapsed ? (
                  <polyline points="6 3.5 10.5 8 6 12.5" />
                ) : (
                  <polyline points="10 3.5 5.5 8 10 12.5" />
                )}
              </svg>
            </button>
          </div>
          <span className="sidebar-sub">Compare, format &amp; inspect</span>
        </div>

        <nav className="sidebar-nav" aria-label="Tool list">
          <span className="nav-section-label">Tools</span>
          {TOOL_REGISTRY.map((tool) => {
            const isActive = tool.id === activeEntry.id
            return (
              <a
                key={tool.id}
                href={tool.path}
                className={`sidebar-item ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                aria-label={tool.name}
                title={sidebarCollapsed ? tool.name : undefined}
                onClick={(e) => handleNavClick(e, tool)}
              >
                <span className="sidebar-icon">{tool.icon}</span>
                <span className="sidebar-item-name">{tool.name}</span>
              </a>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <span>Runs locally in browser</span>
        </div>
      </aside>

      <main className="main-stage">
        <ActiveToolComponent themeSlot={themeSlot} />
      </main>
    </div>
  )
}

export default App
