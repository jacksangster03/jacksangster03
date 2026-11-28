// Local SVG badges, one file each, theme-neutral (dark forest background, off-white label, brand-colour
// logo from the simple-icons package data in data/simple-icons.json). Plain <img> elements, so GitHub
// lays them out inline and horizontally. Links are added in the README.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SANS, esc } from './lib.mjs';

const SI = JSON.parse(readFileSync(join(ROOT, 'data', 'simple-icons.json'), 'utf8'));
// label → simple-icons key (null = text only)
export const TECH = {
  'Machine learning & AI': [['PyTorch', 'pytorch'], ['scikit-learn', 'scikitlearn'], ['Hugging Face', 'huggingface'], ['DeepChem', null], ['Ollama', 'ollama'], ['RAG', null], ['FAISS', null], ['MediaPipe', null]],
  'Programming & data': [['Python', 'python'], ['TypeScript', 'typescript'], ['R', 'r'], ['SQL', null], ['NumPy', 'numpy'], ['pandas', 'pandas'], ['PySpark', 'apachespark'], ['PostgreSQL', 'postgresql'], ['DuckDB', 'duckdb'], ['Jupyter', 'jupyter']],
  'Software engineering': [['React', 'react'], ['Next.js', 'nextdotjs'], ['FastAPI', 'fastapi'], ['Supabase', 'supabase'], ['Docker', 'docker'], ['Git', 'git'], ['pytest', 'pytest'], ['GitHub Actions', 'githubactions']],
  'Scientific computing': [['RDKit', null], ['MNE', null], ['PyMOL', null], ['SciPy', 'scipy'], ['enzyme kinetics', null], ['structural biology', null]],
  'Finance & quantitative methods': [['DCF', null], ['comparables', null], ['financial modelling', null], ['portfolio optimisation', null], ['Monte Carlo', null], ['MILP', null]],
};
export const ACHIEVEMENTS = [
  { text: '1st · Amazon Shipping Industry Challenge, 240+ students', kind: 'gold', slug: 'argo', team: 'team of 5' },
  { text: '1st · IE AI Module Demo Day, 240+ students', kind: 'gold', slug: 'repmint', team: 'team build' },
  { text: '2nd · AstraZeneca × IE Tech Impact Lab, 24 teams', kind: 'silver', slug: 'seil', team: 'team' },
  { text: '2nd · IE Cursor AI Hackathon, 300+ competitors', kind: 'silver', slug: 'sentinel', team: 'team' },
  { text: 'Finalist · Tech Venture Bootcamp', kind: 'bronze', slug: 'pathout', team: 'team' },
  { text: 'Finalist · GDG TechRoulette, top 9 of 32 teams', kind: 'bronze', slug: 'arcadia', team: 'team' },
  { text: 'Finalist · Accenture GenAI Mavericks', kind: 'bronze', slug: 'matchkey', team: 'team' },
  { text: '1st · Citi Corporate Banking Game', kind: 'biz', slug: null, team: '' },
  { text: '1st · MiM capstone simulation', kind: 'biz', slug: null, team: 'team' },
];
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const W = (text, size) => Math.ceil(text.length * size * 0.66);

const C = { bg: '#143a2f', bg2: '#0e2a22', ink: '#f2f7f4', muted: '#a9c0b5', rule: '#24473b', accent: '#5bd3a0', gold: '#5bd3a0', silver: '#2f7d5f', bronze: '#1d4a3c', biz: '#1d3a31' };

export function techBadge(label, key) {
  const icon = key ? SI[key] : null, size = 13, tw = W(label, size), h = 30, pad = 10, iw = icon ? 26 : 0, w = pad + iw + tw + pad;
  const logo = icon ? `<g transform="translate(${pad} 7) scale(0.667)"><path d="${icon.path}" fill="#${icon.hex}"/></g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="7" fill="${C.bg}" stroke="${C.rule}"/>${logo}<text x="${pad + iw}" y="19.5" font-family="${SANS}" font-size="${size}" font-weight="600" fill="${C.ink}">${esc(label)}</text></svg>`;
}
export function achBadge(a) {
  const size = 13, tw = W(a.text, size), h = 30, w = tw + 24, fill = C[a.kind], fg = a.kind === 'gold' ? C.bg2 : C.ink;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(a.text)}"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="15" fill="${fill}" stroke="${a.kind === 'gold' ? fill : C.accent}" stroke-opacity="${a.kind === 'gold' ? 1 : 0.5}"/><text x="${w / 2}" y="19.5" text-anchor="middle" font-family="${SANS}" font-size="${size}" font-weight="700" fill="${fg}">${esc(a.text)}</text></svg>`;
}
export function navBadge(text) {
  const size = 13, w = W(text, size) + 26, h = 30;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(text)}"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="15" fill="${C.accent}"/><text x="${w / 2}" y="19.5" text-anchor="middle" font-family="${SANS}" font-size="${size}" font-weight="700" fill="${C.bg2}">${esc(text)}</text></svg>`;
}
export function contactIcon(key) {
  const paths = { github: SI.github.path, gmail: SI.gmail.path, globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.08 16zm2.95-8H5.08a7.99 7.99 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z', linkedin: 'M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13ZM7.12 20.45H3.55V9h3.57v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z', file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 12h8v2H8zm0 4h8v2H8z' };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36" role="img"><rect width="36" height="36" rx="10" fill="${C.bg}"/><g transform="translate(7 7) scale(0.917)"><path d="${paths[key]}" fill="${C.accent}"/></g></svg>`;
}

if (process.argv[1] && process.argv[1].endsWith('badges.mjs')) {
const out = join(ROOT, 'assets', 'badges'); mkdirSync(out, { recursive: true });
let n = 0;
for (const items of Object.values(TECH)) for (const [label, key] of items) { writeFileSync(join(out, `${slug(label)}.svg`), techBadge(label, key)); n++; }
for (const a of ACHIEVEMENTS) { writeFileSync(join(out, `ach-${slug(a.text)}.svg`), achBadge(a)); n++; }
for (const t of ['Projects', 'Now', 'Research', 'Activity', 'Toolkit', 'Contact']) { writeFileSync(join(out, `nav-${slug(t)}.svg`), navBadge(t)); n++; }
for (const k of ['github', 'gmail', 'globe', 'linkedin', 'file']) { writeFileSync(join(out, `icon-${k}.svg`), contactIcon(k)); n++; }
console.log(`${n} badges written`);
}
