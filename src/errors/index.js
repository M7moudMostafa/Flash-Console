import { ANSI } from '../core/themes.js';
import { colorize, safeSerialize } from '../formatter/index.js';

export const ERROR_CATEGORIES = Object.freeze({
  NETWORK: 'NETWORK',
  VALIDATION: 'VALIDATION',
  AUTH: 'AUTH',
  RUNTIME: 'RUNTIME',
  TIMEOUT: 'TIMEOUT',
  CONFIG: 'CONFIG',
  IO: 'IO',
  UNKNOWN: 'UNKNOWN',
});

/**
 * Structured, categorizable error class for Flash Console.
 */
export class FlashError extends Error {
  constructor(message, options = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = options.name || 'FlashError';
    this.code = options.code || 'ERR_FLASH';
    this.category = options.category || categorizeError(this);
    this.context = options.context && typeof options.context === 'object' ? { ...options.context } : {};
    this.recoverable = typeof options.recoverable === 'boolean' ? options.recoverable : true;
    this.timestamp = new Date().toISOString();

    if (typeof Error.captureStackTrace === 'function') {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toJSON() {
    return serializeError(this);
  }
}

/**
 * Automatically categorizes any Error instance based on its name, code, or message.
 * @param {Error | any} err
 * @returns {string}
 */
export function categorizeError(err) {
  if (!err || typeof err !== 'object') return ERROR_CATEGORIES.UNKNOWN;
  if (err.category && Object.values(ERROR_CATEGORIES).includes(err.category)) {
    return err.category;
  }

  const name = String(err.name || '').toLowerCase();
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '').toLowerCase();

  if (
    code.includes('TIMEOUT') ||
    code === 'ETIMEDOUT' ||
    name.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('timeout')
  ) {
    return ERROR_CATEGORIES.TIMEOUT;
  }

  if (
    ['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH'].includes(code) ||
    msg.includes('fetch failed') ||
    msg.includes('network') ||
    msg.includes('socket') ||
    name === 'aborterror'
  ) {
    return ERROR_CATEGORIES.NETWORK;
  }

  if (
    code.includes('AUTH') ||
    code === 'EACCES' ||
    code === 'EPERM' ||
    msg.includes('unauthorized') ||
    msg.includes('forbidden') ||
    msg.includes('permission denied') ||
    msg.includes('authentication')
  ) {
    return ERROR_CATEGORIES.AUTH;
  }

  if (
    name === 'rangeerror' ||
    name === 'syntaxerror' ||
    name.includes('validation') ||
    code.includes('INVALID') ||
    msg.includes('invalid') ||
    msg.includes('validation') ||
    msg.includes('must be')
  ) {
    return ERROR_CATEGORIES.VALIDATION;
  }

  if (code.includes('CONFIG') || msg.includes('config')) {
    return ERROR_CATEGORIES.CONFIG;
  }

  if (['ENOENT', 'EISDIR', 'ENOTDIR', 'EEXIST', 'EMFILE'].includes(code)) {
    return ERROR_CATEGORIES.IO;
  }

  if (name === 'typeerror' || name === 'referenceerror' || name === 'urierror') {
    return ERROR_CATEGORIES.RUNTIME;
  }

  return ERROR_CATEGORIES.UNKNOWN;
}

/**
 * Parses a JavaScript error stack trace into structured frames.
 * @param {string | Error} stackOrError
 * @returns {Array<{ raw: string, fn: string, file: string, line: number | null, column: number | null, isInternal: boolean }>}
 */
export function parseStack(stackOrError) {
  const stack = typeof stackOrError === 'string'
    ? stackOrError
    : stackOrError && typeof stackOrError.stack === 'string'
      ? stackOrError.stack
      : '';

  if (!stack) return [];

  const lines = stack.split('\n').slice(1);
  const frames = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // V8 / Node format: "at fnName (file:line:col)" or "at file:line:col"
    const v8Match =
      /^at\s+(?:(.+?)\s+\()?(.*?):(\d+):(\d+)\)?$/.exec(line) ||
      /^at\s+(.+?)\s+\((.+?)\)$/.exec(line);

    if (v8Match) {
      const fn = (v8Match[1] || '<anonymous>').trim();
      const file = (v8Match[2] || '').trim();
      const lineNum = v8Match[3] ? Number(v8Match[3]) : null;
      const colNum = v8Match[4] ? Number(v8Match[4]) : null;
      const isInternal =
        file.startsWith('node:') ||
        file.includes('node_modules') ||
        file.startsWith('internal/');
      frames.push({ raw: line, fn, file, line: lineNum, column: colNum, isInternal });
      continue;
    }

    // Firefox / Safari format: "fnName@file:line:col"
    const ffMatch = /^(.*?)@(.*?):(\d+):(\d+)$/.exec(line);
    if (ffMatch) {
      const fn = (ffMatch[1] || '<anonymous>').trim();
      const file = (ffMatch[2] || '').trim();
      frames.push({
        raw: line,
        fn,
        file,
        line: Number(ffMatch[3]),
        column: Number(ffMatch[4]),
        isInternal: file.includes('node_modules'),
      });
      continue;
    }

    frames.push({
      raw: line,
      fn: '<unknown>',
      file: line,
      line: null,
      column: null,
      isInternal: false,
    });
  }

  return frames;
}

/**
 * Formats an Error's stack trace into a clean, readable visual tree.
 * @param {Error} err
 * @param {object} [options]
 * @returns {string}
 */
export function formatStack(err, options = {}) {
  const { colors = false, hideInternal = false, maxFrames = 15 } = options;
  const errorObj = err instanceof Error ? err : new Error(String(err));
  const category = categorizeError(errorObj);
  const frames = parseStack(errorObj);
  const filtered = hideInternal ? frames.filter((f) => !f.isInternal) : frames;
  const shown = filtered.slice(0, maxFrames);

  const header = `${colorize(`[${category}]`, ANSI.bgRed + ANSI.white + ANSI.bold, colors)} ${colorize(
    `${errorObj.name}: ${errorObj.message}`,
    ANSI.bold + ANSI.red,
    colors
  )}`;

  const lines = [header];

  if (errorObj.code) {
    lines.push(`  ${colorize('Code:', ANSI.gray, colors)} ${colorize(String(errorObj.code), ANSI.yellow, colors)}`);
  }

  if (errorObj.context && Object.keys(errorObj.context).length > 0) {
    lines.push(
      `  ${colorize('Context:', ANSI.gray, colors)} ${JSON.stringify(safeSerialize(errorObj.context))}`
    );
  }

  for (const frame of shown) {
    const loc = frame.line !== null ? `${frame.file}:${frame.line}:${frame.column ?? 0}` : frame.file;
    const prefix = frame.isInternal ? colorize('  · ', ANSI.dim, colors) : colorize('  ▸ ', ANSI.red, colors);
    const fnStr = colorize(frame.fn, frame.isInternal ? ANSI.gray : ANSI.cyan, colors);
    const locStr = colorize(`(${loc})`, ANSI.gray, colors);
    lines.push(`${prefix}${fnStr} ${locStr}`);
  }

  if (filtered.length > shown.length) {
    lines.push(colorize(`  ... and ${filtered.length - shown.length} more frame(s)`, ANSI.dim, colors));
  }

  return lines.join('\n');
}

/**
 * Serializes any error (including cause chains and custom properties) into a plain JSON-safe object.
 * @param {Error | any} err
 * @param {object} [options]
 * @returns {object}
 */
export function serializeError(err, options = {}) {
  const { includeStack = true, redactKeys = [] } = options;

  if (!(err instanceof Error)) {
    return {
      name: 'Error',
      message: String(err),
      category: ERROR_CATEGORIES.UNKNOWN,
      timestamp: new Date().toISOString(),
    };
  }

  const serialized = {
    name: err.name || 'Error',
    message: err.message || '',
    category: categorizeError(err),
    code: err.code ?? null,
    recoverable: typeof err.recoverable === 'boolean' ? err.recoverable : true,
    timestamp: err.timestamp || new Date().toISOString(),
  };

  if (err.context && typeof err.context === 'object') {
    serialized.context = safeSerialize(err.context, { redactKeys });
  }

  if (includeStack && err.stack) {
    serialized.stack = err.stack;
    serialized.frames = parseStack(err);
  }

  if (err.cause !== undefined) {
    serialized.cause = err.cause instanceof Error
      ? serializeError(err.cause, options)
      : safeSerialize(err.cause, { redactKeys });
  }

  return serialized;
}

/**
 * Centralized Smart Error Handler with categorization, custom handlers, and optional reporting hooks.
 */
export class ErrorHandler {
  constructor(logger = null, options = {}) {
    this._logger = logger;
    this._handlers = new Map();
    this._globalHandlers = new Set();
    this._reporter = typeof options.reporter === 'function' ? options.reporter : null;
    this._hideInternalFrames = Boolean(options.hideInternalFrames);
  }

  setReporter(reporterFn) {
    if (reporterFn !== null && typeof reporterFn !== 'function') {
      throw new TypeError('Error reporter must be a function or null.');
    }
    this._reporter = reporterFn;
    return this;
  }

  /**
   * Registers a custom error handler for a specific category or '*' for all errors.
   * @param {string} category
   * @param {Function} handler
   */
  onError(category, handler) {
    if (typeof category === 'function') {
      this._globalHandlers.add(category);
      return () => this._globalHandlers.delete(category);
    }
    if (typeof handler !== 'function') {
      throw new TypeError('Error handler must be a function.');
    }
    const key = String(category).toUpperCase();
    if (!this._handlers.has(key)) {
      this._handlers.set(key, new Set());
    }
    this._handlers.get(key).add(handler);
    return () => this._handlers.get(key)?.delete(handler);
  }

  /**
   * Captures, categorizes, formats, logs, and dispatches an error to registered handlers and reporter.
   * @param {Error | any} err
   * @param {object} [context]
   * @returns {object} Serialized error report
   */
  capture(err, context = {}) {
    const errorObj = err instanceof Error ? err : new FlashError(String(err), { context });
    const category = categorizeError(errorObj);
    const report = serializeError(errorObj, {
      redactKeys: this._logger ? this._logger.getConfig().redactKeys : [],
    });

    if (context && typeof context === 'object' && Object.keys(context).length > 0) {
      report.context = { ...(report.context || {}), ...safeSerialize(context) };
    }

    if (this._logger) {
      const formatted = formatStack(errorObj, {
        colors: this._logger.config.useColors(),
        hideInternal: this._hideInternalFrames,
      });
      this._logger.error(formatted);
    }

    const categoryHandlers = this._handlers.get(category);
    if (categoryHandlers) {
      for (const fn of categoryHandlers) {
        try {
          fn(errorObj, report);
        } catch {
          // Handlers must not throw recursively
        }
      }
    }

    for (const fn of this._globalHandlers) {
      try {
        fn(errorObj, report);
      } catch {
        // Global handlers must not throw recursively
      }
    }

    if (this._reporter) {
      try {
        this._reporter(report, errorObj);
      } catch {
        // Reporter failures should never crash the caller
      }
    }

    return report;
  }

  /**
   * Wraps a sync or async function so thrown/rejected errors are automatically captured.
   * @param {Function} fn
   * @param {object} [options]
   */
  wrap(fn, options = {}) {
    if (typeof fn !== 'function') {
      throw new TypeError('wrap() requires a function.');
    }
    const { context = {}, rethrow = true } = options;
    return (...args) => {
      try {
        const result = fn(...args);
        if (result && typeof result.then === 'function') {
          return result.catch((err) => {
            this.capture(err, context);
            if (rethrow) throw err;
            return undefined;
          });
        }
        return result;
      } catch (err) {
        this.capture(err, context);
        if (rethrow) throw err;
        return undefined;
      }
    };
  }
}
