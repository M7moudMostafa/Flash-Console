import flash, {
  createFlashConsole,
  createLogger,
  logger,
  FlashError,
  registerTheme,
  isValidJson,
  deepEqual,
  type LogEntry,
  type BenchmarkResult,
} from '../types/index.js';

logger.success('Application started successfully');
logger.info('Loading configuration', { env: 'production' });
logger.warn('Slow response');
logger.error('Failed to connect');

const custom = createFlashConsole({
  level: 'TRACE',
  namespace: 'api',
  format: 'pretty',
  showDuration: true,
  filter: (entry: LogEntry) => entry.level !== 'TRACE',
});

custom.table([
  { name: 'React', category: 'Frontend' },
  { name: 'Node.js', category: 'Backend' },
]);

const spinner = custom.createSpinner('Deploying...');
spinner.start().update('Almost done').succeed('Deployed!');

const bar = custom.createProgressBar({ total: 100, label: 'Upload' });
bar.start().increment(50).complete();

const err = new FlashError('Timeout reached', {
  code: 'ERR_TIMEOUT',
  category: 'TIMEOUT',
  context: { endpoint: '/api/v1/users' },
});
custom.captureError(err);

registerTheme('custom-test', {
  levels: {
    INFO: { icon: '>', label: 'INF', ansi: '', css: 'color: blue;' },
  },
});

const child = createLogger({ namespace: 'db' }).child('pool');
child.debug('Pool ready');

const benchPromise: Promise<BenchmarkResult> = flash.benchmark('noop', () => 1 + 1, { iterations: 5 });
void benchPromise;
void isValidJson('{"a":1}');
void deepEqual({ a: 1 }, { a: 1 });
