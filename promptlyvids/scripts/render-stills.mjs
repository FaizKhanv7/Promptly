// Renders full-resolution stills straight from the real composition (not mock-ups).
// usage: node scripts/render-stills.mjs [name=seconds ...]   e.g. hook=8.55
import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';

const DEFAULTS = {
  '1-hook': 8.55,
  '2-narrow-vs-agi': 36.6,
  '3-neural-network': 78.4,
  '4-hallucination': 115.2,
  '5-transformer': 152.2,
};
const args = process.argv.slice(2).filter((a) => a.includes('='));
const targets = args.length ? Object.fromEntries(args.map((a) => a.split('='))) : DEFAULTS;

const entry = path.resolve('src/index.ts');
console.log('bundling...');
const serveUrl = await bundle({entryPoint: entry, publicDir: path.resolve('public')});
const comp = await selectComposition({serveUrl, id: process.env.COMP ?? 'AIFundamentals'});
const OUT = process.env.STILL_DIR ?? 'stills'; fs.mkdirSync(OUT, {recursive: true});
for (const [name, sec] of Object.entries(targets)) {
  const frame = Math.round(Number(sec) * comp.fps);
  const output = path.resolve(OUT, `${name}.png`);
  await renderStill({composition: comp, serveUrl, output, frame, imageFormat: 'png'});
  console.log(`rendered ${name} @ ${sec}s (frame ${frame}) -> ${output}`);
}

