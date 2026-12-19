# Flash Console v2.0.0 Release Notes

## Overview

**Flash Console v2.0.0** (`flash-console`) is a complete architectural redesign transforming the package from a basic browser console wrapper into a production-ready, zero-dependency developer console toolkit for both **Node.js** and **browsers**.

## Installation

```bash
npm install flash-console
```

## Highlights

- **Package Identity**: Published as `flash-console` v2.0.0 with ESM, CommonJS, UMD, and TypeScript declarations (`dist/index.d.ts`).
- **Advanced Logging Engine**: 6 log levels (`TRACE`, `DEBUG`, `INFO`, `SUCCESS`, `WARN`, `ERROR`), scoped child loggers, timestamps & duration deltas, grouped logs, structured JSON output, custom filters, transports, history buffer, and multi-format log export (`json`, `ndjson`, `csv`, `text`, `markdown`).
- **Advanced Debugging**: Deep object inspection with circular reference protection & automatic secret redaction, object diffs, context-aware logging, HTTP request/response tracing, memory monitoring, and environment diagnostics.
- **Interactive Terminal UI**: Unicode/ASCII tables, spinners, progress bars with ETA, boxes, banners, badges, status lines, dividers, and cancellable typewriter animations.
- **Smart Error Handling**: `FlashError`, automatic error categorization, stack trace visualization, cause-chain serialization, custom handlers, and reporting hooks.
- **Performance Monitoring**: High-resolution timers, sync/async `measure()`, `trackAsync()`, statistical `benchmark()`, and slow-operation summaries.
- **Zero Runtime Dependencies**: Lightweight, tree-shakable, and compatible across Node.js (>= 18) and modern browsers.

## Breaking Changes & Migration from v1.x

- Package name changed to `flash-console` (`npm install flash-console`).
- `navigatorInfo()` and `windowInfo()` now return `null` safely in non-browser environments instead of throwing `ReferenceError`.
- `prompt()`, `confirm()`, and `alert()` fixed to call `globalThis` dialogs in browsers and degrade safely in Node.js (with optional custom handlers).
- All v1 named functional exports (`log`, `info`, `warn`, `error`, `debug`, `trace`, `assert`, `clear`, `dir`, `table`, `time`, `timeEnd`, `group`, `groupEnd`, `count`, `countReset`, `memory`, `typeWriter`, `fetchData`, `exception`, etc.) remain available.
