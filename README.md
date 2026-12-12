<div align="center">

<img src="public/logo.svg" alt="JsonDev mascot icon" width="112" />

# JsonDev

**Clean, minimal, everyday developer tools — free, fast, and 100% in your browser.**

[![Live App](https://img.shields.io/badge/Live_App-jsondev.sahildeepmehra.workers.dev-078080?style=flat-square)](https://jsondev.sahildeepmehra.workers.dev/)
[![Cost](https://img.shields.io/badge/Price-Free_Forever-232323?style=flat-square)](#why-jsondev)
[![Privacy](https://img.shields.io/badge/Privacy-100%25_Local-f45d48?style=flat-square)](#privacy-by-design)

**[Open Live App &rarr; `https://jsondev.sahildeepmehra.workers.dev/`](https://jsondev.sahildeepmehra.workers.dev/)**

<sub>Currently hosted on Cloudflare Workers Static Assets — moving to a dedicated custom domain soon.</sub>

</div>

---

## Why JsonDev?

Most online JSON and developer utilities are buried under cookie popups, noisy sidebars, ads, and server uploads.

**JsonDev** takes the opposite approach:

- **Calm, minimal interface** — generous breathing room, crisp typography (`DM Sans` + `JetBrains Mono`), and zero visual clutter.
- **Everyday tools in one place** — switch seamlessly between JSON Compare, JSON Formatter, JSONL Viewer, and a sandboxed JavaScript playground.
- **Zero backend, zero tracking** — your payloads, logs, and scripts never leave your device.
- **Free to use** — no accounts, paywalls, or usage caps.

---

## Everyday Tools

### 1. JSON Compare
Compare API responses, configs, and payloads without losing structural context.
- **Smart ID matching:** Automatically detects unique identifiers (`id`, `uid`, `uuid`, `code`, `email`, etc.) and aligns reordered arrays by key.
- **Synchronized scrolling:** Left and right JSON views scroll together with inline diff highlights (`added`, `removed`, `changed`).
- **Match telemetry:** Collapsible input panes with instant match percentage, change counts, and jump-to-diff navigation (`Prev` / `Next`).

![JSON Compare with smart ID alignment and diff highlights](docs/screenshots/json-compare.png)

### 2. JSON Formatter
Read large nested payloads comfortably like a real code editor.
- **Editor-grade readability:** Color-coded nested brackets, indent guides, and collapsible object/array blocks.
- **JSON repair:** Fixes common broken-JSON issues (trailing commas, single quotes, comments, and unquoted keys).
- **TypeScript export:** Generate clean TypeScript `interface` / `type` definitions from any valid JSON in one click.
- **Line density control:** Switch between `Normal`, `Compact`, and `Tight` line spacing to fit more data on screen, plus draggable split panes.

![JSON Formatter with colored brackets and collapsible blocks](docs/screenshots/json-formatter.png)

### 3. JSONL Viewer
Inspect newline-delimited JSON logs (`*.jsonl` / `*.ndjson`) line by line.
- **Fault-tolerant parsing:** Valid lines remain inspectable even when individual rows contain syntax errors.
- **Stream, Table & Array views:** Browse structured columns across records, inspect each line as a collapsible tree, or export as a JSON array.

![JSONL Viewer streaming line-by-line inspection](docs/screenshots/jsonl-viewer.png)

### 4. JS Compiler
Test snippets, transformations, and algorithms safely in an isolated Web Worker.
- **Syntax highlighting:** Distinct colors for keywords, functions, classes, built-ins, strings, comments, numbers, and nested brackets.
- **Autocomplete & smart editing:** Context-aware suggestions (`Ctrl+Space`), dot-member completions (`console.`, `Math.`, `Array`, etc.), document symbols, snippets (`clg`, `fn`, `afn`, `fori`, `tryc`), auto-closing pairs, and smart indentation.
- **Timeout protection:** Runs inside a sandboxed Web Worker (`Ctrl+Enter` to run) with `console` output filtering and execution timing.

![JS Compiler with syntax highlighting, autocomplete, and Web Worker console](docs/screenshots/js-compiler.png)

### 5. Theme & Density Customizer
Tailor your workspace while keeping readability intact.
- **50 curated Light & Dark palettes** with automatic WCAG contrast adjustment so text and syntax tokens stay sharp on every surface.
- **Shuffle & reset controls** persisted locally in `localStorage`.

![Dark mode and 50-palette Theme Customizer](docs/screenshots/theme-customizer.png)

---

## Privacy by Design

Every calculation in JsonDev executes **100% client-side** inside your browser:
- JSON diffing, formatting, repair, and TypeScript generation run purely in memory.
- JavaScript execution runs inside an ephemeral client-side Web Worker with no server round-trips.
- Theme preferences live only in browser `localStorage`.

---

## Architecture & Contributing

JsonDev uses a modular, **feature-based folder structure** so contributors can work on any tool independently:

```text
src/
  app/          # App shell & declarative ToolRegistry
  features/     # Isolated tool modules (json-compare, json-formatter, jsonl-viewer, js-compiler, theme)
  shared/       # Reusable UI primitives, hooks, JSON helpers, and design tokens
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for architecture conventions and how to add a new tool in two steps.

---

## Local Development

```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev

# Build production bundle (dist/)
npm run build

# Deploy to Cloudflare
npm run deploy
```

---

<div align="center">
  <sub>Built with React 19, Vite, and Web Workers &middot; Hosted at <a href="https://jsondev.sahildeepmehra.workers.dev/">jsondev.sahildeepmehra.workers.dev</a></sub>
</div>
