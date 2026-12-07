import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const command = process.argv[2] === 'build' ? 'build' : 'dev';
const result = spawnSync(process.execPath, [vite, command, ...process.argv.slice(3)], { stdio: 'inherit', env: { ...process.env, VITE_STOREFRONT_DEMO: '1' } });
process.exit(result.status ?? 1);
