import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
test('Android web bundle contains offline media but no development files or credentials', async () => {
  execFileSync(process.execPath, ['scripts/build-web.mjs'], { cwd: root });
  assert.deepEqual((await readdir(resolve(root, 'dist'))).sort(),
    ['app.js', 'assets', 'i18n.js', 'index.html', 'learn.css', 'street-content.js', 'theme.css']);
  const photos = await readdir(resolve(root, 'dist/assets/street'));
  const clips = await readdir(resolve(root, 'dist/assets/audio/eunkyeong'));
  assert.equal(photos.filter(name => name.endsWith('.png')).length, 21);
  assert.equal(photos.filter(name => name.endsWith('.jpg')).length, 5);
  assert.equal(photos.filter(name => name.endsWith('.svg')).length,0,'withdrawn SVG files must not remain in an existing build directory');
  assert.ok(!(await readFile(resolve(root,'dist/street-content.js'),'utf8')).includes('lesson-food-010'));
  assert.equal(clips.filter(name => name.endsWith('.mp3')).length, 20);
  const config = JSON.parse(await readFile(resolve(root, 'capacitor.config.json'), 'utf8'));
  assert.equal(config.webDir, 'dist');
  assert.equal(config.appId, 'com.signkorean.app');
  assert.equal(config.server, undefined, 'native app must load bundled files, not an external server');
  for (const file of ['index.html', 'app.js', 'theme.css', 'learn.css', 'street-content.js', 'i18n.js']) {
    assert.equal(await readFile(resolve(root, 'dist', file), 'utf8'),
      await readFile(resolve(root, file), 'utf8'));
  }
});
