import { safeSerialize } from '../formatter/index.js';

/**
 * Checks whether a string is valid JSON.
 * @param {string} input
 * @returns {boolean}
 */
export function isValidJson(input) {
  if (typeof input !== 'string') return false;
  try {
    JSON.parse(input);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely parses a JSON string, returning a fallback value on failure.
 * @param {string} input
 * @param {any} [fallback=null]
 * @returns {any}
 */
export function safeJsonParse(input, fallback = null) {
  if (typeof input !== 'string') return fallback;
  try {
    return JSON.parse(input);
  } catch {
    return fallback;
  }
}

/**
 * Safely stringifies any value (handling circular refs, BigInt, Errors, Maps, Sets).
 * @param {any} value
 * @param {number} [indent=0]
 * @param {object} [options]
 * @returns {string}
 */
export function safeStringify(value, indent = 0, options = {}) {
  return JSON.stringify(safeSerialize(value, options), null, indent);
}

/**
 * Pretty-prints an object or valid JSON string with indentation.
 * @param {any} value
 * @param {number} [indent=2]
 * @returns {string}
 */
export function prettyJson(value, indent = 2) {
  if (typeof value === 'string') {
    const parsed = safeJsonParse(value, Symbol.for('invalid'));
    if (parsed !== Symbol.for('invalid')) {
      return JSON.stringify(parsed, null, indent);
    }
    return value;
  }
  return safeStringify(value, indent);
}

/**
 * Deeply clones a plain data structure (handles circular refs, Dates, RegExps, Maps, Sets, Arrays).
 * @param {any} value
 * @returns {any}
 */
export function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);

  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);

  if (Array.isArray(value)) {
    const arr = [];
    seen.set(value, arr);
    for (const item of value) arr.push(deepClone(item, seen));
    return arr;
  }

  if (value instanceof Map) {
    const map = new Map();
    seen.set(value, map);
    for (const [k, v] of value.entries()) map.set(deepClone(k, seen), deepClone(v, seen));
    return map;
  }

  if (value instanceof Set) {
    const set = new Set();
    seen.set(value, set);
    for (const v of value.values()) set.add(deepClone(v, seen));
    return set;
  }

  const clone = {};
  seen.set(value, clone);
  for (const key of Object.keys(value)) {
    clone[key] = deepClone(value[key], seen);
  }
  return clone;
}

/**
 * Deep equality comparison for plain values, arrays, Dates, RegExps, and objects.
 * @param {any} a
 * @param {any} b
 * @returns {boolean}
 */
export function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!deepEqual(a[key], b[key])) return false;
  }
  return true;
}

/**
 * Redacts sensitive keys from an object recursively.
 * @param {any} value
 * @param {string[]} [keys]
 * @param {string} [replacement='[REDACTED]']
 */
export function redactSensitive(
  value,
  keys = ['password', 'token', 'secret', 'authorization', 'apiKey', 'api_key', 'cookie'],
  replacement = '[REDACTED]'
) {
  return safeSerialize(value, { redactKeys: keys, redactValue: replacement });
}

// -----------------------------------------------------------------------------
// Preserved & Improved v1 Utilities
// -----------------------------------------------------------------------------

export function exception(message) {
  throw new Error(message);
}

export async function fetchData(url, options = {}) {
  if (typeof globalThis.fetch !== 'function') {
    throw new Error('Global fetch() is not available in this environment.');
  }
  const response = await globalThis.fetch(url, options);
  if (!response.ok) {
    const err = new Error(`HTTP ${response.status} ${response.statusText} for ${url}`);
    err.status = response.status;
    throw err;
  }
  return response.json();
}

export function setTimeoutFunc(callback, delay) {
  return setTimeout(callback, delay);
}

export function setIntervalFunc(callback, delay) {
  return setInterval(callback, delay);
}

export function clearTimeoutFunc(id) {
  clearTimeout(id);
}

export function clearIntervalFunc(id) {
  clearInterval(id);
}

export function profile(label) {
  if (typeof console.profile === 'function') {
    console.profile(label);
  }
}

export function profileEnd(label) {
  if (typeof console.profileEnd === 'function') {
    console.profileEnd(label);
  }
}
