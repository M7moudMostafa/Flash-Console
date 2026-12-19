import { ConfigManager } from '../core/config.js';
import { isBrowser, now } from '../core/environment.js';
import { ANSI, getTheme, styleToAnsi, styleToCss } from '../core/themes.js';
import {
  colorize,
  formatDuration,
  formatJsonEntry,
  formatTimestamp,
  inspectObject,
  safeSerialize,
} from '../formatter/index.js';

const CONSOLE_METHOD_BY_LEVEL = {
  TRACE: 'debug',
  DEBUG: 'debug',
  INFO: 'info',
  SUCCESS: 'log',
  WARN: 'warn',
  ERROR: 'error',
};

/**
 * Core FlashLogger class powering structured, themed, multi-level logging
 * across Node.js and browser environments.
 */
export class FlashLogger {
  constructor(options = {}, sharedState = null) {
    this.config = options instanceof ConfigManager ? options : new ConfigManager(options);
    this._startTime = Date.now();
    this._lastLogAt = now();
    this._groupDepth = 0;
    this._counts = new Map();
    this._onceKeys = new Set();
    this._timers = new Map();

    // Shared state allows child/scoped loggers to share history and transports
    this._state = sharedState || {
      history: [],
      transports: new Set(),
    };
  }

  // ---------------------------------------------------------------------------
  // Configuration & Level Controls
  // ---------------------------------------------------------------------------

  configure(options) {
    return this.config.update(options);
  }

  getConfig() {
    return this.config.get();
  }

  setLevel(level) {
    return this.config.setLevel(level);
  }

  enableLevel(level) {
    this.config.enableLevel(level);
    return this;
  }

  disableLevel(level) {
    this.config.disableLevel(level);
    return this;
  }

  setTheme(theme) {
    this.config.update({ theme });
    return this;
  }

  setFormat(format) {
    this.config.update({ format });
    return this;
  }

  setFilter(filterFn) {
    this.config.update({ filter: filterFn });
    return this;
  }

  /**
   * Creates a child logger with a combined namespace while sharing history and transports.
   * @param {string} namespace
   * @param {object} [overrides]
   * @returns {FlashLogger}
   */
  child(namespace, overrides = {}) {
    if (typeof namespace !== 'string' || !namespace.trim()) {
      throw new TypeError('Child logger namespace must be a non-empty string.');
    }
    const parentNs = this.config.get().namespace;
    const combinedNs = parentNs ? `${parentNs}:${namespace.trim()}` : namespace.trim();
    const clonedConfig = this.config.clone({ ...overrides, namespace: combinedNs });
    return new FlashLogger(clonedConfig, this._state);
  }

  scope(namespace, overrides = {}) {
    return this.child(namespace, overrides);
  }

  // ---------------------------------------------------------------------------
  // Transports
  // ---------------------------------------------------------------------------

  addTransport(fn) {
    if (typeof fn !== 'function') {
      throw new TypeError('Transport must be a function receiving a log entry.');
    }
    this._state.transports.add(fn);
    return () => this._state.transports.delete(fn);
  }

  removeTransport(fn) {
    return this._state.transports.delete(fn);
  }

  // ---------------------------------------------------------------------------
  // Core Emit Pipeline
  // ---------------------------------------------------------------------------

  _emit(level, message, args = [], customStyle = null) {
    if (!this.config.isLevelEnabled(level)) {
      return null;
    }

    const cfg = this.config.get();
    const currentNow = now();
    const deltaMs = currentNow - this._lastLogAt;
    this._lastLogAt = currentNow;

    const timestampDate = new Date();
    const entry = {
      level,
      message: typeof message === 'string' ? message : inspectObject(message, { maxDepth: cfg.maxDepth, colors: false, redactKeys: cfg.redactKeys }),
      rawMessage: message,
      args,
      namespace: cfg.namespace || null,
      prefix: cfg.prefix || null,
      timestamp: timestampDate.toISOString(),
      durationMs: Number(deltaMs.toFixed(3)),
      groupDepth: this._groupDepth,
    };

    if (typeof cfg.filter === 'function') {
      try {
        if (!cfg.filter(entry)) {
          return null;
        }
      } catch {
        // Ignore user filter errors to keep logging resilient
      }
    }

    this._recordHistory(entry, cfg.maxHistory);
    this._writeEntry(entry, cfg, customStyle);
    this._notifyTransports(entry);

    return entry;
  }

  _recordHistory(entry, maxHistory) {
    if (maxHistory <= 0) return;
    this._state.history.push(entry);
    if (this._state.history.length > maxHistory) {
      this._state.history.splice(0, this._state.history.length - maxHistory);
    }
  }

  _notifyTransports(entry) {
    for (const transport of this._state.transports) {
      try {
        transport(entry);
      } catch {
        // Transports must not break application logging
      }
    }
  }

  _writeEntry(entry, cfg, customStyle) {
    const outConsole = this.config.getConsole();
    const method = CONSOLE_METHOD_BY_LEVEL[entry.level] || 'log';
    const writeFn = typeof outConsole[method] === 'function' ? outConsole[method].bind(outConsole) : outConsole.log.bind(outConsole);

    // Structured JSON mode
    if (cfg.format === 'json') {
      const payload = {
        timestamp: entry.timestamp,
        level: entry.level,
        ...(entry.namespace ? { namespace: entry.namespace } : {}),
        ...(entry.prefix ? { prefix: entry.prefix } : {}),
        message: entry.message,
        ...(entry.args.length === 1
          ? { data: entry.args[0] }
          : entry.args.length > 1
            ? { data: entry.args }
            : {}),
        ...(cfg.showDuration ? { durationMs: entry.durationMs } : {}),
      };
      const line = formatJsonEntry(payload, {
        maxDepth: cfg.maxDepth,
        redactKeys: cfg.redactKeys,
      });
      if (cfg.writer) {
        cfg.writer(`${line}\n`, entry);
      } else {
        writeFn(line);
      }
      return;
    }

    const useColors = this.config.useColors();
    const theme = getTheme(cfg.theme);
    const levelTheme = theme.levels[entry.level] || theme.levels.INFO;
    const indent = this._groupDepth > 0 && !isBrowser() ? '  '.repeat(this._groupDepth) : '';

    // Browser `%c` styled output
    if (isBrowser() && useColors && !cfg.writer) {
      const segments = [];
      const styles = [];

      if (cfg.timestamps) {
        segments.push(`%c[${formatTimestamp(entry.timestamp, cfg.timestampFormat, this._startTime)}]`);
        styles.push(theme.meta.timestamp.css);
      }

      const badgeText = cfg.format === 'compact'
        ? levelTheme.label
        : `${levelTheme.icon ? `${levelTheme.icon} ` : ''}${levelTheme.label}`;
      segments.push(`%c${badgeText}`);
      styles.push(customStyle ? styleToCss(customStyle) : levelTheme.css);

      if (cfg.prefix) {
        segments.push(`%c${cfg.prefix}`);
        styles.push(theme.meta.namespace.css);
      }

      if (cfg.namespace) {
        segments.push(`%c[${cfg.namespace}]`);
        styles.push(theme.meta.namespace.css);
      }

      segments.push(`%c${entry.message}`);
      styles.push(customStyle ? styleToCss(customStyle) : 'color: inherit;');

      if (cfg.showDuration) {
        segments.push(`%c+${formatDuration(entry.durationMs)}`);
        styles.push(theme.meta.duration.css);
      }

      const formattedArgs = entry.args.map((arg) =>
        typeof arg === 'object' && arg !== null
          ? safeSerialize(arg, { maxDepth: cfg.maxDepth, redactKeys: cfg.redactKeys })
          : arg
      );

      writeFn(segments.join(' '), ...styles, ...formattedArgs);
      return;
    }

    // Node.js / Terminal ANSI output
    const parts = [];

    if (cfg.timestamps) {
      const ts = formatTimestamp(entry.timestamp, cfg.timestampFormat, this._startTime);
      parts.push(colorize(`[${ts}]`, theme.meta.timestamp.ansi, useColors));
    }

    const badgeText = cfg.format === 'compact'
      ? levelTheme.label
      : `${levelTheme.icon ? `${levelTheme.icon} ` : ''}${levelTheme.label}`;
    parts.push(colorize(badgeText, customStyle ? styleToAnsi(customStyle) : levelTheme.ansi, useColors));

    if (cfg.prefix) {
      parts.push(colorize(cfg.prefix, theme.meta.namespace.ansi, useColors));
    }

    if (cfg.namespace) {
      parts.push(colorize(`[${cfg.namespace}]`, theme.meta.namespace.ansi, useColors));
    }

    const msgText = customStyle && useColors
      ? colorize(entry.message, styleToAnsi(customStyle), true)
      : entry.message;
    parts.push(msgText);

    if (cfg.showDuration) {
      parts.push(colorize(`+${formatDuration(entry.durationMs)}`, theme.meta.duration.ansi, useColors));
    }

    const formattedExtras = entry.args.map((arg) => {
      if (typeof arg === 'string') return arg;
      if (arg instanceof Error) {
        return colorize(arg.stack || `${arg.name}: ${arg.message}`, ANSI.red, useColors);
      }
      if (typeof arg === 'object' && arg !== null) {
        return inspectObject(arg, {
          maxDepth: cfg.maxDepth,
          colors: useColors,
          redactKeys: cfg.redactKeys,
        });
      }
      return String(arg);
    });

    const line = `${indent}${parts.join(' ')}${formattedExtras.length > 0 ? ` ${formattedExtras.join(' ')}` : ''}`;

    if (cfg.writer) {
      cfg.writer(`${line}\n`, entry);
    } else {
      writeFn(line);
    }
  }

  // ---------------------------------------------------------------------------
  // Logging Level Methods
  // ---------------------------------------------------------------------------

  trace(message, ...args) {
    return this._emit('TRACE', message, args);
  }

  debug(message, ...args) {
    return this._emit('DEBUG', message, args);
  }

  info(message, ...args) {
    return this._emit('INFO', message, args);
  }

  success(message, ...args) {
    return this._emit('SUCCESS', message, args);
  }

  warn(message, ...args) {
    return this._emit('WARN', message, args);
  }

  error(message, ...args) {
    return this._emit('ERROR', message, args);
  }

  /**
   * General-purpose log with optional custom style (CSS string or style object).
   * Preserves v1 ergonomics while supporting v2 structured arguments.
   */
  log(message, styleOrData, ...rest) {
    const isStyleObject =
      styleOrData &&
      typeof styleOrData === 'object' &&
      !Array.isArray(styleOrData) &&
      !(styleOrData instanceof Error) &&
      ('color' in styleOrData ||
        'background' in styleOrData ||
        'backgroundColor' in styleOrData ||
        'bold' in styleOrData ||
        'italic' in styleOrData ||
        'underline' in styleOrData);

    const isCssString =
      typeof styleOrData === 'string' &&
      rest.length === 0 &&
      (styleOrData.includes(':') && styleOrData.includes(';'));

    if (isStyleObject || isCssString) {
      return this._emit('INFO', message, rest, styleOrData);
    }

    const args = styleOrData !== undefined ? [styleOrData, ...rest] : rest;
    return this._emit('INFO', message, args);
  }

  /**
   * Styled log helper allowing explicit style object/CSS for any level.
   */
  styled(message, style, level = 'INFO', ...args) {
    return this._emit(level.toUpperCase(), message, args, style);
  }

  // ---------------------------------------------------------------------------
  // Conditional & Control Flow Logging
  // ---------------------------------------------------------------------------

  logIf(condition, level, message, ...args) {
    if (!condition) return null;
    const method = String(level || 'info').toLowerCase();
    if (typeof this[method] === 'function') {
      return this[method](message, ...args);
    }
    return this._emit('INFO', message, args);
  }

  assert(condition, message = 'Assertion failed', ...args) {
    if (condition) return true;
    this._emit('ERROR', `Assertion failed: ${message}`, args);
    return false;
  }

  once(key, level = 'info', message = '', ...args) {
    const id = String(key);
    if (this._onceKeys.has(id)) return null;
    this._onceKeys.add(id);
    const method = String(level).toLowerCase();
    if (typeof this[method] === 'function') {
      return this[method](message, ...args);
    }
    return this.info(message, ...args);
  }

  // ---------------------------------------------------------------------------
  // Grouping, Counters, Timers & Console Helpers
  // ---------------------------------------------------------------------------

  group(label = 'Group') {
    const outConsole = this.config.getConsole();
    if (isBrowser() && typeof outConsole.group === 'function') {
      outConsole.group(label);
    } else {
      const indent = '  '.repeat(this._groupDepth);
      const useColors = this.config.useColors();
      const header = `${indent}${colorize(`▾ ${label}`, ANSI.bold + ANSI.cyan, useColors)}`;
      if (this.config.get().writer) {
        this.config.get().writer(`${header}\n`);
      } else {
        outConsole.log(header);
      }
    }
    this._groupDepth++;
    return this;
  }

  groupCollapsed(label = 'Group') {
    const outConsole = this.config.getConsole();
    if (isBrowser() && typeof outConsole.groupCollapsed === 'function') {
      outConsole.groupCollapsed(label);
    } else {
      const indent = '  '.repeat(this._groupDepth);
      const useColors = this.config.useColors();
      const header = `${indent}${colorize(`▸ ${label}`, ANSI.bold + ANSI.cyan, useColors)}`;
      if (this.config.get().writer) {
        this.config.get().writer(`${header}\n`);
      } else {
        outConsole.log(header);
      }
    }
    this._groupDepth++;
    return this;
  }

  groupEnd() {
    if (this._groupDepth > 0) {
      this._groupDepth--;
    }
    const outConsole = this.config.getConsole();
    if (isBrowser() && typeof outConsole.groupEnd === 'function') {
      outConsole.groupEnd();
    }
    return this;
  }

  count(label = 'default') {
    const key = String(label);
    const next = (this._counts.get(key) || 0) + 1;
    this._counts.set(key, next);
    this.info(`${key}: ${next}`);
    return next;
  }

  countReset(label = 'default') {
    const key = String(label);
    this._counts.delete(key);
    return 0;
  }

  time(label = 'default') {
    const key = String(label);
    this._timers.set(key, now());
    return this;
  }

  timeEnd(label = 'default') {
    const key = String(label);
    if (!this._timers.has(key)) {
      this.warn(`Timer "${key}" does not exist.`);
      return null;
    }
    const elapsed = now() - this._timers.get(key);
    this._timers.delete(key);
    const cfg = this.config.get();
    const isSlow = elapsed >= cfg.slowThresholdMs;
    const msg = `${key}: ${formatDuration(elapsed)}`;
    if (isSlow) {
      this.warn(`${msg} (slow)`);
    } else {
      this.info(msg);
    }
    return elapsed;
  }

  clear() {
    const outConsole = this.config.getConsole();
    if (typeof outConsole.clear === 'function') {
      outConsole.clear();
    }
    return this;
  }

  dir(object, options = {}) {
    const cfg = this.config.get();
    const formatted = inspectObject(object, {
      maxDepth: options.maxDepth ?? cfg.maxDepth,
      colors: options.colors ?? this.config.useColors(),
      redactKeys: cfg.redactKeys,
      sortKeys: options.sortKeys ?? false,
    });
    const outConsole = this.config.getConsole();
    if (cfg.writer) {
      cfg.writer(`${formatted}\n`);
    } else {
      outConsole.log(formatted);
    }
    return formatted;
  }

  // ---------------------------------------------------------------------------
  // History Management & Export
  // ---------------------------------------------------------------------------

  getHistory(filter = null) {
    const list = [...this._state.history];
    if (!filter) return list;
    if (typeof filter === 'function') return list.filter(filter);
    if (typeof filter === 'object') {
      return list.filter((entry) => {
        if (filter.level && entry.level !== String(filter.level).toUpperCase()) return false;
        if (filter.namespace && entry.namespace !== filter.namespace) return false;
        if (filter.search && !entry.message.toLowerCase().includes(String(filter.search).toLowerCase())) {
          return false;
        }
        return true;
      });
    }
    return list;
  }

  clearHistory() {
    this._state.history.length = 0;
    return this;
  }

  /**
   * Exports log history in json, ndjson, csv, text, or markdown format.
   * @param {'json' | 'ndjson' | 'csv' | 'text' | 'markdown'} [format='json']
   * @returns {string}
   */
  exportLogs(format = 'json') {
    const cfg = this.config.get();
    const entries = this._state.history.map((e) => ({
      timestamp: e.timestamp,
      level: e.level,
      namespace: e.namespace || '',
      message: e.message,
      durationMs: e.durationMs,
      data: safeSerialize(e.args, { maxDepth: cfg.maxDepth, redactKeys: cfg.redactKeys }),
    }));

    switch (format) {
      case 'json':
        return JSON.stringify(entries, null, 2);
      case 'ndjson':
        return entries.map((e) => JSON.stringify(e)).join('\n');
      case 'csv': {
        const escapeCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const header = 'timestamp,level,namespace,message,durationMs';
        const rows = entries.map((e) =>
          [e.timestamp, e.level, e.namespace, e.message, e.durationMs].map(escapeCsv).join(',')
        );
        return [header, ...rows].join('\n');
      }
      case 'markdown': {
        const header = '| Timestamp | Level | Namespace | Message |\n| --- | --- | --- | --- |';
        const rows = entries.map(
          (e) => `| ${e.timestamp} | ${e.level} | ${e.namespace || '-'} | ${e.message.replace(/\|/g, '\\|')} |`
        );
        return [header, ...rows].join('\n');
      }
      case 'text':
        return entries
          .map((e) => `[${e.timestamp}] ${e.level}${e.namespace ? ` [${e.namespace}]` : ''} ${e.message}`)
          .join('\n');
      default:
        throw new RangeError(`Unsupported export format "${format}". Expected: json, ndjson, csv, text, markdown.`);
    }
  }
}

export function createLogger(options = {}) {
  return new FlashLogger(options);
}
