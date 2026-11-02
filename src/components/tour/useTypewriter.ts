import { useEffect, useState } from 'react';

/** Types `text` out a few characters per frame. Reduced motion shows it all at once. */
export default function useTypewriter(text: string, reduced: boolean, charsPerSecond = 55) {
  const [shown, setShown] = useState(reduced ? text.length : 0);

  useEffect(() => {
    if (reduced) {
      setShown(text.length);
      return;
    }
    setShown(0);
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const next = Math.min(text.length, Math.floor(((now - start) / 1000) * charsPerSecond));
      setShown(next);
      if (next < text.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, reduced, charsPerSecond]);

  return { visible: text.slice(0, shown), done: shown >= text.length };
}
