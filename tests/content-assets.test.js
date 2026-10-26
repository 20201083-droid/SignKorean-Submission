const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');

test('20 original generated street scenes and matching downloaded 은경 clips remain bundled', () => {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'street-content.js'),'utf8'),context);
  const catalog = context.window.SignKoreanStreet;
  const cards = catalog.filter(card=>card.imageSourceType==='ai_generated');
  const config = JSON.parse(fs.readFileSync(path.join(root,'typecast-audio.config.json'),'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(root,'assets/audio/manifest.json'),'utf8'));
  assert.equal(cards.length,20);
  assert.ok(catalog.length>=26);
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

test('six real photographs have matching verified provenance and unchanged local image bytes', () => {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'street-content.js'),'utf8'),context);
  const catalog = context.window.SignKoreanStreet;
  const photos = catalog.filter(card=>card.imageSourceType==='real_photo');
  const expected = {
    'real-oliveyoung':['OLIVE YOUNG','올리브영','en','shopping','brand_store'],
    'real-daiso':['daiso','다이소','en','shopping','brand_store'],
    'real-coffee-shop':['커피숍','커피숍','ko','food','place_culture'],
    'real-seoul-station':['서울역','서울역','ko','transport','place_culture'],
    'real-post-office':['우체국','우체국','ko','places','place_culture'],
    'real-restroom':['화장실','화장실','ko','places','place_culture']
  };
  assert.equal(photos.length,6);
  assert.equal(new Set(catalog.map(card=>card.id)).size,catalog.length);
  assert.equal(new Set(catalog.map(card=>card.image)).size,catalog.length);
  const hashes = new Set();
  for(const card of photos){
    assert.deepEqual([card.signText,card.ko,card.signLanguage,card.category,card.signType],expected[card.id]);
    assert.equal(card.physical,true);
    assert.equal(card.rightsVerified,true);
    assert.ok(card.imageCredit?.trim(),'photographer credit is required');
    assert.match(card.imageLicense,/^(?:CC BY(?:-SA)? 4\.0|CC0 1\.0)$/);
    assert.match(card.imageLicenseUrl,/^https:\/\/creativecommons\.org\//);
    assert.match(card.imageSourceUrl,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.match(card.imageOriginalUrl,/^https:\/\/upload\.wikimedia\.org\//);
    assert.ok(card.imageChanges?.trim(),'original or modified status must be explicit');
    assert.ok(card.imageCapturedAt&&card.imageVerifiedAt,'capture and verification information must be recorded');
    assert.ok(card.imageWidth>0&&card.imageHeight>0);
    assert.ok(context.window.SignKoreanImageAssets.includes(card.image));
    const bytes = fs.readFileSync(path.join(root,card.image));
    if(card.image.endsWith('.png'))assert.equal(bytes.subarray(1,4).toString(),'PNG');
    else assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff');
    const hash = crypto.createHash('sha256').update(bytes).digest('hex');
    hashes.add(hash);assert.equal(hash,card.imageSha256,'downloaded original bytes must match recorded checksum');
    assert.ok(card.translations.en.meaning?.trim());
    assert.ok(card.translations.en.placeType?.trim());
    assert.ok(card.translations.en.placeDescription?.trim());
  }
  assert.equal(hashes.size,6);
});
