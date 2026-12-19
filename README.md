# Flash Console

[![npm version](https://img.shields.io/npm/v/flash-console.svg)](https://www.npmjs.com/package/flash-console)
[![license](https://img.shields.io/npm/l/flash-console.svg)](./LICENSE)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)

**Flash Console** is a modern, zero-dependency developer console, structured logger, debugger, performance monitor, error handler, and terminal UI toolkit for **Node.js** and **browsers**.

Designed with tree-shaking, TypeScript definitions, dual ESM/CommonJS builds, and a clean modular architecture, Flash Console turns console output into a cohesive developer experience.

---

## Features

- **Advanced Logging Engine**: 6 log levels (`TRACE`, `DEBUG`, `INFO`, `SUCCESS`, `WARN`, `ERROR`), ANSI terminal & browser `%c` styling, namespaces & child loggers, timestamps & duration deltas, grouped/collapsible logs, structured JSON output, custom filters, per-level enable/disable, custom transports, and bounded log history with export (`json`, `ndjson`, `csv`, `text`, `markdown`).
- **Advanced Debugging**: Deep object & nested JSON inspection with circular reference safety and automatic secret redaction, structured object diffing, context-aware debugging, HTTP request/response tracing (`logRequest`, `logResponse`, `traceFetch`), memory usage & diff snapshots, and runtime environment diagnostics.
- **Interactive Console & Terminal UI**: Unicode/ASCII formatted tables, badges, status lines, boxes, banners, dividers, TTY-aware animated spinners, progress bars with percentage & ETA, cancellable typewriter animation, and safe cross-environment dialogs.
- **Smart Error Handling**: `FlashError` with error codes & context, automatic error categorization (`NETWORK`, `VALIDATION`, `AUTH`, `RUNTIME`, `TIMEOUT`, `CONFIG`, `IO`, `UNKNOWN`), stack trace parsing & formatted visualization, circular-safe serialization with `cause` chains, category/global handlers, error reporting hooks, and `wrap()` for sync/async functions.
- **Performance Monitoring**: High-resolution timers (`time`, `timeLog`, `timeEnd`), sync/async `measure()`, `trackAsync()`, statistical micro-benchmarks (`benchmark()` with mean, median, p95, p99, ops/s), performance summaries, and slow-operation detection.
- **Developer Utilities**: JSON validation & safe parsing, circular-safe stringification, deep clone & deep equality, sensitive key redaction, built-in & custom themes (`default`, `minimal`, `neon`, `ocean`, `monochrome`), and conditional logging (`logIf`, `assert`, `once`).
- **Universal & Lightweight**: Pure JavaScript with zero runtime dependencies, full TypeScript declarations, ESM + CommonJS + UMD bundles, and full Node.js & browser compatibility.

---

## Installation

```bash
npm install flash-console
```

Or with Yarn / pnpm:

```bash
yarn add flash-console
# or
pnpm add flash-console
```

---

## Quick Start

```javascript
import { logger } from 'flash-console';

logger.success('Application started successfully');
logger.info('Loading application configuration');
logger.warn('API response is slower than expected');
logger.error('Something went wrong');

logger.time('database-query');
// Execute operation
logger.timeEnd('database-query');

logger.table([
  { name: 'React', category: 'Frontend' },
  { name: 'Node.js', category: 'Backend' },
]);
```

### CommonJS Usage

```javascript
const { logger, createFlashConsole } = require('flash-console');

logger.info('Running in CommonJS');
const fc = createFlashConsole({ namespace: 'worker' });
fc.success('Worker initialized');
```

---

## Architecture

Flash Console is organized into independent, composable modules:

- **Core Engine (`FlashConsole`)**: Unifies all subsystems under a single configurable instance (`createFlashConsole()`).
- **Configuration Manager (`ConfigManager`)**: Validated runtime configuration, level thresholds, individual level toggles, redaction keys, and format settings.
- **Logger (`FlashLogger`)**: Multi-level logging, child namespaces, grouping, filtering, transports, history buffer, and log exporting.
- **Formatter**: ANSI & CSS styling, circular-safe serialization, deep object inspection, duration/byte/timestamp formatters.
- **Debugger (`FlashDebugger`)**: Deep inspection, object diffs, HTTP tracing, memory snapshots, and environment info.
- **Performance Monitor (`PerformanceMonitor`)**: Timers, sync/async measurement, benchmarking, and slow-operation tracking.
- **Error Handler (`ErrorHandler`, `FlashError`)**: Categorization, stack parsing/visualization, serialization, handlers, and reporting hooks.
- **Terminal UI (`TerminalUI`)**: Tables, spinners, progress bars, boxes, banners, badges, dividers, and typewriter effects.
- **Utilities**: JSON helpers, `deepClone`, `deepEqual`, `redactSensitive`, and backward-compatible helpers.

---

## API & Real-World Examples

### 1. Configured & Scoped Loggers

```javascript
import { createLogger } from 'flash-console';

const appLogger = createLogger({
  level: 'DEBUG',
  namespace: 'app',
  prefix: '⚡',
  timestamps: true,
  timestampFormat: 'time', // 'iso' | 'time' | 'epoch' | 'relative'
  showDuration: true,
  theme: 'neon', // 'default' | 'minimal' | 'neon' | 'ocean' | 'monochrome'
  format: 'pretty', // 'pretty' | 'json' | 'compact'
});

const authLogger = appLogger.child('auth');
const dbLogger = appLogger.scope('db');

authLogger.info('User authenticated', { userId: 42 });
dbLogger.success('Connected to primary replica');
```

### 2. Structured JSON Logging & Secret Redaction

```javascript
import { createLogger } from 'flash-console';

const prodLogger = createLogger({
  format: 'json',
  namespace: 'payments',
  redactKeys: ['password', 'token', 'cardNumber', 'authorization'],
});

prodLogger.info('Checkout submitted', {
  orderId: 'ord_123',
  cardNumber: '4111-1111-1111-1111', // automatically redacted as "[REDACTED]"
});
```

### 3. Level Filtering, Transports & Log Exporting

```javascript
import { createLogger } from 'flash-console';

const log = createLogger({
  level: 'TRACE',
  maxHistory: 1000,
  filter: (entry) => !entry.message.includes('healthcheck'),
});

// Enable/disable individual levels independently
log.disableLevel('TRACE');
log.enableLevel('DEBUG');

// Forward logs to an external sink
const unsubscribe = log.addTransport((entry) => {
  // send entry to remote log aggregator
});

log.info('Server listening on port 3000');
log.warn('Cache miss ratio elevated');

// Export history as json, ndjson, csv, text, or markdown
const jsonExport = log.exportLogs('json');
const csvExport = log.exportLogs('csv');
const mdReport = log.exportLogs('markdown');

unsubscribe();
```

### 4. Interactive Terminal UI (Tables, Spinners, Progress Bars, Boxes)

```javascript
import { flash } from 'flash-console';

flash.banner('Flash Console', 'Developer Toolkit v2.0.0');

flash.table(
  [
    { service: 'API Gateway', status: 'Healthy', latency: '14ms' },
    { service: 'Auth Service', status: 'Healthy', latency: '9ms' },
    { service: 'Billing DB', status: 'Degraded', latency: '240ms' },
  ],
  { borderStyle: 'unicode' }
);

const spinner = flash.createSpinner('Deploying build artifacts...').start();
setTimeout(() => {
  spinner.update('Running smoke tests...');
  setTimeout(() => spinner.succeed('Deployment complete'), 600);
}, 600);

const bar = flash.createProgressBar({ total: 100, label: 'Uploading' }).start();
bar.update(45);
bar.increment(55);
```

### 5. Debugging, Object Diffs & HTTP Tracing

```javascript
import { createFlashConsole } from 'flash-console';

const fc = createFlashConsole({ namespace: 'http' });

// Deep object inspection with circular reference protection
const state = { user: { id: 1, role: 'admin' }, token: 'secret-token' };
fc.inspect(state, { label: 'Current State' });

// Structured diff between two states
const changes = fc.diff(
  { retries: 3, timeout: 1000, debug: false },
  { retries: 5, timeout: 1000, cache: true }
);
// { added: { cache: true }, removed: { debug: false }, changed: { retries: { from: 3, to: 5 } } }

// HTTP request/response debugging (redacts authorization & cookie headers)
fc.debugger.logRequest({
  method: 'POST',
  url: 'https://api.example.com/v1/sessions',
  headers: { authorization: 'Bearer secret-jwt' },
});
fc.debugger.logResponse({
  method: 'POST',
  url: 'https://api.example.com/v1/sessions',
  status: 201,
  durationMs: 38.4,
});

// Memory & environment diagnostics
const before = fc.memory();
const after = fc.memory();
const delta = fc.debugger.memoryDiff(before, after);
const env = fc.envInfo();
```

### 6. Performance Monitoring & Benchmarking

```javascript
import { createFlashConsole } from 'flash-console';

const fc = createFlashConsole({ slowThresholdMs: 100 });

// Measure sync or async functions
const { result, durationMs } = fc.measure('parse-config', () => JSON.parse('{"port":3000}'));

const users = await fc.trackAsync('fetch-users', async () => {
  return [{ id: 1, name: 'Ada' }];
});

// Run statistical micro-benchmarks
const stats = await fc.benchmark('json-roundtrip', () => {
  JSON.parse(JSON.stringify({ ok: true, items: [1, 2, 3] }));
}, { iterations: 500, warmup: 20 });

console.log(fc.performance.getSummary());
```

### 7. Smart Error Handling

```javascript
import { createFlashConsole, FlashError, ERROR_CATEGORIES } from 'flash-console';

const fc = createFlashConsole({ namespace: 'orders' });

// Register category-specific handler
fc.errors.onError(ERROR_CATEGORIES.NETWORK, (err, report) => {
  fc.warn(`Retrying network failure: ${report.message}`);
});

// Register optional external error reporter (e.g., Sentry, Datadog, custom API)
fc.errors.setReporter((serializedReport) => {
  // forward serializedReport safely
});

// Capture structured errors with automatic stack visualization
try {
  throw new FlashError('Payment gateway timed out', {
    code: 'ERR_GATEWAY_TIMEOUT',
    category: ERROR_CATEGORIES.TIMEOUT,
    context: { orderId: 'ord_991', attempt: 2 },
  });
} catch (err) {
  const report = fc.captureError(err);
}

// Wrap async functions for automatic error capture
const safeHandler = fc.errors.wrap(
  async (id) => {
    if (!id) throw new RangeError('Invalid order ID');
    return { id };
  },
  { context: { module: 'order-service' }, rethrow: false }
);
```

### 8. Custom Themes

```javascript
import { registerTheme, createFlashConsole } from 'flash-console';

registerTheme('corporate', {
  levels: {
    INFO: { icon: '▶', label: 'INFO', ansi: '\x1b[34m', css: 'color: #1d4ed8; font-weight: 600;' },
    SUCCESS: { icon: '✓', label: 'DONE', ansi: '\x1b[32m', css: 'color: #15803d; font-weight: 700;' },
  },
});

const fc = createFlashConsole({ theme: 'corporate' });
fc.success('Invoice generated');
```

---

## TypeScript Support

Flash Console ships with built-in TypeScript definitions (`dist/index.d.ts`).

```typescript
import {
  createFlashConsole,
  FlashError,
  type LogEntry,
  type BenchmarkResult,
} from 'flash-console';

const fc = createFlashConsole({
  level: 'DEBUG',
  namespace: 'billing',
  filter: (entry: LogEntry) => entry.level !== 'TRACE',
});

const err = new FlashError('Validation failed', {
  code: 'ERR_VALIDATION',
  category: 'VALIDATION',
  context: { field: 'email' },
});

fc.captureError(err);

const result: BenchmarkResult = await fc.benchmark('hash', () => 42, { iterations: 100 });
```

---

## Configuration Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `level` | `'TRACE' \| 'DEBUG' \| 'INFO' \| 'SUCCESS' \| 'WARN' \| 'ERROR' \| 'SILENT'` | `'DEBUG'` | Minimum log level to output. |
| `enabled` | `boolean` | `true` | Master toggle to enable or silence all logging. |
| `namespace` | `string` | `''` | Namespace label (e.g. `api`, `api:auth`). |
| `prefix` | `string` | `''` | Custom prefix prepended before namespace. |
| `timestamps` | `boolean` | `true` | Show timestamps on formatted logs. |
| `timestampFormat` | `'iso' \| 'time' \| 'epoch' \| 'relative'` | `'time'` | Timestamp display format. |
| `showDuration` | `boolean` | `false` | Show elapsed time (`+12ms`) since previous log. |
| `colors` | `boolean \| 'auto'` | `'auto'` | Auto-detects TTY/`NO_COLOR`/`FORCE_COLOR` or browser DevTools. |
| `theme` | `string \| ThemeDefinition` | `'default'` | Built-in (`default`, `minimal`, `neon`, `ocean`, `monochrome`) or custom theme. |
| `format` | `'pretty' \| 'json' \| 'compact'` | `'pretty'` | Output style. |
| `maxHistory` | `number` | `500` | Maximum entries kept in memory (`0` disables history). |
| `maxDepth` | `number` | `4` | Maximum recursion depth for object inspection and serialization. |
| `redactKeys` | `string[]` | `['password', 'token', ...]` | Case-insensitive keys automatically masked as `[REDACTED]`. |
| `filter` | `(entry: LogEntry) => boolean \| null` | `null` | Custom predicate to include/exclude log entries. |
| `slowThresholdMs` | `number` | `200` | Threshold in ms for flagging slow timers and measured operations. |
| `writer` | `(text: string, entry?: LogEntry) => void \| null` | `null` | Custom output writer function. |

---

## Browser & Node.js Compatibility

| Feature | Node.js (>= 18) | Modern Browsers |
| --- | --- | --- |
| Logging & Themes | ANSI colors | `%c` CSS styling |
| Structured JSON & Export | Full support | Full support |
| Deep Inspect & Diff | Full support | Full support |
| Performance & Benchmarks | `performance.now()` | `performance.now()` |
| Memory Monitoring | `process.memoryUsage()` | `performance.memory` (Chromium) or `null` |
| Tables, Boxes, Badges | Unicode / ASCII | Unicode / ASCII |
| Spinners & Progress Bars | In-place TTY or line fallback | Console line output |
| `prompt` / `confirm` / `alert` | Custom handlers or safe fallback | Native browser dialogs |
| `navigatorInfo` / `windowInfo` | Returns `null` safely | Full browser info |

Zero Node.js-only built-in modules (`fs`, `os`, `readline`, etc.) are imported in the library bundle, so Vite, Webpack, Rollup, and esbuild can bundle `flash-console` for browsers with zero polyfills.

---

## Performance Considerations

- **Fast Short-Circuiting**: Disabled log levels return immediately before formatting, serializing, or inspecting arguments.
- **Bounded History**: History uses a capped buffer (`maxHistory`, default `500`). Set `maxHistory: 0` in high-throughput production services to disable in-memory retention entirely.
- **Tree-Shaking**: `"sideEffects": false` and modular ESM exports allow bundlers to drop unused utilities.

---

## Troubleshooting

- **Colors are not appearing in CI or piped output**: Flash Console respects the `NO_COLOR` standard and TTY detection. Set `FORCE_COLOR=1` or pass `{ colors: true }` to force ANSI colors.
- **`memory()` returns `null` in Safari/Firefox**: Non-Chromium browsers do not expose `performance.memory`; Flash Console safely returns `null` instead of throwing.
- **Migrating from v1.x**: All v1 named functions (`log`, `info`, `warn`, `error`, `debug`, `trace`, `assert`, `clear`, `dir`, `table`, `time`, `timeEnd`, `group`, `groupEnd`, `count`, `countReset`, `memory`, `navigatorInfo`, `windowInfo`, `typeWriter`, `prompt`, `confirm`, `alert`, `fetchData`, `exception`) remain exported. See [CHANGELOG.md](./CHANGELOG.md) for v2.0.0 details.

---

## Contributing

1. Fork the repository and create a feature branch.
2. Install dev dependencies: `npm install`
3. Run the full verification suite: `npm run check` (lint + typecheck + build + tests)
4. Open a pull request with clear descriptions and unit tests.

---

## License

MIT © [Mahmoud Mostafa](./LICENSE)
