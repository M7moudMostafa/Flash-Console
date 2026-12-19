/**
 * Flash Console v2.0.0
 * A modern, zero-dependency developer console, logger, debugger,
 * performance monitor, error handler, and terminal UI toolkit.
 */

// Core Engine & Instances
export { FlashConsole, createFlashConsole } from './core/engine.js';
export { ConfigManager, LOG_LEVELS, LEVEL_NAMES, DEFAULT_CONFIG, normalizeLevel } from './core/config.js';
export {
  ANSI,
  BUILTIN_THEMES,
  registerTheme,
  getTheme,
  listThemes,
  styleToCss,
  styleToAnsi,
} from './core/themes.js';
export {
  isNode,
  isBrowser,
  isWebWorker,
  isTTY,
  supportsColor,
  getRuntimeName,
  getEnvironmentInfo,
  getMemoryUsage,
  getNavigatorInfo,
  getWindowInfo,
  now,
} from './core/environment.js';

// Independent Modules
export { FlashLogger, createLogger } from './logger/index.js';
export { FlashDebugger } from './debugger/index.js';
export { PerformanceMonitor } from './performance/index.js';
export {
  ErrorHandler,
  FlashError,
  ERROR_CATEGORIES,
  categorizeError,
  parseStack,
  formatStack,
  serializeError,
} from './errors/index.js';
export { TerminalUI } from './ui/index.js';
export {
  stripAnsi,
  colorize,
  formatDuration,
  formatBytes,
  formatTimestamp,
  safeSerialize,
  inspectObject,
  formatJsonEntry,
} from './formatter/index.js';
export {
  isValidJson,
  safeJsonParse,
  safeStringify,
  prettyJson,
  deepClone,
  deepEqual,
  redactSensitive,
  exception,
  fetchData,
  setTimeoutFunc,
  setIntervalFunc,
  clearTimeoutFunc,
  clearIntervalFunc,
  profile,
  profileEnd,
} from './utils/index.js';

import { FlashConsole } from './core/engine.js';

// Default singleton toolkit instance
export const flash = new FlashConsole();
export const logger = flash.logger;
export const debuggerTools = flash.debugger;
export const performanceMonitor = flash.performance;
export const errorHandler = flash.errors;
export const ui = flash.ui;

// Top-level convenience & v1 backward-compatible functional exports
export const trace = (...args) => flash.trace(...args);
export const debug = (...args) => flash.debug(...args);
export const info = (...args) => flash.info(...args);
export const success = (...args) => flash.success(...args);
export const warn = (...args) => flash.warn(...args);
export const error = (...args) => flash.error(...args);
export const log = (...args) => flash.log(...args);
export const assert = (...args) => flash.assert(...args);
export const clear = () => flash.clear();
export const dir = (...args) => flash.dir(...args);
export const table = (...args) => flash.table(...args);
export const time = (...args) => flash.time(...args);
export const timeLog = (...args) => flash.timeLog(...args);
export const timeEnd = (...args) => flash.timeEnd(...args);
export const group = (...args) => flash.group(...args);
export const groupCollapsed = (...args) => flash.groupCollapsed(...args);
export const groupEnd = () => flash.groupEnd();
export const count = (...args) => flash.count(...args);
export const countReset = (...args) => flash.countReset(...args);
export const memory = () => flash.memory();
export const navigatorInfo = () => flash.debugger.navigatorInfo();
export const windowInfo = () => flash.debugger.windowInfo();
export const envInfo = () => flash.envInfo();
export const inspect = (...args) => flash.inspect(...args);
export const measure = (...args) => flash.measure(...args);
export const benchmark = (...args) => flash.benchmark(...args);
export const createSpinner = (...args) => flash.createSpinner(...args);
export const createProgressBar = (...args) => flash.createProgressBar(...args);
export const typeWriter = (...args) => flash.typeWriter(...args);
export const prompt = (...args) => flash.ui.prompt(...args);
export const confirm = (...args) => flash.ui.confirm(...args);
export const alert = (...args) => flash.ui.alert(...args);

export default flash;
