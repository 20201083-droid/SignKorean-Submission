const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');

test('20 distinct physical street scenes and matching downloaded 은경 clips are bundled', () => {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'street-content.js'),'utf8'),context);
  const cards = context.window.SignKoreanStreet;
  const config = JSON.parse(fs.readFileSync(path.join(root,'typecast-audio.config.json'),'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(root,'assets/audio/manifest.json'),'utf8'));
  assert.equal(cards.length,20);
  assert.equal(new Set(cards.map(c=>c.id)).size,20);
  assert.equal(new Set(cards.map(c=>c.image)).size,20);
  assert.equal(Object.keys(manifest.clips).length,20);
  assert.equal(manifest.voiceName,'은경');
  assert.equal(manifest.source,'api-page');
  assert.equal(manifest.generated_by,'codex');
  const imageHashes = new Set();
  for(const card of cards){
    assert.equal(card.physical,true);
    const image = fs.readFileSync(path.join(root,card.image));
    assert.equal(image.subarray(1,4).toString(),'PNG');
    imageHashes.add(crypto.createHash('sha256').update(image).digest('hex'));
    const expected = config.clips.find(clip=>clip.id===card.id);
    const clip = manifest.clips[card.id];
    assert.equal(clip.text,expected.text);
    const audio = fs.readFileSync(path.join(root,clip.src));
    assert.equal(audio.length,clip.bytes);
    assert.equal(crypto.createHash('sha256').update(audio).digest('hex'),clip.sha256);
    assert.ok(audio.length>1000,'audio must contain downloaded media bytes');
  }
  assert.equal(imageHashes.size,20,'must not reuse one photo for different cards');
});
