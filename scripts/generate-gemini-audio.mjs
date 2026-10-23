/** Download complete Gemini Flash TTS responses, encode and save local MP3 assets.
 * Non-streaming REST API: https://ai.google.dev/gemini-api/docs/speech-generation
 * This Node-only script is never imported by the browser.
 */
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { Mp3Encoder } from '@breezystack/lamejs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const hash = value => createHash('sha256').update(value).digest('hex');
class SetupError extends Error {}

export function validateSettings(config, clips) {
  if (config.provider !== 'gemini' || !/^gemini-[a-z0-9.-]*flash[a-z0-9.-]*tts$/.test(config.model) ||
      !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(config.voiceName) ||
      config.language !== 'ko-KR' || config.sampleRate !== 24000 ||
      typeof config.style !== 'string' || !config.style.trim() || config.style.length > 2000) {
    throw new SetupError('Gemini Flash TTS 모델·목소리·한국어·24kHz 설정을 확인하세요.');
  }
  const ids = new Set();
  if (!Array.isArray(clips) || !clips.length) throw new SetupError('생성할 표현이 없습니다.');
  for (const clip of clips) {
    if (!/^[a-z][a-z0-9-]*$/.test(clip.id) || ids.has(clip.id) ||
        typeof clip.text !== 'string' || !clip.text.trim() || clip.text.length > 100) {
      throw new SetupError('표현 ID 또는 텍스트가 잘못되었거나 중복되었습니다.');
    }
    ids.add(clip.id);
  }
}

export function buildRequest(config, text) {
  return {
    model: config.model,
    input: [{ type: 'user_input', content: [{
      type: 'text', text,
      annotations: [{ type: 'speech_metadata', style: config.style }]
    }] }],
    response_format: { type: 'audio', mime_type: 'audio/wav', sample_rate: config.sampleRate },
    generation_config: { speech_config: [{ voice: config.voiceName }] }
  };
}

export function inspectWav(bytes, expectedRate = 24000) {
  if (bytes.length < 44 || bytes.toString('ascii', 0, 4) !== 'RIFF' ||
      bytes.toString('ascii', 8, 12) !== 'WAVE') throw new SetupError('정상 WAV 응답이 아닙니다.');
  let format, dataLength = 0;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const id = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + length > bytes.length) throw new SetupError('불완전한 WAV 응답입니다.');
    if (id === 'fmt ' && length >= 16) {
      format = { encoding: bytes.readUInt16LE(start), channels: bytes.readUInt16LE(start + 2),
        rate: bytes.readUInt32LE(start + 4), bits: bytes.readUInt16LE(start + 14) };
    }
    if (id === 'data') dataLength += length;
    offset = start + length + (length % 2);
  }
  if (!format || format.encoding !== 1 || ![1, 2].includes(format.channels) || format.bits !== 16 ||
      format.rate !== expectedRate || !dataLength || dataLength % (format.channels * 2)) {
    throw new SetupError('재생 가능한 24kHz PCM16 WAV가 아닙니다.');
  }
  return { sampleRate: format.rate, channels: format.channels,
    durationSeconds: dataLength / (format.rate * format.channels * 2) };
}

export function extractAudio(response) {
  if (response.status && response.status !== 'completed') throw new SetupError('Gemini 음성 생성이 완료되지 않았습니다.');
  const blocks = (response.steps || []).filter(step => step.type === 'model_output')
    .flatMap(step => step.content || []).filter(item => item.type === 'audio' && item.data);
  const block = blocks.at(-1);
  if (!block || (block.mime_type && !['audio/wav', 'audio/x-wav', 'audio/wave'].includes(block.mime_type)) ||
      typeof block.data !== 'string' || !/^[A-Za-z0-9+/\s]*={0,2}$/.test(block.data)) {
    throw new SetupError('Gemini가 WAV 음성 데이터를 반환하지 않았습니다.');
  }
  const bytes = Buffer.from(block.data, 'base64');
  inspectWav(bytes);
  return bytes;
}

export function isMp3(bytes) {
  return bytes.length>100 && (bytes.toString('ascii',0,3)==='ID3' ||
    (bytes[0]===0xff && (bytes[1]&0xe0)===0xe0));
}

export function encodeWavToMp3(bytes) {
  const info=inspectWav(bytes),chunks=[];
  for(let offset=12;offset+8<=bytes.length;){
    const length=bytes.readUInt32LE(offset+4),start=offset+8;
    if(bytes.toString('ascii',offset,offset+4)==='data')chunks.push(bytes.subarray(start,start+length));
    offset=start+length+(length%2);
  }
  const pcm=Buffer.concat(chunks),frames=pcm.length/(info.channels*2);
  const channels=Array.from({length:info.channels},()=>new Int16Array(frames));
  for(let i=0;i<frames;i++)for(let c=0;c<info.channels;c++)channels[c][i]=pcm.readInt16LE((i*info.channels+c)*2);
  const encoder=new Mp3Encoder(info.channels,info.sampleRate,128),encoded=[];
  for(let i=0;i<frames;i+=1152){
    const chunk=encoder.encodeBuffer(channels[0].subarray(i,i+1152),channels[1]?.subarray(i,i+1152));
    if(chunk.length)encoded.push(Buffer.from(chunk));
  }
  const tail=encoder.flush();if(tail.length)encoded.push(Buffer.from(tail));
  const mp3=Buffer.concat(encoded);
  if(!isMp3(mp3))throw new SetupError('MP3 변환에 실패했습니다.');
  return mp3;
}

export function createSynthesizer(apiKey, fetchImpl = fetch) {
  return async request => {
    const response = await fetchImpl(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(request), signal: AbortSignal.timeout(120000)
    });
    if (!response.ok) {
      let reason;
      try {
        const body=await response.json(),message=body.error?.message||body.message||'';
        if(message.includes('Your project has been denied access'))reason='PROJECT_ACCESS_DENIED';
      }catch(_){}
      throw Object.assign(new Error('Gemini request rejected'), { status: response.status, reason });
    }
    return extractAudio(await response.json());
  };
}

async function atomicWrite(path, content) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, content);
  for (let attempt = 0; ; attempt++) {
    try { await rename(temporary, path); break; }
    catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt === 5) throw error;
      await delay(50 * (attempt + 1));
    }
  }
}

async function saveManifest(root, manifest) {
  const json = JSON.stringify(manifest, null, 2);
  await atomicWrite(resolve(root, 'assets/audio/gemini-manifest.json'), `${json}\n`);
  await atomicWrite(resolve(root, 'assets/audio/gemini-manifest.js'),
    `/* Downloaded Gemini Flash TTS files. No API credentials. */\nwindow.SignKoreanGeminiAudio = ${json};\n`);
}

export async function generateGeminiAudio({ root = projectRoot, config, clips, synthesize, log = console.log }) {
  validateSettings(config, clips);
  let previous = { clips: {} };
  try { previous = JSON.parse(await readFile(resolve(root, 'assets/audio/gemini-manifest.json'), 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw new SetupError('이전 Gemini manifest를 읽을 수 없습니다.'); }
  const manifest = { provider: 'gemini', model: config.model, voiceName: config.voiceName, format:'mp3', bitrateKbps:128,
    language: config.language, sampleRate: config.sampleRate, style: config.style, clips: {} };
  const jobs = clips.map(clip => {
    const request = buildRequest(config, clip.text);
    return { clip, request, signature: hash(JSON.stringify({request,format:'mp3',bitrateKbps:128})), src: `assets/audio/gemini-flash/${clip.id}.mp3` };
  });
  for (const job of jobs) {
    const old = previous.clips?.[job.clip.id];
    if (old?.signature !== job.signature || old.src !== job.src) continue;
    try {
      const bytes = await readFile(resolve(root, job.src));
      if (isMp3(bytes) && hash(bytes) === old.sha256) manifest.clips[job.clip.id] = old;
    } catch (error) { if (error.code && error.code !== 'ENOENT') throw error; }
  }
  await saveManifest(root, manifest);
  let generated = 0;
  for (const { clip, request, signature, src } of jobs) {
    if (manifest.clips[clip.id]) { log(`재사용: ${clip.text}`); continue; }
    log(`Gemini 생성 중: ${clip.text}`);
    // Completed, non-streaming response only. No automatic paid request retries.
    const wav = await synthesize(request);
    const info = inspectWav(wav, config.sampleRate);
    const bytes = encodeWavToMp3(wav);
    await atomicWrite(resolve(root, src), bytes);
    manifest.clips[clip.id] = { text: clip.text, src, bytes: bytes.length, ...info,
      sha256: hash(bytes), signature, generatedAt: new Date().toISOString() };
    generated++;
    await saveManifest(root, manifest);
    log(`저장 완료: ${src}`);
  }
  log(`Gemini 완료: ${Object.keys(manifest.clips).length}개 연결, 신규 ${generated}개.`);
  return manifest;
}

export function safeGeminiError(error) {
  if (error instanceof SetupError) return error.message;
  if(error.reason==='PROJECT_ACCESS_DENIED')return 'Google이 이 프로젝트의 접근을 거부했습니다(403). Google 지원에 프로젝트 접근 복구를 문의하세요.';
  return ({
    400: 'Gemini 요청 설정 또는 API 키를 확인하세요.',
    401: 'Gemini API 키가 유효하지 않습니다.',
    403: 'Gemini 모델 사용 권한·프로젝트 설정·지역 제한을 확인하세요.',
    404: '설정한 Gemini Flash TTS 모델을 사용할 수 없습니다. 모델 접근 권한을 확인하세요.',
    429: 'Gemini 사용량 제한입니다. AI Studio에서 할당량·결제 설정을 확인하세요. 자동 결제 변경은 하지 않았습니다.',
    500: 'Gemini 서버 오류입니다. 잠시 후 다시 실행하세요.',
    503: 'Gemini 서버가 혼잡합니다. 잠시 후 다시 실행하세요.'
  })[error.status] || 'Gemini 음성 생성에 실패했습니다. 네트워크와 파일 쓰기 권한을 확인하세요.';
}

async function main() {
  try {
    try { loadEnvFile(resolve(projectRoot, '.env')); }
    catch (error) { if (error.code !== 'ENOENT') throw new SetupError('.env 파일을 읽을 수 없습니다.'); }
    const key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)?.trim();
    if (!key) throw new SetupError('프로젝트 .env에 GEMINI_API_KEY를 설정하세요. 키는 채팅이나 HTML에 넣지 마세요.');
    const config = JSON.parse(await readFile(resolve(projectRoot, 'gemini-audio.config.json'), 'utf8'));
    const { clips } = JSON.parse(await readFile(resolve(projectRoot, 'typecast-audio.config.json'), 'utf8'));
    await generateGeminiAudio({ config, clips, synthesize: createSynthesizer(key) });
  } catch (error) {
    console.error(safeGeminiError(error));
    console.error('정상 저장된 파일은 유지됩니다. 문제 해결 후 npm run audio:gemini로 이어서 생성하세요.');
    process.exitCode = 1;
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
