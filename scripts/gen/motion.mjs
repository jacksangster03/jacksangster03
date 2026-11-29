// Animated versions of the six objects for the README entrance. GitHub strips scripts from SVG, so the
// motion is SMIL only: rotations are precomputed as keyframes of projected geometry (DNA, dopamine, the
// network, the loss surface), the protein is an animated WebP turntable rendered by PyMOL from 3FEG, and
// the brain render floats and tilts. Every animation runs on the object cycle (CYCLE seconds), so each
// appearance shows the same motion, and the designed view (objects.mjs) is reached when the hold begins.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, dopamine, lossF, descentPath, project, mix, rng } from './lib.mjs';
import { OBJ_PAL, OBJ_SCALE, networkLayout } from './objects.mjs';

const r1 = (n) => Math.round(n * 10) / 10;
const depthOf = (z) => Math.min(1, Math.max(0, 1 - (z + 1) / 2));
function rot(p, ry, rx) { const x = p[0] * Math.cos(ry) + p[2] * Math.sin(ry); let z = -p[0] * Math.sin(ry) + p[2] * Math.cos(ry); const y = p[1] * Math.cos(rx) - z * Math.sin(rx); z = p[1] * Math.sin(rx) + z * Math.cos(rx); return [x, y, z]; }
// phases: sampled over one cycle; t0 is when the structure is fully revealed (the designed view)
const K = 24;
const phases = (cycle, k = K) => Array.from({ length: k + 1 }, (_, i) => (i / k) * cycle);
const r0 = (n) => Math.round(n);
const vals = (arr) => arr.map((v) => (typeof v === 'number' ? r0(v) : v)).join(';');
// every object animation shares the object cycle; the hold begins T0 into it, so the designed view sits at phase t0
const anim = (attr, values, cycle, extra = '') => `<animate attributeName="${attr}" values="${vals(values)}" dur="${cycle}s" repeatCount="indefinite"${extra}/>`;

// ─── DNA: a genuine turn about the helix axis (18 s per revolution), strands as chunked polylines with
//     depth-shaded stroke, rungs as lines; all positions keyframed ───
export function dnaAnim(S, theme, cycle, t0) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.46 * OBJ_SCALE, turns = 1.9, R = 0.3, H = 1.55, rungs = 17, steps = 84, chunks = 7, rx = 0.12;
  const ryAt = (t) => 0.35 + (t - t0) * (2 * Math.PI / 18);
  const ph = phases(cycle);
  const strand = (s, ry) => Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, a = t * turns * Math.PI * 2 + s * Math.PI; return project([Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R], ry, rx, cx, cy, sc); });
  const out = [];
  // rungs first (behind), then the strands
  for (let k = 0; k < rungs; k++) {
    const t = (k + 0.5) / rungs, a = t * turns * Math.PI * 2; const P = [], Q = [], D = [];
    for (const tt of ph) { const ry = ryAt(tt); P.push(project([Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R], ry, rx, cx, cy, sc)); Q.push(project([-Math.cos(a) * R, (t - 0.5) * H, -Math.sin(a) * R], ry, rx, cx, cy, sc)); }
    for (let i = 0; i <= K; i++) D.push(depthOf((P[i].z + Q[i].z) / 2));
    out.push(`<line stroke-linecap="round">${anim('x1', P.map((p) => p.x), cycle)}${anim('y1', P.map((p) => p.y), cycle)}${anim('x2', Q.map((p) => p.x), cycle)}${anim('y2', Q.map((p) => p.y), cycle)}${anim('stroke', D.map((d) => mix(c.sage, c.accent, d * 0.6)), cycle)}<animate attributeName="stroke-width" values="${D.map((d) => r1(S * (0.0035 + 0.002 * d))).join(';')}" dur="${cycle}s" repeatCount="indefinite"/>${anim('opacity', D.map((d) => (0.45 + 0.4 * d).toFixed(2)), cycle)}</line>`);
  }
  for (const s of [0, 1]) {
    const frames = ph.map((tt) => strand(s, ryAt(tt)));
    const per = steps / chunks;
    for (let ch = 0; ch < chunks; ch++) {
      const i0 = ch * per, i1 = (ch + 1) * per; const pts = frames.map((F) => F.slice(i0, i1 + 1).map((p) => `${r0(p.x)},${r0(p.y)}`).join(' '));
      const D = frames.map((F) => depthOf(F.slice(i0, i1 + 1).reduce((a, p) => a + p.z, 0) / (per + 1)));
      out.push(`<polyline fill="none" stroke-linecap="round" stroke-linejoin="round">${anim('points', pts, cycle)}${anim('stroke', D.map((d) => (s === 0 ? mix(c.deep, c.accent, d * 0.7) : mix(c.sage, c.soft, d * 0.5))), cycle)}<animate attributeName="stroke-width" values="${D.map((d) => r1(S * (0.009 + 0.006 * d))).join(';')}" dur="${cycle}s" repeatCount="indefinite"/>${anim('opacity', D.map((d) => (0.6 + 0.4 * d).toFixed(2)), cycle)}</polyline>`);
    }
  }
  return `<g>${out.join('')}</g>`;
}

// ─── Dopamine: continuous turn (14 s per revolution) with a gentle nod; depth order is kept correct by
//     drawing one sorted copy per 60° sector and switching copies with discrete opacity ───
export function dopamineAnim(S, theme, cycle, t0) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.38 * OBJ_SCALE;
  const atoms = dopamine.atoms, bonds = dopamine.bonds, ring = [3, 4, 5, 6, 8, 10];
  const rp = ring.map((i) => atoms[i].p); const cen = rp.reduce((a, p) => [a[0] + p[0] / 6, a[1] + p[1] / 6, a[2] + p[2] / 6], [0, 0, 0]);
  const u = [rp[0][0] - cen[0], rp[0][1] - cen[1], rp[0][2] - cen[2]], v = [rp[2][0] - cen[0], rp[2][1] - cen[1], rp[2][2] - cen[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...n); n = n.map((k) => k / ln);
  const ry0 = Math.atan2(n[0], n[2]); const n2 = rot(n, -ry0, 0); const rx0 = Math.atan2(n2[1], n2[2]);
  const P = atoms.map((a) => { const q = rot(a.p, -ry0, -rx0); return { el: a.el, p: [q[0] * 1.05, q[1] * 1.05, q[2] * 0.7] }; });
  const col = (el) => el === 'C' ? c.accent : el === 'N' ? (theme === 'dark' ? '#8ea2c9' : '#6478a8') : el === 'O' ? (theme === 'dark' ? '#c99288' : '#b9746a') : (theme === 'dark' ? '#587a6c' : '#d5e3da');
  const rad = (el) => S * OBJ_SCALE * (el === 'H' ? 0.028 : el === 'C' ? 0.05 : 0.054);
  const ryAt = (t) => 0.3 + (t - t0) * (2 * Math.PI / 14), rxAt = (t) => 0.2 + Math.sin((t - t0) * 0.27 + 0.6) * 0.22;
  const KD = 16, ph = phases(cycle, KD); const pr = ph.map((tt) => P.map((a) => project(a.p, ryAt(tt), rxAt(tt), cx, cy, sc)));
  const sectors = 5, groups = [];
  for (let sct = 0; sct < sectors; sct++) {
    const mid = Math.round(((sct + 0.5) / sectors) * KD); // keyframe index at the sector's middle, used for the draw order
    const items = [];
    for (const [i, j] of bonds) { const heavy = P[i].el !== 'H' && P[j].el !== 'H'; items.push({ z: (pr[mid][i].z + pr[mid][j].z) / 2 + 0.002, s: `<line stroke="${mix(c.deep, c.sage, 0.35)}" stroke-width="${r1(S * OBJ_SCALE * (heavy ? 0.013 : 0.008))}" stroke-linecap="round">${anim('x1', pr.map((f) => f[i].x), cycle)}${anim('y1', pr.map((f) => f[i].y), cycle)}${anim('x2', pr.map((f) => f[j].x), cycle)}${anim('y2', pr.map((f) => f[j].y), cycle)}</line>` }); }
    P.forEach((a, i) => { const f = col(a.el), rb = rad(a.el); const rs = pr.map((fr) => rb * (0.85 + fr[i].depth * 0.3));
      items.push({ z: pr[mid][i].z, s: `<g>${anim('transform', pr.map((fr) => `${r0(fr[i].x)} ${r0(fr[i].y)}`), cycle, ' type="translate"').replace('<animate ', '<animateTransform ')}<circle fill="${f}"><animate attributeName="r" values="${rs.map(r1).join(';')}" dur="${cycle}s" repeatCount="indefinite"/></circle><circle cx="${r1(-rb * 0.28)}" cy="${r1(-rb * 0.28)}" r="${r1(rb * 0.4)}" fill="${c.white}" opacity=".22"/><circle fill="none" stroke="${mix(f, c.deep, 0.35)}" stroke-width="${r1(S * 0.002)}"><animate attributeName="r" values="${rs.map(r1).join(';')}" dur="${cycle}s" repeatCount="indefinite"/></circle></g>` }); });
    items.sort((a, b) => b.z - a.z);
    const on = Array.from({ length: sectors }, (_, k) => (k === sct ? 1 : 0)); const kt = Array.from({ length: sectors }, (_, k) => (k / sectors).toFixed(4));
    groups.push(`<g opacity="0"><animate attributeName="opacity" values="${on.join(';')}" keyTimes="${kt.join(';')}" calcMode="discrete" dur="${cycle}s" repeatCount="indefinite"/>${items.map((it) => it.s).join('')}</g>`);
  }
  return `<g>${groups.join('')}</g>`;
}

// ─── Network: nodes given depth, the whole net sways in perspective; signals travel along the moving edges ───
export function networkAnim(S, theme, cycle, t0, rand) {
  const c = OBJ_PAL[theme], layout = networkLayout(S), cx = S / 2, cy = S / 2, sc = S * 0.5 * OBJ_SCALE;
  const layers = [3, 5, 6, 5, 2];
  // 3D node positions in the unit box, laid out so the static view (ry = 0) reproduces networkLayout exactly
  const nodes = layers.map((cnt, li) => Array.from({ length: cnt }, (_, k) => { const q = layout[li][k]; return [(q.x - cx) / sc, -(q.y - cy) / sc, (k % 2 ? 0.11 : -0.11) * (1 - Math.abs(li - 2) * 0.18) + Math.sin(li * 1.7 + k) * 0.04]; }));
  const ryAt = (t) => Math.sin((t - t0) * 0.3 + 0.8) * 0.32 - Math.sin(0.8) * 0.32, rxAt = (t) => Math.sin((t - t0) * 0.21) * 0.12;
  const ph = phases(cycle); const pj = ph.map((tt) => nodes.map((row) => row.map((p) => project(p, ryAt(tt), rxAt(tt), cx, cy, sc))));
  const r7 = rng(7), edges = [], sig = []; let nsig = 0;
  for (let li = 0; li < layers.length - 1; li++) for (let a = 0; a < layers[li]; a++) for (let b = 0; b < layers[li + 1]; b++) {
    const w = r7(); const A = pj.map((f) => f[li][a]), B = pj.map((f) => f[li + 1][b]);
    edges.push(`<line stroke="${theme === 'dark' ? mix(c.soft, c.mint, 0.2 + w * 0.5) : mix(c.sage, c.deep, w)}" stroke-width="${r1(S * (theme === 'dark' ? 0.0016 + 0.002 * w : 0.0012 + 0.0016 * w))}" opacity="${(theme === 'dark' ? 0.52 + 0.42 * w : 0.3 + 0.35 * w).toFixed(2)}">${anim('x1', A.map((p) => p.x), cycle)}${anim('y1', A.map((p) => p.y), cycle)}${anim('x2', B.map((p) => p.x), cycle)}${anim('y2', B.map((p) => p.y), cycle)}</line>`);
    if (r7() < 0.07) { /* keep the same random stream as objects.mjs */ }
    if (rand() < 0.09 && nsig < 14) { nsig++; const per = 1.4 + rand() * 1.2, off = rand() * per; const KS = 72; const xs = [], ys = [];
      for (let i = 0; i <= KS; i++) { const tt = (i / KS) * cycle, ry = ryAt(tt), rx = rxAt(tt); const pa = project(nodes[li][a], ry, rx, cx, cy, sc), pb = project(nodes[li + 1][b], ry, rx, cx, cy, sc); const s = ((tt + off) % per) / per; xs.push(pa.x + (pb.x - pa.x) * s); ys.push(pa.y + (pb.y - pa.y) * s); }
      sig.push(`<circle r="${r1(S * 0.011)}" fill="${c.white}" stroke="${c.accent}" stroke-width="${r1(S * 0.004)}">${anim('cx', xs, cycle)}${anim('cy', ys, cycle)}</circle>`); }
  }
  const nd = []; nodes.forEach((row, li) => row.forEach((_, k) => { const Pk = pj.map((f) => f[li][k]); nd.push(`<circle fill="${theme === 'dark' ? mix(c.soft, c.mint, 0.3) : c.accent}">${anim('cx', Pk.map((p) => p.x), cycle)}${anim('cy', Pk.map((p) => p.y), cycle)}<animate attributeName="r" values="${Pk.map((p) => r1(S * 0.011 * (0.86 + 0.28 * p.depth))).join(';')}" dur="${cycle}s" repeatCount="indefinite"/></circle>`); }));
  return `<g>${edges.join('')}${sig.join('')}${nd.join('')}</g>`;
}

// ─── Loss surface: the whole surface turns gently (±6° about the designed view, spline-eased) while the
//     descent is traced along it and a marker runs down the path ───
export function lossAnim(S, theme, cycle, t0) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2 + S * 0.05, sc = S * 0.3 * OBJ_SCALE, n = 30, rx = 0.62;
  const KL = 4; const phL = Array.from({ length: KL + 1 }, (_, i) => (i / KL) * cycle);
  const ryAt = (t) => 0.75 + Math.sin(((t - t0) / cycle) * Math.PI * 2) * 0.105;
  const frames = phL.map((tt) => { const ry = ryAt(tt); const g = []; for (let r = 0; r <= n; r++) { g.push([]); for (let k = 0; k <= n; k++) { const x = (k / n - 0.5) * 2.3, z = (r / n - 0.5) * 2.3; g[r].push(project([x, lossF(x, z) * 1.4, z], ry, rx, cx, cy, sc)); } } return g; });
  const base = frames[0];
  const quads = [];
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * 2.3, z = ((r + 0.5) / n - 0.5) * 2.3, h = lossF(x, z), t = Math.min(1, Math.max(0, (h + 0.45) / 0.9));
    const zq = (base[r][k].z + base[r][k + 1].z + base[r + 1][k + 1].z + base[r + 1][k].z) / 4;
    const pts = frames.map((g) => { const a = g[r][k], b = g[r][k + 1], d = g[r + 1][k + 1], e = g[r + 1][k]; return `${r0(a.x)},${r0(a.y)} ${r0(b.x)},${r0(b.y)} ${r0(d.x)},${r0(d.y)} ${r0(e.x)},${r0(e.y)}`; });
    quads.push({ z: zq, s: `<polygon fill="${mix(c.bg, theme === 'dark' ? c.pale : c.mint, 0.3 + t * 0.6)}" stroke="${theme === 'dark' ? mix(c.soft, c.mint, 0.3) : mix(c.sage, c.deep, 0.4)}" stroke-width="${r1(S * (theme === 'dark' ? 0.0018 : 0.0011))}" stroke-opacity="${theme === 'dark' ? '1' : '.5'}"><animate attributeName="points" values="${pts.join(';')}" dur="${cycle}s" repeatCount="indefinite" calcMode="spline" keySplines="${Array(KL).fill('.4 0 .6 1').join(';')}"/></polygon>` });
  }
  quads.sort((a, b) => b.z - a.z);
  const path3 = descentPath(140);
  const pathPts = phL.map((tt) => path3.map((p) => project([p[0], p[1] * 1.4, p[2]], ryAt(tt), rx, cx, cy, sc)));
  // the trace grows from the start over 4.7 s of the hold, holds, then restarts with the cycle; drawn as a polyline revealed through a growing dash
  const polyVals = pathPts.map((pp) => pp.map((p) => `${r1(p.x)},${r1(p.y)}`).join(' ')).join(';');
  const len = pathPts[0].reduce((a, p, i) => (i ? a + Math.hypot(p.x - pathPts[0][i - 1].x, p.y - pathPts[0][i - 1].y) : 0), 0);
  const KM = 72; const mx = [], my = [], dash = [];
  for (let i = 0; i <= KM; i++) { const tt = (i / KM) * cycle; const u = Math.min(1, Math.max(0, (tt - t0) / 4.7)); const idx = Math.round(u * (path3.length - 1)); const p = project([path3[idx][0], path3[idx][1] * 1.4, path3[idx][2]], ryAt(tt), rx, cx, cy, sc); mx.push(p.x); my.push(p.y); dash.push(len * (1 - u)); }
  const s0 = pathPts.map((pp) => pp[0]), e0 = pathPts.map((pp) => pp[pp.length - 1]);
  const stroke = theme === 'dark' ? c.mint : c.deep;
  return `<g>${quads.map((q) => q.s).join('')}<polyline fill="none" stroke="${stroke}" stroke-width="${r1(S * 0.0045)}" stroke-linecap="round" stroke-linejoin="round" opacity=".9" stroke-dasharray="${r1(len)}"><animate attributeName="points" values="${polyVals}" dur="${cycle}s" repeatCount="indefinite" calcMode="spline" keySplines="${Array(KL).fill('.4 0 .6 1').join(';')}"/>${anim('stroke-dashoffset', dash, cycle)}</polyline><circle r="${r1(S * 0.009)}" fill="${c.bg}" stroke="${stroke}" stroke-width="${r1(S * 0.003)}">${anim('cx', s0.map((p) => p.x), cycle)}${anim('cy', s0.map((p) => p.y), cycle)}</circle><circle r="${r1(S * 0.008)}" fill="${stroke}">${anim('cx', e0.map((p) => p.x), cycle)}${anim('cy', e0.map((p) => p.y), cycle)}</circle><circle r="${r1(S * 0.016)}" fill="${theme === 'dark' ? c.mint : c.ink}">${anim('cx', mx, cycle)}${anim('cy', my, cycle)}</circle></g>`;
}

// ─── Protein: PyMOL turntable of 3FEG chain A as an animated WebP (90 frames at 4°, 8 fps), floating ───
export function proteinAnim(S, theme) {
  const b64 = readFileSync(join(ROOT, 'data', 'frames', `protein-rot-${theme}.webp`)).toString('base64');
  // the turntable frames are cropped tighter than the static frame (structure fills ~0.81 of the frame), so the box is scaled to keep the optical size
  const BS = Math.round(S * 1.02 * OBJ_SCALE * 0.926 / 0.81), off = Math.round((S - BS) / 2);
  return `<g><animateTransform attributeName="transform" type="translate" values="0 0;3 -5;-2 4;0 0" dur="9s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1"/><image href="data:image/webp;base64,${b64}" x="${off}" y="${off}" width="${BS}" height="${BS}"/></g>`;
}

// ─── Brain: the translucent render floating with a slow perspective tilt (a card turning a few degrees) ───
export function brainAnim(S, theme) {
  const b64 = readFileSync(join(ROOT, 'data', 'frames', `brain-${theme}.webp`)).toString('base64'); const BS = Math.round(S * 0.93 * OBJ_SCALE), off = Math.round((S - BS) / 2), h = S / 2;
  return `<g><animateTransform attributeName="transform" type="translate" values="0 0;4 -7;-3 5;0 0" dur="9s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1"/><g><animateTransform attributeName="transform" type="skewY" values="0;2.2;0;-2;0" dur="13s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1"/><g transform="translate(${h} ${h})"><g><animateTransform attributeName="transform" type="scale" values="1 1;0.975 1;1 1;1 0.985;1 1" dur="13s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1"/><image href="data:image/webp;base64,${b64}" x="${off - h}" y="${off - h}" width="${BS}" height="${BS}"><animateTransform attributeName="transform" type="scale" additive="sum" values="1;1.012;1" dur="6s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></image></g></g></g></g>`;
}
