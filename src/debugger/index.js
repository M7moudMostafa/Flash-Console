import {
  getEnvironmentInfo,
  getMemoryUsage,
  getNavigatorInfo,
  getWindowInfo,
  now,
} from '../core/environment.js';
import {
  formatBytes,
  formatDuration,
  inspectObject,
  safeSerialize,
} from '../formatter/index.js';

/**
 * Advanced Debugging toolkit: deep inspection, object diffing, HTTP request/response
 * debugging, memory monitoring, and context-aware debugging.
 */
export class FlashDebugger {
  constructor(logger = null) {
    this._logger = logger;
  }

  /**
   * Pretty-prints and optionally logs any nested object or value.
   * @param {any} value
   * @param {object} [options]
   * @returns {string}
   */
  inspect(value, options = {}) {
    const cfg = this._logger ? this._logger.getConfig() : { maxDepth: 4, redactKeys: [] };
    const useColors = options.colors ?? (this._logger ? this._logger.config.useColors() : false);
    const formatted = inspectObject(value, {
      maxDepth: options.maxDepth ?? cfg.maxDepth,
      colors: useColors,
      redactKeys: options.redactKeys ?? cfg.redactKeys,
      sortKeys: options.sortKeys ?? false,
    });

    if (options.log !== false && this._logger) {
      const label = options.label ? `${options.label}\n` : '';
      this._logger.debug(`${label}${formatted}`);
    }

    return formatted;
  }

  /**
   * Formats an object or JSON string into indented pretty JSON.
   * @param {any} input
   * @param {number} [indent=2]
   * @returns {string}
   */
  prettyJson(input, indent = 2) {
    let parsed = input;
    if (typeof input === 'string') {
      try {
        parsed = JSON.parse(input);
      } catch {
        return input;
      }
    }
    const cfg = this._logger ? this._logger.getConfig() : { maxDepth: 6, redactKeys: [] };
    return JSON.stringify(
      safeSerialize(parsed, { maxDepth: cfg.maxDepth, redactKeys: cfg.redactKeys }),
      null,
      indent
    );
  }

  /**
   * Computes a structured diff between two plain objects.
   * @param {Record<string, any>} before
   * @param {Record<string, any>} after
   * @returns {{ added: Record<string, any>, removed: Record<string, any>, changed: Record<string, { from: any, to: any }> }}
   */
  diff(before, after) {
    const a = before && typeof before === 'object' ? before : {};
    const b = after && typeof after === 'object' ? after : {};

    const added = {};
    const removed = {};
    const changed = {};

    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      const inA = Object.prototype.hasOwnProperty.call(a, key);
      const inB = Object.prototype.hasOwnProperty.call(b, key);
      if (!inA && inB) {
        added[key] = b[key];
      } else if (inA && !inB) {
        removed[key] = a[key];
      } else if (JSON.stringify(safeSerialize(a[key])) !== JSON.stringify(safeSerialize(b[key]))) {
        changed[key] = { from: a[key], to: b[key] };
      }
    }

    return { added, removed, changed };
  }

  /**
   * Creates a context-aware debug logger that attaches static context metadata to every call.
   * @param {Record<string, any>} context
   */
  withContext(context = {}) {
    if (!context || typeof context !== 'object') {
      throw new TypeError('withContext() requires an object.');
    }
    const base = { ...context };
    return {
      debug: (msg, extra) => this._logger?.debug(msg, { ...base, ...(extra || {}) }),
      info: (msg, extra) => this._logger?.info(msg, { ...base, ...(extra || {}) }),
      warn: (msg, extra) => this._logger?.warn(msg, { ...base, ...(extra || {}) }),
      error: (msg, extra) => this._logger?.error(msg, { ...base, ...(extra || {}) }),
      success: (msg, extra) => this._logger?.success(msg, { ...base, ...(extra || {}) }),
    };
  }

  /**
   * Logs an outgoing HTTP request with automatic redaction of sensitive headers.
   * @param {{ method?: string, url: string, headers?: object, body?: any }} req
   */
  logRequest(req) {
    if (!req || typeof req !== 'object') {
      throw new TypeError('logRequest() requires a request object.');
    }
    const method = String(req.method || 'GET').toUpperCase();
    const url = String(req.url || '');
    const cfg = this._logger ? this._logger.getConfig() : { redactKeys: ['authorization', 'cookie'] };
    const safeReq = safeSerialize(
      {
        method,
        url,
        ...(req.headers ? { headers: req.headers } : {}),
        ...(req.body !== undefined ? { body: req.body } : {}),
      },
      { redactKeys: cfg.redactKeys }
    );

    this._logger?.debug(`→ HTTP ${method} ${url}`, safeReq);
    return safeReq;
  }

  /**
   * Logs an incoming HTTP response with status-appropriate log level and duration.
   * @param {{ method?: string, url?: string, status: number, durationMs?: number, headers?: object, body?: any }} res
   */
  logResponse(res) {
    if (!res || typeof res !== 'object') {
      throw new TypeError('logResponse() requires a response object.');
    }
    const status = Number(res.status ?? 0);
    const method = res.method ? `${String(res.method).toUpperCase()} ` : '';
    const url = res.url ? `${res.url} ` : '';
    const timing = typeof res.durationMs === 'number' ? ` (${formatDuration(res.durationMs)})` : '';
    const cfg = this._logger ? this._logger.getConfig() : { redactKeys: ['authorization', 'cookie'] };
    const safeRes = safeSerialize(
      {
        status,
        ...(res.durationMs !== undefined ? { durationMs: res.durationMs } : {}),
        ...(res.headers ? { headers: res.headers } : {}),
        ...(res.body !== undefined ? { body: res.body } : {}),
      },
      { redactKeys: cfg.redactKeys }
    );

    const summary = `← HTTP ${method}${url}${status}${timing}`;
    if (status >= 500) {
      this._logger?.error(summary, safeRes);
    } else if (status >= 400) {
      this._logger?.warn(summary, safeRes);
    } else {
      this._logger?.success(summary, safeRes);
    }
    return safeRes;
  }

  /**
   * Wraps fetch() to automatically trace request/response timing and status.
   * @param {string | URL} url
   * @param {RequestInit} [options]
   */
  async traceFetch(url, options = {}) {
    if (typeof globalThis.fetch !== 'function') {
      throw new Error('Global fetch() is not available in this environment.');
    }
    const method = (options.method || 'GET').toUpperCase();
    const urlStr = String(url);
    this.logRequest({ method, url: urlStr, headers: options.headers });

    const start = now();
    try {
      const response = await globalThis.fetch(url, options);
      const durationMs = now() - start;
      this.logResponse({
        method,
        url: urlStr,
        status: response.status,
        durationMs,
      });
      return response;
    } catch (err) {
      const durationMs = now() - start;
      this._logger?.error(`✖ HTTP ${method} ${urlStr} failed after ${formatDuration(durationMs)}`, err);
      throw err;
    }
  }

  /**
   * Captures current memory usage with human-readable formatting.
   */
  memory() {
    const raw = getMemoryUsage();
    if (!raw) return null;
    return {
      ...raw,
      formatted: {
        heapUsed: formatBytes(raw.heapUsed),
        heapTotal: formatBytes(raw.heapTotal),
        ...(raw.rss !== undefined ? { rss: formatBytes(raw.rss) } : {}),
        ...(raw.external !== undefined ? { external: formatBytes(raw.external) } : {}),
        ...(raw.heapLimit !== undefined ? { heapLimit: formatBytes(raw.heapLimit) } : {}),
      },
    };
  }

  /**
   * Computes memory delta between two snapshots captured with debugger.memory().
   */
  memoryDiff(before, after) {
    if (!before || !after) return null;
    const heapUsedDelta = (after.heapUsed ?? 0) - (before.heapUsed ?? 0);
    const heapTotalDelta = (after.heapTotal ?? 0) - (before.heapTotal ?? 0);
    return {
      heapUsedDelta,
      heapTotalDelta,
      formatted: {
        heapUsedDelta: formatBytes(heapUsedDelta),
        heapTotalDelta: formatBytes(heapTotalDelta),
      },
    };
  }

  envInfo() {
    return getEnvironmentInfo();
  }

  navigatorInfo() {
    return getNavigatorInfo();
  }

  windowInfo() {
    return getWindowInfo();
  }
}
