# Contributing to JsonDev (QuietBrace)

This project is organized by **feature** under `src/features/`, with reusable UI primitives, hooks, helpers, and styles under `src/shared/`, and application shell wiring under `src/app/`.

## Directory Structure

```text
src/
  main.jsx                       # React entry point
  app/
    App.jsx                      # Sidebar shell, active tool mount, persistent theme sync
    ToolRegistry.jsx             # Central tool list, icons, and component bindings
  features/
    json-compare/
      components/                # JsonCompareTool, DiffExplorer, MatchSummaryBanner
      utils/                     # jsonDiff.js (structural matching, ID detection, aligned lines)
      index.js
    json-formatter/
      components/                # JsonFormatterTool
      utils/                     # jsonFormatter.js (format, repair, metrics, TS interface gen)
      index.js
    jsonl-viewer/
      components/                # JsonlViewerTool
      utils/                     # jsonlParser.js (line-tolerant JSONL parsing & table projection)
      index.js
    js-compiler/
      components/                # JsCompilerTool
      utils/                     # jsRunner.js (Web Worker sandbox), jsSyntax.jsx, jsAutocomplete.js
      index.js
    theme/
      components/                # ThemeCustomizer (50 palettes, Light/Dark, line density)
      utils/                     # themeStorage.js (CSS var syncing & WCAG contrast checks)
      index.js
  shared/
    components/                  # AnimatedJsonMascot, CollapsibleJsonLines, JsonPane, ResizableSplit
    hooks/                       # useProcessedPulse
    utils/                       # jsonHelpers.js, jsonSyntax.jsx
    styles/                      # index.css (:root tokens), App.css
    index.js
```

## Architecture Rules

1. **Feature isolation**: Features may import from `src/shared` (`../../../shared`) and `react`, but should not reach into another feature's internal files. Shared JSON utilities live in `src/shared/utils/`.
2. **Design & theme tokens**: All CSS variables referenced in `src/shared/styles/App.css` must have default values in `src/shared/styles/index.css` and dynamic theme mappings in `src/features/theme/utils/themeStorage.js`. Keep colors accessible across Light and Dark palettes using `ensureReadableOnSurface`.
3. **Minimal UI conventions**: Avoid hover animations/effects on interactive elements and keep code editors aligned to `--code-font-size` and `--code-line-height`.

## Adding a New Tool

1. Create a folder under `src/features/<your-tool>/` with `components/`, `utils/`, and an `index.js` barrel exporting `<YourTool>Tool`.
2. Register the tool (`id`, `name`, `Component`, `icon`) in `src/app/ToolRegistry.jsx`.
3. Run `npm run build` before submitting changes to verify bundle compilation and asset paths.
