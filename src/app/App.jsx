import { useLayoutEffect, useState } from 'react'
import {
  ThemeCustomizer,
  applyThemeToRoot,
  loadThemeState,
  saveThemeState,
} from '../features/theme'
import { AnimatedJsonMascot } from '../shared'
import '../shared/styles/App.css'
import { TOOL_REGISTRY, getToolById } from './ToolRegistry'

/**
 * Top-level application frame hosting the tool navigation rail, active tool stage,
 * and persistent theme synchronization.
 */
function App() {
  const [activeTool, setActiveTool] = useState(TOOL_REGISTRY[0].id)
  const [themeState, setThemeState] = useState(() => loadThemeState())

  useLayoutEffect(() => {
    applyThemeToRoot(themeState)
    saveThemeState(themeState)
  }, [themeState])

  const activeEntry = getToolById(activeTool)
  const ActiveToolComponent = activeEntry.Component
  const themeSlot = (
    <ThemeCustomizer themeState={themeState} onChangeTheme={setThemeState} />
  )

  return (
    <div className="app-frame">
      <aside className="tool-sidebar" aria-label="Developer tools">
        <div className="sidebar-brand">
          <div className="sidebar-logo-row">
            <AnimatedJsonMascot mode="logo" compact />
            <span className="sidebar-logo">JsonDev</span>
          </div>
          <span className="sidebar-sub">Compare, format &amp; inspect</span>
        </div>

        <nav className="sidebar-nav" aria-label="Tool list">
          <span className="nav-section-label">Tools</span>
          {TOOL_REGISTRY.map((tool) => {
            const isActive = tool.id === activeEntry.id
            return (
              <button
                key={tool.id}
                type="button"
                className={`sidebar-item ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTool(tool.id)}
              >
                <span className="sidebar-icon">{tool.icon}</span>
                <span className="sidebar-item-name">{tool.name}</span>
              </button>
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
