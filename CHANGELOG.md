# Changelog

All notable changes to **Flash Console** (`flash-console`) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-19

### Changed
- **Package Identity**: Renamed package to `flash-console` and upgraded to `2.0.0` with dual ESM (`dist/flash-console.es.js`), CommonJS (`dist/flash-console.cjs`), UMD (`dist/flash-console.umd.js`), and TypeScript declarations (`dist/index.d.ts`).
- **Modular Architecture**: Redesigned the codebase from a single browser-only file into independent modules: Core Engine, Configuration Manager, Themes, Formatter, Logger, Debugger, Performance Monitor, Error Handler, Terminal UI, and Utilities.
- **Universal Runtime Support**: Works seamlessly in both Node.js (>= 18) and modern browsers with zero runtime dependencies and zero Node-only imports in the bundle.

### Added
- **Advanced Logging Engine (`FlashLogger`)**:
  - Six log levels (`TRACE`, `DEBUG`, `INFO`, `SUCCESS`, `WARN`, `ERROR`) plus `SILENT`.
  - Namespaces, prefixes, and scoped child loggers (`child()`, `scope()`).
  - Timestamps (`iso`, `time`, `epoch`, `relative`) and inter-log duration deltas (`showDuration`).
  - Grouped and collapsible logs (`group`, `groupCollapsed`, `groupEnd`).
  - Output formats: `pretty`, `json` (structured logging), and `compact`.
  - Custom log filtering (`filter`), per-level enable/disable (`enableLevel`, `disableLevel`), and custom transports (`addTransport`).
  - Conditional logging (`logIf`, `assert`, `once`).
  - Bounded log history (`getHistory`, `clearHistory`) and log exporting (`json`, `ndjson`, `csv`, `text`, `markdown`).
- **Theming System**: Built-in themes (`default`, `minimal`, `neon`, `ocean`, `monochrome`), custom theme registration (`registerTheme`), and full support for style objects (`{ color, background, bold, italic, ... }`) in both ANSI terminals and browser DevTools.
- **Advanced Debugging (`FlashDebugger`)**:
  - Deep object & nested JSON inspection (`inspect`, `prettyJson`) with circular reference protection, Map/Set/RegExp/Date/Error formatting, and automatic sensitive key redaction.
  - Structured object diffing (`diff`).
  - Context-aware debugging (`withContext`).
  - HTTP request/response debugging (`logRequest`, `logResponse`, `traceFetch`).
  - Memory snapshots & diffs (`memory`, `memoryDiff`) and environment diagnostics (`envInfo`).
- **Interactive Console & Terminal UI (`TerminalUI`)**:
  - Unicode and ASCII formatted `table()` with alignment and truncation.
  - `badge()`, `status()`, `box()`, `banner()`, and `divider()`.
  - TTY-aware interactive spinners (`createSpinner`) and progress bars with ETA (`createProgressBar`).
  - Cancellable, promise-returning `typeWriter()`.
- **Smart Error Handling (`ErrorHandler`, `FlashError`)**:
  - Structured `FlashError` with `code`, `category`, `context`, `cause`, and `recoverable`.
  - Automatic error categorization, stack trace parsing (`parseStack`) & visual formatting (`formatStack`), and JSON serialization (`serializeError`).
  - Category-specific and global error handlers (`onError`), external reporting hook (`setReporter`), and `wrap()` for sync/async functions.
- **Performance Monitoring (`PerformanceMonitor`)**:
  - High-resolution timers (`time`, `timeLog`, `timeEnd`), sync/async `measure()`, `trackAsync()`, statistical `benchmark()` (mean, median, p95, p99, ops/s), performance summaries (`getSummary`), and slow-operation detection (`getSlowOperations`).
- **Developer Utilities**: `isValidJson`, `safeJsonParse`, `safeStringify`, `prettyJson`, `deepClone`, `deepEqual`, `redactSensitive`.
- **Quality & Tooling**: Comprehensive automated test suite (`node:test`), ESLint flat config, TypeScript declaration verification, and package export validation.

### Fixed
- Fixed infinite recursion bug in v1 `prompt()`, `confirm()`, and `alert()` wrappers; added safe fallbacks and custom handlers for non-browser environments.
- Fixed v1 style objects (`{ color, background, bold }`) not being applied in `log()` and level methods.
- Fixed crashes in Node.js when calling `navigatorInfo()`, `windowInfo()`, or `memory()`.
- Fixed missing default export and missing `success()` method referenced in v1 documentation.

## [1.0.0] - 2025-08-29

### Added
- Initial release with basic browser console styling wrappers and helper utilities.
