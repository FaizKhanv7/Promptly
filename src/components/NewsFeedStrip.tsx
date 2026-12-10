import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Newspaper } from 'lucide-react';
import { getHeadlines, tagHeadline, timeAgo, type Headline } from '../lib/newsFeed';
import { useAccessibility } from '../context/AccessibilityContext';
import { prefersReducedMotion } from '../lib/motion';

export default function NewsFeedStrip() {
  const [headlines, setHeadlines] = useState<Headline[] | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const { t } = useAccessibility();
  const scrollRef = useRef<HTMLDivElement>(null);
  const isHovered = useRef(false);

  useEffect(() => {
    let canceled = false;
    getHeadlines().then((result) => {
      if (canceled) return;
      setHeadlines(result.headlines);
      setFetchedAt(result.fetchedAt);
      setIsFallback(result.isFallback);
    });
    return () => {
      canceled = true;
    };
  }, []);

  // The strip drifts left on its own, about 33px a second, in step with the
  // screen's frames. It stops while it is off screen, while the tab is hidden,
  // under reduced motion, and while you point at it, touch it or tab into it,
  // so a link never slides away from you.
  useEffect(() => {
    const strip = scrollRef.current;
    if (!strip || !headlines || headlines.length === 0) return;

    let visible = false;
    let frame = 0;
    let last = 0;
    let carry = 0;

    const step = (now: number) => {
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      if (!isHovered.current && !prefersReducedMotion()) {
        carry += dt / 30;
        const whole = Math.floor(carry);
        if (whole > 0) {
          carry -= whole;
          strip.scrollLeft = strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 1 ? 0 : strip.scrollLeft + whole;
        }
      }
      frame = requestAnimationFrame(step);
    };
    const start = () => {
      if (frame || !visible) return;
      last = 0;
      frame = requestAnimationFrame(step);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    observer.observe(strip);

    const hold = () => { isHovered.current = true; };
    const release = (event: Event) => {
      if (event.type === 'focusout' && strip.contains((event as FocusEvent).relatedTarget as Node)) return;
      isHovered.current = false;
    };
    strip.addEventListener('focusin', hold);
    strip.addEventListener('focusout', release);
    strip.addEventListener('pointerdown', hold);

    return () => {
      stop();
      observer.disconnect();
      strip.removeEventListener('focusin', hold);
      strip.removeEventListener('focusout', release);
      strip.removeEventListener('pointerdown', hold);
    };
  }, [headlines]);

  if (!headlines || headlines.length === 0) return null;

  return (
    <div className="w-full">
      <div className="flex items-center gap-2 mb-4">
        <Newspaper className="w-4 h-4 text-sky-300" />
        <p className="text-white/50 text-xs uppercase tracking-widest">{t('news.heading')}</p>
        {/* "Live" only when these really are today's headlines, not the saved fallback. */}
        {!isFallback && (
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300/80">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
            </span>
            Live
          </span>
        )}
        {fetchedAt && !isFallback && <span className="text-white/25 text-xs">Updated {timeAgo(new Date(fetchedAt).toISOString())}</span>}
      </div>

      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1"
        style={{ scrollbarWidth: 'none' }}
        onMouseEnter={() => { isHovered.current = true; }}
        onMouseLeave={() => { isHovered.current = false; }}
      >
        {headlines.map((h, i) => {
          const tag = tagHeadline(h.title);
          return (
            <motion.a
              key={h.link}
              href={h.link}
              target="_blank"
              rel="noreferrer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.06 }}
              className="group shrink-0 w-64 border-r border-white/10 pr-4 last:border-0 hover:opacity-80 transition-opacity"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/30 text-xs uppercase tracking-widest">{h.source}</span>
                {tag && (
                  <span className="text-xs text-sky-300/70 border border-sky-400/20 rounded-full px-2.5 py-1">
                    {tag}
                  </span>
                )}
              </div>
              <p className="text-white/80 text-sm font-light leading-snug line-clamp-3 group-hover:text-white transition-colors">
                {h.title}
              </p>
              <div className="flex items-center justify-between mt-3">
                <span className="text-white/25 text-xs">{timeAgo(h.pubDate)}</span>
                <ExternalLink className="w-3 h-3 text-white/20 group-hover:text-sky-300 transition-colors" />
              </div>
            </motion.a>
          );
        })}
      </div>
    </div>
  );
}
