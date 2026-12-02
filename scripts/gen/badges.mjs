// Local SVG badges, light and dark variants of each (GitHub picks one through <picture>), on GitHub's own
// neutral surfaces with brand-colour logos from the simple-icons data in data/simple-icons.json. Widths
// come from the measured label, so no badge carries empty space. Links are added in the README.
import { writeFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SANS, esc } from './lib.mjs';

const SI = JSON.parse(readFileSync(join(ROOT, 'data', 'simple-icons.json'), 'utf8'));
// The toolkit comes from the portfolio's single source (jacksangster03.github.io: site/src/data/toolkit.ts),
// exported to data/toolkit.json by site/scripts/export-toolkit.mjs, so both lists always match.
// TECH: group → [label, simple-icons key or null]; TOOL: label → { id, label, icon, project?, expand? }.
const TK = JSON.parse(readFileSync(join(ROOT, 'data', 'toolkit.json'), 'utf8'));
export const TECH = Object.fromEntries(TK.groups.map((g) => [g.group, g.items.map((x) => [x.label, x.icon])]));
export const TOOL = Object.fromEntries(TK.groups.flatMap((g) => g.items.map((x) => [x.label, x])));
export const ACHIEVEMENTS = [
  { result: '1st place', kind: 'gold', event: 'Amazon Shipping Industry Challenge', detail: '240+ students · Argo', slug: 'argo' },
  { result: '1st place', kind: 'gold', event: 'IE AI Module Demo Day', detail: '240+ students · RepMint', slug: 'repmint' },
  { result: '2nd place', kind: 'silver', event: 'AstraZeneca × IE Tech Impact Lab', detail: '24 teams · SEIL', slug: 'seil' },
  { result: '2nd place', kind: 'silver', event: 'IE Cursor AI Hackathon', detail: '300+ competitors · Sentinel', slug: 'sentinel' },
  { result: 'Finalist', kind: 'plain', event: 'GDG TechRoulette', detail: 'Top 9 of 32 teams · Arcadia', slug: 'arcadia' },
  { result: 'Finalist', kind: 'plain', event: 'IE Tech Venture Bootcamp', detail: 'Pathout', slug: 'pathout' },
  { result: 'Finalist', kind: 'plain', event: 'Accenture GenAI Mavericks', detail: 'MatchKey', slug: 'matchkey' },
  { result: 'Finalist', kind: 'plain', event: "Queen's Tower Capital stock pitch", detail: 'Long ARE, 24% implied upside', slug: null },
  { result: '1st place', kind: 'gold', event: 'Citi Corporate Banking Game', detail: 'IE Business School · team', slug: null },
  { result: '1st place', kind: 'gold', event: 'IE MiM capstone simulation', detail: 'Team', slug: null },
];
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
// Text width for the system sans at a given size: per-glyph classes, close enough to size the box tightly.
export function textW(text, size) {
  let w = 0;
  for (const ch of text) {
    if (/[ijlt.,:;'|!]/.test(ch)) w += 0.28; else if (/[fr]/.test(ch)) w += 0.36; else if (/[mwMW]/.test(ch)) w += 0.86; else if (/[A-Z]/.test(ch)) w += 0.66; else if (/[0-9]/.test(ch)) w += 0.56; else if (ch === ' ') w += 0.3; else if (/[&×]/.test(ch)) w += 0.7; else w += 0.55;
  }
  return Math.ceil(w * size * 1.04);
}
// GitHub's own light and dark surfaces, so badges sit on the page like native chips.
export const PAL = {
  light: { bg: '#f6f8fa', rule: '#d0d7de', ink: '#1f2328', muted: '#59636e', gold: '#fff3c4', goldInk: '#7a5a00', goldRule: '#e9d48a', silver: '#eef1f4', silverInk: '#4b5563', silverRule: '#c9d1d9', plain: '#f6f8fa', plainInk: '#59636e', plainRule: '#d0d7de', onDark: '#1f2328' },
  dark: { bg: '#161b22', rule: '#30363d', ink: '#e6edf3', muted: '#8b949e', gold: '#3a2f0f', goldInk: '#f2d67a', goldRule: '#6b5518', silver: '#242a31', silverInk: '#c9d1d9', silverRule: '#3d444d', plain: '#161b22', plainInk: '#8b949e', plainRule: '#30363d', onDark: '#e6edf3' },
};
const lum = (hex) => { const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// Measured advance widths (em) of printable ASCII at weight 500, the mean of San Francisco and Arial, the fonts
// GitHub viewers most often get from SANS (data/glyph-widths.json). The label is centred in its slot, so any
// difference on another system splits evenly between both sides and the badge stays optically balanced.
const GLYPH = JSON.parse(readFileSync(join(ROOT, 'data', 'glyph-widths.json'), 'utf8'));
export const labelW = (text, size) => Math.ceil([...text].reduce((w, ch) => w + (GLYPH[ch] ?? 0.6), 0) * size);
// Official logo files that are not in simple-icons (data/toolkit.json `logo`), embedded so the badge stays one file.
const logoData = (file) => `data:image/svg+xml;base64,${readFileSync(join(ROOT, 'assets', 'logos', file)).toString('base64')}`;

// Lucide line icon (data/toolkit.json `glyphs`) for skills without a permitted brand logo, muted or in the tool's tone.
const glyphMark = (name, tone, theme, x) => { const col = tone ? TK.tones[tone][theme === 'dark' ? 1 : 0] : PAL[theme].muted; return `<g transform="translate(${x} 6) scale(0.5833)" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${TK.glyphs.icons[name]}</g>`; };

export function techBadge(label, key, theme = 'light', logoFile = null, glyph = null) {
  const c = PAL[theme], icon = key ? SI[key] : null, size = 12.5, tw = labelW(label, size), h = 26, pad = 9, iw = icon || logoFile || glyph ? 20 : 0, w = pad + iw + tw + pad;
  const fill = icon ? (theme === 'dark' && lum(icon.hex) < 70 ? c.onDark : theme === 'light' && lum(icon.hex) > 215 ? '#6e7781' : `#${icon.hex}`) : null;
  const logo = icon ? `<g transform="translate(${pad} 6) scale(0.583)"><path d="${icon.path}" fill="${fill}"/></g>` : logoFile ? `<image x="${pad}" y="6" width="14" height="14" href="${logoData(logoFile)}"/>` : glyph ? glyphMark(glyph.name, glyph.tone, theme, pad) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="6" fill="${c.bg}" stroke="${c.rule}"/>${logo}<text x="${pad + iw + tw / 2}" y="17.2" text-anchor="middle" font-family="${SANS}" font-size="${size}" font-weight="500" fill="${c.ink}">${esc(label)}</text></svg>`;
}
export function resultBadge(text, kind, theme = 'light') {
  const c = PAL[theme], size = 11.5, tw = textW(text, size), h = 22, w = tw + 20;
  const bg = kind === 'gold' ? c.gold : kind === 'silver' ? c.silver : c.plain, ink = kind === 'gold' ? c.goldInk : kind === 'silver' ? c.silverInk : c.plainInk, rule = kind === 'gold' ? c.goldRule : kind === 'silver' ? c.silverRule : c.plainRule;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(text)}"><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="11" fill="${bg}" stroke="${rule}"/><text x="${w / 2}" y="15.3" text-anchor="middle" font-family="${SANS}" font-size="${size}" font-weight="600" fill="${ink}">${esc(text)}</text></svg>`;
}
const ICON_PATHS = {
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.08 16zm2.95-8H5.08a7.99 7.99 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z',
  linkedin: 'M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13ZM7.12 20.45H3.55V9h3.57v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 12h8v2H8zm0 4h8v2H8z',
};
// Bare brand marks, no box: GitHub swaps black/white with the theme, LinkedIn and Gmail keep their colours,
// the portfolio and CV marks are neutral grey.
export function contactIcon(key, theme = 'light') {
  const c = PAL[theme];
  const spec = { github: [SI.github.path, theme === 'dark' ? '#ffffff' : '#181717'], gmail: [SI.gmail.path, '#EA4335'], linkedin: [ICON_PATHS.linkedin, '#0A66C2'], globe: [ICON_PATHS.globe, c.muted], file: [ICON_PATHS.file, c.muted] }[key];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" role="img"><path d="${spec[0]}" fill="${spec[1]}"/></svg>`;
}

if (process.argv[1] && process.argv[1].endsWith('badges.mjs')) {
  const out = join(ROOT, 'assets', 'badges'); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  let n = 0;
  for (const t of ['light', 'dark']) {
    for (const items of Object.values(TECH)) for (const [label, key] of items) { const x = TOOL[label]; writeFileSync(join(out, `${x.id}-${t}.svg`), techBadge(label, key, t, x.logo ? x.logo.split('/').pop() : null, x.glyph ? { name: x.glyph, tone: x.tone } : null)); n++; }
    writeFileSync(join(out, `icon-newspaper-${t}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${t === 'dark' ? '#7fbf9a' : '#1f6b45'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Publication">${TK.glyphs.icons.newspaper}</svg>`); n++;
    for (const [text, kind] of [['1st place', 'gold'], ['2nd place', 'silver'], ['Finalist', 'plain']]) { writeFileSync(join(out, `res-${slug(text)}-${t}.svg`), resultBadge(text, kind, t)); n++; }
    for (const k of ['github', 'gmail', 'globe', 'linkedin', 'file']) { writeFileSync(join(out, `icon-${k}-${t}.svg`), contactIcon(k, t)); n++; }
  }
  console.log(`${n} badges written`);
}
