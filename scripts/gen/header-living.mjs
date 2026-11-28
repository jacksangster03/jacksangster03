// Concept 3: living profile. Typing animation in pure SMIL (clip-path width + caret), a contribution
// sparkline from real data, and a "now" line that the workflow rewrites.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, THEMES, SANS, MONO, esc, svgOpen, catalogue } from './lib.mjs';

const W = 1200, H = 330;
const LINES = ['Building applied AI systems.', 'Exploring how machines learn.', 'Connecting biology and computation.', 'Turning data into decisions.'];
const CH = 13.2; // approx px per character at 24px in the sans stack (clip is generous so no cut-off)
const contrib = JSON.parse(readFileSync(join(ROOT, 'data', 'github', 'contrib.json'), 'utf8')).data.user.contributionsCollection.contributionCalendar;
const weeks = contrib.weeks.map((w) => w.contributionDays.reduce((a, d) => a + d.contributionCount, 0));
const now = catalogue.projects.filter((p) => p.status === 'In progress').slice(0, 2).map((p) => p.title).join(' and ');

function build(theme) {
  const c = THEMES[theme];
  const parts = [svgOpen(W, H, `aria-label="Jack Sangster. ${esc(LINES.join(' '))}"`)];
  parts.push(`<rect width="${W}" height="${H}" fill="${c.bg}"/>`);
  parts.push(`<circle cx="84" cy="74" r="7" fill="${c.accent}"><animate attributeName="opacity" values="1;.35;1" dur="2.4s" repeatCount="indefinite"/></circle>`);
  parts.push(`<text x="104" y="80" font-family="${SANS}" font-size="46" font-weight="800" letter-spacing="-1.8" fill="${c.ink}">Jack Sangster</text>`);
  parts.push(`<text x="${W - 72}" y="80" text-anchor="end" font-family="${MONO}" font-size="12" letter-spacing="2" fill="${c.faint}">MADRID</text>`);
  // typing: each line gets its own clip rect whose width animates; the caret follows it
  const TYPE = 2.2, HOLDT = 2.4, DEL = 0.9, GAP = 0.35, PER = TYPE + HOLDT + DEL + GAP, TOTAL = PER * LINES.length;
  LINES.forEach((line, i) => {
    const w = Math.ceil(line.length * CH), t0 = i * PER;
    const kt = [0, t0, t0 + TYPE, t0 + TYPE + HOLDT, t0 + TYPE + HOLDT + DEL, TOTAL].map((t) => (t / TOTAL).toFixed(4)).join(';');
    parts.push(`<clipPath id="t${i}"><rect x="72" y="100" height="44" width="0"><animate attributeName="width" values="0;0;${w};${w};0;0" keyTimes="${kt}" dur="${TOTAL}s" repeatCount="indefinite"/></rect></clipPath>`);
    parts.push(`<text clip-path="url(#t${i})" x="72" y="132" font-family="${SANS}" font-size="24" font-weight="500" letter-spacing="-.5" fill="${c.muted}">${esc(line)}</text>`);
    parts.push(`<rect y="110" width="2" height="28" fill="${c.accent}" opacity="0"><animate attributeName="x" values="72;72;${72 + w};${72 + w};72;72" keyTimes="${kt}" dur="${TOTAL}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;1;1;0" keyTimes="${kt}" calcMode="discrete" dur="${TOTAL}s" repeatCount="indefinite"/></rect>`);
  });
  // now line
  parts.push(`<text x="72" y="184" font-family="${SANS}" font-size="15" fill="${c.ink}"><tspan font-weight="700">Now</tspan><tspan fill="${c.muted}" dx="10">${esc(now)}. Master in Computer Science &amp; Business Technology, IE University.</tspan></text>`);
  // sparkline of real contributions, 53 weeks
  const max = Math.max(...weeks, 1), x0 = 72, y0 = 262, bw = 16, bh = 46;
  parts.push(`<text x="72" y="222" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${c.faint}">CONTRIBUTIONS · LAST 12 MONTHS · ${contrib.totalContributions}</text>`);
  weeks.forEach((v, i) => {
    const h = Math.max(2, (v / max) * bh);
    parts.push(`<rect x="${x0 + i * bw}" y="${y0 - h}" width="${bw - 4}" height="${h}" rx="2" fill="${c.accent}" opacity="${(0.25 + 0.75 * (v / max)).toFixed(2)}"><animate attributeName="height" values="2;${h}" dur=".6s" begin="${(i * 0.02).toFixed(2)}s" fill="freeze"/><animate attributeName="y" values="${y0 - 2};${y0 - h}" dur=".6s" begin="${(i * 0.02).toFixed(2)}s" fill="freeze"/></rect>`);
  });
  parts.push(`<line x1="${x0}" y1="${y0 + 1}" x2="${x0 + 53 * bw}" y2="${y0 + 1}" stroke="${c.rule}"/>`);
  parts.push(`<text x="${x0}" y="${y0 + 20}" font-family="${MONO}" font-size="10.5" fill="${c.faint}">${esc(contrib.weeks[0].contributionDays[0].date)}</text><text x="${x0 + 53 * bw - 4}" y="${y0 + 20}" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${c.faint}">${esc(contrib.weeks.at(-1).contributionDays.at(-1).date)}</text>`);
  parts.push('</svg>');
  return parts.join('\n');
}

const out = join(ROOT, 'concepts', '3-living', 'assets');
mkdirSync(out, { recursive: true });
for (const t of ['light', 'dark']) { const s = build(t); writeFileSync(join(out, `header-${t}.svg`), s); console.log(`header-${t}.svg ${(s.length / 1024).toFixed(0)} KB`); }
