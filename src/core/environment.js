/**
 * Runtime environment detection and safe platform capability utilities.
 * Zero Node-only imports so this module works identically in browsers,
 * Web Workers, Node.js, Deno, and Bun.
 */

export function isNode() {
  return (
    typeof process !== 'undefined' &&
    process !== null &&
    typeof process.versions === 'object' &&
    process.versions !== null &&
    typeof process.versions.node === 'string'
  );
}

export function isBrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

export function isWebWorker() {
  try {
    return (
      typeof self !== 'undefined' &&
      typeof globalThis.WorkerGlobalScope !== 'undefined' &&
      self instanceof globalThis.WorkerGlobalScope
    );
  } catch {
    return false;
  }
}

export function getRuntimeName() {
  if (typeof globalThis.Deno !== 'undefined') return 'deno';
  if (typeof globalThis.Bun !== 'undefined') return 'bun';
  if (isNode()) return 'node';
  if (isBrowser()) return 'browser';
  if (isWebWorker()) return 'webworker';
  return 'unknown';
}

export function isTTY() {
  if (!isNode()) return false;
  return Boolean(process.stdout && process.stdout.isTTY);
}

export function supportsColor() {
  if (isNode()) {
    const env = process.env || {};
    if ('NO_COLOR' in env && env.NO_COLOR !== '') return false;
    if ('FORCE_COLOR' in env) return env.FORCE_COLOR !== '0' && env.FORCE_COLOR !== 'false';
    if (env.TERM === 'dumb') return false;
    if (isTTY()) return true;
    if (env.COLORTERM || env.CI) return true;
    return false;
  }

  if (isBrowser()) {
    return true;
  }

  return false;
}

export function now() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export function getMemoryUsage() {
  if (isNode() && typeof process.memoryUsage === 'function') {
    const mem = process.memoryUsage();
    return {
      source: 'node',
      rss: mem.rss,
      heapTotal: mem.heapTotal,
      heapUsed: mem.heapUsed,
      external: mem.external,
      arrayBuffers: mem.arrayBuffers ?? 0,
    };
  }

  const browserMem =
    (typeof performance !== 'undefined' && performance.memory) ||
    (typeof console !== 'undefined' && console.memory) ||
    null;

  if (browserMem) {
    return {
      source: 'browser',
      heapUsed: browserMem.usedJSHeapSize ?? 0,
      heapTotal: browserMem.totalJSHeapSize ?? 0,
      heapLimit: browserMem.jsHeapSizeLimit ?? 0,
    };
  }

  return null;
}

export function getNavigatorInfo() {
  if (typeof navigator === 'undefined' || !navigator) {
    return null;
  }
  return {
    appName: navigator.appName ?? '',
    appVersion: navigator.appVersion ?? '',
    userAgent: navigator.userAgent ?? '',
    platform: navigator.platform ?? '',
    language: navigator.language ?? '',
    onLine: typeof navigator.onLine === 'boolean' ? navigator.onLine : true,
  };
}

export function getWindowInfo() {
  if (!isBrowser()) {
    return null;
  }
  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    outerWidth: window.outerWidth,
    outerHeight: window.outerHeight,
    location: window.location ? window.location.href : '',
    documentTitle: document.title ?? '',
  };
}

export function getEnvironmentInfo() {
  const runtime = getRuntimeName();
  const info = {
    runtime,
    isNode: isNode(),
    isBrowser: isBrowser(),
    isTTY: isTTY(),
    supportsColor: supportsColor(),
    timestamp: new Date().toISOString(),
  };

  if (isNode()) {
    info.nodeVersion = process.versions.node;
    info.platform = process.platform;
    info.arch = process.arch;
    info.pid = process.pid;
  } else if (isBrowser()) {
    info.userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    info.platform = typeof navigator !== 'undefined' ? navigator.platform : '';
    info.url = window.location ? window.location.href : '';
  }

  try {
    info.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    info.timezone = 'UTC';
  }

  return info;
}
