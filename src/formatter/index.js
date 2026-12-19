import { ANSI } from '../core/themes.js';

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

/**
 * Strips all ANSI escape sequences from a string.
 * @param {string} str
 * @returns {string}
 */
export function stripAnsi(str) {
  if (typeof str !== 'string') return String(str ?? '');
  return str.replace(ANSI_REGEX, '');
}

/**
 * Wraps text with an ANSI prefix and reset sequence when colors are enabled.
 * @param {string} text
 * @param {string} ansiCode
 * @param {boolean} enabled
 * @returns {string}
 */
export function colorize(text, ansiCode, enabled = true) {
  const value = String(text);
  if (!enabled || !ansiCode) return value;
  return `${ansiCode}${value}${ANSI.reset}`;
}

/**
 * Formats a duration in milliseconds into a human-readable string.
 * @param {number} ms
 * @returns {string}
 */
export function formatDuration(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '0ms';
  if (ms < 0) return '0ms';
  if (ms < 1) return `${(ms * 1000).toFixed(0)}µs`;
  if (ms < 1000) return `${ms < 10 ? ms.toFixed(2) : ms.toFixed(1)}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(2)}s`;
  const minutes = Math.floor(ms / 60_000);
  const seconds = ((ms % 60_000) / 1000).toFixed(1);
  return `${minutes}m ${seconds}s`;
}

/**
 * Formats a byte count into a human-readable string.
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return '0 B';
  const sign = bytes < 0 ? '-' : '';
  const abs = Math.abs(bytes);
  if (abs < 1024) return `${sign}${abs} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = abs;
  let idx = -1;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx++;
  }
  return `${sign}${value.toFixed(2)} ${units[idx]}`;
}

/**
 * Formats a Date into the requested timestamp representation.
 * @param {Date} date
 * @param {'iso' | 'time' | 'epoch' | 'relative'} format
 * @param {number} [startTime]
 * @returns {string}
 */
export function formatTimestamp(date = new Date(), format = 'time', startTime = Date.now()) {
  const d = date instanceof Date ? date : new Date(date);
  if (format === 'iso') return d.toISOString();
  if (format === 'epoch') return String(d.getTime());
  if (format === 'relative') return `+${formatDuration(Math.max(0, d.getTime() - startTime))}`;

  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

/**
 * Safely converts any JS value into a JSON-serializable structure with
 * circular reference protection, depth limits, and optional sensitive key redaction.
 * @param {any} value
 * @param {object} [options]
 * @returns {any}
 */
export function safeSerialize(value, options = {}) {
  const {
    maxDepth = 6,
    redactKeys = [],
    redactValue = '[REDACTED]',
  } = options;

  const redactSet = new Set(redactKeys.map((k) => String(k).toLowerCase()));
  const seen = new WeakSet();

  function walk(val, depth) {
    if (val === null || val === undefined) return val;

    const type = typeof val;
    if (type === 'string' || type === 'boolean') return val;
    if (type === 'number') return Number.isFinite(val) ? val : String(val);
    if (type === 'bigint') return `${val.toString()}n`;
    if (type === 'symbol') return val.toString();
    if (type === 'function') return `[Function: ${val.name || 'anonymous'}]`;

    if (val instanceof Date) {
      return Number.isNaN(val.getTime()) ? 'Invalid Date' : val.toISOString();
    }
    if (val instanceof RegExp) {
      return val.toString();
    }
    if (val instanceof Error) {
      const errObj = {
        name: val.name,
        message: val.message,
      };
      if (val.code !== undefined) errObj.code = val.code;
      if (val.category !== undefined) errObj.category = val.category;
      if (val.stack) errObj.stack = val.stack;
      if (val.cause !== undefined && depth < maxDepth) {
        errObj.cause = walk(val.cause, depth + 1);
      }
      return errObj;
    }

    if (seen.has(val)) return '[Circular]';
    if (depth >= maxDepth) {
      if (Array.isArray(val)) return `[Array(${val.length})]`;
      if (val instanceof Map) return `[Map(${val.size})]`;
      if (val instanceof Set) return `[Set(${val.size})]`;
      return '[Object]';
    }

    seen.add(val);

    if (Array.isArray(val)) {
      return val.map((item) => walk(item, depth + 1));
    }

    if (val instanceof Map) {
      const obj = {};
      for (const [k, v] of val.entries()) {
        const keyStr = String(k);
        obj[keyStr] = redactSet.has(keyStr.toLowerCase()) ? redactValue : walk(v, depth + 1);
      }
      return obj;
    }

    if (val instanceof Set) {
      return [...val.values()].map((item) => walk(item, depth + 1));
    }

    const result = {};
    for (const key of Object.keys(val)) {
      if (redactSet.has(key.toLowerCase())) {
        result[key] = redactValue;
      } else {
        try {
          result[key] = walk(val[key], depth + 1);
        } catch (err) {
          result[key] = `[Unreadable: ${err?.message || 'error'}]`;
        }
      }
    }
    return result;
  }

  return walk(value, 0);
}

/**
 * Pretty-prints any JavaScript value (objects, arrays, Maps, Sets, Errors, primitives)
 * with optional ANSI syntax highlighting and circular reference handling.
 * @param {any} value
 * @param {object} [options]
 * @returns {string}
 */
export function inspectObject(value, options = {}) {
  const {
    maxDepth = 4,
    colors = false,
    indent = 2,
    redactKeys = [],
    sortKeys = false,
  } = options;

  const redactSet = new Set(redactKeys.map((k) => String(k).toLowerCase()));
  const seen = new WeakSet();
  const c = (text, code) => colorize(text, code, colors);

  function format(val, depth) {
    if (val === null) return c('null', ANSI.bold + ANSI.gray);
    if (val === undefined) return c('undefined', ANSI.gray);

    const type = typeof val;
    if (type === 'string') return c(JSON.stringify(val), ANSI.green);
    if (type === 'number') return c(String(val), ANSI.yellow);
    if (type === 'boolean') return c(String(val), ANSI.cyan);
    if (type === 'bigint') return c(`${val.toString()}n`, ANSI.yellow);
    if (type === 'symbol') return c(val.toString(), ANSI.magenta);
    if (type === 'function') return c(`[Function: ${val.name || 'anonymous'}]`, ANSI.cyan);

    if (val instanceof Date) {
      return c(Number.isNaN(val.getTime()) ? 'Invalid Date' : val.toISOString(), ANSI.magenta);
    }
    if (val instanceof RegExp) {
      return c(val.toString(), ANSI.red);
    }
    if (val instanceof Error) {
      return c(`${val.name}: ${val.message}`, ANSI.red);
    }

    if (seen.has(val)) return c('[Circular]', ANSI.cyan);

    const pad = ' '.repeat(depth * indent);
    const childPad = ' '.repeat((depth + 1) * indent);

    if (Array.isArray(val)) {
      if (val.length === 0) return '[]';
      if (depth >= maxDepth) return c(`[Array(${val.length})]`, ANSI.cyan);
      seen.add(val);
      const items = val.map((item) => `${childPad}${format(item, depth + 1)}`);
      seen.delete(val);
      return `[\n${items.join(',\n')}\n${pad}]`;
    }

    if (val instanceof Set) {
      if (val.size === 0) return 'Set(0) {}';
      if (depth >= maxDepth) return c(`Set(${val.size})`, ANSI.cyan);
      seen.add(val);
      const items = [...val].map((item) => `${childPad}${format(item, depth + 1)}`);
      seen.delete(val);
      return `Set(${val.size}) {\n${items.join(',\n')}\n${pad}}`;
    }

    if (val instanceof Map) {
      if (val.size === 0) return 'Map(0) {}';
      if (depth >= maxDepth) return c(`Map(${val.size})`, ANSI.cyan);
      seen.add(val);
      const entries = [...val.entries()].map(([k, v]) => {
        const keyStr = String(k);
        const valStr = redactSet.has(keyStr.toLowerCase())
          ? c('"[REDACTED]"', ANSI.red)
          : format(v, depth + 1);
        return `${childPad}${c(keyStr, ANSI.blue)} => ${valStr}`;
      });
      seen.delete(val);
      return `Map(${val.size}) {\n${entries.join(',\n')}\n${pad}}`;
    }

    let keys = Object.keys(val);
    if (sortKeys) keys = keys.sort();
    if (keys.length === 0) return '{}';
    if (depth >= maxDepth) return c(`[Object (${keys.length} keys)]`, ANSI.cyan);

    seen.add(val);
    const props = keys.map((key) => {
      const formattedKey = c(key, ANSI.blue);
      if (redactSet.has(key.toLowerCase())) {
        return `${childPad}${formattedKey}: ${c('"[REDACTED]"', ANSI.red)}`;
      }
      let formattedVal;
      try {
        formattedVal = format(val[key], depth + 1);
      } catch (err) {
        formattedVal = c(`[Unreadable: ${err?.message || 'error'}]`, ANSI.red);
      }
      return `${childPad}${formattedKey}: ${formattedVal}`;
    });
    seen.delete(val);
    return `{\n${props.join(',\n')}\n${pad}}`;
  }

  return format(value, 0);
}

/**
 * Formats a structured log entry as a single-line JSON string.
 * @param {object} entry
 * @param {object} [options]
 * @returns {string}
 */
export function formatJsonEntry(entry, options = {}) {
  return JSON.stringify(safeSerialize(entry, options));
}
