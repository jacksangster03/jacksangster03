// Concept 5 (hybrid): the particle morph from concept 1 beside the notebook typography of concept 2.
// Serif name, mono figure caption that changes with the object, 320 SMIL particles.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SERIF, SANS, MONO, esc, r0, rng, brainPoints, dnaPoints, moleculePoints, networkPoints, surfacePoints, sortSpatial, project, svgOpen, mix } from './lib.mjs';

const W = 1200, H = 400, N = 320;
const rand = rng(20261128);
const shapes = [
  { cap: 'Fig. 1a. The brain.', pts: sortSpatial(brainPoints(N, rand)), rx: 0.2, spin: 1 },
  { cap: 'Fig. 1b. DNA, two strands and base pairs.', pts: sortSpatial(dnaPoints(N, rand)), rx: 0.15, spin: 1 },
  { cap: 'Fig. 1c. Dopamine, C₈H₁₁NO₂ (RDKit geometry).', pts: sortSpatial(moleculePoints(N, rand)), rx: 0.25, spin: 1 },
  { cap: 'Fig. 1d. A five-layer neural network.', pts: sortSpatial(networkPoints(N, rand)), rx: 0.15, spin: 0 },
  { cap: 'Fig. 1e. A loss surface.', pts: sortSpatial(surfacePoints(N)), rx: 0.55, spin: 0.35 },
];
const HOLD = 5.5, MORPH = 1.4, PHASE = HOLD + MORPH, TOTAL = PHASE * shapes.length, SAMPLES = 7;
const cx = 905, cy = 185, scale = 165;
const times = [];
shapes.forEach((_, s) => { for (let j = 0; j < SAMPLES; j++) times.push((s * PHASE + (j / (SAMPLES - 1)) * HOLD) / TOTAL); });
times.push(1);
const keyTimes = times.map((t) => t.toFixed(4)).join(';');
function frames(i) {
  const xs = [], ys = [], os = [];
  shapes.forEach((sh, s) => {
    for (let j = 0; j < SAMPLES; j++) {
      const prog = j / (SAMPLES - 1);
      const ry = (s === 3 ? Math.sin(prog * Math.PI * 2) * 0.35 : prog * 0.9 * sh.spin + s * 0.4) + (s === 4 ? 0.6 : 0);
      const p = project(sh.pts[i], ry, sh.rx, cx, cy, scale);
      xs.push(r0(p.x)); ys.push(r0(p.y)); os.push(0.25 + p.depth * 0.7);
    }
  });
  xs.push(xs[0]); ys.push(ys[0]);
  return { xs, ys, op: (os.reduce((a, b) => a + b, 0) / os.length).toFixed(2) };
}
function build(theme) {
  const c = THEMES[theme];
  const p = [svgOpen(W, H, `aria-label="Jack Sangster. Figure 1: brain, DNA, dopamine, neural network, loss surface."`)];
  p.push(`<rect width="${W}" height="${H}" fill="${c.bg}"/>`);
  p.push(`<text x="72" y="118" font-family="${SERIF}" font-size="54" font-weight="500" letter-spacing="-1.2" fill="${c.ink}">Jack Sangster</text>`);
  p.push(`<text x="74" y="152" font-family="${SANS}" font-size="17" fill="${c.muted}">Biochemistry, finance and computer science.</text>`);
  p.push(`<text x="74" y="176" font-family="${SANS}" font-size="17" fill="${c.muted}">Machine learning for science, health and finance.</text>`);
  p.push(`<text x="74" y="222" font-family="${MONO}" font-size="12" letter-spacing="2" fill="${c.accentInk}">MADRID · IE UNIVERSITY · IMPERIAL COLLEGE LONDON</text>`);
  p.push(`<line x1="72" y1="${H - 56}" x2="${W - 72}" y2="${H - 56}" stroke="${c.rule}"/>`);
  shapes.forEach((sh, s) => {
    const vals = shapes.map((_, k) => (k === s ? 1 : 0)).join(';') + `;${s === 0 ? 1 : 0}`;
    const kt = shapes.map((_, k) => ((k * PHASE) / TOTAL).toFixed(4)).join(';') + ';1';
    p.push(`<text x="72" y="${H - 30}" font-family="${MONO}" font-size="11.5" fill="${c.muted}" opacity="0">${esc(sh.cap)}<animate attributeName="opacity" values="${vals}" keyTimes="${kt}" calcMode="discrete" dur="${TOTAL}s" repeatCount="indefinite"/></text>`);
  });
  p.push(`<text x="${W - 72}" y="${H - 30}" text-anchor="end" font-family="${MONO}" font-size="11.5" fill="${c.faint}">one particle system, five objects</text>`);
  const near = mix(c.deep, c.accent, 0.15), far = mix(c.accent, c.bg, 0.35);
  for (let i = 0; i < N; i++) {
    const f = frames(i), fill = i % 19 === 0 ? c.mint : i % 2 ? near : mix(near, far, 0.5);
    p.push(`<circle r="${i % 7 === 0 ? 2.6 : 1.9}" fill="${fill}" opacity="${f.op}"><animate attributeName="cx" values="${f.xs.join(';')}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/><animate attributeName="cy" values="${f.ys.join(';')}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/></circle>`);
  }
  p.push('</svg>');
  return p.join('\n');
}
const out = join(ROOT, 'concepts', '5-hybrid', 'assets'); mkdirSync(out, { recursive: true });
for (const t of ['light', 'dark']) { const s = build(t); writeFileSync(join(out, `header-${t}.svg`), s); console.log(`hybrid header-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
