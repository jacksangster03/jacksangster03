// Assembles the four README concepts from catalogue.json and the generated assets.
// Usage: node scripts/gen/readmes.mjs            → concepts/<n>/README.md (asset paths relative to the concept)
//        node scripts/gen/readmes.mjs --root 3   → README.md at the repo root for concept 3 (paths relative to root)
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, catalogue as C, esc } from './lib.mjs';
import { TECH, ACHIEVEMENTS } from './badges.mjs';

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


// ─── v2 helpers: badges, cards, achievements ───
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const BADGE_LINK = { 'PyTorch': 'memory-lab', 'scikit-learn': 'evident', 'DeepChem': 'tox21', 'Hugging Face': 'evident', 'continual learning': 'memory-lab', 'model evaluation': 'evident', 'Python': 'memory-lab', 'SQL': 'fincore', 'TypeScript': 'argo', 'R': 'eeg', 'pandas': 'tierra', 'NumPy': 'eeg', 'PySpark': 'rag-agent', 'PostgreSQL': 'matchkey', 'DuckDB': 'atmospheric', 'RDKit': 'casmi', 'MNE': 'eeg', 'PyMOL': 'memory-lab', 'bioinformatics': 'eeg', 'enzyme kinetics': 'memory-lab', 'Ollama': 'insular', 'RAG': 'seil', 'FAISS': 'rag-agent', 'MediaPipe': 'repmint', 'FastAPI': 'fincore', 'Next.js': 'argo', 'React': 'seil', 'Supabase': 'repmint', 'pgvector': 'argo', 'Docker': 'matchkey', 'Git': 'memory-lab', 'pytest': 'atmospheric', 'DCF': 'briefly', 'comparables': 'briefly', 'portfolio optimisation': 'briefly', 'Monte Carlo': 'briefly', 'MILP': 'tierra' };
const bpic = (rel, name, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${rel}badges/${name}-dark.svg"><img alt="${esc(alt)}" src="${rel}badges/${name}-light.svg" height="28"></picture>`;
function toolkit2(rel) {
  return Object.entries(TECH).map(([group, items]) => `**${group}**<br>\n` + items.map((t) => { const s = BADGE_LINK[t]; const href = s && P[s] ? P[s].links.caseStudy : null; const b = bpic(rel, slug(t), t); return href ? `<a href="${href}">${b}</a>` : b; }).join('\n')).join('\n\n');
}
function navRow(rel) { return ['Projects', 'Research', 'Activity', 'Toolkit', 'Contact'].map((t) => `<a href="#${t.toLowerCase()}">${bpic(rel, `nav-${t.toLowerCase()}`, t)}</a>`).join('\n'); }
function achievements2(rel) { return ACHIEVEMENTS.map((a) => bpic(rel, `ach-${slug(a.text)}`, a.text)).join('\n'); }
function card2(rel, s) {
  const p = P[s]; const m = p.metrics.slice(0, 2).map((x) => `<b>${esc(x.value)}</b> ${esc(x.label)}`).join(' · ');
  return `<td width="50%" valign="top">\n<a href="${p.links.caseStudy}"><img src="${rel}cards/${s}.jpg" alt="${esc(p.title)}"></a>\n<p><sub>${esc(p.categories.join(' · '))}${p.recognition ? ' · ' + esc(p.recognition.split(' (')[0]) : ''}</sub><br><b><a href="${p.links.caseStudy}">${esc(p.title)}</a></b><br>${esc(p.oneLiner)}<br>${m ? `<sub>${m}</sub><br>` : ''}<sub>${esc(p.stack.slice(0, 4).join(' · '))}</sub><br><sub>${hlinks(p)}</sub></p>\n</td>`;
}
function cards2(rel, slugs) { const rows = []; for (let i = 0; i < slugs.length; i += 2) rows.push(`<tr>\n${slugs.slice(i, i + 2).map((s) => card2(rel, s)).join('\n')}\n</tr>`); return `<table>\n${rows.join('\n')}\n</table>`; }
function archive2() { const six = new Set(['memory-lab', 'evident', 'seil', 'argo', 'sentinel', 'tierra']); return `| Project | What it is | Status | Links |\n|---|---|---|---|\n` + C.projects.filter((p) => !six.has(p.slug)).map((p) => `| **${esc(p.title)}** | ${esc(p.oneLiner)} | ${p.status} | ${links(p)} |`).join('\n'); }
function v2(theme, h, a) {
  const entrance = theme === 'dark'
    ? `<a href="${site}"><img alt="Jack Sangster. Connecting science, computation and finance." src="${a}entrance-banner.svg" width="100%"></a>`
    : `<a href="${site}">${pic(a, 'entrance', 'Jack Sangster. Connecting science, computation and finance.').replace('entrance-dark.svg', 'entrance-banner.svg')}</a>`;
  return `${entrance}

<p align="center">\n${navRow(a)}\n</p>

Biochemistry at Imperial College London, then two master's degrees at IE University in Madrid: management with a finance focus, now computer science. I build and evaluate machine-learning systems for science, health and finance, and I keep the write-ups honest.

<p align="center"><a href="${site}"><b>jacksangster03.github.io</b></a> &nbsp;·&nbsp; <a href="${C.profile.linkedin}">LinkedIn</a> &nbsp;·&nbsp; <a href="${C.profile.cv}">CV</a> &nbsp;·&nbsp; <a href="mailto:${C.profile.email}">${C.profile.email}</a></p>

## Projects

${cards2(a, ['memory-lab', 'evident', 'seil', 'argo', 'sentinel', 'tierra'])}

<details>
<summary><b>The other ${C.projects.length - 6} projects</b></summary>

${archive2()}

</details>

## Now

<!-- now:start -->
${now}
<!-- now:end -->

## Research

${rowList(['casmi', 'eeg', 'tox21', 'smiles-iupac', 'atmospheric'])}

## How it connects

${pic(a, 'pathway', 'Pathway map: degrees as substrates, tools as enzymes, projects as products.')}

## Activity

${achievements2(a)}

<sub>Team results unless stated. Full archive with dates and photographs on <a href="${site}/activity/">the activity page</a>.</sub>

## Toolkit

<details open>
<summary><b>Machine learning &amp; AI</b> · continual learning, NLP, model evaluation, computer vision, RAG, local LLM inference</summary>

${toolkit2(a).split('\n\n')[0]}

${toolkit2(a).split('\n\n')[3]}

</details>

<details>
<summary><b>Scientific computing</b> · molecules, EEG, structural biology</summary>

${toolkit2(a).split('\n\n')[2]}

</details>

<details>
<summary><b>Programming, data and finance</b></summary>

${toolkit2(a).split('\n\n')[1]}

${toolkit2(a).split('\n\n')[4]}

</details>

## GitHub

<!-- charts:start -->
${pic(a, 'contributions', 'Contributions in the last twelve months')}
${pic(a, 'languages', 'Languages across public repositories')}
<!-- charts:end -->

## Contact

<p><a href="mailto:${C.profile.email}"><b>${C.profile.email}</b></a> · <a href="${C.profile.linkedin}">LinkedIn</a> · <a href="${site}">Portfolio</a></p>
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
