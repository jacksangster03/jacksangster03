// Custom data visuals in the profile's own identity, from data the workflow refreshes:
//   assets/languages-{light,dark}.svg      bytes per language across public repositories
//   assets/contributions-{light,dark}.svg  53-week contribution strip
//   assets/now.md                           "Currently working on" fragment from the catalogue + public activity
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, MONO, esc, svgOpen, catalogue, mix } from './lib.mjs';

const gh = (f) => JSON.parse(readFileSync(join(ROOT, 'data', 'github', f), 'utf8'));
const languages = gh('languages.json'), repos = gh('repos.json'), events = gh('events.json');
const contrib = gh('contrib.json').data.user.contributionsCollection.contributionCalendar;
const out = join(ROOT, 'assets'); mkdirSync(out, { recursive: true });

function langs(theme) {
  const c = THEMES[theme], W = 760, rowH = 26;
  const total = Object.values(languages).reduce((a, b) => a + b, 0);
  const top = Object.entries(languages).sort((a, b) => b[1] - a[1]).filter(([, v]) => v / total >= 0.01).slice(0, 6);
  const H = 44 + top.length * rowH + 10;
  const p = [svgOpen(W, H, `aria-label="Languages across public repositories"`), `<rect width="${W}" height="${H}" fill="${c.bg}"/>`];
  p.push(`<text x="0" y="14" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.faint}">LANGUAGES · ${repos.length} PUBLIC REPOSITORIES · BY BYTES</text>`);
  top.forEach(([name, v], i) => {
    const y = 40 + i * rowH, pct = v / total, w = Math.max(4, pct * (W - 260));
    p.push(`<text x="0" y="${y + 13}" font-family="${SANS}" font-size="13" fill="${c.ink}">${esc(name)}</text>`);
    p.push(`<rect x="150" y="${y + 2}" width="${W - 260}" height="14" rx="7" fill="${c.surface}"/>`);
    p.push(`<rect x="150" y="${y + 2}" width="${w.toFixed(1)}" height="14" rx="7" fill="${mix(c.accent, c.deep, i / 8)}"><animate attributeName="width" values="4;${w.toFixed(1)}" dur=".7s" begin="${(i * 0.08).toFixed(2)}s" fill="freeze"/></rect>`);
    p.push(`<text x="${W}" y="${y + 13}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${c.muted}">${(pct * 100).toFixed(1)}%</text>`);
  });
  p.push('</svg>');
  return p.join('\n');
}

function strip(theme) {
  const c = THEMES[theme], cell = 12, gap = 3, W = 53 * (cell + gap), H = 7 * (cell + gap) + 36;
  const p = [svgOpen(W, H, `aria-label="${contrib.totalContributions} contributions in the last year"`), `<rect width="${W}" height="${H}" fill="${c.bg}"/>`];
  p.push(`<text x="0" y="12" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.faint}">${contrib.totalContributions} CONTRIBUTIONS · LAST 12 MONTHS</text>`);
  const max = Math.max(1, ...contrib.weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
  contrib.weeks.forEach((w, i) => w.contributionDays.forEach((d, j) => {
    const t = d.contributionCount ? 0.25 + 0.75 * Math.min(1, d.contributionCount / Math.max(4, max * 0.6)) : 0;
    const fill = t ? mix(c.accent, c.deep, t * 0.6) : c.surface;
    p.push(`<rect x="${i * (cell + gap)}" y="${24 + j * (cell + gap)}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}"${t ? ` opacity="${(0.45 + 0.55 * t).toFixed(2)}"` : ''}><title>${esc(d.date)}: ${d.contributionCount}</title></rect>`);
  }));
  p.push('</svg>');
  return p.join('\n');
}

function nowMd() {
  const inProgress = catalogue.projects.filter((p) => p.status === 'In progress');
  const own = events.filter((e) => e.repo.startsWith('jacksangster03/') && e.repo !== 'jacksangster03/jacksangster03').slice(0, 3);
  const lines = inProgress.map((p) => `- **${p.title}**: ${p.oneLiner} [→](${p.links.caseStudy})`);
  const act = own.map((e) => `[${e.repo.split('/')[1]}](https://github.com/${e.repo})`).join(' · ');
  return `${lines.join('\n')}\n\n<sub>Recent public activity: ${act || 'none in the last 90 days'}. Updated ${catalogue.generated}.</sub>\n`;
}

for (const t of ['light', 'dark']) { writeFileSync(join(out, `languages-${t}.svg`), langs(t)); writeFileSync(join(out, `contributions-${t}.svg`), strip(t)); }
writeFileSync(join(out, 'now.md'), nowMd());
console.log('charts written');
