// Concept 1: scientific particle system. One SVG, 380 particles, SMIL keyframes that hold and
// rotate each object then morph into the next: brain → DNA → dopamine → neural network → loss surface.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, MONO, esc, r0, rng, brainPoints, dnaPoints, moleculePoints, networkPoints, surfacePoints, sortSpatial, project, svgOpen, mix } from './lib.mjs';

const W = 1200, H = 440, N = 320;
const rand = rng(20261128);
const shapes = [
  { label: 'Neuroscience', caption: 'the brain', pts: sortSpatial(brainPoints(N, rand)), rx: 0.2, spin: 1 },
  { label: 'Genetics', caption: 'DNA double helix', pts: sortSpatial(dnaPoints(N, rand)), rx: 0.15, spin: 1 },
  { label: 'Chemistry', caption: 'dopamine, C₈H₁₁NO₂', pts: sortSpatial(moleculePoints(N, rand)), rx: 0.25, spin: 1 },
  { label: 'Machine learning', caption: 'a neural network', pts: sortSpatial(networkPoints(N, rand)), rx: 0.15, spin: 0 },
  { label: 'Optimisation', caption: 'a loss surface', pts: sortSpatial(surfacePoints(N)), rx: 0.55, spin: 0.35 },
];
const HOLD = 5.2, MORPH = 1.3, PHASE = HOLD + MORPH, TOTAL = PHASE * shapes.length, SAMPLES = 7;
const cx = 900, cy = 210, scale = 185;

// keyTimes shared by every particle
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
      xs.push(r0(p.x)); ys.push(r0(p.y)); os.push((0.25 + p.depth * 0.7).toFixed(2));
    }
  });
  xs.push(xs[0]); ys.push(ys[0]); os.push(os[0]);
  return { xs, ys, os };
}

function build(theme) {
  const c = THEMES[theme];
  const parts = [svgOpen(W, H, `aria-label="Jack Sangster. Science, computation and AI."`)];
  parts.push(`<rect width="${W}" height="${H}" fill="${c.bg}"/>`);
  // left copy
  parts.push(`<text x="72" y="150" font-family="${MONO}" font-size="12" letter-spacing="3" fill="${c.accentInk}">SCIENCE · COMPUTATION · AI</text>`);
  parts.push(`<text x="70" y="226" font-family="${SANS}" font-size="68" font-weight="800" letter-spacing="-2.5" fill="${c.ink}">Jack Sangster</text>`);
  parts.push(`<text x="72" y="268" font-family="${SANS}" font-size="19" fill="${c.muted}">Biochemistry at Imperial. Finance and computer science at IE.</text>`);
  parts.push(`<text x="72" y="294" font-family="${SANS}" font-size="19" fill="${c.muted}">Machine learning for science, health and finance.</text>`);
  // rotating discipline label
  shapes.forEach((sh, s) => {
    const vals = shapes.map((_, k) => (k === s ? 1 : 0)).join(';') + `;${s === 0 ? 1 : 0}`;
    const kt = shapes.map((_, k) => ((k * PHASE) / TOTAL).toFixed(4)).join(';') + ';1';
    parts.push(`<g opacity="0"><animate attributeName="opacity" values="${vals}" keyTimes="${kt}" calcMode="discrete" dur="${TOTAL}s" repeatCount="indefinite"/>` +
      `<text x="72" y="352" font-family="${SANS}" font-size="15" font-weight="700" fill="${c.ink}">${esc(sh.label)}</text>` +
      `<text x="72" y="374" font-family="${SANS}" font-size="14" fill="${c.faint}">${esc(sh.caption)}</text></g>`);
  });
  // floor shadow
  parts.push(`<ellipse cx="${cx}" cy="${cy + 200}" rx="175" ry="14" fill="${c.ink}" opacity="${theme === 'dark' ? 0.25 : 0.07}"/>`);
  // particles
  const near = mix(c.deep, c.accent, 0.15), far = mix(c.accent, c.bg, 0.35);
  for (let i = 0; i < N; i++) {
    const f = frames(i);
    const fill = i % 19 === 0 ? c.mint : i % 2 ? near : mix(near, far, 0.5);
    const op = (f.os.reduce((a, b) => a + Number(b), 0) / f.os.length).toFixed(2);
    parts.push(`<circle r="${i % 7 === 0 ? 2.6 : 1.9}" fill="${fill}" opacity="${op}">` +
      `<animate attributeName="cx" values="${f.xs.join(';')}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/>` +
      `<animate attributeName="cy" values="${f.ys.join(';')}" keyTimes="${keyTimes}" dur="${TOTAL}s" repeatCount="indefinite"/></circle>`);
  }
  parts.push('</svg>');
  return parts.join('\n');
}

const out = join(ROOT, 'concepts', '1-particles', 'assets');
mkdirSync(out, { recursive: true });
for (const t of ['light', 'dark']) { const s = build(t); writeFileSync(join(out, `header-${t}.svg`), s); console.log(`header-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
