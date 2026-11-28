// Assembles the four README concepts from catalogue.json and the generated assets.
// Usage: node scripts/gen/readmes.mjs            → concepts/<n>/README.md (asset paths relative to the concept)
//        node scripts/gen/readmes.mjs --root 3   → README.md at the repo root for concept 3 (paths relative to root)
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, catalogue as C, esc } from './lib.mjs';
import { TECH, ACHIEVEMENTS, slug } from './badges.mjs';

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


// ─── v2 helpers: brand badges, cards, achievements (theme-neutral single SVGs, so GitHub lays them out inline) ───
const BADGE_LINK = { 'PyTorch': 'memory-lab', 'scikit-learn': 'evident', 'Hugging Face': 'evident', 'DeepChem': 'tox21', 'Ollama': 'evident', 'RAG': 'seil', 'FAISS': 'rag-agent', 'MediaPipe': 'repmint', 'Python': 'memory-lab', 'TypeScript': 'argo', 'R': 'eeg', 'SQL': 'fincore', 'NumPy': 'eeg', 'pandas': 'tierra', 'PySpark': 'rag-agent', 'PostgreSQL': 'matchkey', 'DuckDB': 'atmospheric', 'Jupyter': 'tox21', 'React': 'seil', 'Next.js': 'argo', 'FastAPI': 'fincore', 'Supabase': 'repmint', 'Docker': 'matchkey', 'Git': 'memory-lab', 'pytest': 'atmospheric', 'GitHub Actions': 'atmospheric', 'RDKit': 'casmi', 'MNE': 'eeg', 'PyMOL': 'memory-lab', 'SciPy': 'tierra', 'enzyme kinetics': 'memory-lab', 'structural biology': 'memory-lab', 'DCF': 'briefly', 'comparables': 'briefly', 'financial modelling': 'argo', 'portfolio optimisation': 'briefly', 'Monte Carlo': 'briefly', 'MILP': 'tierra' };
const img = (rel, file, alt, h = 30) => `<img alt="${esc(alt)}" src="${rel}badges/${file}.svg" height="${h}">`;
const linked = (href, inner) => (href ? `<a href="${href}">${inner}</a>` : inner);
const projHref = (s) => (s && P[s] ? P[s].links.caseStudy : null);
function toolkit2(rel) {
  return Object.entries(TECH).map(([group, items]) => `<p><b>${esc(group)}</b><br>\n${items.map(([label]) => linked(projHref(BADGE_LINK[label]), img(rel, slug(label), label))).join('\n')}</p>`).join('\n\n');
}
const navRow = (rel) => ['Projects', 'Now', 'Research', 'Activity', 'Toolkit', 'Contact'].map((t) => `<a href="#${t.toLowerCase()}">${img(rel, `nav-${t.toLowerCase()}`, t)}</a>`).join('\n');
function achievements2(rel) {
  const row = (list) => `<p>\n${list.map((a) => { const b = img(rel, `ach-${slug(a.text)}`, a.text); return a.slug && P[a.slug] ? `<a href="${P[a.slug].links.caseStudy}">${b}</a>` : b; }).join('\n')}</p>`;
  const tech = ACHIEVEMENTS.filter((a) => a.kind !== 'biz'), biz = ACHIEVEMENTS.filter((a) => a.kind === 'biz');
  return `${row(tech)}\n<sub>Hackathons and industry challenges, all team results; each badge opens the project.</sub>\n\n${row(biz)}\n<sub>Business simulations during the Master in Management (capstone: team; Citi game: attribution to confirm).</sub>`;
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
function v2(theme, h, a) {
  const entrance = `<a href="${site}"><img alt="Jack Sangster. Machine learning for science, health and finance." src="${a}entrance-${theme === 'dark' ? 'banner' : 'light'}.svg" width="100%"></a>`;
  return `${entrance}

<p align="center">\n${navRow(a)}\n</p>

Biochemistry at Imperial College London, then two master's degrees at IE University in Madrid: management with a finance focus, now computer science. I build and evaluate machine-learning systems for science, health and finance.

<p align="center">\n<a href="${site}">${img(a, 'icon-globe', 'Portfolio', 36)}</a>\n<a href="${C.profile.linkedin}">${img(a, 'icon-linkedin', 'LinkedIn', 36)}</a>\n<a href="https://github.com/jacksangster03">${img(a, 'icon-github', 'GitHub', 36)}</a>\n<a href="mailto:${C.profile.email}">${img(a, 'icon-gmail', 'Email', 36)}</a>\n<a href="${C.profile.cv}">${img(a, 'icon-file', 'CV', 36)}</a>\n</p>

## Now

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

<sub>Each badge opens a project that used it.</sub>

## GitHub

${pic(a, 'languages', 'Languages across public repositories, by bytes')}

## Contact

<p>\n<a href="mailto:${C.profile.email}">${img(a, 'icon-gmail', 'Email', 36)}</a>\n<a href="${C.profile.linkedin}">${img(a, 'icon-linkedin', 'LinkedIn', 36)}</a>\n<a href="${site}">${img(a, 'icon-globe', 'Portfolio', 36)}</a>\n<a href="${C.profile.cv}">${img(a, 'icon-file', 'CV', 36)}</a>\n&nbsp; <a href="mailto:${C.profile.email}"><b>${C.profile.email}</b></a>\n</p>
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
