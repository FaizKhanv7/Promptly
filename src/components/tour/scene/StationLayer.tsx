import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { PANEL_H, PANEL_SCALE, PANEL_W, panelQuaternion, stationPosition } from './shots';

export type StationLayerHandle = {
  render: (camera: THREE.PerspectiveCamera, size: { width: number; height: number }) => void;
};

type Props = {
  /** Chapter indexes that have a station panel. */
  chapters: number[];
  aspect: number;
  renderPanel: (chapter: number) => ReactNode;
  active: number;
};

// Real DOM panels placed in the 3D world with three's CSS3DRenderer, so the
// chapter content stays crisp, styled like the site and clickable, while the
// camera flies past it. Content is portalled in from this React tree, so
// router and progress context keep working inside the panels.
const StationLayer = forwardRef<StationLayerHandle, Props>(function StationLayer({ chapters, aspect, renderPanel, active }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const css = useMemo(() => {
    const renderer = new CSS3DRenderer();
    const scene = new THREE.Scene();
    const slots = new Map<number, { el: HTMLDivElement; obj: CSS3DObject }>();
    chapters.forEach((ch) => {
      const el = document.createElement('div');
      el.style.width = `${PANEL_W}px`;
      el.style.height = `${PANEL_H}px`;
      const obj = new CSS3DObject(el);
      obj.position.copy(stationPosition(ch));
      obj.scale.setScalar(PANEL_SCALE);
      scene.add(obj);
      slots.set(ch, { el, obj });
    });
    return { renderer, scene, slots };
    // Stations are fixed for the page's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    css.slots.forEach(({ obj }, ch) => obj.quaternion.copy(panelQuaternion(ch, aspect)));
  }, [css, aspect]);

  useEffect(() => {
    // Only the current station is live DOM; the rest are drawn in WebGL so
    // they sit behind/around the model in true depth.
    css.slots.forEach(({ el }, ch) => {
      const on = ch === active;
      el.style.transition = on ? 'opacity 0.7s ease 0.35s' : 'opacity 0.35s ease';
      el.style.opacity = on ? '1' : '0';
      el.style.pointerEvents = on ? 'auto' : 'none';
    });
  }, [css, active]);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const dom = css.renderer.domElement;
    dom.style.position = 'absolute';
    dom.style.inset = '0';
    dom.style.pointerEvents = 'none';
    node.appendChild(dom);
    return () => {
      node.removeChild(dom);
    };
  }, [css]);

  const lastSize = useRef({ w: 0, h: 0 });
  useImperativeHandle(
    ref,
    () => ({
      render(camera, size) {
        if (size.width !== lastSize.current.w || size.height !== lastSize.current.h) {
          css.renderer.setSize(size.width, size.height);
          lastSize.current = { w: size.width, h: size.height };
        }
        css.renderer.render(css.scene, camera);
      },
    }),
    [css],
  );

  return (
    <>
      <div ref={host} className="pointer-events-none absolute inset-0" />
      {[...css.slots.entries()].map(([ch, { el }]) => createPortal(renderPanel(ch), el, `station-${ch}`))}
    </>
  );
});

export default StationLayer;
