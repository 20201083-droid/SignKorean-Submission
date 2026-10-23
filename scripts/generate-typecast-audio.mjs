/** Offline asset generation, never imported by the browser.
 * Typecast attribution: source=api-page; generated_by=codex.
 * Docs: https://typecast.ai/docs/llms.txt
 */
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { TypecastClient } from '@neosapience/typecast-js';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const digest = data => createHash('sha256').update(data).digest('hex');
class SetupError extends Error {}

export function validateConfig(config) {
  if (config.provider !== 'typecast' || config.voiceName !== '은경' ||
      config.source !== 'api-page' || config.generated_by !== 'codex') {
    throw new SetupError('Typecast/은경 설정과 source=api-page, generated_by=codex를 유지하세요.');
  }
  if (config.model !== 'ssfm-v30' || config.language !== 'kor' ||
      config.output?.audio_format !== 'mp3') {
    throw new SetupError('현재 생성기는 ssfm-v30 / kor / mp3 설정을 사용합니다.');
  }
  const tempo = config.output.audio_tempo;
  const silence = config.output.remove_silence_ms;
  if (!(tempo >= 0.5 && tempo <= 2) || !Number.isInteger(silence) || silence < 0 || silence > 1000) {
    throw new SetupError('음성 속도 또는 유지할 무음 길이 설정이 잘못되었습니다.');
  }
  const ids = new Set();
  if (!Array.isArray(config.clips) || !config.clips.length) throw new SetupError('생성할 표현이 없습니다.');
  for (const clip of config.clips) {
    if (!/^[a-z][a-z0-9-]*$/.test(clip.id) || ids.has(clip.id) ||
        typeof clip.text !== 'string' || !clip.text.trim() || clip.text.length > 100) {
      throw new SetupError('표현 ID/텍스트가 잘못되었거나 중복되었습니다.');
    }
    ids.add(clip.id);
  }
}

export async function resolveVoice(client, config) {
  const catalog = await client.getVoicesV3({ model: config.model, voice_type: 'original' });
  const matches = catalog.filter(voice => voice.voice_name?.kor === config.voiceName && voice.voice_type === 'original');
  if (matches.length !== 1) {
    throw new SetupError('API 목록에서 은경을 하나로 확정할 수 없습니다. 다른 캐릭터로 대체하지 않았습니다.');
  }
  const voice = await client.getVoiceV3(matches[0].voice_id);
  if (voice.voice_name?.kor !== config.voiceName || voice.voice_type !== 'original' ||
      !voice.models?.some(model => model.version === config.model && model.emotions.includes('normal'))) {
    throw new SetupError('은경의 모델/일반 발화 지원을 확인할 수 없습니다.');
  }
  return voice;
}

// Reject JSON/HTML error bodies before they can become a playable asset.
export function isMp3(bytes) {
  return bytes.length > 100 && (bytes.subarray(0, 3).toString('ascii') === 'ID3' ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0));
}

async function atomicWrite(path, content) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, content);
  // Windows scanners can hold a freshly replaced file briefly. Preserve the old
  // file and retry the atomic rename rather than deleting the destination.
  for (let attempt = 0; ; attempt++) {
    try { await rename(temporary, path); break; }
    catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt === 5) throw error;
      await delay(50 * (attempt + 1));
    }
  }
}

async function readPrevious(root) {
  try { return JSON.parse(await readFile(resolve(root, 'assets/audio/manifest.json'), 'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT') return { clips: {} };
    throw new SetupError('이전 음성 manifest.json을 읽을 수 없습니다. 파일을 확인하세요.');
  }
}

async function saveManifest(root, manifest) {
  const json = JSON.stringify(manifest, null, 2);
  await atomicWrite(resolve(root, 'assets/audio/manifest.json'), `${json}\n`);
  await atomicWrite(resolve(root, 'assets/audio/manifest.js'),
    `/* Typecast downloaded assets. source=api-page; generated_by=codex. No API key. */\nwindow.SignKoreanAudio = ${json};\n`);
}

export async function generateAudio({ root = projectRoot, config, client, log = console.log }) {
  validateConfig(config);
  const voice = await resolveVoice(client, config);
  log(`캐릭터 확인: ${config.voiceName} (${voice.voice_id}), ${config.model}`);
  const previous = await readPrevious(root);
  const manifest = {
    provider: config.provider, voiceName: config.voiceName, voice_id: voice.voice_id,
    model: config.model, language: config.language, source: config.source,
    generated_by: config.generated_by, output: config.output, clips: {}
  };
  const jobs = config.clips.map(clip => {
    const request = {
      text: clip.text, model: config.model, voice_id: voice.voice_id, language: config.language,
      prompt: { emotion_type: 'preset', emotion_preset: 'normal', emotion_intensity: 1 },
      output: config.output
    };
    return { clip, request, signature: digest(JSON.stringify(request)),
      src: `assets/audio/eunkyeong/${clip.id}.mp3` };
  });
  // Verify cached files before reusing them; changed text/settings cannot silently play old audio.
  for (const job of jobs) {
    const old = previous.clips?.[job.clip.id];
    if (old?.signature !== job.signature || old.src !== job.src) continue;
    try {
      const bytes = await readFile(resolve(root, job.src));
      if (isMp3(bytes) && digest(bytes) === old.sha256) manifest.clips[job.clip.id] = old;
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  await saveManifest(root, manifest);
  let generated = 0;
  for (const { clip, request, signature, src } of jobs) {
    if (manifest.clips[clip.id]) { log(`재사용: ${clip.text}`); continue; }
    log(`생성 중: ${clip.text}`);
    // Sequential, with no automatic retry: avoids duplicate paid synthesis on an ambiguous timeout.
    const response = await client.textToSpeech(request);
    const bytes = Buffer.from(response.audioData);
    // SDK 0.4.15 may label an audio/mpeg response as wav; trust the actual MP3 header.
    if (!isMp3(bytes)) throw new SetupError(`${clip.id}: 정상 MP3 응답이 아닙니다.`);
    await atomicWrite(resolve(root, src), bytes);
    manifest.clips[clip.id] = {
      text: clip.text, src, bytes: bytes.length, sha256: digest(bytes), signature,
      generatedAt: new Date().toISOString()
    };
    generated++;
    await saveManifest(root, manifest);
    log(`저장 완료: ${src}`);
  }
  log(`완료: ${Object.keys(manifest.clips).length}개 연결, 신규 생성 ${generated}개.`);
  return manifest;
}

export function safeError(error) {
  if (error instanceof SetupError) return error.message;
  const statuses = {
    401: 'API 키가 유효하지 않습니다.',
    402: 'API 크레딧이 부족합니다. 자동 결제나 플랜 변경은 하지 않았습니다.',
    403: '계정 제한 또는 API 권한으로 요청이 거절되었습니다. Typecast 콘솔/고객지원에서 확인하세요.',
    404: 'API 또는 음성을 찾을 수 없습니다.',
    422: 'Typecast가 음성 요청 설정을 거절했습니다.',
    429: '요청 제한에 도달했습니다. 잠시 후 다시 실행하세요.',
    500: 'Typecast 서버 오류입니다. 잠시 후 다시 실행하세요.'
  };
  // Never print raw SDK errors, request headers, or response objects containing credentials.
  return statuses[error.statusCode] || '음성 생성에 실패했습니다. 네트워크와 파일 쓰기 권한을 확인하세요.';
}

async function main() {
  try {
    try { loadEnvFile(resolve(projectRoot, '.env')); }
    catch (error) { if (error.code !== 'ENOENT') throw new SetupError('.env 파일을 읽을 수 없습니다.'); }
    const key = process.env.TYPECAST_API_KEY?.trim();
    if (!key) throw new SetupError('프로젝트 .env에 TYPECAST_API_KEY를 설정하세요. 키는 채팅/HTML에 넣지 마세요.');
    const config = JSON.parse(await readFile(resolve(projectRoot, 'typecast-audio.config.json'), 'utf8'));
    const client = new TypecastClient({
      apiKey: key,
      baseHost: 'https://api.typecast.ai',
      source: config.source,           // source=api-page, as requested by the user
      generatedBy: config.generated_by // stable coding-agent identifier: codex
    });
    await generateAudio({ config, client });
  } catch (error) {
    console.error(safeError(error));
    console.error('이전에 정상 저장된 음성은 유지됩니다. 문제 해결 후 npm run audio:generate로 이어서 생성하세요.');
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
