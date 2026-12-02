import { useEffect, useRef, useState, type PointerEvent } from "react";

/**
 * The page's scrollbar, minus the scrollbar. The browser's own page
 * scrollbar is hidden in index.css (Windows Chrome always paints a gutter
 * for it), and this thin thumb floats over the page edge instead. It can
 * still be dragged. Inner scroll areas keep their native, track-less bars.
 */
export default function ScrollIndicator() {
  const thumb = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; startScroll: number } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const el = thumb.current;
      if (!el) return;
      const doc = document.documentElement;
      const view = window.innerHeight;
      const total = doc.scrollHeight;
      const overflows = total > view + 1;
      setVisible(overflows);
      if (!overflows) return;
      const inset = 4;
      const track = view - inset * 2;
      const height = Math.max(36, (view / total) * track);
      const top = inset + (window.scrollY / (total - view)) * (track - height);
      el.style.height = `${height}px`;
      el.style.transform = `translateY(${top}px)`;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    // Lazy sections and images change the page height without a scroll.
    const observer = new ResizeObserver(queue);
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      observer.disconnect();
    };
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startY: event.clientY, startScroll: window.scrollY };
    document.documentElement.classList.add("is-dragging-scroll");
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    const el = thumb.current;
    if (!start || !el) return;
    const view = window.innerHeight;
    const total = document.documentElement.scrollHeight;
    const travel = view - 8 - el.offsetHeight;
    if (travel <= 0) return;
    const ratio = (total - view) / travel;
    window.scrollTo({ top: start.startScroll + (event.clientY - start.startY) * ratio, behavior: "instant" });
  };

  const endDrag = () => {
    drag.current = null;
    document.documentElement.classList.remove("is-dragging-scroll");
  };

  return (
    <div
      ref={thumb}
      aria-hidden="true"
      className={`page-scroll-thumb ${visible ? "" : "hidden"}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    />
  );
}
