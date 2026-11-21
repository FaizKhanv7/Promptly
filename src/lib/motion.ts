/**
 * True when motion should be reduced: either the device's own setting, or
 * Promptly's "Reduce motion" switch (the `reduce-motion` class on <html>).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    document.documentElement.classList.contains('reduce-motion') ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}
