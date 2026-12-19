import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createLogger,
  createFlashConsole,
  ConfigManager,
  registerTheme,
  listThemes,
  stripAnsi,
} from '../src/index.js';

function createCapturingLogger(overrides = {}) {
  const lines = [];
  const logger = createLogger({
    colors: false,
    timestamps: false,
    writer: (text) => lines.push(text.trimEnd()),
    ...overrides,
  });
  return { logger, lines };
}

describe('ConfigManager validation', () => {
  it('validates invalid config options cleanly', () => {
    assert.throws(() => new ConfigManager('bad'), TypeError);
    assert.throws(() => new ConfigManager({ level: 'INVALID' }), RangeError);
    assert.throws(() => new ConfigManager({ format: 'xml' }), RangeError);
    assert.throws(() => new ConfigManager({ timestampFormat: 'bad' }), RangeError);
    assert.throws(() => new ConfigManager({ maxHistory: -5 }), RangeError);
    assert.throws(() => new ConfigManager({ maxDepth: 0 }), RangeError);
    assert.throws(() => new ConfigManager({ enabled: 'yes' }), TypeError);
    assert.throws(() => new ConfigManager({ filter: 123 }), TypeError);
  });

  it('supports enabling and disabling individual levels', () => {
    const cfg = new ConfigManager({ level: 'TRACE' });
    assert.equal(cfg.isLevelEnabled('DEBUG'), true);
    cfg.disableLevel('DEBUG');
    assert.equal(cfg.isLevelEnabled('DEBUG'), false);
    assert.equal(cfg.isLevelEnabled('INFO'), true);
    cfg.enableLevel('DEBUG');
    assert.equal(cfg.isLevelEnabled('DEBUG'), true);
  });
});

describe('FlashLogger core functionality', () => {
  it('logs all six levels when level is TRACE', () => {
    const { logger, lines } = createCapturingLogger({ level: 'TRACE' });
    logger.trace('t1');
    logger.debug('d1');
    logger.info('i1');
    logger.success('s1');
    logger.warn('w1');
    logger.error('e1');

    assert.equal(lines.length, 6);
    assert.match(lines[0], /TRACE.*t1/);
    assert.match(lines[1], /DEBUG.*d1/);
    assert.match(lines[2], /INFO.*i1/);
    assert.match(lines[3], /SUCCESS.*s1/);
    assert.match(lines[4], /WARN.*w1/);
    assert.match(lines[5], /ERROR.*e1/);
  });

  it('respects minimum log level and SILENT mode', () => {
    const { logger, lines } = createCapturingLogger({ level: 'WARN' });
    logger.debug('skip');
    logger.info('skip');
    logger.success('skip');
    logger.warn('keep warn');
    logger.error('keep error');
    assert.equal(lines.length, 2);

    logger.setLevel('SILENT');
    logger.error('should not log');
    assert.equal(lines.length, 2);
  });

  it('supports namespaces, prefixes, and child loggers sharing history', () => {
    const { logger, lines } = createCapturingLogger({
      namespace: 'app',
      prefix: '⚡',
    });
    const authLogger = logger.child('auth');
    const dbLogger = authLogger.scope('db');

    logger.info('boot');
    authLogger.info('login');
    dbLogger.success('connected');

    assert.equal(lines.length, 3);
    assert.match(lines[0], /⚡ \[app\] boot/);
    assert.match(lines[1], /⚡ \[app:auth\] login/);
    assert.match(lines[2], /⚡ \[app:auth:db\] connected/);
    assert.equal(logger.getHistory().length, 3);
    assert.throws(() => logger.child(''), TypeError);
  });

  it('outputs valid structured JSON in json format with redaction', () => {
    const { logger, lines } = createCapturingLogger({
      format: 'json',
      namespace: 'api',
      showDuration: true,
    });
    logger.info('user login', { user: 'alice', password: 'secret-value' });

    assert.equal(lines.length, 1);
    const parsed = JSON.parse(lines[0]);
    assert.equal(parsed.level, 'INFO');
    assert.equal(parsed.namespace, 'api');
    assert.equal(parsed.message, 'user login');
    assert.equal(parsed.data.user, 'alice');
    assert.equal(parsed.data.password, '[REDACTED]');
    assert.equal(typeof parsed.durationMs, 'number');
  });

  it('supports custom filters, transports, and conditional logging', () => {
    const { logger, lines } = createCapturingLogger({
      filter: (entry) => !entry.message.includes('ignore'),
    });

    const received = [];
    const unsubscribe = logger.addTransport((entry) => received.push(entry.message));

    logger.info('keep me');
    logger.info('please ignore me');
    logger.logIf(false, 'info', 'not logged');
    logger.logIf(true, 'warn', 'logged conditionally');
    logger.once('init-key', 'info', 'only once');
    logger.once('init-key', 'info', 'only once again');
    assert.equal(logger.assert(true, 'ok'), true);
    assert.equal(logger.assert(false, 'boom'), false);

    unsubscribe();
    logger.info('after unsubscribe');

    assert.equal(lines.length, 5);
    assert.deepEqual(received, [
      'keep me',
      'logged conditionally',
      'only once',
      'Assertion failed: boom',
    ]);
  });

  it('supports grouping, counters, and timers', () => {
    const { logger, lines } = createCapturingLogger();
    logger.group('Section A');
    logger.info('inside A');
    logger.groupCollapsed('Section B');
    logger.info('inside B');
    logger.groupEnd();
    logger.groupEnd();

    assert.match(lines[0], /▾ Section A/);
    assert.match(lines[1], /^ {2}/);
    assert.match(lines[2], /^ {2}▸ Section B/);
    assert.match(lines[3], /^ {4}/);

    assert.equal(logger.count('hits'), 1);
    assert.equal(logger.count('hits'), 2);
    assert.equal(logger.countReset('hits'), 0);
    assert.equal(logger.count('hits'), 1);

    logger.time('op');
    const elapsed = logger.timeEnd('op');
    assert.equal(typeof elapsed, 'number');
    assert.equal(logger.timeEnd('nonexistent'), null);
  });

  it('maintains bounded history and exports in all supported formats', () => {
    const { logger } = createCapturingLogger({ maxHistory: 3 });
    logger.info('m1');
    logger.warn('m2');
    logger.error('m3');
    logger.success('m4');

    const history = logger.getHistory();
    assert.equal(history.length, 3);
    assert.equal(history[0].message, 'm2');
    assert.equal(logger.getHistory({ level: 'ERROR' }).length, 1);
    assert.equal(logger.getHistory({ search: 'm4' }).length, 1);

    const json = JSON.parse(logger.exportLogs('json'));
    assert.equal(json.length, 3);

    const ndjsonLines = logger.exportLogs('ndjson').split('\n');
    assert.equal(ndjsonLines.length, 3);

    const csv = logger.exportLogs('csv');
    assert.match(csv, /^timestamp,level,namespace,message,durationMs/);

    const md = logger.exportLogs('markdown');
    assert.match(md, /\| Timestamp \| Level \|/);

    const txt = logger.exportLogs('text');
    assert.match(txt, /WARN m2/);

    assert.throws(() => logger.exportLogs('yaml'), RangeError);

    logger.clearHistory();
    assert.equal(logger.getHistory().length, 0);
  });

  it('supports custom themes and ANSI color rendering', () => {
    registerTheme('brand', {
      levels: {
        INFO: { icon: '★', label: 'BRAND', ansi: '\x1b[36m', css: 'color: cyan;' },
      },
    });
    assert.ok(listThemes().includes('brand'));

    const lines = [];
    const fc = createFlashConsole({
      theme: 'brand',
      colors: true,
      timestamps: false,
      writer: (t) => lines.push(t.trimEnd()),
    });
    fc.info('hello theme');
    assert.ok(lines[0].includes('\x1b['));
    assert.match(stripAnsi(lines[0]), /★ BRAND hello theme/);
  });
});
