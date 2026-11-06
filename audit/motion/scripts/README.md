Measurement helpers used (injected via the browser tool's page-JS; not part of the app):
- harness: PerformanceObserver (longtask, layout-shift, event), rAF frame-gap sampler, instant-scroll helper.
- rAF wrapper: times each requestAnimationFrame callback (JS cost per frame), grouped by function name+length.
- __probeWhy: sets scrollY with behavior:'instant', dispatches 'scroll', reads word span classes for the Why-this-matters reveal.
Environment caveat: requestAnimationFrame is clamped to ~1 Hz in the automation tab, so FPS cannot be measured; JS cost per frame, long tasks, layout shift, heap and DOM/animation states can.
