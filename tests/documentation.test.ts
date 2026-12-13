import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { matchPath } from 'react-router-dom';
import { getSource, SOURCE_GROUPS } from '../src/data/sources.ts';
import { MODULES } from '../src/data/modules.ts';
import { JUDGE_STOPS, stopHref } from '../src/lib/judgeGuide.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const reference = read('src/pages/Reference.tsx');
const manual = read('docs/teachers-manual/manual.html');

function publicFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = join(dir, entry.name);
    return entry.isDirectory() ? publicFiles(file) : [file];
  });
}

function applicationRoutes() {
  const app = ts.createSourceFile('App.tsx', read('src/App.tsx'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const routes: string[] = [];
  function visit(node: ts.Node, parent: string) {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const element = ts.isJsxElement(node) ? node.openingElement : node;
      if (element.tagName.getText(app) === 'Route') {
        for (const attribute of element.attributes.properties) {
          if (!ts.isJsxAttribute(attribute) || attribute.name.getText(app) !== 'path' ||
            !attribute.initializer || !ts.isStringLiteral(attribute.initializer)) continue;
          const path = attribute.initializer.text;
          if (path === '*') continue;
          parent = path.startsWith('/') ? path : `${parent}/${path}`;
          routes.push(parent);
        }
      }
    }
    ts.forEachChild(node, (child) => visit(child, parent));
  }
  visit(app, '');
  return routes;
}

test('each team form either links to a real PDF or has an explicit pending state', () => {
  const forms = [...reference.matchAll(/\{ label: '([^']+)', limit: '[^']+', href: (null|'[^']+') \}/g)];
  assert.deepEqual(forms.map(([, label]) => label), ['Student Copyright Checklist', 'Resources and AI Reflection']);
  const pdfs = publicFiles('public').filter((file) => /\.pdf$/i.test(file));
  for (const [, label, href] of forms) {
    if (href === 'null') {
      const relevant = label.includes('Copyright') ? /copyright.*checklist|checklist.*copyright/i : /reflection/i;
      assert.ok(!pdfs.some((path) => relevant.test(path)), `Publish the existing PDF for ${label}`);
      continue;
    }
    const path = href.slice(1, -1);
    assert.match(path, /^\/[^?#]+\.pdf$/i);
    assert.ok(existsSync(`public${path}`), path);
  }
  assert.match(reference, /Pending publication/);
  assert.doesNotMatch(reference, /completed Student Copyright Checklist is linked|page links to the team’s completed|the Resources and AI Reflection describes/i);
});

test('local documentation links resolve to files or declared application routes', () => {
  const routes = applicationRoutes();
  const localPaths = [...reference.matchAll(/(?:href=|(?:href|url):\s*)["'](\/[^"']+)["']/g)].map(([, url]) => url);
  const sources = SOURCE_GROUPS.flatMap(({ sources }) => sources);
  for (const { url } of sources) if (url.startsWith('/')) localPaths.push(url);
  const guidePaths = JUDGE_STOPS.map((_stop, i) => stopHref(i));
  for (const path of [...localPaths, ...guidePaths]) {
    const pathname = new URL(path, 'https://promptly.example').pathname;
    assert.ok(existsSync(`public${pathname}`) || routes.some((route) => matchPath({ path: route, end: true }, pathname)), path);
    if (pathname.startsWith('/modules/')) {
      assert.ok(MODULES.some(({ id }) => pathname === `/modules/${id}`), pathname);
    }
  }
  assert.ok(guidePaths.every((path) => !path.includes('.pdf')));
  const documentationStop = JUDGE_STOPS.find(({ criterion }) => criterion === 'Documentation');
  assert.equal(documentationStop?.path, '/reference');
  assert.equal(documentationStop?.target, '[data-tour="bibliography"]');
  assert.match(reference, /data-tour="bibliography"/);
  assert.ok(existsSync('public/teachers-manual.pdf'));
  for (const [, asset] of manual.matchAll(/(?:href|src)="(\.\.?\/[^"]+)"/g)) {
    assert.ok(existsSync(new URL(asset, new URL('../docs/teachers-manual/manual.html', import.meta.url))), asset);
  }
});

test('documentation distinguishes browser progress from optional AI requests', () => {
  const guide = JUDGE_STOPS.map(({ body }) => body).join(' ');
  const faq = read('src/components/HeroContent.tsx').split('const MODULE_TABS')[0];
  for (const content of [reference, manual, guide, faq]) {
    assert.doesNotMatch(content, /nothing (?:is sent|goes) to a server|it all stays on this device|public profile|every factual claim|every claim in the reading/i);
    assert.match(content, /browser/i);
    assert.match(content, /(?:AI assistance|AI requests|Pip and lesson-help|Pip and the lesson helpers).*?(?:server|endpoint)/is);
  }
  assert.doesNotMatch(manual, /pointer to the part of the article|currently runs as a preview/i);
  assert.match(read('src/pages/Explore.tsx'), /Manual calendar import from an \.ics file/);
  const code = read('src/components/learner/MyClasses.tsx');
  assert.match(code, /learner ID.*best quiz scores.*answer counts.*timestamps/);
  assert.doesNotMatch(code, /Nothing else\./);
});

test('the bibliography distinguishes sources and uses the revised MLA guidance', () => {
  const sources = SOURCE_GROUPS.flatMap(({ sources }) => sources);
  assert.equal(new Set(sources.map(({ id }) => id)).size, sources.length);
  for (const { id, year, category, url } of sources) {
    assert.ok(category, id);
    assert.match(year, /^(?:\d{4}|Undated)$/);
    assert.ok(url.startsWith('https://') || url.startsWith('/'), id);
  }
  assert.equal(getSource('mla-genai-citation')?.year, '2025');
  assert.equal(getSource('mla-genai-citation')?.url, 'https://style.mla.org/citing-generative-ai-updated-revised/');
  assert.equal(getSource('dartmouth-1955')?.category, 'Primary document');
  assert.equal(getSource('strubell-mit-2019')?.category, 'Secondary reporting');
  assert.equal(getSource('strubell-original-2019')?.category, 'Original research');
  assert.equal(getSource('iea-energy-ai-2025')?.category, 'Secondary reporting');
  assert.match(getSource('cfpb-circular-2023')?.note ?? '', /withdrew the circular on May 12, 2025/);
});
