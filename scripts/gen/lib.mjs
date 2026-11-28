// Shared helpers for the profile asset generators. Node, no dependencies, deterministic.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const catalogue = JSON.parse(readFileSync(join(ROOT, 'catalogue.json'), 'utf8'));

export const THEMES = {
  banner: { bg: '#0e2a22', surface: '#143a2f', ink: '#f2f7f4', muted: '#a9c0b5', faint: '#6f8c80', rule: '#24473b', accent: '#5bd3a0', accentInk: '#8ae4bd', deep: '#2f7d5f', mint: '#b8f0d6', forest: '#0e2a22' },
  light: { bg: '#fcfdfb', surface: '#edf4ef', ink: '#152d26', muted: '#587067', faint: '#8ea197', rule: '#dce5df', accent: '#16845b', accentInk: '#0f6a48', deep: '#0e2a22', mint: '#4fbf8e', forest: '#0e2a22' },
  dark: { bg: '#0d1117', surface: '#161b22', ink: '#e8f1ec', muted: '#9db3a8', faint: '#6a8276', rule: '#263a31', accent: '#5bd3a0', accentInk: '#8ae4bd', deep: '#2b6f55', mint: '#8ae4bd', forest: '#07110e' },
};
export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
export const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const r1 = (n) => Math.round(n * 10) / 10;
export const r0 = (n) => Math.round(n);

export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const TAU = Math.PI * 2;

// Mix two hex colours.
export function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// ─── Geometry (same procedural shapes as the website hero, smaller point budgets) ───
export function brainPoints(n, rand) {
  // Same lateral anatomy as the website hero: elongated cerebrum, temporal lobes, frontal slope,
  // occipital taper, flat underside, longitudinal fissure, front-to-back gyri, cerebellum, brainstem.
  const pts = [];
  const cerebellum = Math.floor(n * 0.11), stem = Math.floor(n * 0.025);
  while (pts.length < n - cerebellum - stem) {
    const u = rand() * 2 - 1, phi = rand() * TAU, r = Math.sqrt(1 - u * u);
    let x = r * Math.cos(phi) * 0.56, y = u * 0.62, z = r * Math.sin(phi) * 0.92;
    const side = x >= 0 ? 1 : -1, ax = Math.abs(x);
    if (y < -0.05 && z > -0.35 && z < 0.45) { x *= 1 + 0.28 * -y; y -= 0.1 * -y; }
    if (z > 0.5) y -= (z - 0.5) * 0.18;
    if (z < -0.45) { y -= (-z - 0.45) * 0.45; x *= 0.85; }
    if (y < -0.3) y = -0.3 + (y + 0.3) * 0.45;
    if (y < -0.1 && z < -0.15) continue;
    if (ax < 0.06) { x = side * (0.06 + ax * 0.2); if (y > 0.15) y -= 0.06; }
    const g = Math.sin(11 * z + 2 * Math.sin(3 * y) + side * 0.7) * Math.cos(6 * y + 1.5 * z) + 0.3 * Math.sin(19 * z - 4 * y);
    if (g < -0.5 && rand() > 0.22) continue;
    pts.push([x, y, z]);
  }
  for (let i = 0; i < cerebellum; i++) {
    const u = rand() * 2 - 1, phi = rand() * TAU, r = Math.sqrt(1 - u * u), y = u * 0.2;
    if (Math.sin(34 * y) < -0.55 && rand() > 0.3) { i--; continue; }
    pts.push([r * Math.cos(phi) * 0.38, y - 0.44, r * Math.sin(phi) * 0.27 - 0.5]);
  }
  for (let i = 0; i < stem; i++) { const t = rand(), a = rand() * TAU, rr = 0.075 * Math.sqrt(rand()); pts.push([Math.cos(a) * rr, -0.3 - t * 0.42, -0.12 - t * 0.12 + Math.sin(a) * rr]); }
  return pts;
}

export const chkb = JSON.parse(readFileSync(join(ROOT, 'data', 'chkb_ca.json'), 'utf8'));
export function proteinPoints(n, rand) {
  const ca = chkb.ca.map((p) => [p[0] * 1.15, p[1] * 1.15, p[2] * 1.15]);
  const pts = [...ca];
  let k = 0;
  while (pts.length < n) { const i = k % (ca.length - 1), s = rand(), A = ca[i], B = ca[i + 1]; pts.push([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, A[2] + (B[2] - A[2]) * s]); k++; }
  return pts.slice(0, n);
}

export function dnaPoints(n, rand) {
  const pts = [];
  const turns = 2.2, R = 0.36, H = 2.0, rungs = 22;
  const perStrand = Math.floor(n * 0.3);
  for (let s = 0; s < 2; s++) for (let i = 0; i < perStrand; i++) {
    const t = i / (perStrand - 1), a = t * turns * TAU + s * Math.PI;
    pts.push([Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R]);
  }
  while (pts.length < n) {
    const k = pts.length % rungs, t = (k + 0.5) / rungs, a = t * turns * TAU, s = rand();
    const A = [Math.cos(a) * R, (t - 0.5) * H, Math.sin(a) * R];
    pts.push([A[0] - 2 * A[0] * s, A[1], A[2] - 2 * A[2] * s]);
  }
  return pts;
}

export const dopamine = JSON.parse(readFileSync(join(ROOT, 'data', 'dopamine.json'), 'utf8'));
export function moleculePoints(n, rand) {
  const pts = [];
  const atoms = dopamine.atoms, bonds = dopamine.bonds, sc = 1.05;
  for (const a of atoms) {
    const heavy = a.el !== 'H', cloud = heavy ? 14 : 5, rad = heavy ? 0.075 : 0.04;
    pts.push([a.p[0] * sc, a.p[1] * sc, a.p[2] * sc]);
    for (let k = 0; k < cloud; k++) {
      const u = rand() * 2 - 1, phi = rand() * TAU, r = Math.sqrt(1 - u * u) * rad * Math.cbrt(rand());
      pts.push([a.p[0] * sc + r * Math.cos(phi), a.p[1] * sc + u * rad * Math.cbrt(rand()), a.p[2] * sc + r * Math.sin(phi)]);
    }
  }
  while (pts.length < n) {
    const [i, j] = bonds[pts.length % bonds.length], s = 0.15 + rand() * 0.7, A = atoms[i].p, B = atoms[j].p;
    pts.push([(A[0] + (B[0] - A[0]) * s) * sc, (A[1] + (B[1] - A[1]) * s) * sc, (A[2] + (B[2] - A[2]) * s) * sc]);
  }
  return pts.slice(0, n);
}

export function networkPoints(n, rand) {
  const pts = [], layers = [3, 5, 6, 5, 2], nodes = [];
  layers.forEach((count, li) => {
    const row = [];
    for (let k = 0; k < count; k++) {
      const c = [(li / (layers.length - 1) - 0.5) * 2.1, (k - (count - 1) / 2) * 0.36, Math.sin(li * 1.3 + k) * 0.08];
      row.push(c); pts.push(c);
      for (let m = 0; m < 7; m++) { const u = rand() * 2 - 1, phi = rand() * TAU, r = Math.sqrt(1 - u * u) * 0.05 * Math.cbrt(rand()); pts.push([c[0] + r * Math.cos(phi), c[1] + u * 0.05, c[2] + r * Math.sin(phi)]); }
    }
    nodes.push(row);
  });
  const edges = [];
  for (let li = 0; li < layers.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) edges.push([a, b]);
  while (pts.length < n) { const [A, B] = edges[pts.length % edges.length], s = rand(); pts.push([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, A[2] + (B[2] - A[2]) * s]); }
  return pts.slice(0, n);
}

export const lossF = (x, z) => 0.28 * Math.sin(2.2 * x) * Math.cos(2.2 * z) + 0.09 * Math.cos(4.5 * x + 1) + 0.06 * (x * x + z * z) - 0.12;
export function surfacePoints(n) {
  const pts = [], cols = Math.round(Math.sqrt(n * 1.1)), rows = Math.ceil(n / cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c / (cols - 1) - 0.5) * 2.3, z = (r / (rows - 1) - 0.5) * 2.3;
    pts.push([x, lossF(x, z), z]);
  }
  return pts.slice(0, n);
}
export function descentPath(steps = 140, x = 0.95, z = -0.9) {
  const path = [], h = 1e-3, lr = 0.06;
  for (let k = 0; k < steps; k++) {
    path.push([x, lossF(x, z), z]);
    const gx = (lossF(x + h, z) - lossF(x - h, z)) / (2 * h), gz = (lossF(x, z + h) - lossF(x, z - h)) / (2 * h);
    x -= lr * gx; z -= lr * gz;
  }
  return path;
}

// Spatially coherent ordering so morphs read as deformations.
export function sortSpatial(pts) {
  const key = (p) => Math.floor((p[1] + 1.3) * 6) * 100 + ((Math.atan2(p[2], p[0]) + Math.PI) / TAU) * 99;
  return [...pts].sort((a, b) => key(a) - key(b));
}

// Rotate about Y then X, perspective project into a box centred at (cx, cy) with the given scale.
export function project(p, ry, rx, cx, cy, scale, f = 3) {
  const x0 = p[0] * Math.cos(ry) + p[2] * Math.sin(ry);
  let z = -p[0] * Math.sin(ry) + p[2] * Math.cos(ry);
  let y = p[1] * Math.cos(rx) - z * Math.sin(rx);
  z = p[1] * Math.sin(rx) + z * Math.cos(rx);
  const s = f / (f + z);
  return { x: cx + x0 * s * scale, y: cy - y * s * scale, z, depth: Math.min(1, Math.max(0, 1 - (z + 1) / 2)) };
}

export function svgOpen(w, h, extra = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" ${extra}>`;
}
