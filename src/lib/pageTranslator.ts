// Whole-page translation. Every piece of English the site can show is already
// translated, in public/i18n/<language>.json (built by scripts/i18n), so this
// works the same in every browser, straight away and with nothing to download
// but that one file. The menus and key headings use the hand-written
// translations in i18n.ts, which the catalogs repeat wherever the same words
// appear.
//
// Text the catalogs can't know (a name someone typed, a value worked out on
// the fly) goes to the browser's own on-device translator when it already has
// the language, in Chrome 138 and later. Text never leaves the device.
//
// It only ever changes the text of existing nodes (and a few attributes), never
// adds or removes nodes, so React keeps working: when React re-renders a node,
// the observer sees the new English and translates it again.

import { useSyncExternalStore } from 'react';
import { dictionaryText, type Language } from './i18n.ts';

type TranslatorInstance = { translate(text: string): Promise<string>; destroy?(): void };
type TranslatorStatic = {
  availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
  create(options: { sourceLanguage: string; targetLanguage: string }): Promise<TranslatorInstance>;
};
type Catalog = { s: Record<string, string>; t: [string, string][] };

export type TranslationStatus = { state: 'off' } | { state: 'loading' } | { state: 'done' } | { state: 'error' };

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;
const SKIP = 'script, style, noscript, code, pre, textarea, kbd, samp, [translate="no"], .notranslate, [contenteditable="true"]';

// --- Splitting: mirrored in scripts/i18n/translate.py -------------------------
const SENTENCE = /(?<=[.!?…])\s+(?=["“‘([¿¡]?[A-Z0-9])/;
const LEAD = /^[\s"“‘«→←•·✓✔×+*#>–—-]+/;
const TRAIL = /[\s"”»→←•✓✔:…]+$/;
const ENGLISH = /[A-Za-z]{2}/;
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

let status: TranslationStatus = { state: 'off' };
const listeners = new Set<() => void>();
function setStatus(next: TranslationStatus) {
  status = next;
  listeners.forEach((fn) => fn());
}

export function useTranslationStatus() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => status,
    () => status,
  );
}

// --- The catalog ---------------------------------------------------------------
let language: Language = 'en';
let catalog: Catalog | null = null;
let templates: { re: RegExp; tr: string; anchor: string }[] = [];
let memo = new Map<string, string | null>();
const catalogs = new Map<Language, Promise<Catalog>>();

function loadCatalog(lang: Language): Promise<Catalog> {
  let p = catalogs.get(lang);
  if (!p) {
    p = fetch(`/i18n/${lang}.json`).then((r) => {
      if (!r.ok) throw new Error(`No catalog for ${lang}`);
      return r.json() as Promise<Catalog>;
    });
    p.catch(() => catalogs.delete(lang));
    catalogs.set(lang, p);
  }
  return p;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Values joined by punctuation alone ("First Spark: not yet earned"), tried last.
const JOINS: [string, string][] = [['{0}: {1}', '{0}: {1}'], ['{0} · {1}', '{0} · {1}'], ['{0} ({1})', '{0} ({1})'], ['{0}, {1}', '{0}, {1}'], ['{0} / {1}', '{0} / {1}'], ['{0} – {1}', '{0} – {1}']];

function compileTemplates(list: [string, string][]) {
  const joins = JOINS.map(([en, tr]): [string, string] => [en, language === 'zh' ? tr.replace(': ', '：').replace(', ', '，').replace(' (', '（').replace(')', '）') : tr]);
  // "{0} of {1}" says too little to be sure of: it would split "The Future of AI".
  const specific = list.filter(([en]) => {
    const slots = (en.match(/\{\d+\}/g) ?? []).length;
    const letters = en.replace(/\{\d+\}/g, '').replace(/[^\p{L}]/gu, '').length;
    return slots < 2 ? letters >= 2 : letters >= 5;
  });
  return [...specific, ...joins].map(([en, tr]) => {
    const statics = en.split(/\{\d+\}/);
    const pieces = en.split(/(\{\d+\})/);
    // A slot right after a word or a full stop ("session{1}", "steps.{4}") is a plural ending or an optional extra, and may be empty.
    const pattern = pieces
      .map((piece, i) => (/^\{\d+\}$/.test(piece) ? (/[\p{L}.]$/u.test(pieces[i - 1] ?? '') ? '(.*?)' : '(.+?)') : escape(piece).replace(/ +/g, '\\s+')))
      .join('');
    return { re: new RegExp(`^${pattern}$`), tr, anchor: statics.reduce((a, b) => (clean(b).length > a.length ? clean(b) : a), '') };
  });
}

// A value that can stay as it is: a number, a name, a code.
// A short value with a year or day in it, already in the reader's language: "diciembre de 2026".
const DATED = /^(?=.*\d)[\p{L}\d.,]+( [\p{L}\d.,]+){0,2}$/u;
const NAME = /^[\p{Lu}\d][\p{L}\d'’.&-]*( [\p{Lu}\d][\p{L}\d'’.&-]*){0,3}$/u;

function fromTemplate(text: string, depth: number): string | null {
  if (depth > 1) return null;
  for (const t of templates) {
    if (!t.anchor || !text.includes(t.anchor)) continue;
    const m = t.re.exec(text);
    if (!m) continue;
    // Every value has to be one the catalog knows, or a name or number;
    // otherwise "{0} of {1}" would claim any sentence with "of" in it.
    const values = m.slice(1).map((value) => (ENGLISH.test(value) ? lookup(value, depth + 1) ?? (NAME.test(value.trim()) || DATED.test(value.trim()) ? value : null) : value));
    if (values.some((v) => v === null)) continue;
    return t.tr.replace(/\{(\d+)\}/g, (_, i) => values[Number(i)] ?? '');
  }
  return null;
}

const localTrail = (trail: string) => (language === 'zh' ? trail.replace(/:/g, '：') : trail);

/** One sentence: symbols at either end stay, the words in between are looked up. */
function sentence(text: string, depth: number, templated: boolean): string | null {
  const lead = LEAD.exec(text)?.[0] ?? '';
  const rest = text.slice(lead.length);
  const trail = TRAIL.exec(rest)?.[0] ?? '';
  const core = rest.slice(0, rest.length - trail.length);
  if (!ENGLISH.test(core)) return text;
  const found = catalog!.s[core] ?? (templated ? fromTemplate(core, depth) : null) ?? numbered(core);
  return found == null ? null : lead + found + localTrail(trail);
}

/** "7 modules, from what AI is…": a figure in front of a phrase the catalog knows. */
const COUNT_OF: Record<string, string> = { es: '{0} de {1}', zh: '{0}/{1}', hi: '{1} में से {0}' };

function numbered(core: string): string | null {
  // "3 of 25": too vague for the templates, but safe between two numbers.
  const of = /^(\d[\d,]*) of (\d[\d,]*)$/.exec(core);
  if (of && COUNT_OF[language]) return COUNT_OF[language].replace('{0}', of[1]).replace('{1}', of[2]);
  const m = /^([$€£]?\d[\d.,–]*[%+]?)\s+(.+)$/.exec(core);
  const rest = m && catalog!.s[m[2]];
  return rest ? `${m[1]} ${rest}` : null;
}

/** The translation of `text`, or null when some of it isn't in the catalog. */
function lookup(text: string, depth = 0): string | null {
  const key = clean(text);
  if (!catalog || !key) return null;
  const known = memo.get(key);
  if (known !== undefined) return known;
  // Whole string, then sentence by sentence, then with templates for values.
  const out = catalog.s[key] ?? bySentence(key, depth, false) ?? fromTemplate(key, depth) ?? bySentence(key, depth, true) ?? (depth === 0 ? bySentence(key, depth, true, true) : null);
  memo.set(key, out);
  return out;
}

/** Sentence by sentence. With `partial`, a paragraph that's mostly known is translated even if one sentence isn't. */
function bySentence(key: string, depth: number, templated: boolean, partial = false): string | null {
  const joiner = language === 'zh' ? '' : ' ';
  let complete = true;
  let known = 0;
  let total = 0;
  const parts = key.split(' · ').map((part) =>
    part
      .split(SENTENCE)
      .map((s) => {
        const t = sentence(s, depth, templated);
        total += 1;
        if (t == null) complete = false;
        else known += 1;
        return t ?? s;
      })
      .join(joiner),
  );
  return complete || (partial && total > 1 && known / total >= 0.6) ? parts.join(' · ') : null;
}

/** Tests only: use a catalog directly, without fetching it or touching the page. */
export function useCatalogForTests(lang: Language, loaded: Catalog) {
  language = lang;
  catalog = loaded;
  templates = compileTemplates(loaded.t);
  memo = new Map();
}

/** For text drawn on a canvas, which the page walk can't reach. */
export function translateText(text: string): string {
  if (language === 'en' || !catalog || !ENGLISH.test(text)) return text;
  const out = lookup(text) ?? text;
  if (out !== text) produced.add(out.trim());
  return out;
}

/** Text a component already translated (and may be typing out a letter at a time), which the page walk leaves alone. */
const produced = new Set<string>();

// --- The browser's translator, for what the catalog doesn't have --------------
let translator: TranslatorInstance | null = null;
const fallbackCache = new Map<string, Promise<string>>();
const api = (): TranslatorStatic | null => (typeof self !== 'undefined' && 'Translator' in self ? (self as unknown as { Translator: TranslatorStatic }).Translator : null);

function viaBrowser(text: string): Promise<string> | null {
  if (!translator) return null;
  let p = fallbackCache.get(text);
  if (!p) {
    p = translator.translate(text).catch(() => text);
    fallbackCache.set(text, p);
  }
  return p;
}

// --- Applying it to the page ---------------------------------------------------
// What we changed, so it can be put back and so our own writes aren't re-translated.
const textOriginal = new WeakMap<Text, string>();
const textApplied = new WeakMap<Text, string>();
const touchedText = new Set<Text>();
const attrOriginal = new WeakMap<Element, Map<string, { original: string; applied: string }>>();
const touchedElements = new Set<Element>();
const leftovers = new Set<Node>();

let skipText = new Set<string>();
let observer: MutationObserver | null = null;
let pending = new Set<Node>();
let flushTimer = 0;
let run = 0;

const skipped = (el: Element | null) => !el || Boolean(el.closest(SKIP));
const wanted = (value: string) => {
  const body = value.trim();
  if (!body || !ENGLISH.test(body) || skipText.has(body)) return false;
  for (const done of produced) if (done.startsWith(body)) return false;
  return true;
};

/** Puts `translated` into a node, keeping the spaces around the English, which the layout depends on. */
function write(node: Text, english: string, translated: string) {
  const [, lead, , trail] = english.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  const value = translated ? lead + translated + trail : '';
  textOriginal.set(node, english);
  textApplied.set(node, value);
  touchedText.add(node);
  if (node.nodeValue !== value) node.nodeValue = value;
}

const englishOf = (node: Text) => (textApplied.get(node) === node.nodeValue ? textOriginal.get(node) ?? '' : node.nodeValue ?? '');

/**
 * Text next to values renders as neighbouring text nodes ("Breach Warden",
 * " is about to ", "guard"). Translated together they read as one sentence:
 * the first node gets the whole translation and the rest are emptied.
 */
function translateGroup(parent: Element, current: number): boolean {
  const nodes = [...parent.childNodes];
  if (nodes.length < 2 || nodes.length > 12 || !nodes.every((n) => n.nodeType === Node.TEXT_NODE)) return false;
  const texts = nodes as Text[];
  if (texts.every((n) => textApplied.get(n) === n.nodeValue)) return true; // all ours already
  const english = texts.map(englishOf).join('');
  if (!wanted(english)) return true;
  const found = lookup(english);
  if (found != null) {
    texts.forEach((n, i) => write(n, englishOf(n), i === 0 ? found : ''));
    // write() put each node's own English back as its original, and the first one carries the whole sentence.
    const [, lead, , trail] = english.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
    const first = lead + found + trail;
    textApplied.set(texts[0], first);
    if (texts[0].nodeValue !== first) texts[0].nodeValue = first;
    return true;
  }
  texts.forEach((n) => translateOne(n, current));
  return true;
}

function translateOne(node: Text, current: number) {
  const value = englishOf(node);
  if (textApplied.get(node) === node.nodeValue) return;
  if (!wanted(value)) return;
  const found = lookup(value);
  if (found != null) {
    write(node, value, found.trim());
    return;
  }
  const later = viaBrowser(clean(value));
  if (!later) {
    leftovers.add(node);
    return;
  }
  void later.then((translated) => {
    if (current !== run || node.nodeValue !== value) return;
    write(node, value, translated);
  });
}

function translateTextNode(node: Text, current: number) {
  if (textApplied.get(node) === node.nodeValue) return; // our own write
  if (skipped(node.parentElement)) return;
  if (node.parentElement && translateGroup(node.parentElement, current)) return;
  translateOne(node, current);
}

function translateAttributes(el: Element, current: number) {
  if (skipped(el)) return;
  for (const name of ATTRS) {
    const value = el.getAttribute(name);
    if (value === null) continue;
    const seen = attrOriginal.get(el)?.get(name);
    if (seen && seen.applied === value) continue;
    if (!wanted(value)) continue;
    const apply = (translated: string) => {
      if (current !== run || el.getAttribute(name) !== value) return;
      let map = attrOriginal.get(el);
      if (!map) attrOriginal.set(el, (map = new Map()));
      map.set(name, { original: value, applied: translated });
      touchedElements.add(el);
      el.setAttribute(name, translated);
    };
    const found = lookup(value);
    if (found != null) apply(found);
    else {
      const later = viaBrowser(clean(value));
      if (later) void later.then(apply);
      else leftovers.add(el);
    }
  }
}

function walk(root: Node, current: number) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text, current);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipped(el)) return;
  translateAttributes(el, current);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && (n as Element).matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) translateTextNode(n as Text, current);
    else translateAttributes(n as Element, current);
  }
}

function schedule(node: Node) {
  pending.add(node);
  if (flushTimer) return;
  // Soon, but after React has finished the update, so a whole render is translated at once.
  flushTimer = window.setTimeout(() => {
    flushTimer = 0;
    const nodes = pending;
    pending = new Set();
    const current = run;
    nodes.forEach((n) => n.isConnected && walk(n, current));
  }, 0);
}

function observe() {
  observer?.disconnect();
  observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData' || r.type === 'attributes') schedule(r.target);
      else r.addedNodes.forEach(schedule);
    }
  });
  const options = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] };
  observer.observe(document.body, options);
  const title = document.querySelector('title');
  if (title) observer.observe(title, options);
}

/** Puts every translated string back to its English original. */
function restore() {
  touchedText.forEach((node) => {
    const original = textOriginal.get(node);
    if (original !== undefined && node.isConnected && node.nodeValue === textApplied.get(node)) node.nodeValue = original;
    textApplied.delete(node);
  });
  touchedText.clear();
  touchedElements.forEach((el) => {
    attrOriginal.get(el)?.forEach(({ original, applied }, name) => {
      if (el.getAttribute(name) === applied) el.setAttribute(name, original);
    });
    attrOriginal.delete(el);
  });
  touchedElements.clear();
  leftovers.clear();
}

function stop() {
  run += 1;
  observer?.disconnect();
  observer = null;
  window.clearTimeout(flushTimer);
  flushTimer = 0;
  pending.clear();
  restore();
  translator?.destroy?.();
  translator = null;
  fallbackCache.clear();
  catalog = null;
  templates = [];
  memo = new Map();
}

/**
 * The browser's own model fills in what the catalog can't, like live news
 * headlines. It's used when the browser already has the language, or after a
 * click on a language button, which lets it download one.
 */
async function startBrowserTranslator(lang: Language, current: number, mayDownload: boolean) {
  const Translator = api();
  if (!Translator) return;
  try {
    const availability = await Translator.availability({ sourceLanguage: 'en', targetLanguage: lang });
    if (availability === 'unavailable' || (availability !== 'available' && !mayDownload)) return;
    const created = await Translator.create({ sourceLanguage: 'en', targetLanguage: lang });
    if (current !== run) {
      created.destroy?.();
      return;
    }
    translator = created;
    const left = [...leftovers];
    leftovers.clear();
    left.forEach((n) => n.isConnected && walk(n, current));
  } catch {
    // Without it, the few leftovers stay in English.
  }
}

/**
 * Switches the page to `next`. English turns translation off. Pass
 * `fromClick` when a person just chose the language, so the browser may
 * download its translator for the few things the catalog can't cover.
 */
export async function setPageLanguage(next: Language, fromClick = false) {
  if (next === language && (next === 'en' || catalog)) return;
  stop();
  language = next;
  if (next === 'en') {
    setStatus({ state: 'off' });
    return;
  }
  const current = run;
  setStatus({ state: 'loading' });
  // Started now, while the click still counts.
  void startBrowserTranslator(next, current, fromClick);
  try {
    const loaded = await loadCatalog(next);
    if (current !== run) return;
    catalog = loaded;
    templates = compileTemplates(loaded.t);
    skipText = dictionaryText(next);
    produced.clear();
    observe();
    walk(document.head.querySelector('title') ?? document.body, current);
    walk(document.body, current);
    setStatus({ state: 'done' });
  } catch {
    if (current !== run) return;
    setStatus({ state: 'error' });
  }
}

/** Starts fetching a language's catalog early, e.g. when the language menu opens. */
export function preloadLanguage(lang: Language) {
  if (lang !== 'en') void loadCatalog(lang).catch(() => {});
}
