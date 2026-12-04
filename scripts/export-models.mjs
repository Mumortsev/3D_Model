import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = join(root, 'node_modules', 'forma-3d', 'bin', 'forma.mjs');
const files = readdirSync(join(root, 'models')).filter(file => file.endsWith('.forma')).sort();
mkdirSync(join(root, 'exports'), { recursive: true });

for (const file of files) {
  const name = basename(file, '.forma');
  execFileSync(process.execPath, [
    cli, 'eval', '--strict', '--scene', '--view', 'iso', '--size', '768',
    '--out', `exports/${name}.glb`, '--render', `exports/${name}.png`, `models/${file}`,
  ], { cwd: root, stdio: 'inherit' });
}
