import { JsCompilerTool } from '../features/js-compiler'
import { JsonCompareTool } from '../features/json-compare'
import { JsonFormatterTool } from '../features/json-formatter'
import { JsonlViewerTool } from '../features/jsonl-viewer'

/**
 * Central declarative registry for sidebar tools.
 * To add a new feature tool: create `src/features/<name>/`, export `<FeatureTool>`,
 * and append one entry below.
 */
export const TOOL_REGISTRY = [
  {
    id: 'compare',
    name: 'JSON Compare',
    Component: JsonCompareTool,
    icon: (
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
        <rect x="2.5" y="3.5" width="6" height="13" rx="1.5" />
        <rect x="11.5" y="3.5" width="6" height="13" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'formatter',
    name: 'JSON Formatter',
    Component: JsonFormatterTool,
    icon: (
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
        <path d="M7.5 4.5C5.8 4.5 5.2 5.4 5.2 6.8v1.7c0 .8-.5 1.3-1.2 1.5.7.2 1.2.7 1.2 1.5v1.7c0 1.4.6 2.3 2.3 2.3" />
        <path d="M12.5 4.5c1.7 0 2.3.9 2.3 2.3v1.7c0 .8.5 1.3 1.2 1.5-.7.2-1.2.7-1.2 1.5v1.7c0 1.4-.6 2.3-2.3 2.3" />
      </svg>
    ),
  },
  {
    id: 'jsonl',
    name: 'JSONL Viewer',
    Component: JsonlViewerTool,
    icon: (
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
        <line x1="3.5" y1="5.5" x2="16.5" y2="5.5" />
        <line x1="3.5" y1="10" x2="13.5" y2="10" />
        <line x1="3.5" y1="14.5" x2="16.5" y2="14.5" />
        <circle cx="16" cy="10" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'js',
    name: 'JS Compiler',
    Component: JsCompilerTool,
    icon: (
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
        <rect x="2.5" y="3.5" width="15" height="13" rx="2.5" />
        <polyline points="6.5 8 9 10 6.5 12" />
        <line x1="11" y1="12" x2="14" y2="12" />
      </svg>
    ),
  },
]

export function getToolById(id) {
  return TOOL_REGISTRY.find((tool) => tool.id === id) || TOOL_REGISTRY[0]
}
