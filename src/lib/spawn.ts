import { useEffect } from 'react';
import { prefersReducedMotion } from './motion';

// Spawn: cards, headings, pictures and panels rise into place as they come
// on screen, on every page and whenever new ones appear (a tab switch, a
// lazy page). The look lives in index.css under "Spawn".

const PICK = [
  'h1', 'h2', 'h3', 'img', 'video', 'canvas', 'table', 'form',
  '.rounded-xl', '.rounded-2xl', '.rounded-3xl', "[class*='rounded-[']",
  '.liquid-glass', 'li', 'p.marker',
].join(',');
// Things with their own motion, or that must never be hidden: the games, the
// AI tour, the watch-only demos, fixed panels and anything Pip's tour draws.
const SKIP = '.arena-pixel, .cinema, [aria-hidden="true"], [inert], [data-no-spawn], [role="dialog"], [role="tooltip"], [role="menu"], [role="listbox"]';
const STAGGER = 55;
const MAX_DELAY = 440;

export function useSpawnAnimations(enabled = true) {
  useEffect(() => {
    if (!enabled || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
    const main = document.getElementById('main-content');
    if (!main) return;

    const seen = new WeakSet<Element>();
    const timers = new Set<number>();
    let batch = 0;
    let batchTimer = 0;

    const finish = (el: HTMLElement) => {
      const t = window.setTimeout(() => {
        el.removeAttribute('data-spawn');
        el.style.removeProperty('--spawn-delay');
        timers.delete(t);
      }, 900 + (parseFloat(el.style.getPropertyValue('--spawn-delay')) || 0));
      timers.add(t);
    };

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        // Things that come on screen together rise one after another.
        el.style.setProperty('--spawn-delay', `${Math.min(batch * STAGGER, MAX_DELAY)}ms`);
        batch += 1;
        window.clearTimeout(batchTimer);
        batchTimer = window.setTimeout(() => { batch = 0; }, 120);
        requestAnimationFrame(() => {
          el.setAttribute('data-spawn', 'in');
          finish(el);
        });
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });

    const consider = (el: Element) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (!(el instanceof HTMLElement) || el.closest(SKIP)) return;
      // One rise per thing: inside something that's already rising, stay put.
      if (el.parentElement?.closest('[data-spawn]')) return;
      const r = el.getBoundingClientRect();
      // Skip the tiny (chips, icons) and the huge (whole bands, whose parts rise instead).
      if (r.height < 28 || r.width < 28 || r.height > window.innerHeight * 0.95) return;
      const pos = getComputedStyle(el).position;
      if (pos === 'fixed' || pos === 'sticky') return;
      el.setAttribute('data-spawn', 'wait');
      io.observe(el);
    };

    const scan = (root: Element) => {
      if (root.matches?.(PICK)) consider(root);
      root.querySelectorAll(PICK).forEach(consider);
    };

    // Let the page lay out first, so sizes are real.
    const first = requestAnimationFrame(() => scan(main));
    const mo = new MutationObserver((records) => {
      for (const rec of records) rec.addedNodes.forEach((n) => { if (n instanceof Element) scan(n); });
    });
    mo.observe(main, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(first);
      mo.disconnect();
      io.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(batchTimer);
      main.querySelectorAll('[data-spawn]').forEach((el) => el.removeAttribute('data-spawn'));
    };
  }, [enabled]);
}
