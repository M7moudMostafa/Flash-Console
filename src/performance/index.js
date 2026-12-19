import { now } from '../core/environment.js';
import { formatDuration } from '../formatter/index.js';

/**
 * Lightweight Performance Monitor for timing sync/async operations,
 * running micro-benchmarks, and detecting slow operations.
 */
export class PerformanceMonitor {
  constructor(logger = null, options = {}) {
    this._logger = logger;
    this._slowThresholdMs = typeof options.slowThresholdMs === 'number' ? options.slowThresholdMs : 200;
    this._activeTimers = new Map();
    this._records = [];
    this._maxRecords = typeof options.maxRecords === 'number' ? options.maxRecords : 1000;
  }

  setSlowThreshold(ms) {
    if (typeof ms !== 'number' || ms < 0) {
      throw new RangeError('slowThresholdMs must be a non-negative number.');
    }
    this._slowThresholdMs = ms;
    return this;
  }

  _record(label, durationMs, metadata = {}) {
    const entry = {
      label,
      durationMs: Number(durationMs.toFixed(4)),
      slow: durationMs >= this._slowThresholdMs,
      timestamp: new Date().toISOString(),
      ...metadata,
    };
    this._records.push(entry);
    if (this._records.length > this._maxRecords) {
      this._records.splice(0, this._records.length - this._maxRecords);
    }
    return entry;
  }

  /**
   * Starts a named timer.
   * @param {string} label
   */
  time(label = 'default') {
    const key = String(label);
    this._activeTimers.set(key, now());
    return this;
  }

  /**
   * Logs elapsed time for an active timer without stopping it.
   * @param {string} label
   * @returns {number | null}
   */
  timeLog(label = 'default') {
    const key = String(label);
    if (!this._activeTimers.has(key)) {
      this._logger?.warn(`Timer "${key}" does not exist.`);
      return null;
    }
    const elapsed = now() - this._activeTimers.get(key);
    this._logger?.info(`${key}: ${formatDuration(elapsed)}`);
    return elapsed;
  }

  /**
   * Ends a named timer, records the duration, and logs it.
   * @param {string} label
   * @returns {number | null}
   */
  timeEnd(label = 'default') {
    const key = String(label);
    if (!this._activeTimers.has(key)) {
      this._logger?.warn(`Timer "${key}" does not exist.`);
      return null;
    }
    const elapsed = now() - this._activeTimers.get(key);
    this._activeTimers.delete(key);
    const entry = this._record(key, elapsed);
    if (this._logger) {
      const msg = `${key}: ${formatDuration(elapsed)}`;
      if (entry.slow) {
        this._logger.warn(`${msg} (exceeded ${this._slowThresholdMs}ms threshold)`);
      } else {
        this._logger.info(msg);
      }
    }
    return elapsed;
  }

  /**
   * Measures a synchronous or asynchronous function and returns { label, durationMs, result, slow }.
   * @param {string} label
   * @param {Function} fn
   * @param {object} [options]
   */
  measure(label, fn, options = {}) {
    if (typeof fn !== 'function') {
      throw new TypeError('measure() requires a function as the second argument.');
    }
    const { silent = false } = options;
    const start = now();

    const finish = (result, failed = false) => {
      const durationMs = now() - start;
      const entry = this._record(label, durationMs, { failed });
      if (!silent && this._logger) {
        const msg = `${label}: ${formatDuration(durationMs)}`;
        if (failed) {
          this._logger.error(`${msg} (failed)`);
        } else if (entry.slow) {
          this._logger.warn(`${msg} (slow)`);
        } else {
          this._logger.info(msg);
        }
      }
      return { ...entry, result };
    };

    try {
      const result = fn();
      if (result && typeof result.then === 'function') {
        return result.then(
          (resolved) => finish(resolved, false),
          (err) => {
            finish(undefined, true);
            throw err;
          }
        );
      }
      return finish(result, false);
    } catch (err) {
      finish(undefined, true);
      throw err;
    }
  }

  /**
   * Tracks an async promise or async function and returns its resolved value.
   * @param {string} label
   * @param {Promise | Function} promiseOrFn
   * @param {object} [options]
   */
  async trackAsync(label, promiseOrFn, options = {}) {
    const fn = typeof promiseOrFn === 'function' ? promiseOrFn : () => promiseOrFn;
    const measured = await this.measure(label, fn, options);
    return measured.result;
  }

  /**
   * Runs a benchmark over multiple iterations (sync or async) and computes statistics.
   * @param {string} name
   * @param {Function} fn
   * @param {object} [options]
   */
  async benchmark(name, fn, options = {}) {
    if (typeof fn !== 'function') {
      throw new TypeError('benchmark() requires a function.');
    }
    const iterations = Math.max(1, Math.floor(options.iterations ?? 100));
    const warmup = Math.max(0, Math.floor(options.warmup ?? 5));
    const silent = Boolean(options.silent);

    for (let i = 0; i < warmup; i++) {
      await fn();
    }

    const samples = [];
    const suiteStart = now();
    for (let i = 0; i < iterations; i++) {
      const t0 = now();
      await fn();
      samples.push(now() - t0);
    }
    const totalMs = now() - suiteStart;

    const sorted = [...samples].sort((a, b) => a - b);
    const sum = samples.reduce((acc, v) => acc + v, 0);
    const meanMs = sum / iterations;
    const medianMs = sorted[Math.floor(sorted.length / 2)];
    const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    const p99Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
    const minMs = sorted[0];
    const maxMs = sorted[sorted.length - 1];
    const opsPerSec = meanMs > 0 ? Math.round(1000 / meanMs) : Infinity;

    const result = {
      name,
      iterations,
      warmup,
      totalMs: Number(totalMs.toFixed(4)),
      meanMs: Number(meanMs.toFixed(4)),
      medianMs: Number(medianMs.toFixed(4)),
      minMs: Number(minMs.toFixed(4)),
      maxMs: Number(maxMs.toFixed(4)),
      p95Ms: Number(p95Ms.toFixed(4)),
      p99Ms: Number(p99Ms.toFixed(4)),
      opsPerSec,
    };

    if (!silent && this._logger) {
      this._logger.success(
        `Benchmark "${name}" (${iterations} runs): avg ${formatDuration(meanMs)} | median ${formatDuration(medianMs)} | p95 ${formatDuration(p95Ms)} | ${Number.isFinite(opsPerSec) ? `${opsPerSec.toLocaleString()} ops/s` : '∞ ops/s'}`
      );
    }

    return result;
  }

  /**
   * Returns aggregated performance metrics grouped by label.
   */
  getSummary() {
    const byLabel = new Map();
    for (const rec of this._records) {
      if (!byLabel.has(rec.label)) {
        byLabel.set(rec.label, []);
      }
      byLabel.get(rec.label).push(rec.durationMs);
    }

    const summary = {};
    for (const [label, durations] of byLabel.entries()) {
      const count = durations.length;
      const totalMs = durations.reduce((a, b) => a + b, 0);
      const minMs = Math.min(...durations);
      const maxMs = Math.max(...durations);
      const avgMs = totalMs / count;
      const slowCount = durations.filter((d) => d >= this._slowThresholdMs).length;
      summary[label] = {
        count,
        totalMs: Number(totalMs.toFixed(4)),
        avgMs: Number(avgMs.toFixed(4)),
        minMs: Number(minMs.toFixed(4)),
        maxMs: Number(maxMs.toFixed(4)),
        slowCount,
      };
    }

    return {
      totalOperations: this._records.length,
      slowThresholdMs: this._slowThresholdMs,
      slowOperations: this.getSlowOperations().length,
      metrics: summary,
    };
  }

  getSlowOperations(thresholdMs = this._slowThresholdMs) {
    return this._records.filter((r) => r.durationMs >= thresholdMs);
  }

  getRecords() {
    return [...this._records];
  }

  reset() {
    this._activeTimers.clear();
    this._records.length = 0;
    return this;
  }
}
