import fs from 'node:fs';
const paras = fs.readFileSync('scripts/creative/script.txt', 'utf8').trim().split(/\n\s*\n/);
const out = [];
paras.forEach((p, pi) => p.trim().replace(/—/g, '— ').split(/\s+/).forEach((w, wi) => out.push({text: w, para: pi, firstInPara: wi === 0})));
fs.writeFileSync('scripts/creative/words.json', JSON.stringify(out, null, 1));
console.log(out.length, 'script words,', paras.length, 'paragraphs');
