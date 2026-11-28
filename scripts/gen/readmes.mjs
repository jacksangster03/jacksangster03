// Assembles the four README concepts from catalogue.json and the generated assets.
// Usage: node scripts/gen/readmes.mjs            → concepts/<n>/README.md (asset paths relative to the concept)
//        node scripts/gen/readmes.mjs --root 3   → README.md at the repo root for concept 3 (paths relative to root)
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, catalogue as C, esc } from './lib.mjs';

const args = process.argv.slice(2);
const rootPick = args.includes('--root') ? Number(args[args.indexOf('--root') + 1]) : null;
const P = Object.fromEntries(C.projects.map((p) => [p.slug, p]));
const now = readFileSync(join(ROOT, 'assets', 'now.md'), 'utf8').trim();
const site = C.profile.site;

const pic = (rel, name, alt, width = '100%') => `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="${rel}${name}-dark.svg">\n  <img alt="${esc(alt)}" src="${rel}${name}-light.svg" width="${width}">\n</picture>`;
const links = (p) => [p.links.live && `[Live](${p.links.live})`, `[Case study](${p.links.caseStudy})`, p.links.code && `[Code](${p.links.code})`].filter(Boolean).join(' · ');
// Inside block-level HTML (tables, <p>) GitHub does not parse markdown, so links there are anchors.
const hlinks = (p) => [p.links.live && `<a href="${p.links.live}">Live</a>`, `<a href="${p.links.caseStudy}">Case study</a>`, p.links.code && `<a href="${p.links.code}">Code</a>`].filter(Boolean).join(' · ');
const rec = (p) => (p.recognition ? p.recognition.split(' (')[0] : p.status);
const contactRow = `<a href="${site}">Portfolio</a> · <a href="${C.profile.linkedin}">LinkedIn</a> · <a href="${C.profile.cv}">CV</a> · <a href="mailto:${C.profile.email}">Email</a>`;
const bio = `Biochemistry at Imperial College London, then two master's degrees at IE University in Madrid: Management (Finance & Investments) and now Computer Science & Business Technology. I build decision systems for science, health and finance, mostly through hackathons, company challenges and research projects.`;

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

const names = { 1: '1-particles', 2: '2-notebook', 3: '3-living', 4: '4-pathway', 5: '5-hybrid' };
if (rootPick) {
  writeFileSync(join(ROOT, 'README.md'), concepts[rootPick](`assets/`, `assets/`));
  console.log(`README.md written from concept ${rootPick}`);
} else {
  for (const [k, fn] of Object.entries(concepts)) {
    writeFileSync(join(ROOT, 'concepts', names[k], 'README.md'), fn('assets/', '../../assets/'));
    console.log(`concepts/${names[k]}/README.md`);
  }
}
