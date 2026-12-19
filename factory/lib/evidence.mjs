// Evidence files are untrusted: the verify run produced them on a Windows box, from PR code. Apply never
// executes them. This module decides what may be published: type by magic bytes (not extension), size,
// GIF duration, frame rate and width, the per-PR file count and total, and a safe asset name.
// Pure: bytes in, verdicts out.

import { createHash } from 'node:crypto';
import { EVIDENCE } from './config.mjs';
import { assetName, NAME_RE } from './verify.mjs';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** 'png' or 'gif' by the file's own magic bytes, or null. */
export function sniffKind(buf) {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(PNG_SIG)) return 'png';
  const head = buf.subarray(0, 6).toString('latin1');
  if (head === 'GIF87a' || head === 'GIF89a') return 'gif';
  return null;
}

/**
 * Read a GIF's width, frame count, duration and fastest frame rate from its blocks. Returns { ok:false,
 * reason } for anything malformed or truncated: a GIF we cannot read is not published.
 * A frame with delay 0 is shown at 100 ms, as browsers do.
 */
export function gifInfo(buf) {
  const fail = (reason) => ({ ok: false, reason });
  try {
    if (buf.length < 13) return fail('GIF header is truncated');
    const width = buf.readUInt16LE(6);
    const height = buf.readUInt16LE(8);
    const flags = buf[10];
    let p = 13;
    if (flags & 0x80) p += 3 * (2 << (flags & 7));
    const need = (n) => { if (p + n > buf.length) throw new Error('truncated'); };
    const skipSubBlocks = () => {
      for (;;) {
        need(1);
        const size = buf[p++];
        if (size === 0) return;
        need(size);
        p += size;
      }
    };
    let frames = 0;
    let delayCs = null;
    let totalMs = 0;
    let fastestMs = Infinity;
    for (;;) {
      need(1);
      const b = buf[p++];
      if (b === 0x3b) break;
      if (b === 0x21) {
        need(1);
        const label = buf[p++];
        if (label === 0xf9) {
          need(6);
          if (buf[p] !== 4) return fail('graphic control block has the wrong size');
          delayCs = buf.readUInt16LE(p + 2);
          p += 5;   // size byte already read, then 4 data bytes, then the terminator
          need(1);
          if (buf[p] !== 0) return fail('graphic control block is not terminated');
          p += 1;
        } else {
          skipSubBlocks();
        }
      } else if (b === 0x2c) {
        need(9);
        const imgFlags = buf[p + 8];
        p += 9;
        if (imgFlags & 0x80) { const n = 3 * (2 << (imgFlags & 7)); need(n); p += n; }
        need(1);
        p += 1;   // LZW minimum code size
        skipSubBlocks();
        frames += 1;
        const ms = delayCs === null || delayCs === 0 ? 100 : delayCs * 10;
        totalMs += ms;
        fastestMs = Math.min(fastestMs, ms);
        delayCs = null;
      } else {
        return fail('GIF has an unknown block');
      }
    }
    if (frames === 0) return fail('GIF has no frames');
    const seconds = totalMs / 1000;
    return { ok: true, width, height, frames, seconds, fps: frames / seconds, fastestMs };
  } catch {
    return fail('GIF is truncated or malformed');
  }
}

/** Why a file may not be published, or null. `bytes` is a Buffer of the file, `kind` what its bytes say it is. */
export function fileProblem(bytes, kind, limits = EVIDENCE) {
  if (kind === 'png') return bytes.length > limits.pngBytes ? `PNG is over ${Math.round(limits.pngBytes / 1024)} KB` : null;
  if (kind !== 'gif') return 'not a PNG or GIF (checked by its bytes)';
  if (bytes.length > limits.gifBytes) return `GIF is over ${Math.round(limits.gifBytes / 1048576)} MB`;
  const g = gifInfo(bytes);
  if (!g.ok) return g.reason;
  if (g.width > limits.gifWidth) return `GIF is wider than ${limits.gifWidth} px`;
  if (g.seconds > limits.gifSeconds) return `GIF is longer than ${limits.gifSeconds} s`;
  if (g.fastestMs < 1000 / limits.gifFps) return `GIF runs faster than ${limits.gifFps} fps`;
  return null;
}

/** A lower-case stem of [a-z0-9-], at most 40 characters: the name the agent gave, checked, not rewritten. */
export const safeStem = (stem) => (NAME_RE.test(stem) ? stem : null);

/**
 * Decide what one PR head's evidence set may publish. Files are judged in the order given (manifest
 * order). Each is {file, bytes, meta}; `file` is the agent's basename (for example `start.png`).
 * A file is dropped, and named with a reason, for a bad name, a wrong type, a size or GIF limit, a
 * hash that disagrees with the manifest, or the per-PR count or total.
 * @returns {{ accepted: {stem:string, ext:string, kind:string, bytes:Buffer, name:string, meta:object}[], dropped: {name:string, reason:string}[] }}
 */
export function vetEvidence(files, { pr, sha, limits = EVIDENCE } = {}) {
  const accepted = [];
  const dropped = [];
  let total = 0;
  for (const f of files) {
    const m = /^(.+)\.(png|gif)$/i.exec(String(f.file ?? ''));
    if (!m) { dropped.push({ name: String(f.file), reason: 'name must end in .png or .gif' }); continue; }
    const stem = safeStem(m[1].toLowerCase());
    if (!stem) { dropped.push({ name: f.file, reason: 'name must be [a-z0-9-], at most 40 characters' }); continue; }
    const kind = sniffKind(f.bytes);
    if (kind && kind !== m[2].toLowerCase()) { dropped.push({ name: f.file, reason: `its bytes are a ${kind.toUpperCase()}, not ${m[2].toUpperCase()}` }); continue; }
    const problem = fileProblem(f.bytes, kind, limits);
    if (problem) { dropped.push({ name: f.file, reason: problem }); continue; }
    if (accepted.length >= limits.perPrFiles) { dropped.push({ name: f.file, reason: `over the ${limits.perPrFiles}-file limit for one commit` }); continue; }
    if (total + f.bytes.length > limits.perPrBytes) { dropped.push({ name: f.file, reason: `over the ${Math.round(limits.perPrBytes / 1048576)} MB limit for one commit` }); continue; }
    total += f.bytes.length;
    accepted.push({ stem, ext: kind, kind, bytes: f.bytes, name: assetName(pr, sha, stem, kind), meta: f.meta ?? {} });
  }
  return { accepted, dropped };
}

export const sha256Hex = (bytes) => createHash('sha256').update(bytes).digest('hex');
