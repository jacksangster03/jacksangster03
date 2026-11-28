// Concept 4: a pathway map. Degrees as substrates, skills as enzymes on the arrows, projects as
// products, drawn the way a metabolic pathway chart is drawn, with flux dots moving along the edges.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, MONO, esc, svgOpen } from './lib.mjs';

const W = 1200, H = 480;
const substrates = [
  { id: 'bio', x: 150, y: 150, title: 'Biochemistry', sub: 'Imperial College London · 2022–25' },
  { id: 'fin', x: 150, y: 250, title: 'Finance', sub: 'IE Business School · 2025–26' },
  { id: 'cs', x: 150, y: 350, title: 'Computer science', sub: 'IE University · 2026–27' },
];
const products = [
  { id: 'memory', x: 1010, y: 110, title: 'AI Memory Lab', sub: 'continual learning' },
  { id: 'casmi', x: 1010, y: 182, title: 'CASMI 2026', sub: 'structure identification' },
  { id: 'argo', x: 1010, y: 254, title: 'Argo', sub: 'AI deal desk · 1st' },
  { id: 'tierra', x: 1010, y: 326, title: 'Tierra Atlas', sub: 'fleet transition' },
  { id: 'repmint', x: 1010, y: 398, title: 'RepMint', sub: 'pose estimation · 1st' },
];
const edges = [
  ['bio', 'memory', 'PyTorch'], ['bio', 'casmi', 'RDKit'], ['fin', 'argo', 'pricing engine'], ['fin', 'tierra', 'cost model'],
  ['cs', 'memory', 'reproducible runs'], ['cs', 'argo', 'TypeScript'], ['cs', 'tierra', 'DuckDB'], ['cs', 'repmint', 'MediaPipe'], ['cs', 'casmi', 'evaluation'],
];
const byId = Object.fromEntries([...substrates, ...products].map((n) => [n.id, n]));

function build(theme, secondary = false) {
  const c = THEMES[theme];
  const parts = [svgOpen(W, H, `aria-label="Jack Sangster. A pathway map from three degrees to current projects."`)];
  parts.push(`<rect width="${W}" height="${H}" fill="${c.bg}"/>`);
  parts.push(`<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c.muted}"/></marker></defs>`);
  if (!secondary) parts.push(`<text x="72" y="60" font-family="${SANS}" font-size="34" font-weight="800" letter-spacing="-1.2" fill="${c.ink}">Jack Sangster</text>`);
  else parts.push(`<text x="72" y="60" font-family="${MONO}" font-size="12" font-weight="700" fill="${c.ink}">Fig. 3. Pathway map</text>`);
  parts.push(`<text x="${W - 72}" y="58" text-anchor="end" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.faint}">SUBSTRATES → ENZYMES → PRODUCTS</text>`);
  // compartments
  parts.push(`<rect x="60" y="92" width="${W - 120}" height="${H - 130}" rx="18" fill="none" stroke="${c.rule}" stroke-dasharray="4 6"/>`);
  parts.push(`<text x="80" y="118" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.faint}">EDUCATION</text><text x="${W - 80}" y="118" text-anchor="end" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.faint}">PROJECTS · 2026</text>`);
  // edges
  const bw = 230, bh = 58, pw = 220, ph = 52;
  edges.forEach(([a, b, enzyme], i) => {
    const A = byId[a], B = byId[b];
    const x1 = A.x + bw / 2, y1 = A.y, x2 = B.x - pw / 2 - 2, y2 = B.y;
    const mx = (x1 + x2) / 2;
    const d = `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
    parts.push(`<path d="${d}" fill="none" stroke="${c.rule}" stroke-width="1.6" marker-end="url(#arr)"/>`);
    // enzyme label on the curve, spread along it so neighbours do not collide
    const t = [0.3, 0.5, 0.7, 0.42, 0.62][i % 5], mt = 1 - t;
    const tx = mt * mt * mt * x1 + 3 * mt * mt * t * mx + 3 * mt * t * t * mx + t * t * t * x2;
    const ty = mt * mt * mt * y1 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y2;
    parts.push(`<rect x="${tx - 48}" y="${ty - 11}" width="96" height="20" rx="10" fill="${c.bg}" stroke="${c.rule}"/><text x="${tx}" y="${ty + 4}" text-anchor="middle" font-family="${MONO}" font-size="10.5" fill="${c.accentInk}">${esc(enzyme)}</text>`);
    // flux dots
    parts.push(`<circle r="3.5" fill="${c.accent}"><animateMotion dur="${(5 + (i % 4) * 0.9).toFixed(1)}s" begin="${(i * 0.7).toFixed(1)}s" repeatCount="indefinite" path="${d}"/></circle>`);
  });
  // substrate boxes
  for (const s of substrates) {
    parts.push(`<rect x="${s.x - bw / 2}" y="${s.y - bh / 2}" width="${bw}" height="${bh}" rx="10" fill="${c.surface}" stroke="${c.rule}"/>`);
    parts.push(`<circle cx="${s.x - bw / 2 + 18}" cy="${s.y}" r="5" fill="${c.accent}"/>`);
    parts.push(`<text x="${s.x - bw / 2 + 34}" y="${s.y - 3}" font-family="${SANS}" font-size="15" font-weight="700" fill="${c.ink}">${esc(s.title)}</text>`);
    parts.push(`<text x="${s.x - bw / 2 + 34}" y="${s.y + 15}" font-family="${SANS}" font-size="11.5" fill="${c.muted}">${esc(s.sub)}</text>`);
  }
  for (const p of products) {
    parts.push(`<rect x="${p.x - pw / 2}" y="${p.y - ph / 2}" width="${pw}" height="${ph}" rx="10" fill="${c.bg}" stroke="${c.accent}" stroke-width="1.4"/>`);
    parts.push(`<text x="${p.x - pw / 2 + 16}" y="${p.y - 3}" font-family="${SANS}" font-size="15" font-weight="700" fill="${c.ink}">${esc(p.title)}</text>`);
    parts.push(`<text x="${p.x - pw / 2 + 16}" y="${p.y + 15}" font-family="${SANS}" font-size="11.5" fill="${c.muted}">${esc(p.sub)}</text>`);
  }
  parts.push(`<text x="72" y="${H - 14}" font-family="${MONO}" font-size="11" fill="${c.faint}">Arrows carry the tool that did the work. Dots are flux: what is moving this month.</text>`);
  parts.push('</svg>');
  return parts.join('\n');
}

const out = join(ROOT, 'concepts', '4-pathway', 'assets');
mkdirSync(out, { recursive: true });
for (const t of ['light', 'dark']) { const s = build(t); writeFileSync(join(out, `header-${t}.svg`), s); console.log(`header-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
const shared = join(ROOT, 'assets'); mkdirSync(shared, { recursive: true });
for (const t of ['light', 'dark']) writeFileSync(join(shared, `pathway-${t}.svg`), build(t, true));
console.log('assets/pathway-{light,dark}.svg written');
