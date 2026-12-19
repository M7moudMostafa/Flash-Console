import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

describe('Built Package Exports (ESM, CJS, Types)', () => {
  it('validates package.json identity and dist artifacts', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'flash-console');
    assert.equal(pkg.version, '2.0.0');
    assert.equal(existsSync(resolve(root, 'dist/flash-console.es.js')), true);
    assert.equal(existsSync(resolve(root, 'dist/flash-console.cjs')), true);
    assert.equal(existsSync(resolve(root, 'dist/flash-console.umd.js')), true);
    assert.equal(existsSync(resolve(root, 'dist/index.d.ts')), true);
  });

  it('imports and executes ESM bundle cleanly', async () => {
    const esm = await import(resolve(root, 'dist/flash-console.es.js'));
    assert.equal(typeof esm.createFlashConsole, 'function');
    assert.equal(typeof esm.createLogger, 'function');
    assert.equal(typeof esm.logger.success, 'function');
    assert.equal(typeof esm.logger.table, 'function');
    assert.equal(typeof esm.default.info, 'function');

    const lines = [];
    const fc = esm.createFlashConsole({ colors: false, timestamps: false, writer: (t) => lines.push(t.trim()) });
    fc.success('esm works');
    assert.match(lines[0], /esm works/);
  });

  it('requires and executes CommonJS bundle cleanly', () => {
    const require = createRequire(import.meta.url);
    const cjs = require(resolve(root, 'dist/flash-console.cjs'));
    assert.equal(typeof cjs.createFlashConsole, 'function');
    assert.equal(typeof cjs.logger.success, 'function');
    assert.equal(typeof cjs.FlashError, 'function');

    const lines = [];
    const fc = cjs.createFlashConsole({ colors: false, timestamps: false, writer: (t) => lines.push(t.trim()) });
    fc.info('cjs works');
    assert.match(lines[0], /cjs works/);
  });
});
