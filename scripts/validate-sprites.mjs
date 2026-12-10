// Checks that every sprite file matches the manifest, so a redrawn sheet with
// the wrong shape is caught before it shows up broken in the game.
// Run with: npm run sprites:check
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (f) => JSON.parse(readFileSync(join(ROOT, 'src', 'arena', 'sprites', f), 'utf8'));
const manifest = load('manifest.json');
manifest.sprites = { ...manifest.sprites, ...load('manifest.extra.json').sprites, ...load('manifest.mobs.json').sprites, ...load('manifest.hero.json').sprites, ...load('manifest.arenas.json').sprites, ...load('manifest.book.json').sprites, ...load('manifest.pets.json').sprites };
const problems = [];

function check(label, src, ratio) {
  const path = join(ROOT, 'public', src);
  if (!existsSync(path)) return problems.push(`${label}: missing ${src}`);
  const buf = readFileSync(path);
  const [w, h] = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (ratio && Math.abs(w / h - ratio) > 0.01) problems.push(`${label}: ${src} is ${w}x${h}, but its frames need a ${ratio.toFixed(2)} shape`);
}

for (const [id, s] of Object.entries(manifest.sprites)) {
  check(id, s.src, s.sheetW / s.sheetH);
  for (const [name, a] of Object.entries(s.anims)) {
    if (a.frames * s.frameW > s.sheetW || (a.row + 1) * s.frameH > s.sheetH) problems.push(`${id}: animation "${name}" runs past the sheet`);
  }
}
for (const [mood, src] of Object.entries(manifest.backdrops)) check(`backdrop ${mood}`, src);
check('ground', manifest.ground);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${Object.keys(manifest.sprites).length} sprites match the manifest.`);
