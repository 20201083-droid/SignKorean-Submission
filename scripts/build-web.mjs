import { mkdir, copyFile, cp, readdir, readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import {loadCatalog,validateCards,validateCandidates,validatePublication} from './validate-content.mjs';
const reviewedCards=await loadCatalog();
await validateCards(reviewedCards);
await validateCandidates(reviewedCards);
validatePublication(reviewedCards);

// Explicit allowlist: API keys, .env, development scripts and node_modules
// must never be included in the native application bundle.
const root = resolve(import.meta.dirname, '..');
// Check curated content before it can enter an Android/web release bundle.
const catalog = {window:{}};
runInNewContext(await readFile(resolve(root,'street-content.js'),'utf8'),catalog);
const registered = new Set(catalog.window.SignKoreanImageAssets || []);
for (const card of catalog.window.SignKoreanStreet) {
  if (card.contentStatus === 'draft') continue;
  if (!registered.has(card.image) || !/^assets\/street\/[a-z0-9-]+\.(png|jpg|jpeg|webp|svg)$/.test(card.image)) {
    throw new Error(`Unregistered image for ${card.id}`);
  }
  if (!(await stat(resolve(root,card.image))).isFile()) throw new Error(`Missing image for ${card.id}`);
  if (!['everyday_sign','brand_store','place_culture'].includes(card.signType || 'everyday_sign')) throw new Error(`Invalid sign type: ${card.id}`);
  if (card.imageSourceType === 'real_photo' && !(card.rightsVerified === true && card.imageCredit && card.imageLicense && /^https:\/\//.test(card.imageSourceUrl || ''))) {
    throw new Error(`Photo provenance requires review: ${card.id}`);
  }
  if (card.imageSourceType === 'real_photo') {
    const allowedLicenses = {
      'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/',
      'CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/',
      'CC0 1.0':'https://creativecommons.org/publicdomain/zero/1.0/'
    };
    if (card.imageLicenseUrl !== allowedLicenses[card.imageLicense] || !card.imageTitle || !card.imageChanges || !card.imageCapturedAt || !card.imageVerifiedAt || !/^https:\/\//.test(card.imageOriginalUrl || '')) {
      throw new Error(`Incomplete photo attribution: ${card.id}`);
    }
    if (!card.signText || !['en','ko'].includes(card.signLanguage) || !(card.imageWidth > 0 && card.imageHeight > 0) || !card.translations?.en?.meaning?.trim()) {
      throw new Error(`Incomplete photo learning content: ${card.id}`);
    }
    const hash = createHash('sha256').update(await readFile(resolve(root, card.image))).digest('hex');
    if (hash !== card.imageSha256) throw new Error(`Photo changed; re-review attribution and framing: ${card.id}`);
  }
}
const output = resolve(root, 'dist');
await mkdir(output, { recursive: true });
for (const name of ['index.html', 'app.js', 'reminders.js', 'theme.css', 'learn.css', 'street-content.js', 'i18n.js']) {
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
