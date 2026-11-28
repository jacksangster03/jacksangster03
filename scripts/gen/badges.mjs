// Local SVG badges (no third-party image service): technology pills in the green palette, one file per
// badge per theme, plus navigation and achievement badges. Links are added in the README, not here.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, esc } from './lib.mjs';

export const TECH = {
  'Machine learning': ['PyTorch', 'scikit-learn', 'DeepChem', 'Hugging Face', 'continual learning', 'model evaluation'],
  'Programming & data': ['Python', 'SQL', 'TypeScript', 'R', 'pandas', 'NumPy', 'PySpark', 'PostgreSQL', 'DuckDB'],
  'Scientific computing': ['RDKit', 'MNE', 'PyMOL', 'bioinformatics', 'enzyme kinetics'],
  'AI & software engineering': ['Ollama', 'RAG', 'FAISS', 'MediaPipe', 'FastAPI', 'Next.js', 'React', 'Supabase', 'pgvector', 'Docker', 'Git', 'pytest'],
  'Finance & optimisation': ['DCF', 'comparables', 'portfolio optimisation', 'Monte Carlo', 'MILP'],
};
export const ACHIEVEMENTS = [
  { text: '1st · Amazon Shipping Challenge', kind: 'gold' }, { text: '1st · IE AI Demo Day', kind: 'gold' }, { text: '1st · Citi Corporate Banking Game', kind: 'gold' }, { text: '1st · MiM capstone simulation', kind: 'gold' },
  { text: '2nd · AstraZeneca Tech Impact Lab', kind: 'silver' }, { text: '2nd · Cursor AI Hackathon', kind: 'silver' },
  { text: 'Finalist · Tech Venture Bootcamp', kind: 'bronze' }, { text: 'Finalist · GDG TechRoulette', kind: 'bronze' }, { text: 'Finalist · Accenture GenAI Mavericks', kind: 'bronze' },
];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const width = (text, size) => Math.ceil(text.length * size * 0.56 + 26);

function pill(text, theme, variant = 'tech') {
  const c = THEMES[theme], size = 13, w = width(text, size), h = 28;
  const styles = {
    tech: { bg: c.surface, fg: c.ink, br: c.rule },
    nav: { bg: c.accent, fg: theme === 'light' ? '#ffffff' : c.bg, br: c.accent },
    gold: { bg: c.accent, fg: theme === 'light' ? '#ffffff' : c.bg, br: c.accent },
    silver: { bg: c.surface, fg: c.accentInk, br: c.accent },
    bronze: { bg: c.bg, fg: c.muted, br: c.rule },
  }[variant];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(text)}"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="${styles.bg}" stroke="${styles.br}"/><text x="${w / 2}" y="18.5" text-anchor="middle" font-family="${SANS}" font-size="${size}" font-weight="600" fill="${styles.fg}">${esc(text)}</text></svg>`;
}

const out = join(ROOT, 'assets', 'badges'); mkdirSync(out, { recursive: true });
let n = 0;
for (const theme of ['light', 'dark']) {
  for (const items of Object.values(TECH)) for (const t of items) { writeFileSync(join(out, `${slug(t)}-${theme}.svg`), pill(t, theme)); n++; }
  for (const a of ACHIEVEMENTS) { writeFileSync(join(out, `ach-${slug(a.text)}-${theme}.svg`), pill(a.text, theme, a.kind)); n++; }
  for (const t of ['Projects', 'Research', 'Activity', 'Toolkit', 'Contact']) { writeFileSync(join(out, `nav-${slug(t)}-${theme}.svg`), pill(t, theme, 'nav')); n++; }
}
console.log(`${n} badges written`);
