// Collects every piece of English the site can show, for the translation
// catalogs in public/i18n. Run with: node scripts/i18n/extract.mjs [out.json]
//
// It reads the source, not the pages, so it finds text in states nobody has
// opened yet: quiz answers, game lines, empty states. It keeps two kinds:
//   strings    plain text, as written
//   templates  text built around values, with {0}, {1}… where the values go:
//              `Due in ${days} days` and <p>{name} is about to {verb}.</p>
// Then scripts/i18n/translate.py turns them into the catalogs.

import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = process.argv[2] ?? path.join(ROOT, 'node_modules/.cache/i18n/strings.json');

// Attributes and object keys that hold code, not words.
const CODE_ATTR = new Set(['className', 'style', 'to', 'href', 'src', 'key', 'id', 'type', 'role', 'htmlFor', 'name', 'path', 'element', 'd', 'viewBox', 'fill', 'stroke', 'transform', 'as', 'target', 'rel', 'autoComplete', 'inputMode', 'method', 'lang', 'dir', 'tabIndex', 'variant', 'size', 'icon', 'color', 'xmlns', 'strokeWidth', 'strokeLinecap', 'strokeLinejoin', 'mode', 'initial', 'animate', 'exit', 'layoutId', 'preload', 'loading', 'decoding', 'accept', 'pattern', 'sizes', 'srcSet', 'poster', 'gradientUnits', 'offset', 'stopColor', 'fontFamily', 'textAnchor', 'dominantBaseline', 'aria-keyshortcuts', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-current', 'aria-live', 'aria-haspopup', 'aria-orientation', 'translate', 'spellCheck', 'enterKeyHint']);
const CODE_KEY = /^(id|ids|key|slug|path|href|to|src|icon|color|colors|bg|fg|tone|grad|glow|fx|className|class|cls|accent|ring|card|kind|type|route|image|img|video|videoId|audio|sound|file|url|sourceId|zone|topic|topics|weakness|speciesId|signature|spell|move|rarity|layer|sprite|frame|anchor|target|query|tab|variant|status|state|tier|mode|shape|font|style|width|height|size|lang|code|hex|light|dark|border|shadow|gradient|format|ext|mime|storageKey|event|eventName|selector|concept|activity|module|moduleId|ref|due|at|sentAt|lastActive|easing|ease|pattern|accentColor|textColor|ink|surface|fill|stroke|dataTour|tour)$/i;
const CODE_CALL = /^(console\.\w+|require|import|localStorage\.\w+|sessionStorage\.\w+|document\.\w+|.*\.(querySelector|querySelectorAll|closest|matches|getItem|setItem|removeItem|addEventListener|removeEventListener|dispatchEvent|getAttribute|setAttribute|removeAttribute|setProperty|getPropertyValue|removeProperty|toggle|contains|startsWith|endsWith|includes|indexOf|split|replace|replaceAll|join|padStart|padEnd|match|test|search|toLocaleString|toLocaleDateString|toLocaleTimeString|getContext|createElement|has|get|delete|postMessage|scrollIntoView|focus|send)|new \w+|accountStorageKey|lazy|URLSearchParams|fetch|navigate|CustomEvent|Event|cn|clsx|twMerge|useNavigate|track|logEvent|recordEvent|emit|on|off|Symbol|parseInt|parseFloat|Number|matchMedia|setTimeout|cva)$/;

const isWords = (s) => {
  if (!/\p{L}{2}/u.test(s)) return false;
  if (/^[a-z0-9]+([-_:./@#][a-z0-9]+)*$/i.test(s) && !/^[A-Z][a-z]+$/.test(s) && !/^[a-z]+$/.test(s)) return false; // ids, slugs, paths
  if (/^[a-z][a-z0-9]*([A-Z][a-z0-9]*)+$/.test(s)) return false; // camelCase
  if (/^(\/|\.\/|\.\.\/|https?:|#|data:|mailto:|tel:)/.test(s)) return false;
  if (/^[A-Z0-9_]+$/.test(s) && s.length > 1 && /_/.test(s)) return false; // CONSTANT_NAMES
  if (/^(var\(|rgba?\(|hsla?\(|#[0-9a-f]{3,8}\b|linear-gradient|radial-gradient|conic-gradient|cubic-bezier|translate|scale\(|rotate\(|url\()/i.test(s)) return false;
  if (/^\S*\s*\{[\s\S]*\}$/.test(s) || /^([a-z-]+\s*:\s*[^;]+;\s*)+$/.test(s)) return false; // css rules and declarations
  // Tailwind classes: mostly hyphenated or prefixed tokens ("rounded-2xl border-2 hover:bg-ink").
  const words = s.split(' ');
  const utility = (w) => /[-:[\]/]/.test(w) || /^(flex|grid|hidden|block|inline|absolute|relative|fixed|sticky|static|truncate|underline|uppercase|lowercase|capitalize|italic|grow|shrink|border|rounded|shadow|ring|outline|transition|transform|container|contents|isolate|invisible|visible|antialiased|group|peer|sr-only)$/.test(w);
  if (words.every((w) => /^[!\w:\[\]#/().%,&>*=~+@-]+$/.test(w)) && words.filter(utility).length >= Math.ceil(words.length * 0.6) && !/\b(the|and|your|you|how|what|of|is|are|this|with)\b/i.test(s)) return false;
  if (/^[\w.]+\(.*\)$/.test(s)) return false;
  if (/^\w+(\.\w+)+$/.test(s)) return false; // dotted keys
  if (/^(application|text|image|audio|video)\/[\w.+-]+$/.test(s)) return false;
  if (/^[\w-]+\.(png|jpe?g|svg|webp|gif|mp3|mp4|wav|ogg|json|ts|tsx|js|css|woff2?)$/i.test(s)) return false;
  return true;
};
// JSX writes some characters as entities ("&amp;"); the page shows the characters.
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', ndash: '–', mdash: '—', middot: '·', rarr: '→', larr: '←', times: '×', copy: '©' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? m));
const clean = (s) => decode(s).replace(/\s+/g, ' ').trim();

const strings = new Map(); // text -> file
const templates = new Map();
const add = (raw, file) => {
  const s = clean(raw);
  if (s && isWords(s) && !strings.has(s)) strings.set(s, file);
};
const addTemplate = (parts, file) => {
  // parts: strings with null where a value goes
  let n = 0;
  const t = clean(parts.map((p) => (p === null ? `{${n++}}` : p.replace(/[{}]/g, ''))).join(''));
  const words = t.replace(/\{\d+\}/g, ' ');
  if (n === 0 || !isWords(clean(words)) || !/\p{L}{2}/u.test(words)) return;
  if (/^(\{\d+\}\s*)+$/.test(t)) return;
  if (!templates.has(t)) templates.set(t, file);
};

const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(f.name) && !f.name.endsWith('.d.ts')) files.push(p);
  }
})(path.join(ROOT, 'src'));

for (const file of files) {
  const rel = path.relative(ROOT, file);
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isTypeNode(n) || ts.isTypeAliasDeclaration(n) || ts.isInterfaceDeclaration(n)) return;
    if (ts.isJsxAttribute(n)) {
      const name = n.name.getText();
      if (CODE_ATTR.has(name) || name.startsWith('data-') || /^on[A-Z]/.test(name)) return;
    }
    // A code-like key holding an object (video: { text: '…' }) still has text inside.
    if (ts.isPropertyAssignment(n) && CODE_KEY.test(n.name.getText().replace(/['"]/g, '')) && !ts.isObjectLiteralExpression(n.initializer)) return;
    if (ts.isCallExpression(n) && CODE_CALL.test(n.expression.getText())) { n.arguments.forEach((a) => (ts.isArrowFunction(a) || ts.isFunctionExpression(a) ? visit(a) : null)); return; }
    if (ts.isElementAccessExpression(n)) { visit(n.expression); return; }
    if (ts.isBinaryExpression(n) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken, ts.SyntaxKind.InKeyword].includes(n.operatorToken.kind)) return;
    if (ts.isCaseClause(n)) { n.statements.forEach(visit); return; }
    if (ts.isTaggedTemplateExpression(n)) return;

    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) add(n.text, rel);
    else if (ts.isTemplateExpression(n)) {
      const parts = [n.head.text];
      n.templateSpans.forEach((sp) => { parts.push(null, sp.literal.text); visit(sp.expression); });
      addTemplate(parts, rel);
      parts.filter((p) => p !== null).forEach((p) => add(p, rel));
      return;
    } else if (ts.isJsxText(n)) add(n.text, rel);
    else if ((ts.isJsxElement(n) || ts.isJsxFragment(n)) && n.children.length > 1) {
      // Text and values side by side render as neighbouring text nodes: keep the whole sentence.
      const kids = n.children.filter((c) => !(ts.isJsxText(c) && c.containsOnlyTriviaWhiteSpaces));
      const allText = kids.every((c) => ts.isJsxText(c) || (ts.isJsxExpression(c) && c.expression && !ts.isJsxElement(c.expression) && !ts.isJsxSelfClosingElement(c.expression)));
      if (allText && kids.some((c) => ts.isJsxText(c)) && kids.some((c) => ts.isJsxExpression(c))) {
        addTemplate(kids.map((c) => (ts.isJsxText(c) ? c.text : ts.isStringLiteral(c.expression) ? c.expression.text : null)), rel);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}

// The hand-written menu translations win wherever the same words appear.
const { dictionaryPairs } = await import(path.join(ROOT, 'src/lib/i18n.ts'));
const dict = Object.fromEntries(['es', 'zh', 'hi'].map((l) => [l, Object.fromEntries(dictionaryPairs(l))]));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ strings: [...strings.keys()], templates: [...templates.keys()], dict }));
console.log(`${strings.size} strings, ${templates.size} templates -> ${path.relative(ROOT, OUT)}`);
