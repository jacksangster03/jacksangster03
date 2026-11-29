// README entrance: six animated objects, each held 6 s, joined by continuous 1.8 s particle transformations (46.8 s loop). Adaptive palettes: 'light' (pale sage)
// and 'dark' (forest), chosen through <picture>. No captions: the README's alt text describes the objects.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, MONO, esc, r1, rng, svgOpen, mix } from './lib.mjs';
import { OBJECTS, networkLayout, lossPathSVG, OBJ_PAL } from './objects.mjs';
import { readFileSync } from 'node:fs';
import { textW } from './badges.mjs';
import { dnaAnim, dopamineAnim, networkAnim, lossAnim, proteinAnim, brainAnim } from './motion.mjs';

const W = 1400, H = 560, S = 420, N = 440;
const OX = 1040 - S / 2, OY = 268 - S / 2;
// Timeline: each object holds for HOLD s, then one continuous T s transformation carries its particles into the next
// object: the outgoing structure dissolves over 0–35 %, particles fly 15–80 % (each a little offset, on a bent path),
// the incoming structure materialises 55–100 %, the last particles settle and fade 80–100 %. Loop opens on the first
// object fully formed and closes with the last transition back into it, so the seam is invisible.
const HOLD = 6, T = 1.8, CYCLE = HOLD + T, TOTAL = CYCLE * OBJECTS.length, DISS = 0.35, FLY0 = 0.15, FLY1 = 0.8, IN0 = 0.55, SETTLE = 0.8, JIT = 0.14;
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
  // structures: hold k runs from Hk to Hk+HOLD; the transition k→k+1 follows. Materialise during the end of the
  // previous transition (Hk-0.45T..Hk), dissolve at the start of the next (Hk+HOLD..+0.35T). Object 0 wraps.
  const T0 = (1 - IN0) * T; // motion phase at which the designed view is shown (hold start), see motion.mjs
  OBJECTS.forEach((ob, k) => {
    const Hk = k * CYCLE, times = [], vals = [];
    if (k === 0) { times.push(0, HOLD, HOLD + DISS * T, TOTAL - T0, TOTAL); vals.push(1, 1, 0, 0, 1); }
    else { times.push(0, Hk - T0, Hk, Hk + HOLD, Hk + HOLD + DISS * T, TOTAL); vals.push(0, 0, 1, 1, 0, 0); }
    const inner = ob.key === 'brain' ? brainAnim(S, theme) : ob.key === 'dna' ? dnaAnim(S, theme, CYCLE, T0) : ob.key === 'dopamine' ? dopamineAnim(S, theme, CYCLE, T0) : ob.key === 'protein' ? proteinAnim(S, theme) : ob.key === 'network' ? networkAnim(S, theme, CYCLE, T0, rand) : lossAnim(S, theme, CYCLE, T0);
    // the object's own animations run on the object cycle, offset so that phase 0 is where it begins to materialise and the designed view (phase T0) lands on the hold start
    const innerT = inner.replace(/repeatCount="indefinite"/g, `begin="-${T0.toFixed(2)}s" repeatCount="indefinite"`);
    p.push(`<g opacity="${k === 0 ? 1 : 0}"><animate attributeName="opacity" values="${vals.join(';')}" keyTimes="${times.map(kt).join(';')}" calcMode="spline" keySplines="${times.slice(1).map(() => '.4 0 .6 1').join(';')}" dur="${TOTAL}s" repeatCount="indefinite"/>${innerT}</g>`);
  });
  // particles: one persistent set. Hidden on each hold; during transition k→k+1 they appear on the dissolving object,
  // leave with a small per-particle delay along a gently bent path, and fade as the incoming structure takes over.
  const near = theme === 'dark' ? o.mint : o.deep, far = o.accent;
  const opT = [0], opV = [0];
  OBJECTS.forEach((_, k) => { const t0 = k * CYCLE + HOLD; opT.push(t0, t0 + DISS * 0.9 * T, t0 + SETTLE * T, t0 + T); opV.push(0, 1, 1, 0); });
  p.push(`<g opacity="0"><animate attributeName="opacity" values="${opV.join(';')}" keyTimes="${opT.map(kt).join(';')}" dur="${TOTAL}s" repeatCount="indefinite"/>`);
  const EASE = '.42 0 .58 1', LIN = '0 0 1 1';
  for (let i = 0; i < N; i++) {
    const j = rand(), bend = (rand() - 0.5) * 0.24; const xs = [], ys = [], ts = [], sp = [];
    OBJECTS.forEach((_, k) => { const a = anchors[k][i], b = anchors[(k + 1) % OBJECTS.length][i]; const t0 = k * CYCLE + HOLD, s0 = t0 + (FLY0 + JIT * j) * T, s1 = t0 + (FLY1 - JIT * 0.5 + JIT * j) * T, sm = (s0 + s1) / 2;
      const dx = b.x - a.x, dy = b.y - a.y; const mxp = a.x + dx / 2 - dy * bend, myp = a.y + dy / 2 + dx * bend;
      ts.push(k * CYCLE, s0, sm, s1); xs.push(a.x, a.x, mxp, b.x); ys.push(a.y, a.y, myp, b.y); sp.push(LIN, EASE, EASE, LIN); });
    ts.push(TOTAL); xs.push(anchors[0][i].x); ys.push(anchors[0][i].y);
    const X = xs.map((v) => Math.round(v)).join(';'), Y = ys.map((v) => Math.round(v)).join(';'), K = ts.map(kt).join(';'), KS = sp.join(';');
    const d = anchors[0][i].d; const fill = i % 13 === 0 ? (theme === 'dark' ? o.white : o.accent) : mix(far, near, 0.3 + d * 0.5);
    p.push(`<circle r="${i % 5 === 0 ? 2.1 : 1.6}" fill="${fill}" opacity="${(0.55 + d * 0.4).toFixed(2)}"><animate attributeName="cx" values="${X}" keyTimes="${K}" calcMode="spline" keySplines="${KS}" dur="${TOTAL}s" repeatCount="indefinite"/><animate attributeName="cy" values="${Y}" keyTimes="${K}" calcMode="spline" keySplines="${KS}" dur="${TOTAL}s" repeatCount="indefinite"/></circle>`);
  }
  p.push('</g></g></svg>');
  return p.join('\n');
}
const out = join(ROOT, 'assets'); mkdirSync(out, { recursive: true });
for (const t of ['light', 'dark']) { const s = build(t); writeFileSync(join(out, `entrance-${t}.svg`), s); console.log(`entrance-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
