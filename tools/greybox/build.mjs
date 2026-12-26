// Writes docs/greybox/town.html, one file that opens in a browser.
// Run: node tools/greybox/build.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const layout = read('./layout.mjs').replace(/^export \{.*\};\n/m, '').replace(/^export /gm, '');
const out = new URL('../../docs/greybox/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('town.html', out), '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' + read('./viewer.html').replace('/*LAYOUT*/', () => layout) + '</html>\n');
