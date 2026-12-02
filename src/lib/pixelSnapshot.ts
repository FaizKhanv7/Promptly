/**
 * A rough picture of what's on screen right now, painted from the DOM:
 * backgrounds, borders, images, canvases and the line boxes of text. It's
 * blurry by design: the Arena cutscene only needs it to be recognisable once
 * it is turned into big pixels.
 */

const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'META', 'LINK']);

function visibleColor(value: string): boolean {
  if (!value || value === 'transparent') return false;
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return true;
  const parts = m[1].split(/[\s,/]+/).filter(Boolean);
  return parts.length < 4 || parseFloat(parts[3]) > 0.05;
}

/** Draws `img` into `r` the way `object-fit: cover` would. */
function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource, iw: number, ih: number, r: DOMRect) {
  const scale = Math.max(r.width / iw, r.height / ih);
  const sw = r.width / scale;
  const sh = r.height / scale;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, r.left, r.top, r.width, r.height);
}

/**
 * @param res CSS pixels per snapshot pixel (4 gives a 360×225 picture of a 1440×900 window).
 * @param ignore Elements to leave out, such as the cutscene's own overlay.
 */
export function snapshotViewport(res: number, ignore?: Element | null): HTMLCanvasElement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(vw / res));
  canvas.height = Math.max(1, Math.ceil(vh / res));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(1 / res, 1 / res);

  const bodyBg = getComputedStyle(document.body).backgroundColor;
  ctx.fillStyle = visibleColor(bodyBg) ? bodyBg : '#F4F2EC';
  ctx.fillRect(0, 0, vw, vh);

  const range = document.createRange();
  const all = document.body.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    const el = all[i] as HTMLElement;
    if (SKIP.has(el.tagName)) continue;
    if (ignore && ignore.contains(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') continue;
    if (el.closest('[aria-hidden="true"].page-scroll-thumb')) continue;

    ctx.globalAlpha = Math.max(0.15, parseFloat(cs.opacity) || 1);
    const radius = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);

    if (visibleColor(cs.backgroundColor)) {
      ctx.fillStyle = cs.backgroundColor;
      ctx.beginPath();
      ctx.roundRect(r.left, r.top, r.width, r.height, radius);
      ctx.fill();
    }
    const bw = parseFloat(cs.borderTopWidth) || 0;
    if (bw >= 1 && cs.borderTopStyle !== 'none' && visibleColor(cs.borderTopColor)) {
      ctx.strokeStyle = cs.borderTopColor;
      ctx.lineWidth = Math.max(bw, 2);
      ctx.beginPath();
      ctx.roundRect(r.left + bw / 2, r.top + bw / 2, r.width - bw, r.height - bw, radius);
      ctx.stroke();
    }

    try {
      if (el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0) {
        drawCover(ctx, el, el.naturalWidth, el.naturalHeight, r);
      } else if (el instanceof HTMLCanvasElement && el.width > 0 && el.height > 0) {
        ctx.drawImage(el, r.left, r.top, r.width, r.height);
      } else if (el instanceof HTMLVideoElement && el.readyState >= 2) {
        drawCover(ctx, el, el.videoWidth, el.videoHeight, r);
      }
    } catch {
      // A tainted or unready source: leave its background showing.
    }

    // Text: each line box becomes a bar in the text colour.
    let hasText = false;
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.textContent && n.textContent.trim()) {
        hasText = true;
        break;
      }
    }
    if (hasText) {
      ctx.fillStyle = cs.color;
      ctx.globalAlpha *= 0.8;
      for (let n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== 3 || !n.textContent || !n.textContent.trim()) continue;
        range.selectNodeContents(n);
        for (const line of range.getClientRects()) {
          const inset = line.height * 0.22;
          ctx.fillRect(line.left, line.top + inset, line.width, line.height - inset * 2);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  return canvas;
}
