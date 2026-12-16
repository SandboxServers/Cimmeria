// Evidence on GitHub: one rolling prerelease (EVIDENCE.release) holds every capture set, named
// pr-<n>-<sha12>-<name>.<ext>. Only the factory's App token writes here (apply, and the route job's close
// hook). Nothing is committed to git or Lore. Uploads are published (never draft: a draft's assets are
// not publicly fetchable) and the tag never matches v*, so pushing it wakes no release job.

import { existsSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { EVIDENCE } from './config.mjs';
import { evidenceMarker, evidencePrefix, EVIDENCE_REMOVED_NOTE } from './verify.mjs';
import { vetEvidence, sha256Hex } from './evidence.mjs';

const RELEASE_NOTE = 'Screenshots and short GIFs the factory captured on pull requests, one set per pull request head, for review. Written by the factory; not a release of the game. Captures show game frames only.';
const MIME = { png: 'image/png', gif: 'image/gif' };
const notFound = (e) => /-> 404\b/.test(String(e?.message));

/** The rolling release, or null when none exists yet. */
export async function findEvidenceRelease(gh) {
  try { return await gh.req('GET', `/repos/{repo}/releases/tags/${EVIDENCE.release}`); }
  catch (e) { if (notFound(e)) return null; throw e; }
}

/** The rolling release, created on first use as a published prerelease that is not the latest release. */
export async function evidenceRelease(gh) {
  const existing = await findEvidenceRelease(gh);
  if (existing) return existing;
  return gh.req('POST', '/repos/{repo}/releases', {
    tag_name: EVIDENCE.release, name: 'Factory evidence', body: RELEASE_NOTE,
    draft: false, prerelease: true, make_latest: 'false',
  });
}

const assetsOf = (gh, rel) => gh.paged(`/repos/{repo}/releases/${rel.id}/assets`);
const ofPr = (assets, pr) => assets.filter((a) => String(a.name).startsWith(`pr-${pr}-`));

/** Delete one asset. A failed delete is logged and reported, never thrown. */
async function deleteAsset(gh, a) {
  try { await gh.req('DELETE', `/repos/{repo}/releases/assets/${a.id}`); return true; }
  catch (e) { console.error(`evidence: could not delete ${a.name}: ${e.message}`); return false; }
}

/**
 * Publish one capture set for a PR head. Assets for the PR's older heads are deleted (one set at a time),
 * assets of the same name are replaced, and every file is re-vetted here: a wrong type, a size or GIF
 * limit, a count or total over the cap, or a bad name is dropped and named.
 * @param {{ pr: number, sha: string, files: {file:string, bytes:Buffer, meta?:object}[], preDropped?: {name:string,reason:string}[] }} p
 * @returns {Promise<{ uploaded: object[], dropped: {name:string,reason:string}[] }>}
 */
export async function publishEvidence(gh, { pr, sha, files = [], preDropped = [] }) {
  const { accepted, dropped: vetDropped } = vetEvidence(files, { pr, sha });
  const dropped = [...preDropped, ...vetDropped];
  const rel = await evidenceRelease(gh);
  const assets = await assetsOf(gh, rel);
  const current = `pr-${pr}-${String(sha).slice(0, 12)}-`;
  for (const a of ofPr(assets, pr)) if (!String(a.name).startsWith(current)) await deleteAsset(gh, a);
  const uploaded = [];
  for (const f of accepted) {
    const same = assets.find((a) => a.name === f.name);
    if (same) await deleteAsset(gh, same);
    try {
      const a = await gh.upload(rel.upload_url, f.name, f.bytes, MIME[f.kind]);
      uploaded.push({ name: f.name, url: a.browser_download_url, stem: f.stem, kind: f.kind, size: f.bytes.length, criterion: f.meta.criterion ?? null, shot: f.meta.shot ?? null, clip: f.meta.clip ?? null });
    } catch (e) {
      dropped.push({ name: f.name, reason: `upload failed: ${e.message}`.slice(0, 200) });
    }
  }
  return { uploaded, dropped };
}

/**
 * The files of one capture: out/verify/manifest.json plus the files it lists. Each listed file must sit in
 * the capture folder by its bare name, and its bytes must match the hash the manifest gives.
 * @returns {{ files: {file:string, bytes:Buffer, meta:object}[], preDropped: {name:string,reason:string}[], problem?: string }}
 */
export function captureFiles(outDir) {
  const dir = join(outDir, 'verify');
  const manifestPath = join(dir, 'manifest.json');
  if (!existsSync(manifestPath)) return { files: [], preDropped: [], problem: 'the capture wrote no manifest.json' };
  let manifest;
  try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')); }
  catch (e) { return { files: [], preDropped: [], problem: `manifest.json is not JSON (${e.message})` }; }
  if (!Array.isArray(manifest?.files)) return { files: [], preDropped: [], problem: 'manifest.json lists no files' };
  const files = [];
  const preDropped = [];
  for (const e of manifest.files.slice(0, 64)) {
    const file = String(e?.file ?? '');
    if (!file || basename(file) !== file || !existsSync(join(dir, file))) { preDropped.push({ name: file || '(unnamed)', reason: 'not a file in the capture folder' }); continue; }
    const bytes = readFileSync(join(dir, file));
    if (e.sha256 && sha256Hex(bytes) !== e.sha256) { preDropped.push({ name: file, reason: 'its hash does not match the manifest' }); continue; }
    const str = (v) => (v == null ? null : String(v).slice(0, 400));
    files.push({ file, bytes, meta: { criterion: str(e.criterion), shot: str(e.shot), clip: str(e.clip) } });
  }
  return { files, preDropped };
}

/**
 * A PR closed (merged or not): delete every asset of its that the release holds, and say so on the evidence
 * comment. A failed delete is logged and counted, never thrown. Wakes no one.
 */
export async function cleanupEvidence(gh, pr) {
  const out = { removed: 0, failed: 0 };
  try {
    const rel = await findEvidenceRelease(gh);
    if (rel) for (const a of ofPr(await assetsOf(gh, rel), pr)) (await deleteAsset(gh, a)) ? out.removed++ : out.failed++;
  } catch (e) { console.error(`evidence cleanup for #${pr}: ${e.message}`); out.failed++; }
  try {
    const comments = await gh.paged(`/repos/{repo}/issues/${pr}/comments`);
    const mark = evidencePrefix(pr);
    for (const c of comments) {
      if (!String(c.body ?? '').includes(mark) || String(c.body).includes(EVIDENCE_REMOVED_NOTE)) continue;
      await gh.req('PATCH', `/repos/{repo}/issues/comments/${c.id}`, { body: `${c.body}\n\n${EVIDENCE_REMOVED_NOTE}` });
    }
  } catch (e) { console.error(`evidence note for #${pr}: ${e.message}`); }
  return out;
}

/** The route job's hook: a closed pull request loses its evidence. Wakes no one, and failing changes nothing. */
export async function cleanupOnClose(gh, event, payload) {
  const pr = event === 'pull_request' && payload.action === 'closed' ? payload.pull_request?.number : null;
  if (!Number.isInteger(pr)) return null;
  return cleanupEvidence(gh, pr);
}

/** The hidden marker a PR's evidence comment carries, for finding it again. */
export { evidenceMarker };
