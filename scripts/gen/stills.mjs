// Still-frame review sheet: every object at GitHub's actual display sizes (desktop ~340 px, phone ~105 px),
// light and dark, no captions. Usage: node scripts/gen/stills.mjs <out.html>
import { writeFileSync } from 'node:fs';
import { OBJECTS, standalone } from './objects.mjs';
const out = process.argv[2];
const cell = (o, S, t) => `<div style="display:inline-block;margin:6px;vertical-align:top">${standalone(o.svg(S, t), S, t)}</div>`;
const rows = ['light', 'dark'].map((t) => `<h3 style="font:600 14px -apple-system,Helvetica,sans-serif;margin:18px 8px 4px">${t} · 340 px</h3><div>${OBJECTS.map((o) => cell(o, 340, t)).join('')}</div><h3 style="font:600 14px -apple-system,Helvetica,sans-serif;margin:12px 8px 4px">${t} · 105 px</h3><div>${OBJECTS.map((o) => cell(o, 105, t)).join('')}</div>`).join('');
writeFileSync(out, `<!doctype html><html><head><meta charset="utf-8"><title>Object stills</title></head><body style="margin:0;padding:8px;background:#ffffff">${rows}</body></html>`);
console.log('stills written', out);
