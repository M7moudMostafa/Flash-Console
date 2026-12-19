export type LogLevel = 'TRACE' | 'DEBUG' | 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR' | 'SILENT';
export type ActiveLogLevel = Exclude<LogLevel, 'SILENT'>;
export type LogFormat = 'pretty' | 'json' | 'compact';
export type TimestampFormat = 'iso' | 'time' | 'epoch' | 'relative';
export type ExportFormat = 'json' | 'ndjson' | 'csv' | 'text' | 'markdown';
export type UIVariant = 'info' | 'success' | 'warn' | 'error' | 'debug' | 'neutral';
export type BorderStyle = 'unicode' | 'ascii';
export type ErrorCategory =
  | 'NETWORK'
  | 'VALIDATION'
  | 'AUTH'
  | 'RUNTIME'
  | 'TIMEOUT'
  | 'CONFIG'
  | 'IO'
  | 'UNKNOWN';

export interface StyleObject {
  color?: string;
  background?: string;
  backgroundColor?: string;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  fontSize?: string;
  padding?: string;
  borderRadius?: string;
  border?: string;
  fontFamily?: string;
}

export type StyleInput = string | StyleObject;

export interface LevelTheme {
  icon: string;
  label: string;
  ansi: string;
  css: string;
}

export interface ThemeDefinition {
  name?: string;
  levels?: Partial<Record<ActiveLogLevel, LevelTheme>>;
  meta?: {
    timestamp?: { ansi: string; css: string };
    namespace?: { ansi: string; css: string };
    duration?: { ansi: string; css: string };
  };
}

export interface LogEntry {
  level: ActiveLogLevel;
  message: string;
  rawMessage: unknown;
  args: unknown[];
  namespace: string | null;
  prefix: string | null;
  timestamp: string;
  durationMs: number;
  groupDepth: number;
}

export interface FlashConsoleConfig {
  level?: LogLevel;
  enabled?: boolean;
  namespace?: string;
  prefix?: string;
  timestamps?: boolean;
  timestampFormat?: TimestampFormat;
  showDuration?: boolean;
  colors?: boolean | 'auto';
  theme?: string | ThemeDefinition;
  format?: LogFormat;
  maxHistory?: number;
  maxDepth?: number;
  redactKeys?: string[];
  filter?: ((entry: LogEntry) => boolean) | null;
  slowThresholdMs?: number;
  console?: Pick<Console, 'log' | 'info' | 'warn' | 'error' | 'debug'> | null;
  writer?: ((text: string, entry?: LogEntry) => void) | null;
  enabledLevels?: ActiveLogLevel[];
  disabledLevels?: ActiveLogLevel[];
}

export interface FlashConsoleOptions extends FlashConsoleConfig {
  errorReporter?: ((report: SerializedError, error: Error) => void) | null;
  hideInternalFrames?: boolean;
  promptHandler?: (message: string, defaultValue?: string) => string | null;
  confirmHandler?: (message: string) => boolean;
  alertHandler?: (message: string) => void;
}

export interface ResolvedConfig extends Required<Omit<FlashConsoleConfig, 'enabledLevels' | 'disabledLevels'>> {
  enabledLevels: ActiveLogLevel[];
  disabledLevels: ActiveLogLevel[];
}

export interface HistoryFilter {
  level?: ActiveLogLevel;
  namespace?: string;
  search?: string;
}

export interface InspectOptions {
  maxDepth?: number;
  colors?: boolean;
  indent?: number;
  redactKeys?: string[];
  sortKeys?: boolean;
  label?: string;
  log?: boolean;
}

export interface TableOptions {
  columns?: string[] | null;
  borderStyle?: BorderStyle;
  maxCellWidth?: number;
  colors?: boolean;
  print?: boolean;
  align?: 'left' | 'right' | 'center';
}

export interface BoxOptions {
  title?: string;
  padding?: number;
  borderStyle?: BorderStyle;
  colors?: boolean;
  print?: boolean;
}

export interface DividerOptions {
  width?: number;
  char?: string;
  colors?: boolean;
  print?: boolean;
}

export interface SpinnerOptions {
  frames?: string[];
  interval?: number;
  colors?: boolean;
  stream?: { write: (chunk: string) => unknown; isTTY?: boolean } | null;
  interactive?: boolean;
}

export interface Spinner {
  readonly isSpinning: boolean;
  readonly text: string;
  start(text?: string): Spinner;
  update(text: string): Spinner;
  succeed(text?: string): Spinner;
  fail(text?: string): Spinner;
  warn(text?: string): Spinner;
  info(text?: string): Spinner;
  stop(): Spinner;
}

export interface ProgressBarOptions {
  total?: number;
  width?: number;
  label?: string;
  completeChar?: string;
  incompleteChar?: string;
  showPercent?: boolean;
  showEta?: boolean;
  colors?: boolean;
  stream?: { write: (chunk: string) => unknown; isTTY?: boolean } | null;
  interactive?: boolean;
}

export interface ProgressBar {
  readonly current: number;
  readonly total: number;
  render(): string;
  start(initial?: number): ProgressBar;
  update(value: number, label?: string): ProgressBar;
  increment(step?: number, label?: string): ProgressBar;
  complete(label?: string): ProgressBar;
  stop(): ProgressBar;
}

export interface TypeWriterOptions {
  delay?: number;
  style?: StyleInput | null;
  colors?: boolean;
  stream?: { write: (chunk: string) => unknown } | null;
}

export interface TypeWriterHandle {
  stop(): void;
  promise: Promise<string>;
}

export interface MeasureOptions {
  silent?: boolean;
}

export interface MeasureResult<T = unknown> {
  label: string;
  durationMs: number;
  slow: boolean;
  failed: boolean;
  timestamp: string;
  result: T;
}

export interface BenchmarkOptions {
  iterations?: number;
  warmup?: number;
  silent?: boolean;
}

export interface BenchmarkResult {
  name: string;
  iterations: number;
  warmup: number;
  totalMs: number;
  meanMs: number;
  medianMs: number;
  minMs: number;
  maxMs: number;
  p95Ms: number;
  p99Ms: number;
  opsPerSec: number;
}

export interface PerformanceSummaryMetric {
  count: number;
  totalMs: number;
  avgMs: number;
  minMs: number;
  maxMs: number;
  slowCount: number;
}

export interface PerformanceSummary {
  totalOperations: number;
  slowThresholdMs: number;
  slowOperations: number;
  metrics: Record<string, PerformanceSummaryMetric>;
}

export interface StackFrame {
  raw: string;
  fn: string;
  file: string;
  line: number | null;
  column: number | null;
  isInternal: boolean;
}

export interface SerializedError {
  name: string;
  message: string;
  category: ErrorCategory;
  code?: string | null;
  recoverable?: boolean;
  timestamp: string;
  context?: Record<string, unknown>;
  stack?: string;
  frames?: StackFrame[];
  cause?: unknown;
}

export interface FlashErrorOptions {
  name?: string;
  code?: string;
  category?: ErrorCategory;
  context?: Record<string, unknown>;
  recoverable?: boolean;
  cause?: unknown;
}

export interface MemorySnapshot {
  source: 'node' | 'browser';
  heapUsed: number;
  heapTotal: number;
  rss?: number;
  external?: number;
  arrayBuffers?: number;
  heapLimit?: number;
  formatted: {
    heapUsed: string;
    heapTotal: string;
    rss?: string;
    external?: string;
    heapLimit?: string;
  };
}

export interface EnvironmentInfo {
  runtime: string;
  isNode: boolean;
  isBrowser: boolean;
  isTTY: boolean;
  supportsColor: boolean;
  timestamp: string;
  timezone: string;
  nodeVersion?: string;
  platform?: string;
  arch?: string;
  pid?: number;
  userAgent?: string;
  url?: string;
}

export declare const LOG_LEVELS: Readonly<Record<LogLevel, number>>;
export declare const LEVEL_NAMES: readonly ActiveLogLevel[];
export declare const DEFAULT_CONFIG: Readonly<FlashConsoleConfig>;
export declare const ANSI: Readonly<Record<string, string>>;
export declare const BUILTIN_THEMES: Readonly<Record<string, Required<ThemeDefinition>>>;
export declare const ERROR_CATEGORIES: Readonly<Record<ErrorCategory, ErrorCategory>>;

export declare function normalizeLevel(level: string): LogLevel;
export declare function registerTheme(name: string, themeDefinition: ThemeDefinition): Required<ThemeDefinition>;
export declare function getTheme(theme?: string | ThemeDefinition): Required<ThemeDefinition>;
export declare function listThemes(): string[];
export declare function styleToCss(style?: StyleInput): string;
export declare function styleToAnsi(style?: StyleInput): string;

export declare function isNode(): boolean;
export declare function isBrowser(): boolean;
export declare function isWebWorker(): boolean;
export declare function isTTY(): boolean;
export declare function supportsColor(): boolean;
export declare function getRuntimeName(): string;
export declare function getEnvironmentInfo(): EnvironmentInfo;
export declare function getMemoryUsage(): Omit<MemorySnapshot, 'formatted'> | null;
export declare function getNavigatorInfo(): Record<string, unknown> | null;
export declare function getWindowInfo(): Record<string, unknown> | null;
export declare function now(): number;

export declare function stripAnsi(str: string): string;
export declare function colorize(text: string, ansiCode: string, enabled?: boolean): string;
export declare function formatDuration(ms: number): string;
export declare function formatBytes(bytes: number): string;
export declare function formatTimestamp(date?: Date | number | string, format?: TimestampFormat, startTime?: number): string;
export declare function safeSerialize(value: unknown, options?: { maxDepth?: number; redactKeys?: string[]; redactValue?: string }): unknown;
export declare function inspectObject(value: unknown, options?: InspectOptions): string;
export declare function formatJsonEntry(entry: Record<string, unknown>, options?: { maxDepth?: number; redactKeys?: string[] }): string;

export declare class ConfigManager {
  constructor(initialConfig?: FlashConsoleConfig);
  get(): ResolvedConfig;
  update(partial?: FlashConsoleConfig): ResolvedConfig;
  setLevel(level: LogLevel): LogLevel;
  enableLevel(level: ActiveLogLevel): void;
  disableLevel(level: ActiveLogLevel): void;
  isLevelEnabled(level: ActiveLogLevel): boolean;
  useColors(): boolean;
  getConsole(): Console;
  clone(overrides?: FlashConsoleConfig): ConfigManager;
}

export declare class FlashLogger {
  config: ConfigManager;
  constructor(options?: FlashConsoleConfig | ConfigManager);
  configure(options: FlashConsoleConfig): ResolvedConfig;
  getConfig(): ResolvedConfig;
  setLevel(level: LogLevel): LogLevel;
  enableLevel(level: ActiveLogLevel): this;
  disableLevel(level: ActiveLogLevel): this;
  setTheme(theme: string | ThemeDefinition): this;
  setFormat(format: LogFormat): this;
  setFilter(filterFn: ((entry: LogEntry) => boolean) | null): this;
  child(namespace: string, overrides?: FlashConsoleConfig): FlashLogger;
  scope(namespace: string, overrides?: FlashConsoleConfig): FlashLogger;
  addTransport(fn: (entry: LogEntry) => void): () => boolean;
  removeTransport(fn: (entry: LogEntry) => void): boolean;
  trace(message: unknown, ...args: unknown[]): LogEntry | null;
  debug(message: unknown, ...args: unknown[]): LogEntry | null;
  info(message: unknown, ...args: unknown[]): LogEntry | null;
  success(message: unknown, ...args: unknown[]): LogEntry | null;
  warn(message: unknown, ...args: unknown[]): LogEntry | null;
  error(message: unknown, ...args: unknown[]): LogEntry | null;
  log(message: unknown, styleOrData?: StyleInput | unknown, ...rest: unknown[]): LogEntry | null;
  styled(message: unknown, style: StyleInput, level?: ActiveLogLevel, ...args: unknown[]): LogEntry | null;
  logIf(condition: unknown, level: ActiveLogLevel | Lowercase<ActiveLogLevel>, message: unknown, ...args: unknown[]): LogEntry | null;
  assert(condition: unknown, message?: string, ...args: unknown[]): boolean;
  once(key: string, level?: ActiveLogLevel | Lowercase<ActiveLogLevel>, message?: unknown, ...args: unknown[]): LogEntry | null;
  group(label?: string): this;
  groupCollapsed(label?: string): this;
  groupEnd(): this;
  count(label?: string): number;
  countReset(label?: string): number;
  time(label?: string): this;
  timeEnd(label?: string): number | null;
  clear(): this;
  dir(object: unknown, options?: InspectOptions): string;
  getHistory(filter?: HistoryFilter | ((entry: LogEntry) => boolean) | null): LogEntry[];
  clearHistory(): this;
  exportLogs(format?: ExportFormat): string;

  // Attached on default FlashConsole logger instance
  table?: (data: unknown[] | Record<string, unknown>, options?: TableOptions) => string;
  badge?: (label: string, value?: string, variant?: UIVariant, options?: { colors?: boolean; print?: boolean }) => string;
  status?: (variant: UIVariant, message: string, options?: { colors?: boolean; print?: boolean }) => string;
  box?: (content: string, options?: BoxOptions) => string;
  banner?: (title: string, subtitle?: string, options?: BoxOptions) => string;
  divider?: (label?: string, options?: DividerOptions) => string;
  spinner?: (text?: string, options?: SpinnerOptions) => Spinner;
  progress?: (options?: ProgressBarOptions) => ProgressBar;
  inspect?: (value: unknown, options?: InspectOptions) => string;
  measure?: <T>(label: string, fn: () => T, options?: MeasureOptions) => T extends Promise<infer U> ? Promise<MeasureResult<U>> : MeasureResult<T>;
  benchmark?: (name: string, fn: () => unknown, options?: BenchmarkOptions) => Promise<BenchmarkResult>;
  captureError?: (err: unknown, context?: Record<string, unknown>) => SerializedError;
}

export declare class FlashDebugger {
  constructor(logger?: FlashLogger | null);
  inspect(value: unknown, options?: InspectOptions): string;
  prettyJson(input: unknown, indent?: number): string;
  diff(before: Record<string, unknown>, after: Record<string, unknown>): {
    added: Record<string, unknown>;
    removed: Record<string, unknown>;
    changed: Record<string, { from: unknown; to: unknown }>;
  };
  withContext(context: Record<string, unknown>): {
    debug(msg: unknown, extra?: Record<string, unknown>): LogEntry | null | undefined;
    info(msg: unknown, extra?: Record<string, unknown>): LogEntry | null | undefined;
    warn(msg: unknown, extra?: Record<string, unknown>): LogEntry | null | undefined;
    error(msg: unknown, extra?: Record<string, unknown>): LogEntry | null | undefined;
    success(msg: unknown, extra?: Record<string, unknown>): LogEntry | null | undefined;
  };
  logRequest(req: { method?: string; url: string; headers?: Record<string, unknown>; body?: unknown }): unknown;
  logResponse(res: { method?: string; url?: string; status: number; durationMs?: number; headers?: Record<string, unknown>; body?: unknown }): unknown;
  traceFetch(url: string | URL, options?: RequestInit): Promise<Response>;
  memory(): MemorySnapshot | null;
  memoryDiff(before: MemorySnapshot | null, after: MemorySnapshot | null): {
    heapUsedDelta: number;
    heapTotalDelta: number;
    formatted: { heapUsedDelta: string; heapTotalDelta: string };
  } | null;
  envInfo(): EnvironmentInfo;
  navigatorInfo(): Record<string, unknown> | null;
  windowInfo(): Record<string, unknown> | null;
}

export declare class PerformanceMonitor {
  constructor(logger?: FlashLogger | null, options?: { slowThresholdMs?: number; maxRecords?: number });
  setSlowThreshold(ms: number): this;
  time(label?: string): this;
  timeLog(label?: string): number | null;
  timeEnd(label?: string): number | null;
  measure<T>(label: string, fn: () => Promise<T>, options?: MeasureOptions): Promise<MeasureResult<T>>;
  measure<T>(label: string, fn: () => T, options?: MeasureOptions): MeasureResult<T>;
  trackAsync<T>(label: string, promiseOrFn: Promise<T> | (() => Promise<T>), options?: MeasureOptions): Promise<T>;
  benchmark(name: string, fn: () => unknown, options?: BenchmarkOptions): Promise<BenchmarkResult>;
  getSummary(): PerformanceSummary;
  getSlowOperations(thresholdMs?: number): Array<{ label: string; durationMs: number; slow: boolean; timestamp: string }>;
  getRecords(): Array<{ label: string; durationMs: number; slow: boolean; timestamp: string }>;
  reset(): this;
}

export declare class FlashError extends Error {
  code: string;
  category: ErrorCategory;
  context: Record<string, unknown>;
  recoverable: boolean;
  timestamp: string;
  constructor(message: string, options?: FlashErrorOptions);
  toJSON(): SerializedError;
}

export declare function categorizeError(err: unknown): ErrorCategory;
export declare function parseStack(stackOrError: string | Error): StackFrame[];
export declare function formatStack(err: unknown, options?: { colors?: boolean; hideInternal?: boolean; maxFrames?: number }): string;
export declare function serializeError(err: unknown, options?: { includeStack?: boolean; redactKeys?: string[] }): SerializedError;

export declare class ErrorHandler {
  constructor(logger?: FlashLogger | null, options?: { reporter?: ((report: SerializedError, error: Error) => void) | null; hideInternalFrames?: boolean });
  setReporter(reporterFn: ((report: SerializedError, error: Error) => void) | null): this;
  onError(handler: (error: Error, report: SerializedError) => void): () => boolean;
  onError(category: ErrorCategory, handler: (error: Error, report: SerializedError) => void): () => boolean;
  capture(err: unknown, context?: Record<string, unknown>): SerializedError;
  wrap<T extends (...args: unknown[]) => unknown>(fn: T, options?: { context?: Record<string, unknown>; rethrow?: boolean }): T;
}

export declare class TerminalUI {
  constructor(logger?: FlashLogger | null, options?: {
    promptHandler?: (message: string, defaultValue?: string) => string | null;
    confirmHandler?: (message: string) => boolean;
    alertHandler?: (message: string) => void;
  });
  table(data: unknown[] | Record<string, unknown>, options?: TableOptions): string;
  badge(label: string, value?: string, variant?: UIVariant, options?: { colors?: boolean; print?: boolean }): string;
  status(variant: UIVariant, message: string, options?: { colors?: boolean; print?: boolean }): string;
  box(content: string, options?: BoxOptions): string;
  banner(title: string, subtitle?: string, options?: BoxOptions): string;
  divider(label?: string, options?: DividerOptions): string;
  createSpinner(initialText?: string, options?: SpinnerOptions): Spinner;
  createProgressBar(options?: ProgressBarOptions): ProgressBar;
  typeWriter(message: string, delayOrOptions?: number | TypeWriterOptions, legacyStyle?: StyleInput): TypeWriterHandle;
  prompt(message: string, defaultValue?: string): string | null;
  confirm(message: string): boolean;
  alert(message: string): void;
}

export declare class FlashConsole {
  config: ConfigManager;
  logger: FlashLogger;
  debugger: FlashDebugger;
  performance: PerformanceMonitor;
  errors: ErrorHandler;
  ui: TerminalUI;
  constructor(options?: FlashConsoleOptions);
  configure(options: FlashConsoleConfig): ResolvedConfig;
  getConfig(): ResolvedConfig;
  trace(message: unknown, ...args: unknown[]): LogEntry | null;
  debug(message: unknown, ...args: unknown[]): LogEntry | null;
  info(message: unknown, ...args: unknown[]): LogEntry | null;
  success(message: unknown, ...args: unknown[]): LogEntry | null;
  warn(message: unknown, ...args: unknown[]): LogEntry | null;
  error(message: unknown, ...args: unknown[]): LogEntry | null;
  log(message: unknown, ...args: unknown[]): LogEntry | null;
  styled(message: unknown, style: StyleInput, level?: ActiveLogLevel, ...args: unknown[]): LogEntry | null;
  logIf(condition: unknown, level: ActiveLogLevel | Lowercase<ActiveLogLevel>, message: unknown, ...args: unknown[]): LogEntry | null;
  assert(condition: unknown, message?: string, ...args: unknown[]): boolean;
  once(key: string, level?: ActiveLogLevel | Lowercase<ActiveLogLevel>, message?: unknown, ...args: unknown[]): LogEntry | null;
  group(label?: string): FlashLogger;
  groupCollapsed(label?: string): FlashLogger;
  groupEnd(): FlashLogger;
  count(label?: string): number;
  countReset(label?: string): number;
  clear(): FlashLogger;
  dir(object: unknown, options?: InspectOptions): string;
  child(namespace: string, overrides?: FlashConsoleConfig): FlashLogger;
  scope(namespace: string, overrides?: FlashConsoleConfig): FlashLogger;
  time(label?: string): PerformanceMonitor;
  timeLog(label?: string): number | null;
  timeEnd(label?: string): number | null;
  measure<T>(label: string, fn: () => Promise<T>, options?: MeasureOptions): Promise<MeasureResult<T>>;
  measure<T>(label: string, fn: () => T, options?: MeasureOptions): MeasureResult<T>;
  trackAsync<T>(label: string, promiseOrFn: Promise<T> | (() => Promise<T>), options?: MeasureOptions): Promise<T>;
  benchmark(name: string, fn: () => unknown, options?: BenchmarkOptions): Promise<BenchmarkResult>;
  table(data: unknown[] | Record<string, unknown>, options?: TableOptions): string;
  badge(label: string, value?: string, variant?: UIVariant, options?: { colors?: boolean; print?: boolean }): string;
  status(variant: UIVariant, message: string, options?: { colors?: boolean; print?: boolean }): string;
  box(content: string, options?: BoxOptions): string;
  banner(title: string, subtitle?: string, options?: BoxOptions): string;
  divider(label?: string, options?: DividerOptions): string;
  createSpinner(text?: string, options?: SpinnerOptions): Spinner;
  createProgressBar(options?: ProgressBarOptions): ProgressBar;
  typeWriter(message: string, delayOrOptions?: number | TypeWriterOptions, legacyStyle?: StyleInput): TypeWriterHandle;
  inspect(value: unknown, options?: InspectOptions): string;
  diff(before: Record<string, unknown>, after: Record<string, unknown>): {
    added: Record<string, unknown>;
    removed: Record<string, unknown>;
    changed: Record<string, { from: unknown; to: unknown }>;
  };
  memory(): MemorySnapshot | null;
  envInfo(): EnvironmentInfo;
  captureError(err: unknown, context?: Record<string, unknown>): SerializedError;
}

export declare function createLogger(options?: FlashConsoleConfig): FlashLogger;
export declare function createFlashConsole(options?: FlashConsoleOptions): FlashConsole;

// Utilities
export declare function isValidJson(input: unknown): boolean;
export declare function safeJsonParse<T = unknown>(input: unknown, fallback?: T): T;
export declare function safeStringify(value: unknown, indent?: number, options?: { maxDepth?: number; redactKeys?: string[] }): string;
export declare function prettyJson(value: unknown, indent?: number): string;
export declare function deepClone<T>(value: T): T;
export declare function deepEqual(a: unknown, b: unknown): boolean;
export declare function redactSensitive<T = unknown>(value: T, keys?: string[], replacement?: string): unknown;
export declare function exception(message: string): never;
export declare function fetchData<T = unknown>(url: string | URL, options?: RequestInit): Promise<T>;
export declare function setTimeoutFunc(callback: (...args: unknown[]) => void, delay?: number): ReturnType<typeof setTimeout>;
export declare function setIntervalFunc(callback: (...args: unknown[]) => void, delay?: number): ReturnType<typeof setInterval>;
export declare function clearTimeoutFunc(id: ReturnType<typeof setTimeout>): void;
export declare function clearIntervalFunc(id: ReturnType<typeof setInterval>): void;
export declare function profile(label?: string): void;
export declare function profileEnd(label?: string): void;

// Default singleton instances
export declare const flash: FlashConsole;
export declare const logger: FlashLogger;
export declare const debuggerTools: FlashDebugger;
export declare const performanceMonitor: PerformanceMonitor;
export declare const errorHandler: ErrorHandler;
export declare const ui: TerminalUI;

// Top-level convenience & v1 backward-compatible exports
export declare const trace: FlashConsole['trace'];
export declare const debug: FlashConsole['debug'];
export declare const info: FlashConsole['info'];
export declare const success: FlashConsole['success'];
export declare const warn: FlashConsole['warn'];
export declare const error: FlashConsole['error'];
export declare const log: FlashConsole['log'];
export declare const assert: FlashConsole['assert'];
export declare const clear: FlashConsole['clear'];
export declare const dir: FlashConsole['dir'];
export declare const table: FlashConsole['table'];
export declare const time: FlashConsole['time'];
export declare const timeLog: FlashConsole['timeLog'];
export declare const timeEnd: FlashConsole['timeEnd'];
export declare const group: FlashConsole['group'];
export declare const groupCollapsed: FlashConsole['groupCollapsed'];
export declare const groupEnd: FlashConsole['groupEnd'];
export declare const count: FlashConsole['count'];
export declare const countReset: FlashConsole['countReset'];
export declare const memory: FlashConsole['memory'];
export declare const navigatorInfo: FlashDebugger['navigatorInfo'];
export declare const windowInfo: FlashDebugger['windowInfo'];
export declare const envInfo: FlashConsole['envInfo'];
export declare const inspect: FlashConsole['inspect'];
export declare const measure: FlashConsole['measure'];
export declare const benchmark: FlashConsole['benchmark'];
export declare const createSpinner: FlashConsole['createSpinner'];
export declare const createProgressBar: FlashConsole['createProgressBar'];
export declare const typeWriter: FlashConsole['typeWriter'];
export declare const prompt: TerminalUI['prompt'];
export declare const confirm: TerminalUI['confirm'];
export declare const alert: TerminalUI['alert'];

export default flash;
