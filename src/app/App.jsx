import { Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { HomePage } from '../features/home'
import {
  ThemeCustomizer,
  applyThemeToRoot,
  loadThemeState,
  saveThemeState,
} from '../features/theme'
import { AnimatedJsonMascot } from '../shared'
import '../shared/styles/App.css'
import {
  HOME_META,
  TOOL_REGISTRY,
  getToolById,
  getToolFromPath,
} from './ToolRegistry'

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
 * Top-level application shell hosting the animated brand Home page at `/`,
 * SEO-friendly path routing for every tool, collapsible sidebar, and theme state.
 */
function App() {
  const [activeRouteId, setActiveRouteId] = useState(() => {
    if (typeof window === 'undefined') return HOME_META.id
    const matched = getToolFromPath(window.location.pathname)
    return matched ? matched.id : HOME_META.id
  })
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

  // Keep browser address bar & SEO document metadata synchronized with Home or active tool.
  useEffect(() => {
    const entry = getToolById(activeRouteId) || HOME_META
    document.title = entry.seoTitle

    const origin = window.location.origin
    const canonicalUrl = `${origin}${entry.path}`
    updateHeadMeta('meta[name="description"]', 'content', entry.seoDescription)
    updateHeadMeta('meta[property="og:title"]', 'content', entry.seoTitle)
    updateHeadMeta(
      'meta[property="og:description"]',
      'content',
      entry.seoDescription,
    )
    updateHeadMeta('meta[property="og:url"]', 'content', canonicalUrl)
    updateHeadMeta('link[rel="canonical"]', 'href', canonicalUrl)

    if (window.location.pathname !== entry.path) {
      window.history.replaceState({ routeId: entry.id }, '', entry.path)
    }
  }, [activeRouteId])

  // Sync active view on browser Back/Forward navigation.
  useEffect(() => {
    const handlePopState = () => {
      const matched = getToolFromPath(window.location.pathname)
      setActiveRouteId(matched ? matched.id : HOME_META.id)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigateToTarget = (target) => {
    const nextId = target ? target.id : HOME_META.id
    const nextPath = target ? target.path : HOME_META.path
    if (nextId === activeRouteId && window.location.pathname === nextPath) return
    window.history.pushState({ routeId: nextId }, '', nextPath)
    setActiveRouteId(nextId)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleLinkClick = (e, target) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }
    e.preventDefault()
    navigateToTarget(target)
  }

  const themeSlot = (
    <ThemeCustomizer themeState={themeState} onChangeTheme={setThemeState} />
  )

  const activeTool = getToolById(activeRouteId)
  if (!activeTool) {
    return (
      <HomePage
        tools={TOOL_REGISTRY}
        onNavigate={navigateToTarget}
        themeSlot={themeSlot}
      />
    )
  }

  const ActiveToolComponent = activeTool.Component

  return (
    <div
      className={`app-frame ${sidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}
    >
      <aside className="tool-sidebar" aria-label="Developer tools">
        <div className="sidebar-brand">
          <div className="sidebar-logo-row">
            <a
              href="/"
              className="sidebar-brand-link"
              title="JsonDev Home"
              aria-label="JsonDev Home"
              onClick={(e) => handleLinkClick(e, null)}
            >
              <AnimatedJsonMascot mode="logo" compact />
              <span className="sidebar-logo">JsonDev</span>
            </a>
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
          <a
            href="/"
            className="sidebar-item sidebar-home-link"
            aria-label="Home"
            title={sidebarCollapsed ? 'Home' : undefined}
            onClick={(e) => handleLinkClick(e, null)}
          >
            <span className="sidebar-icon">
              <svg
                viewBox="0 0 20 20"
                width="17"
                height="17"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3.5 9.5 10 4l6.5 5.5" />
                <path d="M5.5 8.5V16h9V8.5" />
              </svg>
            </span>
            <span className="sidebar-item-name">Home</span>
          </a>

          <span className="nav-section-label">Tools</span>
          {TOOL_REGISTRY.map((tool) => {
            const isActive = tool.id === activeTool.id
            return (
              <a
                key={tool.id}
                href={tool.path}
                className={`sidebar-item ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                aria-label={tool.name}
                title={sidebarCollapsed ? tool.name : undefined}
                onClick={(e) => handleLinkClick(e, tool)}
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
        <Suspense
          fallback={
            <div className="pane-card pdf-loading-fallback">
              Loading tool…
            </div>
          }
        >
          <ActiveToolComponent themeSlot={themeSlot} />
        </Suspense>
      </main>
    </div>
  )
}

export default App
