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

export const OBJ_SCALE = 0.8;   // all objects 20 % smaller than their box, consistent whitespace
export const OBJ_PAL = {
  // one restrained material for all six objects: sage, eucalyptus and forest, no neon, soft highlights
  light: { bg: '#f3f7f4', ink: '#2b4a3d', deep: '#2f5c4a', accent: '#4f8a70', soft: '#86b39d', sage: '#a9c7b7', mint: '#cfe1d6', pale: '#e3ede7', white: '#f6faf7', muted: '#587067', slate: '#7a8f88' },
  dark: { bg: '#0e2a22', ink: '#cfe0d6', deep: '#356552', accent: '#5e9479', soft: '#7fae97', sage: '#6f9684', mint: '#a7c9b7', pale: '#28483c', white: '#c9dbd1', muted: '#a9c0b5', slate: '#7f948c' },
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
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.46 * OBJ_SCALE;
  const turns = 1.9, R = 0.3, H = 1.55, rungs = 17, steps = 160;
  const strand = (s) => Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, a = t * turns * Math.PI * 2 + s * Math.PI; return project([Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R], view.ry, view.rx, cx, cy, sc); });
  const A = strand(0), B = strand(1);
  const segs = [];
  for (const P of [A, B]) for (let i = 0; i < steps; i++) { const z = (P[i].z + P[i + 1].z) / 2, d = depthOf(z); segs.push({ z, s: `<line x1="${r1(P[i].x)}" y1="${r1(P[i].y)}" x2="${r1(P[i + 1].x)}" y2="${r1(P[i + 1].y)}" stroke="${P === A ? mix(c.deep, c.accent, d * 0.7) : mix(c.sage, c.soft, d * 0.5)}" stroke-width="${r1(S * (0.009 + 0.006 * d))}" stroke-linecap="round" opacity="${(0.6 + 0.4 * d).toFixed(2)}"/>` }); }
  for (let k = 0; k < rungs; k++) {
    const t = (k + 0.5) / rungs, a = t * turns * Math.PI * 2;
    const p = project([Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R], view.ry, view.rx, cx, cy, sc), q = project([-Math.cos(a) * R, (t - 0.5) * H, -Math.sin(a) * R], view.ry, view.rx, cx, cy, sc);
    const z = (p.z + q.z) / 2, d = depthOf(z), w = r1(S * (0.0035 + 0.002 * d));
    segs.push({ z: z + 0.01, s: `<line x1="${r1(p.x)}" y1="${r1(p.y)}" x2="${r1(q.x)}" y2="${r1(q.y)}" stroke="${mix(c.sage, c.accent, d * 0.6)}" stroke-width="${w}" stroke-linecap="round" opacity="${(0.45 + 0.4 * d).toFixed(2)}"/>` });
  }
  segs.sort((a, b) => b.z - a.z);
  return `<g>${segs.map((s) => s.s).join('')}</g>`;
}

// ─── 3. Dopamine: ring facing the viewer, bonds as rods, atoms as shaded spheres, aromatic circle ───
export function dopamineSVG(S, theme) {
  // ball and stick, no labels: thin bonds, small shaded spheres, muted element colours, drawn back to front
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2, sc = S * 0.38 * OBJ_SCALE;
  const atoms = dopamine.atoms, bonds = dopamine.bonds, ring = [3, 4, 5, 6, 8, 10];
  const rp = ring.map((i) => atoms[i].p); const cen = rp.reduce((a, p) => [a[0] + p[0] / 6, a[1] + p[1] / 6, a[2] + p[2] / 6], [0, 0, 0]);
  const u = [rp[0][0] - cen[0], rp[0][1] - cen[1], rp[0][2] - cen[2]], v = [rp[2][0] - cen[0], rp[2][1] - cen[1], rp[2][2] - cen[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...n); n = n.map((k) => k / ln);
  const ry = Math.atan2(n[0], n[2]); const n2 = rot(n, -ry, 0); const rx = Math.atan2(n2[1], n2[2]);
  const P = atoms.map((a) => { const q = rot(a.p, -ry, -rx); return { el: a.el, p: [q[0] * 1.05, q[1] * 1.05, q[2] * 0.7] }; });
  const pr = P.map((a) => project(a.p, 0.3, 0.2, cx, cy, sc));
  const col = (el) => el === 'C' ? c.accent : el === 'N' ? (theme === 'dark' ? '#8ea2c9' : '#6478a8') : el === 'O' ? (theme === 'dark' ? '#c99288' : '#b9746a') : (theme === 'dark' ? '#587a6c' : '#d5e3da');
  const rad = (el) => S * OBJ_SCALE * (el === 'H' ? 0.028 : el === 'C' ? 0.05 : 0.054);
  const items = [];
  for (const [i, j] of bonds) { const a = pr[i], b = pr[j], heavy = P[i].el !== 'H' && P[j].el !== 'H'; const z = (a.z + b.z) / 2;
    items.push({ z: z + 0.002, s: `<line x1="${r1(a.x)}" y1="${r1(a.y)}" x2="${r1(b.x)}" y2="${r1(b.y)}" stroke="${mix(c.deep, c.sage, 0.35)}" stroke-width="${r1(S * OBJ_SCALE * (heavy ? 0.013 : 0.008))}" stroke-linecap="round"/>` }); }
  P.forEach((a, i) => { const q = pr[i], r = rad(a.el) * (0.85 + q.depth * 0.3), f = col(a.el);
    items.push({ z: q.z, s: `<circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(r)}" fill="${f}"/><circle cx="${r1(q.x - r * 0.28)}" cy="${r1(q.y - r * 0.28)}" r="${r1(r * 0.4)}" fill="${c.white}" opacity=".22"/><circle cx="${r1(q.x)}" cy="${r1(q.y)}" r="${r1(r)}" fill="none" stroke="${mix(f, c.deep, 0.35)}" stroke-width="${r1(S * 0.002)}"/>` }); });
  items.sort((a, b) => b.z - a.z);
  return `<g>${items.map((i) => i.s).join('')}</g>`;
}

// ─── 4. Neural network: five layers, nodes as rings, weighted edges, a few signals in flight ───
export function networkSVG(S, theme, signals = true) {
  // small solid nodes, fine connections, generous margins
  const c = OBJ_PAL[theme], rand = rng(7), nodes = networkLayout(S);
  const edges = [], sig = [];
  for (let li = 0; li < nodes.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) { const w = rand(); edges.push(`<line x1="${r1(a.x)}" y1="${r1(a.y)}" x2="${r1(b.x)}" y2="${r1(b.y)}" stroke="${theme === 'dark' ? mix(c.soft, c.mint, 0.2 + w * 0.5) : mix(c.sage, c.deep, w)}" stroke-width="${r1(S * (theme === 'dark' ? 0.0016 + 0.002 * w : 0.0012 + 0.0016 * w))}" opacity="${(theme === 'dark' ? 0.52 + 0.42 * w : 0.3 + 0.35 * w).toFixed(2)}"/>`); if (signals && rand() < 0.07) { const t = 0.25 + rand() * 0.5; sig.push(`<circle cx="${r1(a.x + (b.x - a.x) * t)}" cy="${r1(a.y + (b.y - a.y) * t)}" r="${r1(S * 0.006)}" fill="${c.soft}"/>`); } }
  const nd = nodes.flat().map((p) => `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${r1(S * 0.011)}" fill="${theme === 'dark' ? mix(c.soft, c.mint, 0.3) : c.accent}"/>`);
  return `<g>${edges.join('')}${sig.join('')}${nd.join('')}</g>`;
}

// ─── 5. Choline kinase β: cartoon from the Cα trace; helices as wide ribbons, strands as arrows, loops thin ───
export function proteinSVG(S, theme) {
  // PyMOL cartoon of 3FEG chain A (data/frames/protein-{theme}.webp): smooth ribbons, muted sage palette
  const b64 = readFileSync(join(ROOT, 'data', 'frames', `protein-${theme}.webp`)).toString('base64'); const BS = Math.round(S * 1.02 * OBJ_SCALE), off = Math.round((S - BS) / 2);
  return `<image href="data:image/webp;base64,${b64}" x="${off}" y="${off}" width="${BS}" height="${BS}"/>`;
}

// ─── 6. Loss surface: shaded quads with a wire grid, descent path, start and minimum marked ───
export function lossSVG(S, theme, view = { ry: 0.75, rx: 0.62 }) {
  // fine wireframe, pale fill, thin descent path; the path is plain gradient descent on the same lossF the mesh samples
  const c = OBJ_PAL[theme], cx = S / 2, cy = S / 2 + S * 0.05, sc = S * 0.3 * OBJ_SCALE, n = 30;
  const grid = []; for (let r = 0; r <= n; r++) { grid.push([]); for (let k = 0; k <= n; k++) { const x = (k / n - 0.5) * 2.3, z = (r / n - 0.5) * 2.3; grid[r].push({ q: project([x, lossF(x, z) * 1.4, z], view.ry, view.rx, cx, cy, sc), h: lossF(x, z) }); } }
  const quads = [];
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const a = grid[r][k], b = grid[r][k + 1], d = grid[r + 1][k + 1], e = grid[r + 1][k]; const z = (a.q.z + b.q.z + d.q.z + e.q.z) / 4, h = (a.h + b.h + d.h + e.h) / 4; const t = Math.min(1, Math.max(0, (h + 0.45) / 0.9)); quads.push({ z, s: `<polygon points="${r1(a.q.x)},${r1(a.q.y)} ${r1(b.q.x)},${r1(b.q.y)} ${r1(d.q.x)},${r1(d.q.y)} ${r1(e.q.x)},${r1(e.q.y)}" fill="${mix(c.bg, theme === 'dark' ? c.pale : c.mint, 0.3 + t * 0.6)}" stroke="${theme === 'dark' ? mix(c.soft, c.mint, 0.3) : mix(c.sage, c.deep, 0.4)}" stroke-width="${r1(S * (theme === 'dark' ? 0.0018 : 0.0011))}" stroke-opacity="${theme === 'dark' ? '1' : '.5'}"/>` }); }
  quads.sort((a, b) => b.z - a.z);
  const path = descentPath(140).map((p) => project([p[0], p[1] * 1.4, p[2]], view.ry, view.rx, cx, cy, sc));
  const d = path.map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join(' ');
  const s0 = path[0], e0 = path[path.length - 1];
  return `<g>${quads.map((q) => q.s).join('')}<path d="${d}" fill="none" stroke="${theme === 'dark' ? c.mint : c.deep}" stroke-width="${r1(S * 0.0045)}" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><circle cx="${r1(s0.x)}" cy="${r1(s0.y)}" r="${r1(S * 0.009)}" fill="${c.bg}" stroke="${theme === 'dark' ? c.mint : c.deep}" stroke-width="${r1(S * 0.003)}"/><circle cx="${r1(e0.x)}" cy="${r1(e0.y)}" r="${r1(S * 0.008)}" fill="${theme === 'dark' ? c.mint : c.deep}"/></g>`;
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
  const BS = S * 0.93 * OBJ_SCALE, cx = S / 2, cy = S / 2; const pts = brainAnchors.pts;
  return Array.from({ length: n }, () => { const p = pts[Math.floor(rand() * pts.length)]; return { x: cx + p[0] * BS / 2, y: cy - p[1] * BS / 2, d: 0.5 + rand() * 0.5 }; });
}
export function dnaParticles(S, n, rand, view = { ry: 0.35, rx: 0.12 }) {
  const cx = S / 2, cy = S / 2, sc = S * 0.46 * OBJ_SCALE, turns = 1.9, R = 0.3, H = 1.55, out = [];
  for (let i = 0; i < n; i++) { const t = rand(), s = i % 2, a = t * turns * Math.PI * 2 + s * Math.PI; const k = rand(); const r = k < 0.7 ? R : R * (1 - 2 * rand()); const q = project([Math.cos(a) * r, (t - 0.5) * H, Math.sin(a) * r], view.ry, view.rx, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); }
  return out;
}
export function dopamineParticles(S, n, rand) {
  const cx = S / 2, cy = S / 2, sc = S * 0.38 * OBJ_SCALE, atoms = dopamine.atoms, bonds = dopamine.bonds, ring = [3, 4, 5, 6, 8, 10];
  const rp = ring.map((i) => atoms[i].p); const cen = rp.reduce((a, p) => [a[0] + p[0] / 6, a[1] + p[1] / 6, a[2] + p[2] / 6], [0, 0, 0]);
  const u = [rp[0][0] - cen[0], rp[0][1] - cen[1], rp[0][2] - cen[2]], v = [rp[2][0] - cen[0], rp[2][1] - cen[1], rp[2][2] - cen[2]];
  let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...nn); nn = nn.map((k) => k / ln);
  const ry = Math.atan2(nn[0], nn[2]); const n2 = rot(nn, -ry, 0); const rx = Math.atan2(n2[1], n2[2]);
  const P = atoms.map((a) => { const q = rot(a.p, -ry, -rx); return [q[0] * 1.05, q[1] * 1.05, q[2] * 0.7]; });
  const out = [];
  for (let i = 0; i < n; i++) { if (rand() < 0.45) { const a = P[Math.floor(rand() * P.length)], r = 0.05 + rand() * 0.1, t = rand() * Math.PI * 2; const q = project([a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r, a[2]], 0.3, 0.2, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); } else { const [a, b] = bonds[Math.floor(rand() * bonds.length)], t = rand(); const q = project([P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t, P[a][2] + (P[b][2] - P[a][2]) * t], 0.3, 0.2, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); } }
  return out;
}
export const proteinAnchors = JSON.parse(readFileSync(join(ROOT, 'data', 'protein-anchors.json'), 'utf8'));
export function proteinParticles(S, n, rand) {
  const BS = S * 1.02 * OBJ_SCALE, cx = S / 2, cy = S / 2; const pts = proteinAnchors.pts;
  return Array.from({ length: n }, () => { const p = pts[Math.floor(rand() * pts.length)]; return { x: cx + p[0] * BS / 2, y: cy - p[1] * BS / 2, d: 0.5 + rand() * 0.5 }; });
}
export function networkLayout(S) { const layers = [3, 5, 6, 5, 2], W = S * 0.70, H = S * 0.62, x0 = S * 0.15, y0 = S * 0.19; return layers.map((n, li) => Array.from({ length: n }, (_, k) => ({ x: x0 + (li / (layers.length - 1)) * W, y: y0 + H / 2 + (k - (n - 1) / 2) * (H / 6.2) }))); }
export function networkParticles(S, n, rand) {
  const nodes = networkLayout(S), edges = []; for (let li = 0; li < nodes.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) edges.push([a, b]);
  const out = []; for (let i = 0; i < n; i++) { if (rand() < 0.2) { const row = nodes[Math.floor(rand() * nodes.length)], p = row[Math.floor(rand() * row.length)]; const t = rand() * Math.PI * 2, r = S * 0.03 * Math.sqrt(rand()); out.push({ x: p.x + Math.cos(t) * r, y: p.y + Math.sin(t) * r, d: 0.8 }); } else { const [a, b] = edges[Math.floor(rand() * edges.length)], t = rand(); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, d: 0.5 }); } }
  return out;
}
export function lossParticles(S, n, rand, view = { ry: 0.75, rx: 0.62 }) {
  const cx = S / 2, cy = S / 2 + S * 0.05, sc = S * 0.3 * OBJ_SCALE, out = [];
  for (let i = 0; i < n; i++) { const x = (rand() - 0.5) * 2.3, z = (rand() - 0.5) * 2.3; const q = project([x, lossF(x, z) * 1.4, z], view.ry, view.rx, cx, cy, sc); out.push({ x: q.x, y: q.y, d: q.depth }); }
  return out;
}
export function lossPathSVG(S, view = { ry: 0.75, rx: 0.62 }) { const cx = S / 2, cy = S / 2 + S * 0.05, sc = S * 0.3 * OBJ_SCALE; return descentPath(140).map((p) => project([p[0], p[1] * 1.4, p[2]], view.ry, view.rx, cx, cy, sc)).map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join(' '); }

export const OBJECTS = [
  { key: 'brain', caption: 'The brain', svg: (S, theme) => { const b64 = readFileSync(join(ROOT, 'data', 'frames', `brain-${theme}.webp`)).toString('base64'); const BS = Math.round(S * 0.93 * OBJ_SCALE), off = Math.round((S - BS) / 2); return `<image href="data:image/webp;base64,${b64}" x="${off}" y="${off}" width="${BS}" height="${BS}"/>`; }, particles: brainParticles },
  { key: 'dna', caption: 'DNA', svg: dnaSVG, particles: dnaParticles },
  { key: 'dopamine', caption: 'Dopamine', svg: dopamineSVG, particles: dopamineParticles },
  { key: 'protein', caption: 'Choline kinase β, PDB 3FEG', svg: proteinSVG, particles: proteinParticles },
  { key: 'network', caption: 'A neural network', svg: networkSVG, particles: networkParticles },
  { key: 'loss', caption: 'Gradient descent on a loss surface', svg: lossSVG, particles: lossParticles },
];
export const standalone = (inner, S, theme) => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" fill="${OBJ_PAL[theme].bg}"/>${inner}</svg>`;
