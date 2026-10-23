import { mkdir, copyFile, cp, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

// Explicit allowlist: API keys, .env, development scripts and node_modules
// must never be included in the native application bundle.
const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
await mkdir(output, { recursive: true });
for (const name of ['index.html', 'app.js', 'theme.css', 'street-content.js']) {
  await copyFile(resolve(root, name), resolve(output, name));
}
await cp(resolve(root, 'assets'), resolve(output, 'assets'), { recursive: true });
async function check(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || /\.(?:key|pem|p12|pfx)$/i.test(entry.name)) {
      throw new Error('Private or hidden file detected in web bundle');
    }
    if (entry.isDirectory()) await check(resolve(directory, entry.name));
  }
}
await check(output);
console.log('Static web bundle ready in dist (no environment files).');
