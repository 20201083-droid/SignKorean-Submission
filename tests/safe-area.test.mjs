import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('Android safe areas use native env and Capacitor fallback without double counting',async()=>{
 const theme=await readFile(new URL('../theme.css',import.meta.url),'utf8');
 const learn=await readFile(new URL('../learn.css',import.meta.url),'utf8');
 const config=JSON.parse(await readFile(new URL('../capacitor.config.json',import.meta.url),'utf8'));
 assert.equal(config.plugins.SystemBars.insetsHandling,'css');
 assert.match(theme,/--app-bottom-inset:max\(env\(safe-area-inset-bottom,0px\),var\(--safe-area-inset-bottom,0px\)\)/);
 assert.match(theme,/\.bottom-tabs \.tab \{ min-height:48px/);
 assert.match(learn,/\.photo-first \.photo-controls button \{ min-height:48px/);
 assert.match(learn,/\.meaning-footer \{ padding-bottom:calc\(16px \+ var\(--app-bottom-inset\)\)/);
});
