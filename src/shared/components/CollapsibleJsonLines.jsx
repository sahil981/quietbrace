import { renderSyntaxLine } from '../utils/jsonSyntax'

/**
 * Renders VS Code / Cursor-style syntax-highlighted formatted JSON lines with
 * depth-colored brackets, vertical indent guides, and per-node fold toggles.
 */
function CollapsibleJsonLines({ lines, onTogglePath }) {
  return (
    <div className="lines-track">
      {lines.map((line) => (
        <div
          key={line.id}
          className={`code-line formatter-code-line ${line.isCollapsed ? 'is-node-collapsed' : ''}`}
          onDoubleClick={
            line.isCollapsible ? () => onTogglePath(line.path) : undefined
          }
        >
          <span className="line-num">{line.lineNumber}</span>
          <span className="line-sign">
            {line.isCollapsible && (
              <button
                type="button"
                className="tree-toggle-btn"
                onClick={() => onTogglePath(line.path)}
                aria-expanded={!line.isCollapsed}
                aria-label={line.isCollapsed ? 'Expand node' : 'Collapse node'}
              >
                {line.isCollapsed ? '▸' : '▾'}
              </button>
            )}
          </span>
          <code className="line-code">
            {renderSyntaxLine(line.text, {
              depth: line.depth,
              indentUnit: line.indentUnit,
            })}
            {line.isCollapsed && (
              <button
                type="button"
                className="collapsed-expand-hint"
                onClick={() => onTogglePath(line.path)}
                title="Expand"
              >
                expand
              </button>
            )}
          </code>
        </div>
      ))}
    </div>
  )
}

export default CollapsibleJsonLines
