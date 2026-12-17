// Reference scan (FR-24): repo-wide checks for real logins, GitHub clients, origins, triggers, clock seams and stale
// paths. `scan(root)` returns the findings that the allowlist does not cover. A row in `reference-allowlist.json`
// covers every hit whose path and matched text it names, and it goes stale (rule f) when the count changes.
// This file names every pattern it checks, so it does not scan itself; the allowlist is data and is not scanned.

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SELF = 'factory/cimmeria/reference-scan.mjs';
const ALLOWLIST = 'factory/cimmeria/reference-allowlist.json';
const MANIFEST = 'factory/upstream/manifest.json';

const FACTORY = (p) => p.startsWith('factory/');
const GITHUB = (p) => p.startsWith('.github/');
const TESTS = (p) => p.startsWith('factory/tests/');
const SOURCES = (p) => FACTORY(p) || GITHUB(p);

// (c) spawns of gh, pwsh or claude by a literal or the CLAUDE_BIN fallback, and `git push` through the git helper or a spawn.
const SPAWN_OF = /\b(?:execFileSync|spawnSync|spawn|exec)\(\s*[^,\n]*['"`](?:gh|pwsh|claude)['"`]/g;
const GIT_PUSH = /\bgit\(\s*\[\s*['"`]push['"`]|\b(?:execFileSync|spawnSync|spawn|exec)\(\s*['"`]git['"`]\s*,\s*\[\s*['"`]push['"`]/g;
// (h) req() or fetch() whose URL argument is a string literal starting http (the URL may be the first or second argument).
const LITERAL_URL = /\b(?:req|fetch)\(\s*(?:['"`][^'"`\n]*['"`]\s*,\s*)?['"`]https?/g;

const RULES = [
  { id: 'a', in: FACTORY, login: true },
  { id: 'b', in: FACTORY, patterns: [/\bclient\(/g], allowed: (p) => p === 'factory/commands/shared.mjs' || p === 'factory/lib/github.mjs' },
  { id: 'c', in: FACTORY, patterns: [SPAWN_OF, GIT_PUSH] },
  { id: 'd', in: FACTORY, patterns: [/skid-patrol|skid-factory|SKID_/g], allowed: (p) => p.startsWith('factory/upstream/') },
  {
    id: 'e', tracked: true, in: () => true, patterns: [/tools\/factory|\.github\/factory|factory-checks/g],
    allowed: (p) => p.startsWith('docs/analysis/event-factory/') || p.startsWith('docs/analysis/factory-replacement/'),
  },
  { id: 'g', in: FACTORY, patterns: [/authorization/gi], allowed: (p) => p === 'factory/lib/github.mjs' || TESTS(p) },
  { id: 'h', in: FACTORY, patterns: [LITERAL_URL], allowed: TESTS },
  { id: 'i', in: FACTORY, patterns: [/setTransportFactory\(/g], allowed: (p) => p === 'factory/commands/shared.mjs' || TESTS(p) },
  { id: 'j', in: SOURCES, patterns: [/FACTORY_TEST_ORIGIN/g], allowed: (p) => p === 'factory/cimmeria/origin.mjs' || TESTS(p) },
  { id: 'k', in: (p) => p.startsWith('.github/workflows/') && /\.ya?ml$/.test(p), patterns: [/\b(?:workflow_run|pull_request_target)\b/g], lines: true },
  { id: 'l', in: SOURCES, patterns: [/\b(?:FACTORY_NOW|FACTORY_STUB_FETCH)\b/g], allowed: (p) => p === 'factory/cimmeria/claim.mjs' || TESTS(p) },
  { id: 'm', in: FACTORY, patterns: [/cimmeria-factory:claim/g], allowed: (p) => p === 'factory/cimmeria/claim.mjs' || TESTS(p) },
  { id: 'n', in: SOURCES, patterns: [/\bwithCapabilities\b/g], allowed: (p) => p === 'factory/cimmeria/policy.mjs' || TESTS(p) },
];

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

// Walk the two scanned trees; `git ls-files` (tracked content) is used only by rule e.
const walk = (root, dirs) => {
  const out = [];
  const visit = (rel) => {
    for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
      const path = `${rel}/${entry.name}`;
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile()) out.push(path);
    }
  };
  for (const dir of dirs) if (existsSync(join(root, dir))) visit(dir);
  return out;
};

const tracked = (root) =>
  execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);

const readJson = (root, rel, fallback) => (existsSync(join(root, rel)) ? JSON.parse(readFileSync(join(root, rel), 'utf8')) : fallback);

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// (a) a hyphen-joined run of a token (the T7 tokenizer shape) whose lowercase sha256 is a manifest login hash.
// Every run of segments is tried, so a login inside a larger token is found. The finding names the hash, never the word.
const loginHits = (text, hashes) => {
  const out = [];
  for (const m of text.matchAll(/[A-Za-z0-9-]+/g)) {
    const segs = m[0].split('-');
    let hit = null;
    for (let i = 0; i < segs.length && !hit; i++) {
      for (let j = i; j < segs.length && !hit; j++) {
        const cand = segs.slice(i, j + 1).join('-');
        if (!cand) continue;
        const h = sha256(cand.toLowerCase());
        if (hashes.has(h)) hit = h;
      }
    }
    if (hit) out.push({ line: lineOf(text, m.index), text: `loginHash ${hit.slice(0, 12)}` });
  }
  return out;
};

const hitsOf = (rule, text, hashes) => {
  if (rule.login) return loginHits(text, hashes);
  const out = [];
  if (rule.lines) {
    text.split('\n').forEach((line, i) => {
      for (const re of rule.patterns) for (const m of line.replace(/#.*$/, '').matchAll(re)) out.push({ line: i + 1, text: m[0] });
    });
    return out;
  }
  for (const re of rule.patterns) for (const m of text.matchAll(re)) out.push({ line: lineOf(text, m.index), text: m[0] });
  return out;
};

// A row covers every hit with its path and text. A row whose count differs from the hits found is stale (rule f).
const applyAllowlist = (found, rows) => {
  const key = (path, text) => `${path}\n${text}`;
  const counts = new Map();
  for (const f of found) counts.set(key(f.path, f.text), (counts.get(key(f.path, f.text)) ?? 0) + 1);
  const covered = new Set(rows.map((r) => key(r.path, r.pattern)));
  const kept = found.filter((f) => !covered.has(key(f.path, f.text)));
  for (const row of rows) {
    const n = counts.get(key(row.path, row.pattern)) ?? 0;
    if (n !== row.count) kept.push({ rule: 'f', path: row.path, line: 0, text: `${row.pattern}: ${n} hits, row says ${row.count}` });
  }
  return kept;
};

/** Scan the repository at `root`; returns `{ rule, path, line, text }` findings after the allowlist. */
export function scan(root) {
  const walked = walk(root, ['factory', '.github']);
  let listed = null;
  const hashes = new Set(readJson(root, MANIFEST, {}).loginHashes ?? []);
  const texts = new Map();
  const read = (p) => {
    if (!texts.has(p)) texts.set(p, readFileSync(join(root, p), 'utf8'));
    return texts.get(p);
  };
  const found = [];
  for (const rule of RULES) {
    if (rule.tracked) listed ??= tracked(root);
    for (const p of rule.tracked ? listed : walked) {
      if (((p === SELF || p === ALLOWLIST) && rule.id !== 'a') || !rule.in(p) || rule.allowed?.(p) || !existsSync(join(root, p))) continue;
      for (const hit of hitsOf(rule, read(p), hashes)) found.push({ rule: rule.id, path: p, line: hit.line, text: hit.text });
    }
  }
  return applyAllowlist(found, readJson(root, ALLOWLIST, []));
}
