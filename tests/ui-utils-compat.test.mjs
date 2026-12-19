import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createFlashConsole,
  isValidJson,
  safeJsonParse,
  safeStringify,
  prettyJson,
  deepClone,
  deepEqual,
  redactSensitive,
  exception,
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

describe('TerminalUI', () => {
  it('renders unicode and ascii tables for arrays, objects, and empty inputs', () => {
    const { fc } = createSilentToolkit();
    const t1 = fc.table(
      [
        { name: 'React', category: 'Frontend' },
        { name: 'Node.js', category: 'Backend' },
      ],
      { print: false }
    );
    assert.match(t1, /┌/);
    assert.match(t1, /React/);
    assert.match(t1, /Node\.js/);

    const t2 = fc.table({ host: 'localhost', port: 3000 }, { borderStyle: 'ascii', print: false });
    assert.match(t2, /\+---/);
    assert.match(t2, /localhost/);

    const empty = fc.table([], { print: false });
    assert.match(empty, /empty table/);

    assert.throws(() => fc.table('not-a-table', { print: false }), TypeError);
  });

  it('renders badges, statuses, boxes, banners, and dividers', () => {
    const { fc } = createSilentToolkit();
    assert.match(fc.badge('env', 'production', 'success', { print: false }), /ENV.*production/);
    assert.match(fc.status('warn', 'High memory usage', { print: false }), /⚠ High memory usage/);
    assert.match(fc.box('Hello World', { title: 'Notice', print: false }), /Notice/);
    assert.match(fc.banner('Flash Console', 'v2.0.0', { print: false }), /Flash Console/);
    assert.match(fc.divider('Section', { print: false }), /── Section ──/);
  });

  it('runs interactive spinner and progress bar cleanly on custom streams', () => {
    const { fc } = createSilentToolkit();
    const chunks = [];
    const mockStream = { isTTY: false, write: (c) => chunks.push(c) };

    const spinner = fc.createSpinner('Connecting...', { stream: mockStream, interactive: false });
    spinner.start();
    assert.equal(spinner.isSpinning, true);
    spinner.update('Authenticating...');
    spinner.succeed('Connected!');
    assert.equal(spinner.isSpinning, false);
    assert.ok(chunks.some((c) => c.includes('Connected!')));

    const barChunks = [];
    const barStream = { isTTY: false, write: (c) => barChunks.push(c) };
    const bar = fc.createProgressBar({ total: 10, width: 10, label: 'Build', stream: barStream, interactive: false });
    bar.start(0);
    bar.increment(5);
    bar.complete('Done');
    assert.equal(bar.current, 10);
    assert.ok(barChunks.some((c) => c.includes('100%')));
  });

  it('supports cancellable typeWriter and safe dialog handlers', async () => {
    const { fc } = createSilentToolkit({
      promptHandler: (msg, def) => `answer:${msg}:${def}`,
      confirmHandler: () => true,
      alertHandler: () => {},
    });

    const out = [];
    const handle = fc.typeWriter('Hi!', {
      delay: 5,
      stream: { write: (ch) => out.push(ch) },
    });
    const final = await handle.promise;
    assert.equal(final, 'Hi!');
    assert.equal(out.join(''), 'Hi!\n');

    assert.equal(fc.ui.prompt('Name?', 'dev'), 'answer:Name?:dev');
    assert.equal(fc.ui.confirm('Continue?'), true);
    fc.ui.alert('Heads up');

    // Without custom handlers in Node, dialogs should NOT throw or recurse infinitely
    const plain = createFlashConsole({ colors: false, writer: () => {} });
    assert.equal(plain.ui.prompt('Name?', 'fallback'), 'fallback');
    assert.equal(plain.ui.confirm('Sure?'), false);
    plain.ui.alert('Safe alert');
  });
});

describe('Developer Utilities', () => {
  it('validates, parses, clones, compares, and redacts data', () => {
    assert.equal(isValidJson('{"ok":true}'), true);
    assert.equal(isValidJson('{bad}'), false);
    assert.deepEqual(safeJsonParse('{"a":1}'), { a: 1 });
    assert.equal(safeJsonParse('{bad}', 'fallback'), 'fallback');

    const circular = { name: 'node' };
    circular.self = circular;
    assert.match(safeStringify(circular), /\[Circular\]/);
    assert.match(prettyJson({ a: 1 }), /\n {2}"a": 1\n/);

    const original = { a: 1, nested: { list: [1, 2], date: new Date('2026-01-01T00:00:00Z') } };
    const cloned = deepClone(original);
    assert.equal(deepEqual(original, cloned), true);
    cloned.nested.list.push(3);
    assert.equal(deepEqual(original, cloned), false);

    const redacted = redactSensitive({ user: 'bob', apiKey: 'secret123', nested: { password: 'pw' } });
    assert.equal(redacted.apiKey, '[REDACTED]');
    assert.equal(redacted.nested.password, '[REDACTED]');
    assert.equal(redacted.user, 'bob');

    assert.throws(() => exception('custom boom'), /custom boom/);
  });
});

describe('Browser Compatibility Simulation', () => {
  it('uses %c CSS formatting when running in a browser-like global environment', () => {
    const origWindow = globalThis.window;
    const origDocument = globalThis.document;
    const origNavigator = globalThis.navigator;

    const capturedCalls = [];
    const fakeConsole = {
      log: (...args) => capturedCalls.push(['log', args]),
      info: (...args) => capturedCalls.push(['info', args]),
      warn: (...args) => capturedCalls.push(['warn', args]),
      error: (...args) => capturedCalls.push(['error', args]),
      debug: (...args) => capturedCalls.push(['debug', args]),
      group: () => {},
      groupCollapsed: () => {},
      groupEnd: () => {},
      clear: () => {},
    };

    try {
      globalThis.window = { innerWidth: 1280, innerHeight: 720, outerWidth: 1280, outerHeight: 800, location: { href: 'https://example.test/' } };
      globalThis.document = { title: 'Flash Test' };
      Object.defineProperty(globalThis, 'navigator', {
        value: { appName: 'Netscape', appVersion: '5.0', userAgent: 'MockBrowser', platform: 'MacIntel', language: 'en-US', onLine: true },
        configurable: true,
      });

      const fc = createFlashConsole({
        colors: true,
        timestamps: false,
        console: fakeConsole,
      });

      fc.success('Browser ready');
      fc.log('Styled text', { color: 'white', background: 'blue', bold: true });

      assert.equal(capturedCalls.length, 2);
      assert.ok(capturedCalls[0][1][0].includes('%c'));
      assert.ok(capturedCalls[1][1].some((a) => typeof a === 'string' && a.includes('background: blue')));
      assert.equal(fc.debugger.windowInfo().documentTitle, 'Flash Test');
      assert.equal(fc.debugger.navigatorInfo().userAgent, 'MockBrowser');
    } finally {
      if (origWindow === undefined) delete globalThis.window;
      else globalThis.window = origWindow;

      if (origDocument === undefined) delete globalThis.document;
      else globalThis.document = origDocument;

      if (origNavigator === undefined) delete globalThis.navigator;
      else Object.defineProperty(globalThis, 'navigator', { value: origNavigator, configurable: true });
    }
  });
});
