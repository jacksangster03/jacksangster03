// Concept 2: computational research notebook. A figure panel: (a) dopamine, real RDKit geometry,
// (b) a loss surface with gradient descent drawing itself, (c) a DNA helix. Serif title, mono captions.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SERIF, MONO, SANS, esc, r1, dopamine, lossF, descentPath, project, svgOpen, mix } from './lib.mjs';

const W = 1200, H = 450;
const ELEMENT = { C: 'deep', O: 'accent', N: 'mint', H: 'faint' };

function panelMolecule(c, x0, y0, w, h) {
  const out = [], cx = x0 + w / 2, cy = y0 + h / 2, sc = 95, ry = 0.5, rx = 0.3;
  const atoms = dopamine.atoms.map((a) => ({ ...a, p2: project(a.p.map((v) => v * 1.05), ry, rx, cx, cy, sc) }));
  for (const [i, j, order] of dopamine.bonds) {
    const a = atoms[i].p2, b = atoms[j].p2;
    out.push(`<line x1="${r1(a.x)}" y1="${r1(a.y)}" x2="${r1(b.x)}" y2="${r1(b.y)}" stroke="${c.muted}" stroke-width="${order > 1 ? 3.2 : 2}" stroke-linecap="round" opacity=".8"/>`);
    if (order > 1) out.push(`<line x1="${r1(a.x)}" y1="${r1(a.y)}" x2="${r1(b.x)}" y2="${r1(b.y)}" stroke="${c.bg}" stroke-width="1" stroke-linecap="round"/>`);
  }
  atoms.sort((a, b) => b.p2.z - a.p2.z);
  for (const a of atoms) {
    const heavy = a.el !== 'H', r = heavy ? 7.5 : 4;
    out.push(`<circle cx="${r1(a.p2.x)}" cy="${r1(a.p2.y)}" r="${r}" fill="${c[ELEMENT[a.el]]}" stroke="${c.bg}" stroke-width="1.5"/>`);
  }
  return out.join('');
}

function panelSurface(c, x0, y0, w, h) {
  const out = [], cx = x0 + w / 2, cy = y0 + h / 2 + 10, sc = 92, ry = 0.75, rx = 0.55, n = 19;
  const P = (x, z) => project([x, lossF(x, z), z], ry, rx, cx, cy, sc);
  for (let r = 0; r < n; r++) {
    const row = [], col = [];
    for (let k = 0; k < n; k++) { const a = (r / (n - 1) - 0.5) * 2.3, b = (k / (n - 1) - 0.5) * 2.3; const p1 = P(b, a), p2 = P(a, b); row.push(`${r1(p1.x)},${r1(p1.y)}`); col.push(`${r1(p2.x)},${r1(p2.y)}`); }
    out.push(`<polyline points="${row.join(' ')}" fill="none" stroke="${c.accent}" stroke-width=".8" opacity=".55"/>`);
    out.push(`<polyline points="${col.join(' ')}" fill="none" stroke="${c.accent}" stroke-width=".8" opacity=".35"/>`);
  }
  const path = descentPath(140).map((p) => project([p[0], p[1] + 0.02, p[2]], ry, rx, cx, cy, sc));
  const d = path.map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join(' ');
  let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  const L = Math.ceil(len) + 2, end = path[path.length - 1];
  out.push(`<path d="${d}" fill="none" stroke="${c.mint}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L}"><animate attributeName="stroke-dashoffset" values="${L};0;0;${L}" keyTimes="0;.55;.85;1" dur="7s" repeatCount="indefinite"/></path>`);
  out.push(`<circle r="4.5" fill="${c.mint}"><animateMotion dur="7s" repeatCount="indefinite" keyPoints="0;1;1;0" keyTimes="0;.55;.85;1" calcMode="linear" path="${d}"/></circle>`);
  out.push(`<circle cx="${r1(end.x)}" cy="${r1(end.y)}" r="9" fill="none" stroke="${c.mint}" stroke-width="1" opacity=".6"/>`);
  return out.join('');
}

function panelDna(c, x0, y0, w, h) {
  const out = [], cx = x0 + w / 2, cy = y0 + h / 2, sc = 78, ry = 0.3, rx = 0.12, turns = 2, R = 0.4, Hh = 2.2;
  for (let s = 0; s < 2; s++) {
    const pts = [];
    for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * turns * Math.PI * 2 + s * Math.PI; const p = project([Math.cos(a) * R, (t - 0.5) * Hh, Math.sin(a) * R], ry, rx, cx, cy, sc); pts.push(`${r1(p.x)},${r1(p.y)}`); }
    out.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${s ? c.accent : c.deep}" stroke-width="2.4" stroke-linejoin="round" opacity=".9"/>`);
  }
  for (let k = 0; k < 22; k++) {
    const t = (k + 0.5) / 22, a = t * turns * Math.PI * 2;
    const A = project([Math.cos(a) * R, (t - 0.5) * Hh, Math.sin(a) * R], ry, rx, cx, cy, sc), B = project([-Math.cos(a) * R, (t - 0.5) * Hh, -Math.sin(a) * R], ry, rx, cx, cy, sc);
    const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    out.push(`<line x1="${r1(A.x)}" y1="${r1(A.y)}" x2="${r1(M.x)}" y2="${r1(M.y)}" stroke="${c.mint}" stroke-width="2" stroke-linecap="round" opacity=".85"/><line x1="${r1(M.x)}" y1="${r1(M.y)}" x2="${r1(B.x)}" y2="${r1(B.y)}" stroke="${c.muted}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`);
  }
  return out.join('');
}

function build(theme) {
  const c = THEMES[theme];
  const parts = [svgOpen(W, H, `aria-label="Jack Sangster. Figure: dopamine, a loss surface with gradient descent, a DNA helix."`)];
  parts.push(`<rect width="${W}" height="${H}" fill="${c.bg}"/>`);
  parts.push(`<text x="72" y="78" font-family="${SERIF}" font-size="46" font-weight="500" letter-spacing="-1" fill="${c.ink}">Jack Sangster</text>`);
  parts.push(`<text x="74" y="106" font-family="${SANS}" font-size="16" fill="${c.muted}">Biochemistry, finance and computer science. Machine learning for science, health and finance.</text>`);
  parts.push(`<text x="${W - 72}" y="78" text-anchor="end" font-family="${MONO}" font-size="12" letter-spacing="2" fill="${c.faint}">MADRID · 2026</text>`);
  parts.push(`<line x1="72" y1="130" x2="${W - 72}" y2="130" stroke="${c.rule}"/>`);
  const panels = [
    ['a', 'Dopamine. RDKit geometry.', panelMolecule],
    ['b', 'Gradient descent, 140 steps.', panelSurface],
    ['c', 'DNA, 22 base pairs.', panelDna],
  ];
  const pw = (W - 144 - 2 * 28) / 3, py = 150, ph = 230;
  panels.forEach(([k, cap, fn], i) => {
    const x = 72 + i * (pw + 28);
    parts.push(`<rect x="${x}" y="${py}" width="${pw}" height="${ph}" rx="6" fill="${c.surface}" stroke="${c.rule}"/>`);
    parts.push(`<clipPath id="p${k}"><rect x="${x}" y="${py}" width="${pw}" height="${ph}" rx="6"/></clipPath><g clip-path="url(#p${k})">${fn(c, x, py, pw, ph)}</g>`);
    parts.push(`<text x="${x + 12}" y="${py + 22}" font-family="${MONO}" font-size="12" font-weight="700" fill="${c.ink}">(${k})</text>`);
    parts.push(`<text x="${x}" y="${py + ph + 24}" font-family="${MONO}" font-size="11.5" fill="${c.muted}">${esc(cap)}</text>`);
  });
  parts.push(`<text x="72" y="${H - 14}" font-family="${MONO}" font-size="11" fill="${c.faint}">Figure 1. Three things I keep coming back to: molecules, optimisation, and the code between them.</text>`);
  parts.push('</svg>');
  return parts.join('\n');
}

const out = join(ROOT, 'concepts', '2-notebook', 'assets');
mkdirSync(out, { recursive: true });
for (const t of ['light', 'dark']) { const s = build(t); writeFileSync(join(out, `header-${t}.svg`), s); console.log(`header-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
