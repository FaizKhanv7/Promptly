// Whole-page translation with the browser's built-in, on-device translator
// (the Translator API in Chrome 138 and later). The menus and key headings
// have hand-written translations in i18n.ts; this covers everything else:
// lessons, quizzes, cards and buttons. Text never leaves the device.
//
// It only ever changes the text of existing nodes (and a few attributes), never
// adds or removes nodes, so React keeps working: when React re-renders a node,
// the observer sees the new English and translates it again.

import { useSyncExternalStore } from 'react';
import { dictionaryText, type Language } from './i18n';

type TranslatorInstance = { translate(text: string): Promise<string>; destroy?(): void };
type TranslatorStatic = {
  availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (m: EventTarget) => void;
  }): Promise<TranslatorInstance>;
};

export type TranslationStatus =
  | { state: 'off' }
  | { state: 'unsupported' }
  | { state: 'needs-click' }
  | { state: 'downloading'; progress: number }
  | { state: 'translating' }
  | { state: 'done' }
  | { state: 'error' };

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;
const SKIP = 'script, style, noscript, code, pre, textarea, kbd, samp, [translate="no"], .notranslate, [contenteditable="true"]';
const HAS_LETTERS = /\p{L}/u;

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

const api = (): TranslatorStatic | null => (typeof self !== 'undefined' && 'Translator' in self ? (self as unknown as { Translator: TranslatorStatic }).Translator : null);
export const canTranslatePages = () => api() !== null;

// What we changed, so it can be put back and so our own writes aren't re-translated.
const textOriginal = new WeakMap<Text, string>();
const textApplied = new WeakMap<Text, string>();
const touchedText = new Set<Text>();
const attrOriginal = new WeakMap<Element, Map<string, { original: string; applied: string }>>();
const touchedElements = new Set<Element>();

let language: Language = 'en';
let translator: TranslatorInstance | null = null;
let skipText = new Set<string>();
let cache = new Map<string, Promise<string>>();
let observer: MutationObserver | null = null;
let pending = new Set<Node>();
let flushTimer = 0;
let inFlight = 0;
let run = 0;
let starting = false;

function skipped(el: Element | null) {
  return !el || Boolean(el.closest(SKIP));
}

function translateText(text: string): Promise<string> {
  let result = cache.get(text);
  if (!result) {
    result = translator!.translate(text).catch(() => text);
    cache.set(text, result);
  }
  return result;
}

/** Translates the words but keeps the whitespace around them, which the layout depends on. */
async function translateKeepingSpace(value: string) {
  const [, lead, body, trail] = value.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  return lead + (await translateText(body)) + trail;
}

function wanted(value: string) {
  const body = value.trim();
  return body.length > 0 && HAS_LETTERS.test(body) && !skipText.has(body);
}

function track(promise: Promise<unknown>) {
  inFlight += 1;
  if (status.state !== 'translating') setStatus({ state: 'translating' });
  void promise.finally(() => {
    inFlight -= 1;
    if (inFlight === 0 && language !== 'en' && translator) setStatus({ state: 'done' });
  });
}

function translateTextNode(node: Text, current: number) {
  const value = node.nodeValue ?? '';
  if (textApplied.get(node) === value) return; // our own write
  if (!wanted(value) || skipped(node.parentElement)) return;
  textOriginal.set(node, value);
  touchedText.add(node);
  track(
    translateKeepingSpace(value).then((translated) => {
      if (current !== run || node.nodeValue !== value) return;
      textApplied.set(node, translated);
      node.nodeValue = translated;
    }),
  );
}

function translateAttributes(el: Element, current: number) {
  if (skipped(el)) return;
  for (const name of ATTRS) {
    const value = el.getAttribute(name);
    if (value === null) continue;
    const seen = attrOriginal.get(el)?.get(name);
    if (seen && seen.applied === value) continue;
    if (!wanted(value)) continue;
    track(
      translateKeepingSpace(value).then((translated) => {
        if (current !== run || el.getAttribute(name) !== value) return;
        let map = attrOriginal.get(el);
        if (!map) attrOriginal.set(el, (map = new Map()));
        map.set(name, { original: value, applied: translated });
        touchedElements.add(el);
        el.setAttribute(name, translated);
      }),
    );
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
  flushTimer = window.setTimeout(() => {
    flushTimer = 0;
    const nodes = pending;
    pending = new Set();
    const current = run;
    nodes.forEach((n) => n.isConnected && walk(n, current));
  }, 60);
}

function observe() {
  observer?.disconnect();
  observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') schedule(r.target);
      else if (r.type === 'attributes') schedule(r.target);
      else r.addedNodes.forEach(schedule);
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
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
}

function stop() {
  run += 1;
  starting = false;
  observer?.disconnect();
  observer = null;
  window.clearTimeout(flushTimer);
  flushTimer = 0;
  pending.clear();
  restore();
  translator?.destroy?.();
  translator = null;
  cache = new Map();
}

/**
 * Switches the page to `next`. English turns translation off. Call it from a
 * click when possible: the first use of a language downloads its model, and
 * the browser only allows that in response to a click.
 */
export async function setPageLanguage(next: Language) {
  if (next === language && (next === 'en' || translator || starting)) return;
  stop();
  language = next;
  if (next === 'en') {
    setStatus({ state: 'off' });
    return;
  }
  const Translator = api();
  if (!Translator) {
    setStatus({ state: 'unsupported' });
    return;
  }
  const current = run;
  starting = true;
  try {
    const availability = await Translator.availability({ sourceLanguage: 'en', targetLanguage: next });
    if (availability === 'unavailable') {
      setStatus({ state: 'unsupported' });
      return;
    }
    if (availability !== 'available') setStatus({ state: 'downloading', progress: 0 });
    const created = await Translator.create({
      sourceLanguage: 'en',
      targetLanguage: next,
      monitor: (m) => m.addEventListener('downloadprogress', (e) => setStatus({ state: 'downloading', progress: (e as ProgressEvent).loaded })),
    });
    if (current !== run) {
      created.destroy?.();
      return;
    }
    translator = created;
    skipText = dictionaryText(next);
    setStatus({ state: 'translating' });
    observe();
    walk(document.body, current);
    if (inFlight === 0) setStatus({ state: 'done' });
  } catch (error) {
    if (current !== run) return;
    // Without a recent click the browser refuses to start the model download.
    const needsClick = error instanceof DOMException && error.name === 'NotAllowedError';
    setStatus({ state: needsClick ? 'needs-click' : 'error' });
    language = 'en';
  } finally {
    if (current === run) starting = false;
  }
}
