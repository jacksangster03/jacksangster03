// Structural renderings of the six scientific objects as static SVG groups, sized for a given box.
// Shared by the README entrance (structure that fades in once the particles have gathered) and by the
// still-frame review sheet. All geometry comes from real data where it exists: fsaverage cortex with
// sulcal depth (data/brain.json), RDKit dopamine geometry (data/dopamine.json), the 3FEG Cα trace with
// HELIX/SHEET records (data/chkb_cartoon.json). Palettes follow the site's forest green.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, dopamine, lossF, descentPath, project, mix, rng } from './lib.mjs';

export const brainData = JSON.parse(readFileSync(join(ROOT, 'data', 'brain.json'), 'utf8'));
export const chkb = JSON.parse(readFileSync(join(ROOT, 'data', 'chkb_cartoon.json'), 'utf8'));

export const OBJ_PAL = {
  light: { bg: '#f3f7f4', ink: '#0e2a22', deep: '#0f5c40', accent: '#16845b', soft: '#6fbf98', sage: '#9bbfae', mint: '#cfe9da', pale: '#e4efe8', white: '#ffffff', muted: '#587067', slate: '#5c6f78' },
  dark: { bg: '#0e2a22', ink: '#f2f7f4', deep: '#2f7d5f', accent: '#5bd3a0', soft: '#8ae4bd', sage: '#7fa894', mint: '#d7f5e6', pale: '#1d4a3c', white: '#f2f7f4', muted: '#a9c0b5', slate: '#9fb3bb' },
};
const r1 = (n) => Math.round(n * 10) / 10;
const depthOf = (z) => Math.min(1, Math.max(0, 1 - (z + 1) / 2)); // 1 = near

// Rotate a point: ry about Y then rx about X (same as project(), without the screen mapping).
function rot(p, ry, rx) {
  const x = p[0] * Math.cos(ry) + p[2] * Math.sin(ry); let z = -p[0] * Math.sin(ry) + p[2] * Math.cos(ry);
  const y = p[1] * Math.cos(rx) - z * Math.sin(rx); z = p[1] * Math.sin(rx) + z * Math.cos(rx);
  return [x, y, z];
}

// ─── 1. Brain: shaded surface splats on the real cortex, then the fold contours (iso-lines of sulcal
// depth on the mesh) and cerebellar folia drawn on top, back faces dropped ───
export const brainFolds = JSON.parse(readFileSync(join(ROOT, 'data', 'brain-folds.json'), 'utf8'));
export function brainSVG(S, theme, view = { ry: 1.42, rx: 0.08 }) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.47;
  const items = [];
  for (let i = 0; i < brainData.n; i++) {
    const p = brainData.pts[i], n = brainData.nrm[i], su = brainData.sulc[i];
    const q = project(p, view.ry, view.rx, cx, cy, sc), nr = rot(n, view.ry, view.rx);
    const facing = -nr[2]; if (facing < 0.05) continue;
    const light = Math.max(0, Math.min(1, 0.3 + 0.7 * (-nr[0] * 0.3 + nr[1] * 0.4 + facing * 0.8)));
    const col = su > 0.3 ? mix(c.accent, c.soft, light * 0.5) : mix(c.soft, theme === 'dark' ? c.mint : c.pale, 0.3 + light * 0.7);
    items.push({ z: q.z, s: `<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(S * 0.0125 * (0.7 + q.depth * 0.5))}" fill="${col}" opacity="${(0.45 + 0.5 * Math.min(1, facing * 1.5)).toFixed(2)}"/>` });
  }
  for (const f of [...brainFolds.folds, ...brainFolds.folia]) {
    const nr = rot(f.n, view.ry, view.rx); const facing = -nr[2]; if (facing < 0.12) continue;
    const pts = f.p.map((p) => project(p, view.ry, view.rx, cx, cy, sc)); const z = pts.reduce((a, q) => a + q.z, 0) / pts.length - 0.02, d = depthOf(z);
    const dd = pts.map((q, i) => `${i ? 'L' : 'M'}${r1(q.x)} ${r1(q.y)}`).join(' ');
    items.push({ z, s: `<path d="${dd}" fill="none" stroke="${mix(c.deep, c.accent, 0.2 + d * 0.4)}" stroke-width="${r1(S * (f.cb ? 0.004 : 0.0052) * (0.7 + d * 0.5))}" stroke-linecap="round" stroke-linejoin="round" opacity="${(0.35 + 0.6 * Math.min(1, facing * 1.3)).toFixed(2)}"/>` });
  }
  items.sort((a, b) => b.z - a.z);
  return `<g>${items.map((i) => i.s).join('')}</g>`;
}

// ─── 2. DNA: two strands as smooth ribbons, base pairs as two-tone rungs ───
export function dnaSVG(S, theme, view = { ry: 0.35, rx: 0.12 }) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.46;
  const turns = 1.9, R = 0.3, H = 1.55, rungs = 17, steps = 160;
  const strand = (s) => Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, a = t * turns * Math.PI * 2 + s * Math.PI; return project([Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R], view.ry, view.rx, cx, cy, sc); });
  const A = strand(0), B = strand(1);
  const segs = [];
  for (const P of [A, B]) for (let i = 0; i < steps; i++) { const z = (P[i].z + P[i + 1].z) / 2, d = depthOf(z); segs.push({ z, s: `<line x1="${r1(P[i].x)}" y1="${r1(P[i].y)}" x2="${r1(P[i + 1].x)}" y2="${r1(P[i + 1].y)}" stroke="${P === A ? mix(c.deep, c.accent, d * 0.8) : mix(c.sage, c.soft, d * 0.6)}" stroke-width="${r1(S * (0.015 + 0.011 * d))}" stroke-linecap="round"/>` }); }
  for (let k = 0; k < rungs; k++) {
    const t = (k + 0.5) / rungs, a = t * turns * Math.PI * 2;
    const p = project([Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R], view.ry, view.rx, cx, cy, sc), q = project([-Math.cos(a) * R, (t - 0.5) * H, -Math.sin(a) * R], view.ry, view.rx, cx, cy, sc);
    const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, z = (p.z + q.z) / 2, d = depthOf(z), w = r1(S * (0.009 + 0.005 * d));
    segs.push({ z: z + 0.01, s: `<line x1="${r1(p.x)}" y1="${r1(p.y)}" x2="${r1(m.x)}" y2="${r1(m.y)}" stroke="${theme === 'dark' ? c.mint : c.white}" stroke-width="${w}" stroke-linecap="round"/><line x1="${r1(m.x)}" y1="${r1(m.y)}" x2="${r1(q.x)}" y2="${r1(q.y)}" stroke="${mix(c.sage, c.accent, 0.4)}" stroke-width="${w}" stroke-linecap="round"/><circle cx="${r1(m.x)}" cy="${r1(m.y)}" r="${r1(w * 0.9)}" fill="${c.ink}" opacity="${(0.35 + 0.5 * d).toFixed(2)}"/>` });
  }
  segs.sort((a, b) => b.z - a.z);
  return `<g>${segs.map((s) => s.s).join('')}</g>`;
}

// ─── 3. Dopamine: ring facing the viewer, bonds as rods, atoms as shaded spheres, aromatic circle ───
export function dopamineSVG(S, theme) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.38;
  const atoms = dopamine.atoms, bonds = dopamine.bonds, ring = [3, 4, 5, 6, 8, 10];
  // rotate so the ring normal points at the viewer and the chain runs left
  const rp = ring.map((i) => atoms[i].p); const cen = rp.reduce((a, p) => [a[0] + p[0] / 6, a[1] + p[1] / 6, a[2] + p[2] / 6], [0, 0, 0]);
  const u = [rp[0][0] - cen[0], rp[0][1] - cen[1], rp[0][2] - cen[2]], v = [rp[2][0] - cen[0], rp[2][1] - cen[1], rp[2][2] - cen[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...n); n = n.map((k) => k / ln);
  const ry = Math.atan2(n[0], n[2]); const n2 = rot(n, -ry, 0); const rx = Math.atan2(n2[1], n2[2]);
  const P = atoms.map((a) => { const q = rot(a.p, -ry, -rx); return { el: a.el, p: [q[0] * 1.05, q[1] * 1.05, q[2] * 0.6] }; });
  const pr = P.map((a) => project(a.p, 0.0, 0.0, cx, cy, sc));
  const items = [];
  for (const [i, j] of bonds) { const a = pr[i], b = pr[j], heavy = P[i].el !== 'H' && P[j].el !== 'H', z = (a.z + b.z) / 2; items.push({ z: z + 0.001, s: `<line x1="${r1(a.x)}" y1="${r1(a.y)}" x2="${r1(b.x)}" y2="${r1(b.y)}" stroke="${heavy ? c.deep : mix(c.accent, c.bg, 0.35)}" stroke-width="${r1(S * (heavy ? 0.022 : 0.011))}" stroke-linecap="round"/>` }); }
  const rc = project([0, 0, 0].map((_, k) => ring.reduce((s, i) => s + P[i].p[k] / 6, 0)), 0, 0, cx, cy, sc);
  const rr = ring.reduce((s, i) => s + Math.hypot(pr[i].x - rc.x, pr[i].y - rc.y) / 6, 0);
  items.push({ z: rc.z, s: `<circle cx="${r1(rc.x)}" cy="${r1(rc.y)}" r="${r1(rr * 0.6)}" fill="none" stroke="${c.accent}" stroke-width="${r1(S * 0.012)}" opacity=".8"/>` });
  P.forEach((a, i) => { const q = pr[i]; const rad = a.el === 'H' ? S * 0.024 : a.el === 'C' ? S * 0.046 : S * 0.052; const fill = a.el === 'C' ? c.accent : a.el === 'N' ? (theme === 'dark' ? '#9db7ff' : '#3b5bdb') : a.el === 'O' ? (theme === 'dark' ? '#ff9c8a' : '#d64533') : (theme === 'dark' ? c.pale : '#e6eeea');
    const label = a.el === 'H' ? '' : `<text x="${r1(q.x)}" y="${r1(q.y + rad * 0.36)}" text-anchor="middle" font-family="-apple-system, Helvetica, Arial, sans-serif" font-size="${r1(rad * 1.05)}" font-weight="700" fill="${a.el === 'C' ? c.bg : '#ffffff'}">${a.el}</text>`;
    items.push({ z: q.z, s: `<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(rad)}" fill="${fill}" stroke="${theme === 'dark' ? c.bg : '#ffffff'}" stroke-width="${r1(S * 0.006)}"/><circle cx="${r1(q.x - rad * 0.3)}" cy="${r1(q.y - rad * 0.3)}" r="${r1(rad * 0.32)}" fill="#ffffff" opacity=".35"/>${label}` }); });
  items.sort((a, b) => b.z - a.z);
  return `<g>${items.map((i) => i.s).join('')}</g>`;
}

// ─── 4. Neural network: five layers, nodes as rings, weighted edges, a few signals in flight ───
export function networkSVG(S, theme, signals = true) {
  const c = OBJ_PAL[theme], layers = [3, 5, 6, 5, 2], W = S * 0.86, H = S * 0.78, x0 = S * 0.07, y0 = S * 0.11;
  const rand = rng(7);
  const nodes = layers.map((n, li) => Array.from({ length: n }, (_, k) => ({ x: x0 + (li / (layers.length - 1)) * W, y: y0 + H / 2 + (k - (n - 1) / 2) * (H / 6.2) })));
  const edges = [], sig = [];
  for (let li = 0; li < layers.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) { const w = rand(); edges.push(`<line x1="${r1(a.x)}" y1="${r1(a.y)}" x2="${r1(b.x)}" y2="${r1(b.y)}" stroke="${mix(c.sage, c.deep, w)}" stroke-width="${r1(S * (0.003 + 0.006 * w))}" opacity="${(0.3 + 0.5 * w).toFixed(2)}"/>`); if (signals && rand() < 0.07) { const t = 0.25 + rand() * 0.5; sig.push(`<circle cx="${r1(a.x + (b.x - a.x) * t)}" cy="${r1(a.y + (b.y - a.y) * t)}" r="${r1(S * 0.011)}" fill="${c.mint}" stroke="${c.accent}" stroke-width="${r1(S * 0.004)}"/>`); } }
  const nd = nodes.flat().map((p, i) => `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(S * 0.03)}" fill="${theme === 'dark' ? c.pale : c.white}" stroke="${c.deep}" stroke-width="${r1(S * 0.01)}"/><circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(S * 0.012)}" fill="${c.accent}"/>`);
  return `<g>${edges.join('')}${sig.join('')}${nd.join('')}</g>`;
}

// ─── 5. Choline kinase β: cartoon from the Cα trace; helices as wide ribbons, strands as arrows, loops thin ───
export function proteinSVG(S, theme, view = { ry: 0.9, rx: 0.35 }) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.45;
  const ca = chkb.ca, ss = chkb.ss, breaks = new Set(chkb.breaks);
  // Catmull-Rom smoothing, 5 sub-steps per residue
  const pts = [];
  for (let i = 0; i < ca.length - 1; i++) {
    if (breaks.has(i)) { pts.push(null); continue; }
    const p0 = ca[Math.max(0, i - 1)], p1 = ca[i], p2 = ca[i + 1], p3 = ca[Math.min(ca.length - 1, i + 2)];
    for (let k = 0; k < 5; k++) { const t = k / 5, t2 = t * t, t3 = t2 * t; const q = [0, 1, 2].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)); pts.push({ p: project(q, view.ry, view.rx, cx, cy, sc), ss: ss[i], res: i, k }); }
  }
  // runs of equal secondary structure, drawn as one path each so ribbons stay continuous
  const runs = []; let cur = null;
  for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (!q) { cur = null; continue; } if (!cur || cur.ss !== q.ss) { cur = { ss: q.ss, pts: [] }; runs.push(cur); if (runs.length > 1 && runs[runs.length - 2].pts.length) cur.pts.push(runs[runs.length - 2].pts[runs[runs.length - 2].pts.length - 1]); } cur.pts.push(q); }
  const segs = [];
  for (const run of runs) {
    if (run.pts.length < 2) continue;
    const P = run.pts.map((q) => ({ x: q.p.x, y: q.p.y, z: q.p.z, res: q.res, k: q.k }));
    if (run.ss === 'H') { for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; const ph = (P[i].res + P[i].k / 5) * 1.745, amp = S * 0.018; P[i].x += (-dy / L) * amp * Math.sin(ph); P[i].y += (dx / L) * amp * Math.sin(ph); } }
    const z = P.reduce((a, q) => a + q.z, 0) / P.length, d = depthOf(z), kind = run.ss;
    const base = kind === 'H' ? mix(mix(c.deep, c.bg, 0.35), c.accent, 0.1 + d * 0.9) : kind === 'E' ? mix(mix(c.slate, c.bg, 0.3), c.slate, 0.2 + d * 0.8) : mix(mix(c.sage, c.bg, 0.5), c.sage, 0.2 + d * 0.8);
    const w = kind === 'H' ? S * (0.016 + 0.012 * d) : kind === 'E' ? S * (0.015 + 0.009 * d) : S * (0.004 + 0.003 * d);
    const dd = P.map((q, i) => `${i ? 'L' : 'M'}${r1(q.x)} ${r1(q.y)}`).join(' ');
    let str = `<path d="${dd}" fill="none" stroke="${c.bg}" stroke-width="${r1(w + S * 0.004)}" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><path d="${dd}" fill="none" stroke="${base}" stroke-width="${r1(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (kind === 'H') str += `<path d="${dd}" fill="none" stroke="${mix(c.white, c.soft, 0.5)}" stroke-width="${r1(w * 0.28)}" stroke-linecap="round" stroke-linejoin="round" opacity="${(0.25 + 0.45 * d).toFixed(2)}"/>`;
    if (kind === 'E') { const a = P[P.length - 2], b = P[P.length - 1]; const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hw = w * 1.15; str += `<polygon points="${r1(b.x + ux * w * 1.4)},${r1(b.y + uy * w * 1.4)} ${r1(b.x - uy * hw - ux * w * 0.6)},${r1(b.y + ux * hw - uy * w * 0.6)} ${r1(b.x + uy * hw - ux * w * 0.6)},${r1(b.y - ux * hw - uy * w * 0.6)}" fill="${base}"/>`; }
    segs.push({ z, s: str });
  }
  segs.sort((a, b) => b.z - a.z);
  return `<g>${segs.map((s) => s.s).join('')}</g>`;
}

// ─── 6. Loss surface: shaded quads with a wire grid, descent path, start and minimum marked ───
export function lossSVG(S, theme, view = { ry: 0.75, rx: 0.62 }) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2 + S * 0.06, sc = S * 0.3, n = 24;
  const grid = []; for (let r = 0; r <= n; r++) { grid.push([]); for (let k = 0; k <= n; k++) { const x = (k / n - 0.5) * 2.3, z = (r / n - 0.5) * 2.3; grid[r].push({ q: project([x, lossF(x, z) * 1.4, z], view.ry, view.rx, cx, cy, sc), h: lossF(x, z) }); } }
  const quads = [];
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const a = grid[r][k], b = grid[r][k + 1], d = grid[r + 1][k + 1], e = grid[r + 1][k]; const z = (a.q.z + b.q.z + d.q.z + e.q.z) / 4, h = (a.h + b.h + d.h + e.h) / 4; const t = Math.min(1, Math.max(0, (h + 0.45) / 0.9)); quads.push({ z, s: `<polygon points="${r1(a.q.x)},${r1(a.q.y)} ${r1(b.q.x)},${r1(b.q.y)} ${r1(d.q.x)},${r1(d.q.y)} ${r1(e.q.x)},${r1(e.q.y)}" fill="${mix(theme === 'dark' ? c.pale : c.white, theme === 'dark' ? c.deep : c.sage, 0.15 + t * 0.7)}" stroke="${theme === 'dark' ? c.accent : c.deep}" stroke-width="${r1(S * 0.0022)}" stroke-opacity=".55"/>` }); }
  quads.sort((a, b) => b.z - a.z);
  const path = descentPath(140).map((p) => project([p[0], p[1] * 1.4, p[2]], view.ry, view.rx, cx, cy, sc));
  const d = path.map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join(' ');
  const dots = path.filter((_, i) => i % 12 === 0).map((p) => `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(S * 0.009)}" fill="${c.ink}"/>`).join('');
  const s0 = path[0], e0 = path[path.length - 1];
  return `<g>${quads.map((q) => q.s).join('')}<path d="${d}" fill="none" stroke="${theme === 'dark' ? c.mint : c.ink}" stroke-width="${r1(S * 0.012)}" stroke-linecap="round" stroke-linejoin="round"/>${dots}<circle cx="${r1(s0.x)}" cy="${r1(s0.y)}" r="${r1(S * 0.02)}" fill="${c.bg}" stroke="${c.ink}" stroke-width="${r1(S * 0.008)}"/><circle cx="${r1(e0.x)}" cy="${r1(e0.y)}" r="${r1(S * 0.03)}" fill="none" stroke="${theme === 'dark' ? c.mint : c.deep}" stroke-width="${r1(S * 0.01)}"/><circle cx="${r1(e0.x)}" cy="${r1(e0.y)}" r="${r1(S * 0.012)}" fill="${theme === 'dark' ? c.mint : c.deep}"/></g>`;
}


// ─── 1b. Brain as a flat-shaded mesh (fsaverage4 cortex with sulcal depth, cerebellum, brainstem) ───
export const brainMesh = JSON.parse(readFileSync(join(ROOT, 'data', 'brain-mesh.json'), 'utf8'));
export function brainMeshSVG(S, theme, view = { ry: 1.42, rx: 0.08 }, particles = true) {
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.47;
  const tris = [];
  for (const hm of brainMesh.hemi) {
    const V = hm.v.map((p) => project(p, view.ry, view.rx, cx, cy, sc)), R = hm.v.map((p) => rot(p, view.ry, view.rx));
    // vertex normals = mean of adjacent face normals (oriented outward from the part's centroid), so shading is smooth
    const cen = [0, 0, 0]; R.forEach((q) => { cen[0] += q[0] / R.length; cen[1] += q[1] / R.length; cen[2] += q[2] / R.length; });
    const VN = R.map(() => [0, 0, 0]), FN = [];
    // winding normals; the whole part is flipped if its winding points inward on the majority vote (the FreeSurfer mesh is consistent, the procedural spheres may not be)
    let vote = 0;
    for (const [a, b, d] of hm.f) { const A = R[a], B = R[b], D = R[d]; let nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]), ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]), nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; const mx = (A[0] + B[0] + D[0]) / 3 - cen[0], my = (A[1] + B[1] + D[1]) / 3 - cen[1], mz = (A[2] + B[2] + D[2]) / 3 - cen[2]; vote += Math.sign(nx * mx + ny * my + nz * mz); FN.push([nx, ny, nz]); }
    if (vote < 0) FN.forEach((n) => { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; });
    hm.f.forEach(([a, b, d], fi) => { for (const i of [a, b, d]) { VN[i][0] += FN[fi][0]; VN[i][1] += FN[fi][1]; VN[i][2] += FN[fi][2]; } });
    hm.f.forEach(([a, b, d], fi) => {
      const n = [0, 1, 2].map((k) => (VN[a][k] + VN[b][k] + VN[d][k]) / 3); const L = Math.hypot(...n) || 1; const nx = n[0] / L, ny = n[1] / L, nz = n[2] / L;
      if (-FN[fi][2] < -0.05) return;
      const facing = Math.max(0, -nz);
      const light = Math.max(0, Math.min(1, 0.18 + 0.82 * (-nx * 0.28 + ny * 0.42 + facing * 0.72)));
      const su = (hm.sulc[a] + hm.sulc[b] + hm.sulc[d]) / 3; const sul = Math.max(0, Math.min(1, (su + 0.5) / 1.5));
      const base = mix(theme === 'dark' ? c.sage : c.pale, theme === 'dark' ? c.deep : c.accent, 0.08 + sul * 1.0); const col = mix(mix(c.deep, base, 0.2), mix(base, c.white, theme === 'dark' ? 0.12 : 0.2), Math.pow(light, 1.1));
      const P = [V[a], V[b], V[d]]; const z = (P[0].z + P[1].z + P[2].z) / 3;
      tris.push({ z, s: `<polygon points="${Math.round(P[0].x)},${Math.round(P[0].y)} ${Math.round(P[1].x)},${Math.round(P[1].y)} ${Math.round(P[2].x)},${Math.round(P[2].y)}" fill="${col}"/>` });
    });
  }
  tris.sort((a, b) => b.z - a.z);
  // fill-only polygons inside a crisp-edged group: no per-polygon strokes, no antialiasing seams
  let dots = '';
  if (particles) { const d = []; for (let i = 0; i < brainData.n; i += 3) { const nr = rot(brainData.nrm[i], view.ry, view.rx); if (-nr[2] < 0.15) continue; const q = project(brainData.pts[i], view.ry, view.rx, cx, cy, sc); d.push(`<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(S * 0.0038)}" fill="${theme === 'dark' ? c.white : c.deep}" opacity="${(0.25 + 0.35 * q.depth).toFixed(2)}"/>`); } dots = d.join(''); }
  return `<g><g shape-rendering="crispEdges">${tris.map((t) => t.s).join('')}</g>${dots}</g>`;
}


// ─── Particle anchors: 2-D points on each finished structure (same views and scales as the renderers), so the
// particle layer can gather onto the structure and stay on it as fine dots ───
function pick(arr, n, rand) { const out = []; for (let i = 0; i < n; i++) out.push(arr[Math.floor(rand() * arr.length)]); return out; }
export const brainAnchors = JSON.parse(readFileSync(join(ROOT, 'data', 'brain-anchors.json'), 'utf8'));
export function brainParticles(S, n, rand) {
  // anchors sampled from the brain image's silhouette (unit square, y up), placed where the image sits in the box
  const BS = S * 1.08, cx = S / 2, cy = S / 2; const pts = brainAnchors.pts;
  return Array.from({ length: n }, () => { const p = pts[Math.floor(rand() * pts.length)]; return { x: cx + p[0] * BS / 2, y: cy - p[1] * BS / 2, d: 0.5 + rand() * 0.5 }; });
}
export function dnaParticles(S, n, rand, view = { ry: 0.35, rx: 0.12 }) {
  const cx = S / 2, cy = S / 2, sc = S * 0.46, turns = 1.9, R = 0.3, H = 1.55, out = [];
  for (let i = 0; i < n; i++) { const t = rand(), s = i % 2, a = t * turns * Math.PI * 2 + s * Math.PI; const k = rand(); const r = k < 0.7 ? R : R * (1 - 2 * rand()); const q = project([Math.cos(a) * r, (t - 0.5) * H, Math.sin(a) * r], view.ry, view.rx, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); }
  return out;
}
export function dopamineParticles(S, n, rand) {
  const cx = S / 2, cy = S / 2, sc = S * 0.38, atoms = dopamine.atoms, bonds = dopamine.bonds, ring = [3, 4, 5, 6, 8, 10];
  const rp = ring.map((i) => atoms[i].p); const cen = rp.reduce((a, p) => [a[0] + p[0] / 6, a[1] + p[1] / 6, a[2] + p[2] / 6], [0, 0, 0]);
  const u = [rp[0][0] - cen[0], rp[0][1] - cen[1], rp[0][2] - cen[2]], v = [rp[2][0] - cen[0], rp[2][1] - cen[1], rp[2][2] - cen[2]];
  let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...nn); nn = nn.map((k) => k / ln);
  const ry = Math.atan2(nn[0], nn[2]); const n2 = rot(nn, -ry, 0); const rx = Math.atan2(n2[1], n2[2]);
  const P = atoms.map((a) => { const q = rot(a.p, -ry, -rx); return [q[0] * 1.05, q[1] * 1.05, q[2] * 0.6]; });
  const out = [];
  for (let i = 0; i < n; i++) { if (rand() < 0.45) { const a = P[Math.floor(rand() * P.length)], r = 0.05 + rand() * 0.1, t = rand() * Math.PI * 2; const q = project([a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r, a[2]], 0, 0, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); } else { const [a, b] = bonds[Math.floor(rand() * bonds.length)], t = rand(); const q = project([P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t, P[a][2] + (P[b][2] - P[a][2]) * t], 0, 0, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); } }
  return out;
}
export function proteinParticles(S, n, rand, view = { ry: 0.9, rx: 0.35 }) {
  const cx = S / 2, cy = S / 2, sc = S * 0.45, ca = chkb.ca, out = [];
  for (let i = 0; i < n; i++) { const k = Math.floor(rand() * (ca.length - 1)), t = rand(); const a = ca[k], b = ca[k + 1]; const q = project([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], view.ry, view.rx, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); }
  return out;
}
export function networkLayout(S) { const layers = [3, 5, 6, 5, 2], W = S * 0.86, H = S * 0.78, x0 = S * 0.07, y0 = S * 0.11; return layers.map((n, li) => Array.from({ length: n }, (_, k) => ({ x: x0 + (li / (layers.length - 1)) * W, y: y0 + H / 2 + (k - (n - 1) / 2) * (H / 6.2) }))); }
export function networkParticles(S, n, rand) {
  const nodes = networkLayout(S), edges = []; for (let li = 0; li < nodes.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) edges.push([a, b]);
  const out = []; for (let i = 0; i < n; i++) { if (rand() < 0.2) { const row = nodes[Math.floor(rand() * nodes.length)], p = row[Math.floor(rand() * row.length)]; const t = rand() * Math.PI * 2, r = S * 0.03 * Math.sqrt(rand()); out.push({ x: p.x + Math.cos(t) * r, y: p.y + Math.sin(t) * r, d: 0.8 }); } else { const [a, b] = edges[Math.floor(rand() * edges.length)], t = rand(); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, d: 0.5 }); } }
  return out;
}
export function lossParticles(S, n, rand, view = { ry: 0.75, rx: 0.62 }) {
  const cx = S / 2, cy = S / 2 + S * 0.06, sc = S * 0.3, out = [];
  for (let i = 0; i < n; i++) { const x = (rand() - 0.5) * 2.3, z = (rand() - 0.5) * 2.3; const q = project([x, lossF(x, z) * 1.4, z], view.ry, view.rx, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); }
  return out;
}
export function lossPathSVG(S, view = { ry: 0.75, rx: 0.62 }) { const cx = S / 2, cy = S / 2 + S * 0.06, sc = S * 0.3; return descentPath(140).map((p) => project([p[0], p[1] * 1.4, p[2]], view.ry, view.rx, cx, cy, sc)).map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join(' '); }

export const OBJECTS = [
  { key: 'brain', caption: 'The brain', svg: brainMeshSVG, particles: brainParticles },
  { key: 'dna', caption: 'DNA', svg: dnaSVG, particles: dnaParticles },
  { key: 'dopamine', caption: 'Dopamine', svg: dopamineSVG, particles: dopamineParticles },
  { key: 'protein', caption: 'Choline kinase β, PDB 3FEG', svg: proteinSVG, particles: proteinParticles },
  { key: 'network', caption: 'A neural network', svg: networkSVG, particles: networkParticles },
  { key: 'loss', caption: 'Gradient descent on a loss surface', svg: lossSVG, particles: lossParticles },
];
export const standalone = (inner, S, theme) => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" fill="${OBJ_PAL[theme].bg}"/>${inner}</svg>`;
