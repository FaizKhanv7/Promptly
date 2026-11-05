// Checks that every sprite sheet on disk matches the manifest, so a redrawn
// PNG with the wrong size is caught before it shows up broken in the game.
// Run with: npm run sprites:check
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pngSize } from './sprites/png.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', 'manifest.json'), 'utf8'));
const problems = [];
const fileFor = (src) => join(ROOT, 'public', src);

function check(label, src, width, height) {
  const path = fileFor(src);
  if (!existsSync(path)) return problems.push(`${label}: missing ${src}`);
  const size = pngSize(readFileSync(path));
  if (width !== undefined && (size.width !== width || size.height !== height)) {
    problems.push(`${label}: ${src} is ${size.width}x${size.height}, expected ${width}x${height}`);
  }
}

for (const [id, s] of Object.entries(manifest.sprites)) {
  check(id, s.src, s.sheetW, s.sheetH);
  if (s.sheetW % s.frameW || s.sheetH % s.frameH) problems.push(`${id}: sheet is not a whole number of frames`);
  for (const [name, a] of Object.entries(s.anims)) {
    if (a.frames * s.frameW > s.sheetW || (a.row + 1) * s.frameH > s.sheetH) problems.push(`${id}: animation "${name}" runs past the sheet`);
  }
}
for (const [mood, src] of Object.entries(manifest.backdrops)) check(`backdrop ${mood}`, src);
check('terrain', manifest.terrain.src);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${Object.keys(manifest.sprites).length} sprites match the manifest.`);
