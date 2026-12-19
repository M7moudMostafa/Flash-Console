import { supportsColor } from './environment.js';

export const LOG_LEVELS = Object.freeze({
  TRACE: 0,
  DEBUG: 1,
  INFO: 2,
  SUCCESS: 3,
  WARN: 4,
  ERROR: 5,
  SILENT: 6,
});

export const LEVEL_NAMES = Object.freeze(['TRACE', 'DEBUG', 'INFO', 'SUCCESS', 'WARN', 'ERROR']);

const VALID_FORMATS = new Set(['pretty', 'json', 'compact']);
const VALID_TIMESTAMP_FORMATS = new Set(['iso', 'time', 'epoch', 'relative']);

export const DEFAULT_CONFIG = Object.freeze({
  level: 'DEBUG',
  enabled: true,
  namespace: '',
  prefix: '',
  timestamps: true,
  timestampFormat: 'time',
  showDuration: false,
  colors: 'auto',
  theme: 'default',
  format: 'pretty',
  maxHistory: 500,
  maxDepth: 4,
  redactKeys: ['password', 'token', 'secret', 'authorization', 'apiKey', 'api_key', 'cookie'],
  filter: null,
  slowThresholdMs: 200,
  console: null,
  writer: null,
});

/**
 * Normalizes and validates a log level string.
 * @param {string} level
 * @returns {string}
 */
export function normalizeLevel(level) {
  if (typeof level !== 'string') {
    throw new TypeError(`Log level must be a string, received ${typeof level}.`);
  }
  const upper = level.trim().toUpperCase();
  if (!(upper in LOG_LEVELS)) {
    throw new RangeError(
      `Invalid log level "${level}". Expected one of: ${Object.keys(LOG_LEVELS).join(', ')}.`
    );
  }
  return upper;
}

/**
 * Manages validated configuration for a Flash Console / FlashLogger instance.
 */
export class ConfigManager {
  constructor(initialConfig = {}) {
    if (initialConfig !== null && typeof initialConfig !== 'object') {
      throw new TypeError('Configuration must be an object.');
    }

    this._config = {
      ...DEFAULT_CONFIG,
      redactKeys: [...DEFAULT_CONFIG.redactKeys],
    };

    this._enabledLevels = new Set(LEVEL_NAMES);
    this._disabledLevels = new Set();

    if (initialConfig) {
      this.update(initialConfig);
    }
  }

  get() {
    return {
      ...this._config,
      redactKeys: [...this._config.redactKeys],
      enabledLevels: [...this._enabledLevels],
      disabledLevels: [...this._disabledLevels],
    };
  }

  update(partial = {}) {
    if (!partial || typeof partial !== 'object') {
      throw new TypeError('Configuration update must be an object.');
    }

    const next = { ...this._config };

    if ('level' in partial && partial.level !== undefined) {
      next.level = normalizeLevel(partial.level);
    }

    if ('enabled' in partial && partial.enabled !== undefined) {
      if (typeof partial.enabled !== 'boolean') {
        throw new TypeError('config.enabled must be a boolean.');
      }
      next.enabled = partial.enabled;
    }

    if ('namespace' in partial && partial.namespace !== undefined) {
      if (typeof partial.namespace !== 'string') {
        throw new TypeError('config.namespace must be a string.');
      }
      next.namespace = partial.namespace;
    }

    if ('prefix' in partial && partial.prefix !== undefined) {
      if (typeof partial.prefix !== 'string') {
        throw new TypeError('config.prefix must be a string.');
      }
      next.prefix = partial.prefix;
    }

    if ('timestamps' in partial && partial.timestamps !== undefined) {
      if (typeof partial.timestamps !== 'boolean') {
        throw new TypeError('config.timestamps must be a boolean.');
      }
      next.timestamps = partial.timestamps;
    }

    if ('timestampFormat' in partial && partial.timestampFormat !== undefined) {
      if (!VALID_TIMESTAMP_FORMATS.has(partial.timestampFormat)) {
        throw new RangeError(
          `Invalid timestampFormat "${partial.timestampFormat}". Expected one of: iso, time, epoch, relative.`
        );
      }
      next.timestampFormat = partial.timestampFormat;
    }

    if ('showDuration' in partial && partial.showDuration !== undefined) {
      if (typeof partial.showDuration !== 'boolean') {
        throw new TypeError('config.showDuration must be a boolean.');
      }
      next.showDuration = partial.showDuration;
    }

    if ('colors' in partial && partial.colors !== undefined) {
      if (partial.colors !== 'auto' && typeof partial.colors !== 'boolean') {
        throw new TypeError('config.colors must be a boolean or "auto".');
      }
      next.colors = partial.colors;
    }

    if ('theme' in partial && partial.theme !== undefined) {
      if (typeof partial.theme !== 'string' && (typeof partial.theme !== 'object' || partial.theme === null)) {
        throw new TypeError('config.theme must be a theme name string or theme object.');
      }
      next.theme = partial.theme;
    }

    if ('format' in partial && partial.format !== undefined) {
      if (!VALID_FORMATS.has(partial.format)) {
        throw new RangeError(
          `Invalid format "${partial.format}". Expected one of: pretty, json, compact.`
        );
      }
      next.format = partial.format;
    }

    if ('maxHistory' in partial && partial.maxHistory !== undefined) {
      if (typeof partial.maxHistory !== 'number' || !Number.isFinite(partial.maxHistory) || partial.maxHistory < 0) {
        throw new RangeError('config.maxHistory must be a non-negative finite number.');
      }
      next.maxHistory = Math.floor(partial.maxHistory);
    }

    if ('maxDepth' in partial && partial.maxDepth !== undefined) {
      if (typeof partial.maxDepth !== 'number' || !Number.isFinite(partial.maxDepth) || partial.maxDepth < 1) {
        throw new RangeError('config.maxDepth must be a positive finite number.');
      }
      next.maxDepth = Math.floor(partial.maxDepth);
    }

    if ('redactKeys' in partial && partial.redactKeys !== undefined) {
      if (!Array.isArray(partial.redactKeys)) {
        throw new TypeError('config.redactKeys must be an array of strings.');
      }
      next.redactKeys = partial.redactKeys.map(String);
    }

    if ('filter' in partial && partial.filter !== undefined) {
      if (partial.filter !== null && typeof partial.filter !== 'function') {
        throw new TypeError('config.filter must be a function or null.');
      }
      next.filter = partial.filter;
    }

    if ('slowThresholdMs' in partial && partial.slowThresholdMs !== undefined) {
      if (typeof partial.slowThresholdMs !== 'number' || partial.slowThresholdMs < 0) {
        throw new RangeError('config.slowThresholdMs must be a non-negative number.');
      }
      next.slowThresholdMs = partial.slowThresholdMs;
    }

    if ('console' in partial && partial.console !== undefined) {
      next.console = partial.console;
    }

    if ('writer' in partial && partial.writer !== undefined) {
      if (partial.writer !== null && typeof partial.writer !== 'function') {
        throw new TypeError('config.writer must be a function or null.');
      }
      next.writer = partial.writer;
    }

    if ('enabledLevels' in partial && Array.isArray(partial.enabledLevels)) {
      this._enabledLevels = new Set(partial.enabledLevels.map(normalizeLevel));
      this._disabledLevels = new Set(
        LEVEL_NAMES.filter((lvl) => !this._enabledLevels.has(lvl))
      );
    }

    if ('disabledLevels' in partial && Array.isArray(partial.disabledLevels)) {
      for (const lvl of partial.disabledLevels) {
        const normalized = normalizeLevel(lvl);
        this._disabledLevels.add(normalized);
        this._enabledLevels.delete(normalized);
      }
    }

    this._config = next;
    return this.get();
  }

  setLevel(level) {
    this._config.level = normalizeLevel(level);
    return this._config.level;
  }

  enableLevel(level) {
    const normalized = normalizeLevel(level);
    if (normalized === 'SILENT') return;
    this._disabledLevels.delete(normalized);
    this._enabledLevels.add(normalized);
  }

  disableLevel(level) {
    const normalized = normalizeLevel(level);
    if (normalized === 'SILENT') return;
    this._disabledLevels.add(normalized);
    this._enabledLevels.delete(normalized);
  }

  isLevelEnabled(level) {
    if (!this._config.enabled) return false;
    const normalized = normalizeLevel(level);
    if (normalized === 'SILENT') return false;
    if (this._disabledLevels.has(normalized)) return false;
    return LOG_LEVELS[normalized] >= LOG_LEVELS[this._config.level];
  }

  useColors() {
    if (this._config.colors === 'auto') {
      return supportsColor();
    }
    return Boolean(this._config.colors);
  }

  getConsole() {
    return this._config.console || globalThis.console;
  }

  clone(overrides = {}) {
    const cloned = new ConfigManager({
      ...this._config,
      redactKeys: [...this._config.redactKeys],
      ...overrides,
    });
    cloned._enabledLevels = new Set(this._enabledLevels);
    cloned._disabledLevels = new Set(this._disabledLevels);
    if (overrides.enabledLevels || overrides.disabledLevels) {
      cloned.update(overrides);
    }
    return cloned;
  }
}
