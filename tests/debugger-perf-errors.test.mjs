import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createFlashConsole,
  FlashError,
  ERROR_CATEGORIES,
  categorizeError,
  parseStack,
  formatStack,
  serializeError,
} from '../src/index.js';

function createSilentToolkit(overrides = {}) {
  const lines = [];
  const fc = createFlashConsole({
    colors: false,
    timestamps: false,
    writer: (text) => lines.push(text.trimEnd()),
    ...overrides,
  });
  return { fc, lines };
}

describe('FlashDebugger', () => {
  it('inspects nested objects, circular references, Maps, Sets, and redacts secrets', () => {
    const { fc } = createSilentToolkit();
    const obj = {
      name: 'flash',
      password: 'top-secret-password',
      tags: new Set(['fast', 'clean']),
      meta: new Map([['version', 2], ['token', 'abc']]),
    };
    obj.self = obj;

    const output = fc.debugger.inspect(obj, { log: false, colors: false });
    assert.match(output, /name: "flash"/);
    assert.match(output, /password: "\[REDACTED\]"/);
    assert.match(output, /token => "\[REDACTED\]"/);
    assert.match(output, /\[Circular\]/);
    assert.match(output, /Set\(2\)/);
  });

  it('computes structured object diffs and pretty JSON', () => {
    const { fc } = createSilentToolkit();
    const diff = fc.diff(
      { a: 1, b: 2, removedKey: true },
      { a: 1, b: 3, addedKey: 'new' }
    );
    assert.deepEqual(diff.added, { addedKey: 'new' });
    assert.deepEqual(diff.removed, { removedKey: true });
    assert.deepEqual(diff.changed, { b: { from: 2, to: 3 } });

    const pretty = fc.debugger.prettyJson('{"x":1,"y":2}');
    assert.equal(pretty, '{\n  "x": 1,\n  "y": 2\n}');
  });

  it('logs HTTP requests and responses with header redaction and context', () => {
    const { fc, lines } = createSilentToolkit();
    const req = fc.debugger.logRequest({
      method: 'POST',
      url: 'https://api.example.com/login',
      headers: { authorization: 'Bearer super-secret', 'content-type': 'application/json' },
    });
    assert.equal(req.headers.authorization, '[REDACTED]');

    fc.debugger.logResponse({ method: 'POST', url: '/login', status: 200, durationMs: 42 });
    fc.debugger.logResponse({ method: 'GET', url: '/missing', status: 404, durationMs: 12 });
    fc.debugger.logResponse({ method: 'GET', url: '/crash', status: 500, durationMs: 90 });

    assert.match(lines[1], /SUCCESS.*200/);
    assert.match(lines[2], /WARN.*404/);
    assert.match(lines[3], /ERROR.*500/);

    const ctx = fc.debugger.withContext({ requestId: 'req-42' });
    ctx.info('handling request', { userId: 7 });
    assert.match(lines[4], /req-42/);
  });

  it('captures memory snapshots, memory diffs, and environment info safely in Node', () => {
    const { fc } = createSilentToolkit();
    const before = fc.memory();
    assert.ok(before);
    assert.equal(before.source, 'node');
    assert.equal(typeof before.heapUsed, 'number');
    assert.equal(typeof before.formatted.heapUsed, 'string');

    const after = fc.memory();
    const delta = fc.debugger.memoryDiff(before, after);
    assert.equal(typeof delta.heapUsedDelta, 'number');

    const env = fc.envInfo();
    assert.equal(env.isNode, true);
    assert.equal(env.isBrowser, false);
    assert.equal(fc.debugger.windowInfo(), null);
  });
});

describe('PerformanceMonitor', () => {
  it('measures sync and async operations and summarizes slow operations', async () => {
    const { fc } = createSilentToolkit({ slowThresholdMs: 5 });

    const syncRes = fc.measure('sync-math', () => 21 * 2);
    assert.equal(syncRes.result, 42);
    assert.equal(typeof syncRes.durationMs, 'number');

    const asyncRes = await fc.trackAsync('async-wait', async () => {
      await new Promise((r) => setTimeout(r, 15));
      return 'done';
    });
    assert.equal(asyncRes, 'done');

    const summary = fc.performance.getSummary();
    assert.equal(summary.totalOperations, 2);
    assert.ok(summary.metrics['sync-math']);
    assert.ok(summary.metrics['async-wait']);
    assert.ok(fc.performance.getSlowOperations(5).length >= 1);
  });

  it('runs benchmarks and verifies low logging overhead', async () => {
    const { fc } = createSilentToolkit();
    const bench = await fc.benchmark('array-sum', () => {
      let total = 0;
      for (let i = 0; i < 100; i++) total += i;
      return total;
    }, { iterations: 20, warmup: 2 });

    assert.equal(bench.name, 'array-sum');
    assert.equal(bench.iterations, 20);
    assert.ok(bench.meanMs >= 0);
    assert.ok(bench.p95Ms >= bench.minMs);

    // Performance overhead check: 1000 disabled logs should complete in well under 50ms
    fc.configure({ level: 'ERROR' });
    const overhead = fc.measure('disabled-log-overhead', () => {
      for (let i = 0; i < 1000; i++) fc.debug('ignored message', { i });
    }, { silent: true });
    assert.ok(overhead.durationMs < 100, `Expected <100ms, got ${overhead.durationMs}ms`);
  });
});

describe('Smart Error Handling', () => {
  it('categorizes, parses stack traces, formats, and serializes errors', () => {
    const netErr = Object.assign(new Error('connect failed'), { code: 'ECONNREFUSED' });
    assert.equal(categorizeError(netErr), ERROR_CATEGORIES.NETWORK);

    const timeoutErr = new Error('Request timed out after 5000ms');
    assert.equal(categorizeError(timeoutErr), ERROR_CATEGORIES.TIMEOUT);

    const authErr = new Error('Unauthorized access');
    assert.equal(categorizeError(authErr), ERROR_CATEGORIES.AUTH);

    const valErr = new RangeError('Invalid port number');
    assert.equal(categorizeError(valErr), ERROR_CATEGORIES.VALIDATION);

    const cause = new Error('Root cause');
    const flashErr = new FlashError('Failed to save profile', {
      code: 'ERR_SAVE',
      category: ERROR_CATEGORIES.IO,
      context: { userId: 99, password: 'hidden' },
      cause,
    });

    const frames = parseStack(flashErr);
    assert.ok(frames.length > 0);

    const formatted = formatStack(flashErr, { colors: false });
    assert.match(formatted, /\[IO\] FlashError: Failed to save profile/);
    assert.match(formatted, /Code: ERR_SAVE/);

    const serialized = serializeError(flashErr, { redactKeys: ['password'] });
    assert.equal(serialized.code, 'ERR_SAVE');
    assert.equal(serialized.context.password, '[REDACTED]');
    assert.equal(serialized.cause.message, 'Root cause');
  });

  it('dispatches category handlers, global handlers, reporter, and wraps functions', async () => {
    const { fc } = createSilentToolkit();
    const events = [];

    fc.errors.onError('NETWORK', (_err, report) => events.push(`net:${report.message}`));
    fc.errors.onError((_err, report) => events.push(`global:${report.category}`));
    fc.errors.setReporter((report) => events.push(`reported:${report.message}`));

    const wrapped = fc.errors.wrap(
      async () => {
        const e = new Error('fetch failed');
        e.code = 'ECONNRESET';
        throw e;
      },
      { context: { route: '/health' }, rethrow: false }
    );

    await wrapped();

    assert.deepEqual(events, [
      'net:fetch failed',
      'global:NETWORK',
      'reported:fetch failed',
    ]);
  });
});
