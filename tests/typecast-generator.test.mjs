import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import {
  generateAudio, isMp3, resolveVoice, safeError, validateConfig,
} from '../scripts/generate-typecast-audio.mjs';

// Offline tests: no .env access, real API client construction, or network requests.
const sourceConfig = JSON.parse(await readFile(new URL('../typecast-audio.config.json', import.meta.url), 'utf8'));
const config = () => ({ ...structuredClone(sourceConfig), clips: structuredClone(sourceConfig.clips.slice(0, 3)) });
const voice = () => ({
  voice_id: 'tc_fixture_eunkyeong',
  voice_name: { kor: '은경', eng: 'Eunkyeong' },
  voice_type: 'original',
  models: [{ version: 'ssfm-v30', emotions: ['normal'] }],
});
const mp3 = (seed = 0) => Buffer.concat([Buffer.from('ID3'), Buffer.alloc(253, seed)]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function fakeClient(options = {}) {
  const calls = { list: [], detail: [], synthesize: [] };
  return {
    calls,
    async getVoicesV3(filters) {
      calls.list.push(filters);
      return options.catalog ?? [
        { ...voice(), voice_id: 'tc_unrelated', voice_name: { kor: '다른 캐릭터' } },
        voice(),
        { ...voice(), voice_id: 'tc_custom_name_collision', voice_type: 'custom' },
      ];
    },
    async getVoiceV3(id) { calls.detail.push(id); return options.detail ?? voice(); },
    async textToSpeech(request) {
      calls.synthesize.push(structuredClone(request));
      if (options.synthesize) return options.synthesize(request, calls.synthesize.length);
      return { audioData: mp3(calls.synthesize.length), format: 'mp3' };
    },
  };
}

async function temporaryRoot(t) {
  const root = await mkdtemp(join(tmpdir(), 'signkorean-audio-test-'));
  t.after(async () => {
    // Only remove the exact mkdtemp-created test directory beneath the OS temp directory.
    assert.ok(resolve(root).startsWith(`${resolve(tmpdir())}${sep}signkorean-audio-test-`));
    await rm(root, { recursive: true, force: true });
  });
  return root;
}
const silent = () => {};
const readManifest = async root => JSON.parse(await readFile(join(root, 'assets/audio/manifest.json'), 'utf8'));

test('configuration accepts current attribution and rejects unsafe, duplicate or empty clip IDs/text', () => {
  assert.doesNotThrow(() => validateConfig(sourceConfig));
  for (const id of ['../escape', '/absolute', 'C:\\escape', 'with space', '', 'UPPER', 'a/b']) {
    const invalid = config();
    invalid.clips[0].id = id;
    assert.throws(() => validateConfig(invalid), /ID\/텍스트/);
  }
  const duplicate = config();
  duplicate.clips[1].id = duplicate.clips[0].id;
  assert.throws(() => validateConfig(duplicate), /중복/);
  for (const text of ['', '   ', '가'.repeat(101), null]) {
    const invalid = config();
    invalid.clips[0].text = text;
    assert.throws(() => validateConfig(invalid), /텍스트/);
  }
  for (const field of ['provider', 'voiceName', 'source', 'generated_by']) {
    assert.throws(() => validateConfig({ ...config(), [field]: 'unexpected' }), /설정/);
  }
});

test('voice selection uses exact original 은경 and verifies the detail model', async () => {
  const client = fakeClient();
  assert.deepEqual(await resolveVoice(client, config()), voice());
  assert.deepEqual(client.calls.list, [{ model: 'ssfm-v30', voice_type: 'original' }]);
  assert.deepEqual(client.calls.detail, ['tc_fixture_eunkyeong']);
  assert.equal(client.calls.synthesize.length, 0);
});

test('missing, approximate, custom-only and duplicate 은경 candidates fail without substitution', async () => {
  for (const catalog of [
    [],
    [{ ...voice(), voice_name: { kor: '은경2' } }],
    [{ ...voice(), voice_type: 'custom' }],
    [voice(), { ...voice(), voice_id: 'tc_duplicate' }],
  ]) {
    const client = fakeClient({ catalog });
    await assert.rejects(resolveVoice(client, config()), /다른 캐릭터로 대체하지 않았습니다/);
    assert.equal(client.calls.detail.length, 0);
    assert.equal(client.calls.synthesize.length, 0);
  }
});

test('voice detail must confirm name, original type, requested model and normal emotion', async () => {
  for (const detail of [
    { ...voice(), voice_name: { kor: '다른 이름' } },
    { ...voice(), voice_type: 'custom' },
    { ...voice(), models: [{ version: 'ssfm-v21', emotions: ['normal'] }] },
    { ...voice(), models: [{ version: 'ssfm-v30', emotions: ['happy'] }] },
    { ...voice(), models: [] },
  ]) {
    const client = fakeClient({ detail });
    await assert.rejects(resolveVoice(client, config()), /모델\/일반 발화/);
    assert.equal(client.calls.synthesize.length, 0);
  }
});

test('downloaded MP3 bytes and both manifests preserve attribution and frontend source paths', async t => {
  const root = await temporaryRoot(t);
  const settings = config();
  const client = fakeClient();
  const result = await generateAudio({ root, config: settings, client, log: silent });
  assert.deepEqual(await readManifest(root), result);
  assert.equal(result.source, 'api-page');
  assert.equal(result.generated_by, 'codex');
  assert.equal(result.provider, 'typecast');
  assert.equal(result.voiceName, '은경');
  assert.equal(result.voice_id, voice().voice_id);
  assert.deepEqual(Object.keys(result.clips), settings.clips.map(clip => clip.id));
  for (const [index, clip] of settings.clips.entries()) {
    const entry = result.clips[clip.id];
    assert.equal(entry.text, clip.text);
    assert.equal(entry.src, `assets/audio/eunkyeong/${clip.id}.mp3`);
    const bytes = await readFile(join(root, entry.src));
    assert.deepEqual(bytes, mp3(index + 1));
    assert.equal(entry.bytes, bytes.length);
    assert.equal(entry.sha256, sha(bytes));
    assert.match(entry.signature, /^[a-f0-9]{64}$/);
    assert.ok(Number.isFinite(Date.parse(entry.generatedAt)));
    assert.deepEqual(client.calls.synthesize[index], {
      text: clip.text, model: 'ssfm-v30', voice_id: voice().voice_id, language: 'kor',
      prompt: { emotion_type: 'preset', emotion_preset: 'normal', emotion_intensity: 1 },
      output: settings.output,
    });
  }
  const browser = { window: {} };
  vm.runInNewContext(await readFile(join(root, 'assets/audio/manifest.js'), 'utf8'), browser);
  assert.deepEqual(JSON.parse(JSON.stringify(browser.window.SignKoreanAudio)), result);
});

test('a second run reuses validated cached bytes without paid synthesis requests', async t => {
  const root = await temporaryRoot(t);
  const first = await generateAudio({ root, config: config(), client: fakeClient(), log: silent });
  const secondClient = fakeClient({ synthesize() { throw new Error('Cache should avoid synthesis'); } });
  const second = await generateAudio({ root, config: config(), client: secondClient, log: silent });
  assert.equal(secondClient.calls.synthesize.length, 0);
  assert.deepEqual(second, first);
});

test('changed text regenerates only the changed clip', async t => {
  const root = await temporaryRoot(t);
  const settings = config();
  const first = await generateAudio({ root, config: settings, client: fakeClient(), log: silent });
  settings.clips[0].text = '포장해 주세요';
  const client = fakeClient({ synthesize: async () => ({ audioData: mp3(99), format: 'mp3' }) });
  const second = await generateAudio({ root, config: settings, client, log: silent });
  assert.deepEqual(client.calls.synthesize.map(request => request.text), ['포장해 주세요']);
  assert.equal(second.clips.takeout.text, '포장해 주세요');
  assert.notEqual(second.clips.takeout.signature, first.clips.takeout.signature);
  assert.notEqual(second.clips.takeout.sha256, first.clips.takeout.sha256);
  assert.deepEqual(second.clips.open, first.clips.open);
  assert.deepEqual(second.clips.self, first.clips.self);
});

test('a corrupted cached asset is regenerated, not silently reused', async t => {
  const root = await temporaryRoot(t);
  const first = await generateAudio({ root, config: config(), client: fakeClient(), log: silent });
  await writeFile(join(root, first.clips.open.src), mp3(200));
  const client = fakeClient();
  await generateAudio({ root, config: config(), client, log: silent });
  assert.deepEqual(client.calls.synthesize.map(request => request.text), ['영업 중']);
});

test('partial failure persists only successful clips and the next run resumes missing clips', async t => {
  const root = await temporaryRoot(t);
  const client = fakeClient({ synthesize: async (_request, count) => {
    if (count === 2) throw Object.assign(new Error('fixture failure'), { statusCode: 429 });
    return { audioData: mp3(count), format: 'mp3' };
  } });
  await assert.rejects(generateAudio({ root, config: config(), client, log: silent }), /fixture failure/);
  assert.equal(client.calls.synthesize.length, 2);
  const partial = await readManifest(root);
  assert.deepEqual(Object.keys(partial.clips), ['takeout']);
  await assert.rejects(readFile(join(root, 'assets/audio/eunkyeong/open.mp3')), { code: 'ENOENT' });
  const resumeClient = fakeClient();
  const resumed = await generateAudio({ root, config: config(), client: resumeClient, log: silent });
  assert.deepEqual(resumeClient.calls.synthesize.map(request => request.text), ['영업 중', '셀프']);
  assert.deepEqual(resumed.clips.takeout, partial.clips.takeout);
  assert.equal(Object.keys(resumed.clips).length, 3);
});

test('non-MP3 responses never become playable files or manifest entries', async t => {
  for (const response of [
    { audioData: Buffer.from('{"error":"not audio"}'.repeat(20)), format: 'mp3' },
    { audioData: Buffer.from('<html>Error</html>'.repeat(20)), format: 'mp3' },
    { audioData: Buffer.from('RIFF0000WAVE'.repeat(20)), format: 'wav' },
    { audioData: Buffer.from('ID3'), format: 'mp3' },
  ]) {
    const root = await temporaryRoot(t);
    const client = fakeClient({ synthesize: async () => response });
    await assert.rejects(generateAudio({ root, config: config(), client, log: silent }), /정상 MP3 응답이 아닙니다/);
    assert.deepEqual((await readManifest(root)).clips, {});
    await assert.rejects(readFile(join(root, 'assets/audio/eunkyeong/takeout.mp3')), { code: 'ENOENT' });
  }
  assert.equal(isMp3(mp3()), true);
  assert.equal(isMp3(Buffer.concat([Buffer.from([0xff, 0xfb]), Buffer.alloc(120)])), true);
  assert.equal(isMp3(Buffer.alloc(200)), false);
});

test('MP3 bytes are accepted when the SDK mislabels an audio/mpeg response as wav', async t => {
  const root = await temporaryRoot(t);
  const client = fakeClient({ synthesize: async () => ({ audioData: mp3(), format: 'wav' }) });
  const manifest = await generateAudio({ root, config: config(), client, log: silent });
  assert.equal(Object.keys(manifest.clips).length, 3);
  assert.equal(isMp3(await readFile(join(root, manifest.clips.takeout.src))), true);
});

test('safeError reports useful status messages without raw SDK secrets', () => {
  const secret = 'fixture-key-not-a-real-credential';
  for (const statusCode of [401, 402, 403, 404, 422, 429, 500, 502, undefined]) {
    const raw = Object.assign(new Error(`Request failed with ${secret}`), {
      statusCode, headers: { 'X-API-KEY': secret }, response: { data: secret },
    });
    const output = safeError(raw);
    assert.equal(typeof output, 'string');
    assert.ok(output.length > 0);
    assert.ok(!output.includes(secret));
    assert.ok(!output.includes('X-API-KEY'));
    assert.ok(!output.includes('Request failed'));
  }
  assert.match(safeError({ statusCode: 401 }), /키가 유효하지/);
  assert.match(safeError({ statusCode: 402 }), /크레딧/);
  assert.match(safeError({ statusCode: 429 }), /요청 제한/);
  try { validateConfig({ ...config(), source: 'invalid' }); }
  catch (error) { assert.match(safeError(error), /source=api-page/); }
});
