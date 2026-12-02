// Keeps the README toolkit identical to the portfolio's, which is the single source
// (jacksangster03.github.io: site/src/data/toolkit.ts, published at https://jacksangster03.github.io/toolkit.json).
//
//   node scripts/toolkit.mjs sync  [source]   copy the toolkit into data/toolkit.json, fetch any official logo files,
//                                             regenerate the badges and the README (concept 6)
//   node scripts/toolkit.mjs check [source]   fail (exit 1) if data/toolkit.json differs from the portfolio, or the
//                                             README toolkit table or a badge file does not match data/toolkit.json
//
// source: the published URL (default) or a local JSON file written by the portfolio's
// `node site/scripts/export-toolkit.mjs <dir>/toolkit.json`, with the logo files copied to <dir>/logos/, for syncing
// before the site is deployed.
// See docs/TOOLKIT.md.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT = 'https://jacksangster03.github.io/toolkit.json';
const [cmd, src = DEFAULT] = process.argv.slice(2);
const isUrl = (s) => /^https?:\/\//.test(s);
const siteOf = (s) => (isUrl(s) ? new URL(s).origin : 'https://jacksangster03.github.io');

async function load(source) {
  if (!isUrl(source)) return JSON.parse(readFileSync(source, 'utf8'));
  const res = await fetch(source, { headers: { 'Cache-Control': 'no-cache' } });
  if (!res.ok) throw new Error(`${source}: HTTP ${res.status}`);
  return res.json();
}
const canon = (doc) => JSON.stringify([doc.groups, doc.tones ?? null, doc.glyphs?.icons ?? null]);
const items = (doc) => doc.groups.flatMap((g) => g.items);

function readmeProblems(doc) {
  const md = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const start = md.indexOf('## Toolkit'), end = md.indexOf('\n## ', start + 5);
  if (start < 0) return ['README.md has no "## Toolkit" section'];
  const sec = md.slice(start, end < 0 ? undefined : end);
  const problems = [];
  const groups = [...sec.matchAll(/<sub><b>([^<]+)<\/b><\/sub>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  if (JSON.stringify(groups) !== JSON.stringify(doc.groups.map((g) => g.group))) problems.push(`groups differ: README ${JSON.stringify(groups)}`);
  const badges = [...sec.matchAll(/(?:<a href="([^"]+)">)?<picture><source[^>]+badges\/([a-z0-9-]+)-dark\.svg">/g)].map((m) => ({ href: m[1] || null, id: m[2] }));
  const want = items(doc);
  if (badges.length !== want.length) problems.push(`README shows ${badges.length} badges, toolkit has ${want.length}`);
  for (const [i, x] of want.entries()) {
    const b = badges[i];
    if (!b || b.id !== x.id) { problems.push(`badge ${i + 1} onwards differ: README has ${b ? b.id : 'nothing'}, toolkit has ${x.id}`); break; }
    const linked = !!b.href, should = !!x.project;
    if (linked !== should || (should && !(b.href.includes(`/work/${x.project}/`) || b.href.includes(`project=${x.project}`)))) problems.push(`${x.id}: link ${b.href ?? 'none'}, expected project ${x.project ?? 'none'}`);
    for (const t of ['light', 'dark']) {
      const f = join(ROOT, 'assets', 'badges', `${x.id}-${t}.svg`);
      if (!existsSync(f)) problems.push(`missing badge ${basename(f)}`);
      else if (!readFileSync(f, 'utf8').includes(`aria-label="${x.label.replace(/&/g, '&amp;')}"`)) problems.push(`${basename(f)} is out of date (label)`);
    }
  }
  return problems;
}

if (cmd === 'sync') {
  const doc = await load(src);
  writeFileSync(join(ROOT, 'data', 'toolkit.json'), JSON.stringify(doc, null, 1) + '\n');
  for (const x of items(doc).filter((x) => x.logo)) {
    const dir = join(ROOT, 'assets', 'logos'); mkdirSync(dir, { recursive: true });
    const file = basename(x.logo), lic = `LICENSE-${file.replace(/\.[^.]+$/, '')}.txt`;
    for (const name of [file, lic]) {
      if (!isUrl(src)) { writeFileSync(join(dir, name), readFileSync(join(dirname(src), 'logos', name))); continue; } // local export: <dir>/logos/
      const res = await fetch(`${siteOf(src)}/logos/${name}`);
      if (!res.ok) throw new Error(`logos/${name}: HTTP ${res.status}`);
      writeFileSync(join(dir, name), Buffer.from(await res.arrayBuffer()));
    }
  }
  execFileSync('node', [join(ROOT, 'scripts/gen/badges.mjs')], { stdio: 'inherit' });
  execFileSync('node', [join(ROOT, 'scripts/gen/readmes.mjs'), '--root', '6'], { stdio: 'inherit' });
  const p = readmeProblems(doc);
  if (p.length) { console.error(p.join('\n')); process.exit(1); }
  console.log(`synced ${items(doc).length} tools in ${doc.groups.length} groups from ${src}`);
} else if (cmd === 'check') {
  const local = JSON.parse(readFileSync(join(ROOT, 'data', 'toolkit.json'), 'utf8'));
  const problems = [];
  const remote = await load(src).catch((e) => { problems.push(`cannot read ${src}: ${e.message}`); return null; });
  if (remote && canon(remote) !== canon(local)) {
    const a = new Set(items(local).map((x) => x.id)), b = new Set(items(remote).map((x) => x.id));
    problems.push(`data/toolkit.json differs from ${src}: only in README [${[...a].filter((x) => !b.has(x))}], only on the portfolio [${[...b].filter((x) => !a.has(x))}]; run: node scripts/toolkit.mjs sync`);
  }
  problems.push(...readmeProblems(local));
  if (problems.length) { console.error('Toolkit check failed:\n  ' + problems.join('\n  ')); process.exit(1); }
  console.log(`toolkit check passed: ${items(local).length} tools in ${local.groups.length} groups match ${src}`);
} else {
  console.error('usage: node scripts/toolkit.mjs sync|check [source-url-or-file]'); process.exit(2);
}
