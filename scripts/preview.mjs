// Renders each concept README through GitHub's own markdown API and wraps the HTML in GitHub's
// markdown CSS, so previews use the real renderer (sanitiser included). Light and dark variants.
// Usage: node scripts/preview.mjs <css-dir> <out-dir>     (css-dir holds gh-light.css and gh-dark.css)
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './gen/lib.mjs';

const [cssDir, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const css = { light: readFileSync(join(cssDir, 'gh-light.css'), 'utf8'), dark: readFileSync(join(cssDir, 'gh-dark.css'), 'utf8') };

for (const name of readdirSync(join(ROOT, 'concepts'))) {
  const md = readFileSync(join(ROOT, 'concepts', name, 'README.md'), 'utf8');
  const html = execFileSync('gh', ['api', '-X', 'POST', 'markdown', '-f', `text=${md}`, '-f', 'mode=gfm', '-f', 'context=jacksangster03/jacksangster03'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  for (const theme of ['light', 'dark']) {
    let body = html
      .replace(/src="assets\//g, `src="/concepts/${name}/assets/`).replace(/srcset="assets\//g, `srcset="/concepts/${name}/assets/`)
      .replace(/src="\.\.\/\.\.\/assets\//g, 'src="/assets/').replace(/srcset="\.\.\/\.\.\/assets\//g, 'srcset="/assets/');
    if (theme === 'dark') body = body.replace(/<picture>\s*<source media="\(prefers-color-scheme: dark\)" srcset="([^"]+)">\s*<img ([^>]*?)src="[^"]+"/g, '<picture><img $2src="$1"');
    const bg = theme === 'dark' ? '#0d1117' : '#ffffff';
    const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name} ${theme}</title><style>${css[theme]}</style><style>body{margin:0;background:${bg}} .wrap{max-width:912px;margin:0 auto;padding:24px 16px} .markdown-body{background:${bg}}</style></head><body><div class="wrap markdown-body">${body}</div></body></html>`;
    writeFileSync(join(outDir, `${name}-${theme}.html`), page);
  }
  console.log(`${name}: rendered via GitHub API`);
}
