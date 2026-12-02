// Assembles the four README concepts from catalogue.json and the generated assets.
// Usage: node scripts/gen/readmes.mjs            → concepts/<n>/README.md (asset paths relative to the concept)
//        node scripts/gen/readmes.mjs --root 3   → README.md at the repo root for concept 3 (paths relative to root)
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, catalogue as C, esc } from './lib.mjs';
import { TECH, TOOL, ACHIEVEMENTS, slug } from './badges.mjs';

const args = process.argv.slice(2);
const rootPick = args.includes('--root') ? Number(args[args.indexOf('--root') + 1]) : null;
const P = Object.fromEntries(C.projects.map((p) => [p.slug, p]));
const now = readFileSync(join(ROOT, 'assets', 'now.md'), 'utf8').trim();
const site = C.profile.site;
// Profile published by IE Business School in its Humans of IE series (same URL as profile.humansOfIE on the portfolio).
const HUMANS_OF_IE = 'https://www.ie.edu/business-school/life-at-ie-business-school/humans-of-ie/jack-sangster/';

const pic = (rel, name, alt, width = '100%') => `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="${rel}${name}-dark.svg">\n  <img alt="${esc(alt)}" src="${rel}${name}-light.svg" width="${width}">\n</picture>`;
const links = (p) => [p.links.live && `[Live](${p.links.live})`, `[Case study](${p.links.caseStudy})`, p.links.code && `[Code](${p.links.code})`].filter(Boolean).join(' · ');
// Inside block-level HTML (tables, <p>) GitHub does not parse markdown, so links there are anchors.
const hlinks = (p) => [p.links.live && `<a href="${p.links.live}">Live</a>`, `<a href="${p.links.caseStudy}">Case study</a>`, p.links.code && `<a href="${p.links.code}">Code</a>`].filter(Boolean).join(' · ');
const rec = (p) => (p.recognition ? p.recognition.split(' (')[0] : p.status);
const contactRow = `<a href="${site}">Portfolio</a> · <a href="${C.profile.linkedin}">LinkedIn</a> · <a href="${C.profile.cv}">CV</a> · <a href="mailto:${C.profile.email}">Email</a>`;
const bio = `Biochemistry at Imperial College London, followed by a dual degree at IE University in Madrid in Management (Finance & Investments) and Computer Science & Business Technology. I build decision systems for science, health and finance, mostly through hackathons, company challenges and research projects.`;

function cardTable(rel, slugs, cols = 2) {
  const rows = [];
  for (let i = 0; i < slugs.length; i += cols) {
    const cells = slugs.slice(i, i + cols).map((s) => {
      const p = P[s], img = `${rel}cards/${s}.jpg`;
      return `<td width="${Math.floor(100 / cols)}%" valign="top">\n<a href="${p.links.caseStudy}"><img src="${img}" alt="${esc(p.title)}: ${esc(p.oneLiner)}"></a>\n<p><b><a href="${p.links.caseStudy}">${esc(p.title)}</a></b> · <sub>${esc(rec(p))}</sub><br>${esc(p.oneLiner)}<br><sub>${hlinks(p)}</sub></p>\n</td>`;
    }).join('\n');
    rows.push(`<tr>\n${cells}\n</tr>`);
  }
  return `<table>\n${rows.join('\n')}\n</table>`;
}
function rowList(slugs) { return slugs.map((s) => { const p = P[s]; return `- **${p.title}** · ${esc(p.oneLiner)} <sub>${links(p)}</sub>`; }).join('\n'); }
function competitions() {
  const head = `| Result | Competition | With | Project |\n|---|---|---|---|`;
  const body = C.competitions.map((c) => `| **${c.result}** | ${esc(c.event)} | ${c.team ?? ''} | ${c.slug ? `[${esc(P[c.slug].title)}](${P[c.slug].links.caseStudy})` : esc(c.detail)} |`).join('\n');
  return `${head}\n${body}`;
}
function toolkit() { return C.skills.map((g) => `**${g.name}:** ${g.items.join(' · ')}`).join('  \n'); }
function allProjects() {
  const head = `| Project | What it is | Status | Links |\n|---|---|---|---|`;
  return `${head}\n` + C.projects.map((p) => `| **${esc(p.title)}** | ${esc(p.oneLiner)} | ${p.status} | ${links(p)} |`).join('\n');
}
function charts(rel) {
  return `<table><tr><td width="55%" valign="top">\n${pic(rel, 'contributions', 'Contributions in the last twelve months')}\n</td><td width="45%" valign="top">\n${pic(rel, 'languages', 'Languages across public repositories')}\n</td></tr></table>`;
}
const education = () => C.education.map((e) => `- **${esc(e.degree)}**, ${esc(e.faculty ? `${e.faculty}, ${e.school}` : e.school)}, ${e.when}`).join('\n');

const concepts = {
  1: (h, a) => `${pic(h, 'header', 'Jack Sangster. Science, computation and AI.')}

<p align="center">${contactRow}</p>

${bio}

## Now

${now}

## Selected work

${cardTable(a, ['memory-lab', 'repmint', 'tierra', 'argo'])}

${rowList(['seil', 'sentinel', 'signal'])}

## Research

${rowList(['casmi', 'eeg', 'tox21', 'smiles-iupac', 'atmospheric'])}

## Competitions

${competitions()}

## Toolkit

${toolkit()}

## Activity

${charts(a)}

<details>
<summary><b>All ${C.projects.length} projects</b></summary>

${allProjects()}

</details>

<details>
<summary><b>Education and languages</b></summary>

${education()}

**Languages:** ${C.languages.join(' · ')}

</details>
`,

  2: (h, a) => `${pic(h, 'header', 'Jack Sangster. Figure 1: dopamine, a loss surface with gradient descent, a DNA helix.')}

<p align="center"><sub>${contactRow}</sub></p>

**Abstract.** ${bio} Most of what follows is reproduction and benchmarking before it is anything new.

### 1. Current work

${now}

### 2. Selected projects

${cardTable(a, ['memory-lab', 'argo', 'repmint', 'tierra'])}

<sub>Fig. 2. Screens from the four projects, local or live builds. Click to open the case study.</sub>

### 3. Research

| Project | Question | Status | Links |
|---|---|---|---|
${['memory-lab', 'casmi', 'eeg', 'tox21', 'smiles-iupac', 'atmospheric'].map((s) => `| **${esc(P[s].title)}** | ${esc(P[s].oneLiner)} | ${P[s].status} | ${links(P[s])} |`).join('\n')}

### 4. Results

${competitions()}

<sub>Table 1. Competition placings, as announced by the organisers. All team results unless stated.</sub>

### 5. Methods

${toolkit()}

### 6. Data

${charts(a)}

### 7. Background

${education()}

**Languages:** ${C.languages.join(' · ')}

<details>
<summary><b>Appendix A. All ${C.projects.length} projects</b></summary>

${allProjects()}

</details>
`,

  3: (h, a) => `${pic(h, 'header', 'Jack Sangster. Building applied AI systems.')}

<p align="center"><a href="${site}"><b>jacksangster03.github.io</b></a> &nbsp;·&nbsp; <a href="${C.profile.linkedin}">LinkedIn</a> &nbsp;·&nbsp; <a href="${C.profile.cv}">CV</a> &nbsp;·&nbsp; <a href="mailto:${C.profile.email}">${C.profile.email}</a></p>

${bio}

## Currently working on

<!-- now:start -->
${now}
<!-- now:end -->

## Selected work

${cardTable(a, ['memory-lab', 'repmint', 'argo', 'tierra', 'sentinel', 'seil'])}

## Research

${rowList(['casmi', 'eeg', 'tox21', 'smiles-iupac'])}

## Competitions

${competitions()}

## Toolkit

<p>
  <img src="https://skillicons.dev/icons?i=py,pytorch,sklearn,ts,nextjs,react,fastapi,supabase,postgres,docker,git&perline=11" alt="Python, PyTorch, scikit-learn, TypeScript, Next.js, React, FastAPI, Supabase, PostgreSQL, Docker, Git">
</p>

${toolkit()}

## Activity

<!-- charts:start -->
${charts(a)}
<!-- charts:end -->

<details>
<summary><b>All ${C.projects.length} projects</b></summary>

${allProjects()}

</details>

<details>
<summary><b>Education and languages</b></summary>

${education()}

**Languages:** ${C.languages.join(' · ')}

</details>
`,

  4: (h, a) => `${pic(h, 'header', 'Jack Sangster. A pathway map from three degrees to current projects.')}

<p align="center">${contactRow}</p>

${bio} The map above reads like a pathway chart: degrees on the left, the tool that did the work on each arrow, projects on the right.

## From biochemistry

${cardTable(a, ['memory-lab', 'signal'])}

${rowList(['casmi', 'eeg', 'tox21', 'smiles-iupac'])}

## From finance

${cardTable(a, ['argo', 'tierra'])}

${rowList(['briefly', 'fincore'])}

## From computer science

${cardTable(a, ['repmint', 'sentinel'])}

${rowList(['seil', 'today', 'agentpay', 'insular'])}

## Enzymes

${toolkit()}

## Competitions

${competitions()}

## Flux

${charts(a)}

<details>
<summary><b>All ${C.projects.length} projects</b></summary>

${allProjects()}

</details>

<details>
<summary><b>Education and languages</b></summary>

${education()}

**Languages:** ${C.languages.join(' · ')}

</details>
`,

  5: (h, a) => `${pic(h, 'header', 'Jack Sangster. Figure 1: a brain, DNA, dopamine, a neural network and a loss surface, one particle system.')}

<p align="center"><sub>${contactRow}</sub></p>

**Abstract.** ${bio} Most of what follows is reproduction and benchmarking before it is anything new.

### 1. Now

<!-- now:start -->
${now}
<!-- now:end -->

### 2. Selected projects

${cardTable(a, ['memory-lab', 'argo', 'repmint', 'tierra'])}

<sub>Fig. 2. Screens from four projects, local or live builds. Click a card for the case study.</sub>

${rowList(['seil', 'sentinel', 'signal'])}

### 3. Research

| Project | Question | Status | Links |
|---|---|---|---|
${['memory-lab', 'casmi', 'eeg', 'tox21', 'smiles-iupac', 'atmospheric'].map((s) => `| **${esc(P[s].title)}** | ${esc(P[s].oneLiner)} | ${P[s].status} | ${links(P[s])} |`).join('\n')}

### 4. How it connects

${pic(a, 'pathway', 'Pathway map: three degrees as substrates, tools as enzymes on the arrows, projects as products.')}

### 5. Results

${competitions()}

<sub>Table 1. Competition placings as announced by the organisers; team results unless stated.</sub>

### 6. Methods

${toolkit()}

### 7. Data

<!-- charts:start -->
${charts(a)}
<!-- charts:end -->

### 8. Background

${education()}

**Languages:** ${C.languages.join(' · ')}

<details>
<summary><b>Appendix A. All ${C.projects.length} projects</b></summary>

${allProjects()}

</details>
`,
};


// ─── v2 helpers: theme-adaptive badges through <picture>, cards, an editorial activity table ───
// One image that follows the viewer's theme. GitHub keeps <picture> inline, so rows still flow horizontally.
const bimg = (rel, file, alt, h, title) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${rel}badges/${file}-dark.svg"><img alt="${esc(alt)}"${title ? ` title="${esc(title)}"` : ''} src="${rel}badges/${file}-light.svg" height="${h}"></picture>`;
const linked = (href, inner) => (href ? `<a href="${href}">${inner}</a>` : inner);
const projHref = (s) => (s && P[s] ? P[s].links.caseStudy : null);
function toolkit2(rel) {
  const rows = Object.entries(TECH).map(([group, items]) => `<tr><td valign="top" width="190"><sub><b>${esc(group)}</b></sub></td><td>${items.map(([label]) => { const x = TOOL[label]; return linked(projHref(x.project), bimg(rel, x.id, x.expand ? `${label} (${x.expand})` : label, 26, x.expand)); }).join('\n')}</td></tr>`);
  // Abbreviation key: the expansions are also in each badge's alt text and tooltip, but this line works on touch screens.
  const key = Object.values(TOOL).filter((x) => x.expand).map((x) => `<b>${esc(x.label)}</b> ${esc(x.expand)}`).join(' · ');
  return `<table>\n${rows.join('\n')}\n</table>\n\n<sub>${key}</sub>`;
}
const navRow = () => ['Current work', 'Projects', 'Research', 'Activity', 'Toolkit', 'Contact'].map((t) => `<a href="#${t.toLowerCase().replace(/ /g, '-')}">${t}</a>`).join(' &nbsp;·&nbsp; ');
function achievements2(rel) {
  const rows = ACHIEVEMENTS.map((a) => { const ev = a.slug && P[a.slug] ? `<a href="${P[a.slug].links.caseStudy}"><b>${esc(a.event)}</b></a>` : `<b>${esc(a.event)}</b>`; return `<tr><td>${bimg(rel, `res-${slug(a.result)}`, a.result, 22)}</td><td>${ev}</td><td><sub>${esc(a.detail)}</sub></td></tr>`; });
  return `<table>\n${rows.join('\n')}\n</table>`;
}
function card2(rel, s) {
  const p = P[s]; const m = p.metrics.slice(0, 2).map((x) => `<b>${esc(x.value)}</b> ${esc(x.label)}`).join(' · ');
  const tag = [p.categories.join(' · '), p.recognition ? esc(p.recognition) : null].filter(Boolean).join(' · ');
  const l = [p.links.live && `<a href="${p.links.live}">Live demo</a>`, `<a href="${p.links.caseStudy}">Case study</a>`, p.links.code && `<a href="${p.links.code}">Code</a>`].filter(Boolean).join(' · ');
  return `<td width="50%" valign="top">\n<a href="${p.links.caseStudy}"><img src="${rel}cards/${s}.jpg" alt="${esc(p.title)}"></a>\n<p><sub>${tag}</sub><br><b><a href="${p.links.caseStudy}">${esc(p.title)}</a></b><br>${esc(p.oneLiner)}<br>${m ? `<sub>${m}</sub><br>` : ''}<sub>${esc(p.stack.slice(0, 4).join(' · '))}</sub><br><sub>${l}</sub></p>\n</td>`;
}
function cards2(rel, slugs) { const rows = []; for (let i = 0; i < slugs.length; i += 2) rows.push(`<tr>\n${slugs.slice(i, i + 2).map((s) => card2(rel, s)).join('\n')}\n</tr>`); return `<table>\n${rows.join('\n')}\n</table>`; }
function archive2() { const six = new Set(['memory-lab', 'evident', 'seil', 'argo', 'sentinel', 'tierra']); return `| Project | What it is | Status | Links |\n|---|---|---|---|\n` + C.projects.filter((p) => !six.has(p.slug)).map((p) => `| **${esc(p.title)}** | ${esc(p.oneLiner)} | ${p.status} | ${links(p)} |`).join('\n'); }
function research2() {
  const rows = ['memory-lab', 'casmi', 'eeg', 'tox21', 'smiles-iupac'].map((s) => { const p = P[s]; const m = p.metrics[0] ? `**${esc(p.metrics[0].value)}** ${esc(p.metrics[0].label)}` : '';
    return `| **${esc(p.title)}** | ${esc(p.oneLiner)} | ${m} | ${links(p)} |`; });
  return `| Project | What | Result | Links |\n|---|---|---|---|\n${rows.join('\n')}`;
}
const nowCompact = () => C.projects.filter((p) => p.status === 'In progress').map((p) => `**[${esc(p.title)}](${p.links.caseStudy})** · ${esc(p.oneLiner)}`).join('  \n');
// no GitHub icon: the README already lives on the profile
const contactIcons = (rel) => [[site, 'globe', 'Portfolio'], [C.profile.linkedin, 'linkedin', 'LinkedIn'], [`mailto:${C.profile.email}`, 'gmail', 'Email'], [C.profile.cv, 'file', 'CV']].map(([h, k, alt]) => `<a href="${h}">${bimg(rel, `icon-${k}`, alt, 28)}</a>`).join('\n&nbsp;&nbsp;\n');

function v2(theme, h, a) {
  // single line on purpose: GitHub's renderer ejects a multi-line <picture> out of an inline link
  const entrance = `<a href="${site}"><picture><source media="(prefers-color-scheme: dark)" srcset="${a}entrance-dark.svg"><img alt="Jack Sangster. Six scientific objects assembled from particles in turn: the human brain, a DNA double helix, dopamine, choline kinase beta (PDB 3FEG), a neural network and gradient descent on a loss surface." src="${a}entrance-light.svg" width="100%"></picture></a>`;
  return `${entrance}

<p align="center">${navRow()}</p>

Biochemistry at Imperial College London, followed by a dual degree at IE University in Madrid in Management (Finance & Investments) and Computer Science & Business Technology. I build and evaluate machine learning systems for science, health and finance.

<picture><source media="(prefers-color-scheme: dark)" srcset="${a}badges/icon-newspaper-dark.svg"><img alt="" src="${a}badges/icon-newspaper-light.svg" height="16"></picture>&nbsp; <a href="${HUMANS_OF_IE}"><b>Featured in Humans of IE</b></a> · published by IE Business School

<p align="center">\n${contactIcons(a)}\n</p>

## Current work

<!-- now:start -->
${nowCompact()}
<!-- now:end -->

## Projects

${cards2(a, ['memory-lab', 'evident', 'seil', 'argo', 'sentinel', 'tierra'])}

<details>
<summary><b>The other ${C.projects.length - 6} projects</b></summary>

${archive2()}

</details>

## Research

${research2()}

## Activity

${achievements2(a)}

Full archive with dates and photographs on <a href="${site}/activity/">the activity page</a>.

## Toolkit

${toolkit2(a)}

## GitHub

${pic(a, 'languages', 'Languages across public repositories, by bytes')}

## Contact

<p>\n${contactIcons(a)}\n&nbsp;&nbsp;&nbsp;<a href="mailto:${C.profile.email}">${C.profile.email}</a>\n</p>
`;
}
concepts[6] = (h, a) => v2('dark', h, a);
concepts[7] = (h, a) => v2('light', h, a);

const names = { 1: '1-particles', 2: '2-notebook', 3: '3-living', 4: '4-pathway', 5: '5-hybrid', 6: '6-dark', 7: '7-light' };
if (rootPick) {
  writeFileSync(join(ROOT, 'README.md'), concepts[rootPick](`assets/`, `assets/`));
  console.log(`README.md written from concept ${rootPick}`);
} else {
  for (const [k, fn] of Object.entries(concepts)) {
    writeFileSync(join(ROOT, 'concepts', names[k], 'README.md'), fn('assets/', '../../assets/'));
    console.log(`concepts/${names[k]}/README.md`);
  }
}
