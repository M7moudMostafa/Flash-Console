import { ConfigManager } from './config.js';
import { FlashLogger } from '../logger/index.js';
import { FlashDebugger } from '../debugger/index.js';
import { PerformanceMonitor } from '../performance/index.js';
import { ErrorHandler } from '../errors/index.js';
import { TerminalUI } from '../ui/index.js';

/**
 * FlashConsole Core Engine: unifies Logger, Debugger, PerformanceMonitor,
 * ErrorHandler, TerminalUI, and ConfigManager into one cohesive toolkit.
 */
export class FlashConsole {
  constructor(options = {}) {
    this.config = options instanceof ConfigManager ? options : new ConfigManager(options);
    this.logger = new FlashLogger(this.config);
    this.debugger = new FlashDebugger(this.logger);
    this.performance = new PerformanceMonitor(this.logger, {
      slowThresholdMs: this.config.get().slowThresholdMs,
    });
    this.errors = new ErrorHandler(this.logger, {
      reporter: options.errorReporter,
      hideInternalFrames: options.hideInternalFrames,
    });
    this.ui = new TerminalUI(this.logger, {
      promptHandler: options.promptHandler,
      confirmHandler: options.confirmHandler,
      alertHandler: options.alertHandler,
    });

    // Attach convenience UI & debug methods directly onto the logger instance
    // so `logger.table(...)`, `logger.inspect(...)`, `logger.spinner(...)`, etc. work seamlessly.
    this.logger.table = (data, opts) => this.ui.table(data, opts);
    this.logger.badge = (label, value, variant, opts) => this.ui.badge(label, value, variant, opts);
    this.logger.status = (variant, message, opts) => this.ui.status(variant, message, opts);
    this.logger.box = (content, opts) => this.ui.box(content, opts);
    this.logger.banner = (title, subtitle, opts) => this.ui.banner(title, subtitle, opts);
    this.logger.divider = (label, opts) => this.ui.divider(label, opts);
    this.logger.spinner = (text, opts) => this.ui.createSpinner(text, opts);
    this.logger.progress = (opts) => this.ui.createProgressBar(opts);
    this.logger.inspect = (value, opts) => this.debugger.inspect(value, opts);
    this.logger.measure = (label, fn, opts) => this.performance.measure(label, fn, opts);
    this.logger.benchmark = (name, fn, opts) => this.performance.benchmark(name, fn, opts);
    this.logger.captureError = (err, ctx) => this.errors.capture(err, ctx);
  }

  configure(options) {
    const updated = this.config.update(options);
    if ('slowThresholdMs' in options) {
      this.performance.setSlowThreshold(updated.slowThresholdMs);
    }
    return updated;
  }

  getConfig() {
    return this.config.get();
  }

  // Direct convenience delegations to logger, performance, debugger, errors, and UI
  trace(msg, ...args) { return this.logger.trace(msg, ...args); }
  debug(msg, ...args) { return this.logger.debug(msg, ...args); }
  info(msg, ...args) { return this.logger.info(msg, ...args); }
  success(msg, ...args) { return this.logger.success(msg, ...args); }
  warn(msg, ...args) { return this.logger.warn(msg, ...args); }
  error(msg, ...args) { return this.logger.error(msg, ...args); }
  log(msg, ...args) { return this.logger.log(msg, ...args); }
  styled(msg, style, level, ...args) { return this.logger.styled(msg, style, level, ...args); }
  logIf(cond, level, msg, ...args) { return this.logger.logIf(cond, level, msg, ...args); }
  assert(cond, msg, ...args) { return this.logger.assert(cond, msg, ...args); }
  once(key, level, msg, ...args) { return this.logger.once(key, level, msg, ...args); }
  group(label) { return this.logger.group(label); }
  groupCollapsed(label) { return this.logger.groupCollapsed(label); }
  groupEnd() { return this.logger.groupEnd(); }
  count(label) { return this.logger.count(label); }
  countReset(label) { return this.logger.countReset(label); }
  clear() { return this.logger.clear(); }
  dir(obj, opts) { return this.logger.dir(obj, opts); }
  child(namespace, overrides) { return this.logger.child(namespace, overrides); }
  scope(namespace, overrides) { return this.logger.scope(namespace, overrides); }

  time(label) { return this.performance.time(label); }
  timeLog(label) { return this.performance.timeLog(label); }
  timeEnd(label) { return this.performance.timeEnd(label); }
  measure(label, fn, opts) { return this.performance.measure(label, fn, opts); }
  trackAsync(label, promiseOrFn, opts) { return this.performance.trackAsync(label, promiseOrFn, opts); }
  benchmark(name, fn, opts) { return this.performance.benchmark(name, fn, opts); }

  table(data, opts) { return this.ui.table(data, opts); }
  badge(label, value, variant, opts) { return this.ui.badge(label, value, variant, opts); }
  status(variant, msg, opts) { return this.ui.status(variant, msg, opts); }
  box(content, opts) { return this.ui.box(content, opts); }
  banner(title, subtitle, opts) { return this.ui.banner(title, subtitle, opts); }
  divider(label, opts) { return this.ui.divider(label, opts); }
  createSpinner(text, opts) { return this.ui.createSpinner(text, opts); }
  createProgressBar(opts) { return this.ui.createProgressBar(opts); }
  typeWriter(msg, delayOrOpts, style) { return this.ui.typeWriter(msg, delayOrOpts, style); }

  inspect(value, opts) { return this.debugger.inspect(value, opts); }
  diff(before, after) { return this.debugger.diff(before, after); }
  memory() { return this.debugger.memory(); }
  envInfo() { return this.debugger.envInfo(); }
  captureError(err, ctx) { return this.errors.capture(err, ctx); }
}

export function createFlashConsole(options = {}) {
  return new FlashConsole(options);
}
