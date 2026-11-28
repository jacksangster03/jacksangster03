// README v2 entrance. Two palettes: 'banner' (dark forest green even in GitHub light mode) and 'light'.
// Big name with an entrance animation, SMIL typing with broad statements, faint contour lines, a
// particle object cycling brain → DNA → dopamine → CHKB → network → loss surface, affiliations.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, MONO, esc, r0, rng, brainPoints, dnaPoints, moleculePoints, proteinPoints, networkPoints, surfacePoints, sortSpatial, project, svgOpen, mix } from './lib.mjs';

const W = 1400, H = 560, N = 440;
const rand = rng(20261128);
const shapes = [
  { cap: 'the brain', pts: sortSpatial(brainPoints(N, rand)), rx: 0.12, base: 1.1, spin: 0.9 },
  { cap: 'DNA', pts: sortSpatial(dnaPoints(N, rand)), rx: 0.15, base: 0, spin: 1 },
  { cap: 'dopamine', pts: sortSpatial(moleculePoints(N, rand)), rx: 0.25, base: 0.4, spin: 1 },
  { cap: 'choline kinase β, PDB 3FEG', pts: sortSpatial(proteinPoints(N, rand)), rx: 0.2, base: 0.8, spin: 0.6 },
  { cap: 'a neural network', pts: sortSpatial(networkPoints(N, rand)), rx: 0.15, base: 0, spin: 0 },
  { cap: 'a loss surface', pts: sortSpatial(surfacePoints(N)), rx: 0.58, base: 0.7, spin: 0.35 },
];
const HOLD = 6, MORPH = 1.6, PHASE = HOLD + MORPH, TOTAL = PHASE * shapes.length, SAMPLES = 7;
const cx = 1040, cy = 268, scale = 205;
const times = []; shapes.forEach((_, s) => { for (let j = 0; j < SAMPLES; j++) times.push((s * PHASE + (j / (SAMPLES - 1)) * HOLD) / TOTAL); }); times.push(1);
const keyTimes = times.map((t) => t.toFixed(4)).join(';');
function frames(i) {
  const xs = [], ys = [], os = [];
  shapes.forEach((sh, s) => { for (let j = 0; j < SAMPLES; j++) { const prog = j / (SAMPLES - 1); const ry = sh.base + (s === 4 ? Math.sin(prog * Math.PI * 2) * 0.35 : prog * 0.9 * sh.spin); const p = project(sh.pts[i], ry, sh.rx, cx, cy, scale); xs.push(r0(p.x)); ys.push(r0(p.y)); os.push(0.3 + p.depth * 0.7); } });
  xs.push(xs[0]); ys.push(ys[0]);
  return { xs, ys, op: (os.reduce((a, b) => a + b, 0) / os.length).toFixed(2) };
}
const LINES = ['Connecting science, computation and finance.', 'Exploring intelligence, from biology to machines.', 'Building and evaluating intelligent systems.', 'Building at the intersection of science and technology.'];

function build(theme) {
  const c = THEMES[theme]; const dark = theme === 'banner';
  const p = [svgOpen(W, H, `aria-label="Jack Sangster. ${esc(LINES.join(' '))}"`)];
  p.push(`<rect width="${W}" height="${H}" fill="${c.bg}"${dark ? ' rx="18"' : ''}/>`);
  // contour lines, faint
  for (let k = 0; k < 7; k++) { const y0 = 90 + k * 68; let d = `M0 ${y0}`; for (let x = 0; x <= W; x += 70) d += ` Q${x + 35} ${y0 + (k % 2 ? -1 : 1) * (14 + 8 * Math.sin(x / 190 + k))} ${x + 70} ${y0}`; p.push(`<path d="${d}" fill="none" stroke="${c.rule}" stroke-width="1" opacity="${dark ? 0.6 : 0.8}"/>`); }
  // name with entrance
  p.push(`<g><text x="76" y="236" font-family="${SANS}" font-size="104" font-weight="800" letter-spacing="-4" fill="${c.ink}">Jack<animate attributeName="opacity" values="0;1" dur=".9s" fill="freeze"/></text>`);
  p.push(`<text x="76" y="336" font-family="${SANS}" font-size="104" font-weight="800" letter-spacing="-4" fill="${c.ink}">Sangster<animate attributeName="opacity" values="0;1" dur=".9s" begin=".15s" fill="freeze"/></text></g>`);
  p.push(`<text x="78" y="118" font-family="${MONO}" font-size="12.5" letter-spacing="3" fill="${c.accentInk}">SCIENCE · AI · FINANCE</text>`);
  // typing
  const CH = 11.6, TYPE = 2.2, HOLDT = 2.6, DEL = 0.8, GAP = 0.3, PER = TYPE + HOLDT + DEL + GAP, TT = PER * LINES.length;
  LINES.forEach((line, i) => {
    const w = Math.ceil(line.length * CH), t0 = i * PER;
    const kt = [0, t0, t0 + TYPE, t0 + TYPE + HOLDT, t0 + TYPE + HOLDT + DEL, TT].map((t) => (t / TT).toFixed(4)).join(';');
    p.push(`<clipPath id="ty${i}"><rect x="76" y="360" height="40" width="0"><animate attributeName="width" values="0;0;${w};${w};0;0" keyTimes="${kt}" dur="${TT}s" repeatCount="indefinite"/></rect></clipPath>`);
    p.push(`<text clip-path="url(#ty${i})" x="78" y="388" font-family="${SANS}" font-size="22" font-weight="500" letter-spacing="-.3" fill="${c.muted}">${esc(line)}</text>`);
    p.push(`<rect y="368" width="2" height="26" fill="${c.accent}" opacity="0"><animate attributeName="x" values="78;78;${78 + w};${78 + w};78;78" keyTimes="${kt}" dur="${TT}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;1;1;0" keyTimes="${kt}" calcMode="discrete" dur="${TT}s" repeatCount="indefinite"/></rect>`);
  });
  // affiliations
  p.push(`<text x="78" y="446" font-family="${SANS}" font-size="14.5" fill="${c.muted}">Imperial College London · IE Business School · IE School of Science &amp; Technology · Madrid</text>`);
  // object caption
  shapes.forEach((sh, s) => { const vals = shapes.map((_, k) => (k === s ? 1 : 0)).join(';') + `;${s === 0 ? 1 : 0}`; const kt = shapes.map((_, k) => ((k * PHASE) / TOTAL).toFixed(4)).join(';') + ';1'; p.push(`<text x="${cx}" y="${H - 44}" text-anchor="middle" font-family="${MONO}" font-size="12" letter-spacing="1.5" fill="${c.faint}" opacity="0">${esc(sh.cap.toUpperCase())}<animate attributeName="opacity" values="${vals}" keyTimes="${kt}" calcMode="discrete" dur="${TOTAL}s" repeatCount="indefinite"/></text>`); });
  // particles
  const near = dark ? mix(c.accent, c.mint, 0.2) : mix(c.deep, c.accent, 0.2), far = dark ? mix(c.accent, c.bg, 0.45) : mix(c.accent, c.bg, 0.4);
  for (let i = 0; i < N; i++) { const f = frames(i), fill = i % 17 === 0 ? c.mint : i % 2 ? near : mix(near, far, 0.5); p.push(`<circle r="${i % 7 === 0 ? 2.8 : 2.1}" fill="${fill}" opacity="${f.op}"><animate attributeName="cx" values="${f.xs.join(';')}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/><animate attributeName="cy" values="${f.ys.join(';')}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/></circle>`); }
  if (dark) p.push(`<circle cx="${cx}" cy="${cy}" r="230" fill="${c.accent}" opacity=".05"><animate attributeName="r" values="220;240;220" dur="9s" repeatCount="indefinite"/></circle>`);
  p.push('</svg>');
  return p.join('\n');
}
const out = join(ROOT, 'assets'); mkdirSync(out, { recursive: true });
for (const t of ['banner', 'light']) { const s = build(t); writeFileSync(join(out, `entrance-${t}.svg`), s); console.log(`entrance-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
