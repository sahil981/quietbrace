import { lazy } from 'react'
import { CodecLabTool } from '../features/codec-lab'
import { CurlToBrunoTool } from '../features/curl-to-bruno'
import { IdGeneratorTool } from '../features/id-generator'
import { JsCompilerTool } from '../features/js-compiler'
import { JsonCompareTool } from '../features/json-compare'
import { JsonFormatterTool } from '../features/json-formatter'
import { JsonlViewerTool } from '../features/jsonl-viewer'

const PdfStudioTool = lazy(() =>
  import('../features/pdf-studio/components/PdfStudioTool'),
)

export const HOME_META = {
  id: 'home',
  path: '/',
  seoTitle: 'JsonDev — Minimal, Browser-Local Developer Tools',
  seoDescription:
    'Free, minimal, 100% browser-local developer toolkit: JSON Compare, JSON Formatter, JSONL Viewer, JS Compiler, Base64/URL/Hash Lab, cURL {{env}}, UUID & ID Generator, and PDF Studio.',
}

/**
 * Central declarative registry for sidebar tools, Home cards & SEO metadata.
 * To add a new feature tool: create `src/features/<name>/`, export `<FeatureTool>`,
 * and append one entry below.
 */
export const TOOL_REGISTRY = [
  {
    id: 'compare',
    slug: 'json-compare',
    path: '/json-compare',
    name: 'JSON Compare',
    homeSummary:
      'Align reordered arrays by unique ID and inspect inline payload differences with synchronized scrolling.',
    homeTags: ['ID Match', 'Synced Diff'],
    seoTitle: 'JSON Compare — Side-by-Side Structural JSON Diff | JsonDev',
    seoDescription:
      'Compare two JSON payloads side by side with smart ID alignment, synced scrolling, and zero server uploads.',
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
    slug: 'json-formatter',
    path: '/json-formatter',
    name: 'JSON Formatter',
    homeSummary:
      'Beautify, auto-unescape nested strings, repair broken syntax, collapse trees, and export TypeScript interfaces.',
    homeTags: ['Auto-Unescape', 'TS Export'],
    seoTitle: 'JSON Formatter & TypeScript Export — Colored Brackets | JsonDev',
    seoDescription:
      'Format, minify, repair broken JSON, collapse nested nodes, inspect history, and generate TypeScript interfaces locally.',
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
    slug: 'jsonl-viewer',
    path: '/jsonl-viewer',
    name: 'JSONL Viewer',
    homeSummary:
      'Inspect NDJSON log streams line by line, auto-unescape nested JSON fields, or browse as a structured table.',
    homeTags: ['Stream & Table', 'History'],
    seoTitle: 'JSONL & NDJSON Viewer — Stream, Table & Tree Inspector | JsonDev',
    seoDescription:
      'Inspect newline-delimited JSONL logs line by line, filter records, view tables, or export JSON arrays in your browser.',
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
    slug: 'js-compiler',
    path: '/js-compiler',
    name: 'JS Compiler',
    homeSummary:
      'Run modern JavaScript and async/await inside an isolated Web Worker with syntax colors and autocomplete.',
    homeTags: ['Autocomplete', 'Web Worker'],
    seoTitle: 'JavaScript Compiler & Playground — Autocomplete & Sandbox | JsonDev',
    seoDescription:
      'Run modern JavaScript and async/await code safely in an isolated Web Worker with syntax highlighting and autocomplete.',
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
  {
    id: 'codec',
    slug: 'base64-url-hash',
    path: '/base64-url-hash',
    name: 'Base64 / URL / Hash',
    homeSummary:
      'Auto-detect Base64, JWTs, URL query params, and compute Web Crypto SHA-256 & HMAC-SHA256 digests.',
    homeTags: ['JWT & URL', 'Web Crypto'],
    seoTitle: 'Base64, URL, JWT & SHA-256 Hash Lab | JsonDev',
    seoDescription:
      'Auto-detect and decode Base64/Base64URL, JWT tokens, URL query parameters, and compute SHA / HMAC-SHA256 hashes locally.',
    Component: CodecLabTool,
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
        <line x1="7" y1="4" x2="5.5" y2="16" />
        <line x1="14.5" y1="4" x2="13" y2="16" />
        <line x1="3.5" y1="7.5" x2="16.5" y2="7.5" />
        <line x1="3.5" y1="12.5" x2="16.5" y2="12.5" />
      </svg>
    ),
  },
  {
    id: 'bruno',
    slug: 'curl-env',
    path: '/curl-env',
    name: 'cURL {{env}}',
    homeSummary:
      'Turn raw cURL into {{var}} cURL ready to paste in Bruno or Postman, strip noisy headers, and export env files.',
    homeTags: ['Path & Body', 'Bruno / Postman'],
    seoTitle: 'cURL Env Parameterizer for Bruno & Postman ({{variables}}) | JsonDev',
    seoDescription:
      'Replace URL origins, path params, bearer tokens, API keys, and body values in raw cURL commands with {{variables}} for Bruno or Postman.',
    Component: CurlToBrunoTool,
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
        <polyline points="4 7 7.5 10 4 13" />
        <line x1="9.5" y1="10" x2="15.5" y2="10" />
        <polyline points="12.5 7 15.5 10 12.5 13" />
      </svg>
    ),
  },
  {
    id: 'uuid',
    slug: 'uuid-generator',
    path: '/uuid-generator',
    name: 'UUID & ID Gen',
    homeSummary:
      'Generate cryptographic UUIDs (v4, v7, v5, v3), ULIDs, NanoIDs, KSUIDs, and ObjectIds, or decode timestamps locally.',
    homeTags: ['UUID v4/v5/v7', 'ULID & NanoID'],
    seoTitle: 'UUID Generator (v4, v5, v7) & ULID / NanoID / ObjectId | JsonDev',
    seoDescription:
      'Generate RFC 9562 UUIDs (v4, v7, deterministic v5/v3), ULIDs, NanoIDs, KSUIDs, MongoDB ObjectIds, and secret tokens locally in your browser.',
    Component: IdGeneratorTool,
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
        <rect x="3" y="4" width="14" height="12" rx="2.5" />
        <circle cx="7.5" cy="10" r="1.4" />
        <path d="M11 8.5h3.5M11 11.5h2.5" />
      </svg>
    ),
  },
  {
    id: 'pdf',
    slug: 'pdf-studio',
    path: '/pdf-studio',
    name: 'PDF Studio',
    homeSummary:
      'Edit PDF text & find/replace, add text or whiteout, merge/split/rotate pages, and extract Text & JSON locally.',
    homeTags: ['Edit Text', 'Merge & Split'],
    seoTitle: 'PDF Studio — Merge, Split, Rotate, Preview & Extract Text | JsonDev',
    seoDescription:
      'Merge multiple PDFs, split page ranges, reorder and rotate pages, inspect previews, and extract clean text or JSON locally in your browser.',
    Component: PdfStudioTool,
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
        <path d="M5.5 3.5h6l3.5 3.5v9.5a1 1 0 0 1-1 1h-8.5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z" />
        <polyline points="11.5 3.5 11.5 7 15 7" />
        <line x1="7" y1="10.5" x2="13" y2="10.5" />
        <line x1="7" y1="13.5" x2="11" y2="13.5" />
      </svg>
    ),
  },
]

export function getToolById(id) {
  return TOOL_REGISTRY.find((tool) => tool.id === id) || null
}

export function getToolFromPath(pathname) {
  const clean = (pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase()
  if (!clean) return null
  return (
    TOOL_REGISTRY.find((tool) => tool.slug === clean || tool.id === clean) || null
  )
}
