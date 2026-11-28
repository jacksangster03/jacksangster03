// README entrance, hybrid: particles gather into each object (1.2 s), the structure fades in over them
// (0.6 s), holds for 6 s with the particles faded out, then dissolves (1.2 s) while
// the particles drift to the next object. Six objects, 54 s loop. Adaptive palettes: 'light' (pale sage)
// and 'dark' (forest), chosen through <picture>. No captions: the README's alt text describes the objects.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, MONO, esc, r1, rng, svgOpen, mix } from './lib.mjs';
import { OBJECTS, networkLayout, lossPathSVG, OBJ_PAL } from './objects.mjs';
import { readFileSync } from 'node:fs';
import { textW } from './badges.mjs';

const W = 1400, H = 560, S = 420, N = 440;
const OX = 1040 - S / 2, OY = 268 - S / 2;
const FORM = 1.2, REVEAL = 0.6, HOLD = 6, DISSOLVE = 1.2, CYCLE = FORM + REVEAL + HOLD + DISSOLVE, TOTAL = CYCLE * OBJECTS.length;
const LINES = ['Machine learning for science, health and finance.', 'Exploring how machines learn and forget.', 'From molecular structures to predictive models.', 'Building and evaluating applied AI systems.'];
const ALT = 'Jack Sangster. Six scientific objects assembled from particles in turn: the human brain, a DNA double helix, dopamine, choline kinase beta (PDB 3FEG), a neural network and gradient descent on a loss surface.';

function build(theme) {
  const c = THEMES[theme === 'dark' ? 'banner' : 'light'], o = OBJ_PAL[theme], rand = rng(20261129);
  const p = [svgOpen(W, H, `aria-label="${esc(ALT)}"`)];
  p.push(`<rect width="${W}" height="${H}" fill="${c.bg}" rx="18"/>`);
  // name with entrance
  p.push(`<text x="78" y="118" font-family="${MONO}" font-size="12.5" letter-spacing="3" fill="${c.accentInk}">SCIENCE · AI · FINANCE</text>`);
  p.push(`<text x="76" y="236" font-family="${SANS}" font-size="104" font-weight="800" letter-spacing="-4" fill="${c.ink}">Jack<animate attributeName="opacity" values="0;1" dur=".9s" fill="freeze"/></text>`);
  p.push(`<text x="76" y="336" font-family="${SANS}" font-size="104" font-weight="800" letter-spacing="-4" fill="${c.ink}">Sangster<animate attributeName="opacity" values="0;1" dur=".9s" begin=".15s" fill="freeze"/></text>`);
  // typing: the text is forced to the measured width (textLength), so the clip and the cursor end exactly where the glyphs do.
  // Discrete opacity keyframes hold each value until the next key, so the cursor must switch to 0 at the end of the delete, not at the loop end.
  const TYPE = 2.2, HOLDT = 2.6, DEL = 0.8, GAP = 0.3, PER = TYPE + HOLDT + DEL + GAP, TT = PER * LINES.length;
  LINES.forEach((line, i) => {
    // character-stepped reveal: the clip and the cursor jump one glyph at a time (discrete keyframes), so a
    // half-revealed first letter can never read as a second cursor, and the cursor always sits after the
    // last whole character. Cursor hidden outside this line's window.
    const n = line.length, w = Math.round(textW(line, 22) * 0.93), cw = w / n, t0 = i * PER;
    const vals = [], times = [];
    const push = (t, k) => { times.push(t); vals.push(k); };
    push(0, 0); push(t0, 0);
    for (let k = 1; k <= n; k++) push(t0 + (k / n) * TYPE, k);
    push(t0 + TYPE + HOLDT, n);
    for (let k = n - 1; k >= 0; k--) push(t0 + TYPE + HOLDT + ((n - k) / n) * DEL, k);
    push(TT, 0);
    const kt = times.map((t) => (t / TT).toFixed(5)).join(';');
    const widths = vals.map((k) => (k === n ? w + 4 : Math.round(k * cw))).join(';'), xs = vals.map((k) => Math.round(80 + k * cw)).join(';');
    const vis = times.map((t) => (t >= t0 && t < t0 + TYPE + HOLDT + DEL ? 1 : 0)); vis[vis.length - 1] = 0;
    p.push(`<clipPath id="ty${i}"><rect x="76" y="360" height="40" width="0"><animate attributeName="width" values="${widths}" keyTimes="${kt}" calcMode="discrete" dur="${TT}s" repeatCount="indefinite"/></rect></clipPath>`);
    p.push(`<text clip-path="url(#ty${i})" x="78" y="388" font-family="${SANS}" font-size="22" font-weight="500" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${c.muted}">${esc(line)}</text>`);
    p.push(`<rect y="369" width="2" height="25" fill="${c.accent}" opacity="0"><animate attributeName="x" values="${xs}" keyTimes="${kt}" calcMode="discrete" dur="${TT}s" repeatCount="indefinite"/><animate attributeName="opacity" values="${vis.join(';')}" keyTimes="${kt}" calcMode="discrete" dur="${TT}s" repeatCount="indefinite"/></rect>`);
  });
  p.push(`<text x="78" y="446" font-family="${SANS}" font-size="14.5" fill="${c.muted}">Imperial College London · IE Business School · IE School of Science &amp; Technology · Madrid</text>`);

  // ── objects ──
  const anchors = OBJECTS.map((ob) => ob.particles(S, N, rand));
  const kt = (t) => (t / TOTAL).toFixed(4);
  p.push(`<g transform="translate(${OX} ${OY})">`);
  // structures, each with its opacity window
  OBJECTS.forEach((ob, k) => {
    const t0 = k * CYCLE;
    const times = [0, t0 + FORM, t0 + FORM + REVEAL, t0 + FORM + REVEAL + HOLD, t0 + FORM + REVEAL + HOLD + 0.6, TOTAL];
    const vals = ['0', '0', '1', '1', '0', '0'];
    if (k === 0) { times.splice(1, 0, 0.0001); vals.splice(1, 0, '0'); }
    let inner = ob.svg(S, theme);
    if (ob.key === 'brain') {
      // pre-rendered WebGL frames (same renderer as the website), one WebP strip stepping through 36 views over the hold
      const strip = readFileSync(join(ROOT, 'data', 'frames', `brain-strip-${theme}.txt`), 'utf8').trim(); const NF = 36, BS = Math.round(S * 1.12), off = Math.round((S - BS) / 2);
      const xs = Array.from({ length: NF }, (_, k) => off - k * BS).join(';'), kts = Array.from({ length: NF }, (_, k) => (k / NF).toFixed(4)).join(';');
      inner = `<clipPath id="brainclip"><rect x="${off}" y="${off}" width="${BS}" height="${BS}"/></clipPath><g clip-path="url(#brainclip)"><image href="${strip}" x="${off}" y="${off}" width="${BS * NF}" height="${BS}" preserveAspectRatio="none"><animate attributeName="x" values="${xs}" keyTimes="${kts}" calcMode="discrete" dur="${HOLD + REVEAL}s" repeatCount="indefinite"/></image></g>`;
    }
    // subtle motion while the molecules hold: a slow sway about the centre
    if (ob.key === 'dna' || ob.key === 'dopamine' || ob.key === 'protein') inner = `<g><animateTransform attributeName="transform" type="rotate" values="-2.5 ${S / 2} ${S / 2};2.5 ${S / 2} ${S / 2};-2.5 ${S / 2} ${S / 2}" dur="7s" repeatCount="indefinite"/>${inner}</g>`;
    if (ob.key === 'network') { // signals travelling along a few connections
      const nodes = networkLayout(S); const sig = []; let n = 0;
      for (let li = 0; li < nodes.length - 1 && n < 14; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) { if (rand() < 0.09 && n < 14) { n++; sig.push(`<circle r="${r1(S * 0.011)}" fill="${o.white}" stroke="${o.accent}" stroke-width="${r1(S * 0.004)}"><animateMotion dur="${(1.4 + rand() * 1.2).toFixed(2)}s" begin="${(rand() * 2).toFixed(2)}s" repeatCount="indefinite" path="M${r1(a.x)} ${r1(a.y)} L${r1(b.x)} ${r1(b.y)}"/></circle>`); } }
      inner = inner.replace(/<\/g>$/, sig.join('') + '</g>');
    }
    if (ob.key === 'loss') { // a point sliding down the trajectory
      inner = inner.replace(/<\/g>$/, `<circle r="${r1(S * 0.016)}" fill="${theme === 'dark' ? o.mint : o.ink}"><animateMotion dur="5s" repeatCount="indefinite" path="${lossPathSVG(S)}"/></circle></g>`);
    }
    p.push(`<g opacity="0"><animate attributeName="opacity" values="${vals.join(';')}" keyTimes="${times.map(kt).join(';')}" dur="${TOTAL}s" repeatCount="indefinite"/>${inner}</g>`);
  });
  // particles: one set that travels object to object; dimmer while a structure is shown
  const near = theme === 'dark' ? o.mint : o.deep, far = theme === 'dark' ? o.accent : o.accent;
  const opT = [], opV = [];
  OBJECTS.forEach((_, k) => { const t0 = k * CYCLE; opT.push(t0, t0 + FORM, t0 + FORM + REVEAL, t0 + FORM + REVEAL + HOLD, t0 + FORM + REVEAL + HOLD + 0.6); opV.push(1, 1, 0, 0, 1); });
  opT.push(TOTAL); opV.push(1);
  p.push(`<g><animate attributeName="opacity" values="${opV.join(';')}" keyTimes="${opT.map(kt).join(';')}" dur="${TOTAL}s" repeatCount="indefinite"/>`);
  for (let i = 0; i < N; i++) {
    const xs = [], ys = [], ts = [];
    const scatter = (k) => { const a = anchors[k][i], b = anchors[(k + 1) % OBJECTS.length][i]; const ang = rand() * Math.PI * 2, r = 40 + rand() * 90; return { x: (a.x + b.x) / 2 + Math.cos(ang) * r, y: (a.y + b.y) / 2 + Math.sin(ang) * r }; };
    const scat = OBJECTS.map((_, k) => scatter(k));
    OBJECTS.forEach((_, k) => { const t0 = k * CYCLE, a = anchors[k][i], s0 = scat[(k + OBJECTS.length - 1) % OBJECTS.length], s1 = scat[k];
      ts.push(t0, t0 + FORM, t0 + FORM + REVEAL + HOLD, t0 + CYCLE); xs.push(s0.x, a.x, a.x, s1.x); ys.push(s0.y, a.y, a.y, s1.y); });
    const X = xs.map((v) => Math.round(v)).join(';'), Y = ys.map((v) => Math.round(v)).join(';'), K = ts.map(kt).join(';');
    const d = anchors[0][i].d; const fill = i % 13 === 0 ? (theme === 'dark' ? o.white : o.accent) : mix(far, near, 0.3 + d * 0.5);
    p.push(`<circle r="${i % 5 === 0 ? 2.6 : 1.9}" fill="${fill}" opacity="${(0.55 + d * 0.4).toFixed(2)}"><animate attributeName="cx" values="${X}" keyTimes="${K}" dur="${TOTAL}s" repeatCount="indefinite"/><animate attributeName="cy" values="${Y}" keyTimes="${K}" dur="${TOTAL}s" repeatCount="indefinite"/></circle>`);
  }
  p.push('</g></g></svg>');
  return p.join('\n');
}
const out = join(ROOT, 'assets'); mkdirSync(out, { recursive: true });
for (const t of ['light', 'dark']) { const s = build(t); writeFileSync(join(out, `entrance-${t}.svg`), s); console.log(`entrance-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
