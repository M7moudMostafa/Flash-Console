import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

mkdirSync(resolve(root, 'dist'), { recursive: true });
copyFileSync(resolve(root, 'types/index.d.ts'), resolve(root, 'dist/index.d.ts'));
console.log('Copied types/index.d.ts -> dist/index.d.ts');
