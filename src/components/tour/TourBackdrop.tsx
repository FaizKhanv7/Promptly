import { useEffect, useRef } from 'react';

type Star = { x: number; y: number; z: number; pz: number; hue: number };

type TourBackdropProps = {
  /** True while the camera is flying between chapters: stars streak. */
  warp: boolean;
  /** Accent for the nebula glow; eases between chapters. */
  accent: string;
  reduced: boolean;
};

const STAR_COLORS = ['#FFFFFF', '#BBF7D2', '#3EEA80', '#C4B5FD', '#5EEAD4'];

// A canvas starfield we fly through. It drifts slowly while you read and
// streaks into hyperspace when the tour moves to a new chapter.
export default function TourBackdrop({ warp, accent, reduced }: TourBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const warpRef = useRef(warp);
  warpRef.current = warp;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    const count = reduced ? 140 : window.innerWidth < 640 ? 260 : 520;
    const stars: Star[] = Array.from({ length: count }, () => {
      const z = Math.random();
      return { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z, pz: z, hue: Math.floor(Math.random() * STAR_COLORS.length) };
    });

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let speed = 0.0012;
    let raf = 0;
    const tick = () => {
      const target = reduced ? 0.0006 : warpRef.current ? 0.028 : 0.0012;
      speed += (target - speed) * 0.06;
      ctx.fillStyle = `rgba(2, 6, 10, ${warpRef.current && !reduced ? 0.28 : 0.9})`;
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const focal = Math.max(width, height) * 0.5;

      for (const star of stars) {
        star.pz = star.z;
        star.z -= speed;
        if (star.z <= 0.02) {
          star.x = Math.random() * 2 - 1;
          star.y = Math.random() * 2 - 1;
          star.z = 1;
          star.pz = 1;
        }
        const sx = cx + (star.x / star.z) * focal * 0.5;
        const sy = cy + (star.y / star.z) * focal * 0.5;
        if (sx < -50 || sx > width + 50 || sy < -50 || sy > height + 50) continue;
        const px = cx + (star.x / star.pz) * focal * 0.5;
        const py = cy + (star.y / star.pz) * focal * 0.5;
        const brightness = Math.min(1, (1 - star.z) * 1.3);
        const size = Math.max(0.4, (1 - star.z) * 2.2);
        ctx.strokeStyle = STAR_COLORS[star.hue];
        ctx.globalAlpha = brightness;
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx + 0.01, sy + 0.01);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* Nebula glows that take on the current chapter's colour */}
      <div
        className="tour-nebula absolute -left-[20%] -top-[30%] h-[80vmax] w-[80vmax] rounded-full opacity-[0.22] blur-[120px] transition-[background-color] duration-[1600ms]"
        style={{ backgroundColor: accent }}
      />
      <div
        className="tour-nebula tour-nebula-b absolute -bottom-[35%] -right-[25%] h-[70vmax] w-[70vmax] rounded-full opacity-[0.16] blur-[120px] transition-[background-color] duration-[1600ms]"
        style={{ backgroundColor: accent }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,transparent_45%,rgba(2,6,10,0.85)_100%)]" />
      {/* Fine scanline texture for a holographic feel */}
      <div className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(0deg,#fff_0px,#fff_1px,transparent_1px,transparent_3px)]" />
    </div>
  );
}
