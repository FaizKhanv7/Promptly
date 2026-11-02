import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Dices, Thermometer } from 'lucide-react';
import { applyTemperature, sampleIndex, TOKEN_COLORS } from '../tourModel';
import type { ChapterProps } from '../types';

export default function Prediction({ data, beat, reduced }: ChapterProps) {
  const [temperature, setTemperature] = useState(1);
  const showSlider = beat >= 1;
  const sampling = beat >= 2;
  const dist = applyTemperature(data.candidates, showSlider ? temperature : 1);
  const max = Math.max(...dist.map((d) => d.probability), 0.01);

  const [highlight, setHighlight] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const distRef = useRef(dist);
  distRef.current = dist;

  const roll = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setPicked(null);
    const final = sampleIndex(distRef.current);
    if (reduced) {
      setHighlight(final);
      setPicked(final);
      return;
    }
    // Spin through the options, slowing down, landing on the sampled token.
    const steps = 14 + ((final - (14 % dist.length) + dist.length) % dist.length);
    let elapsed = 0;
    for (let s = 0; s <= steps; s += 1) {
      elapsed += 50 + s * s * 1.6;
      const idx = s % dist.length;
      timers.current.push(
        window.setTimeout(() => {
          setHighlight(idx);
          if (s === steps) setPicked(final);
        }, elapsed),
      );
    }
  };

  useEffect(() => {
    if (sampling) roll();
    const pending = timers.current;
    return () => pending.forEach(window.clearTimeout);
    // roll only on entering the sampling beat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampling]);

  const contextTail = data.tokens.slice(-6).map((t) => t.text).join('');

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 px-4">
      <div className="max-w-2xl text-center font-mono text-sm text-white/60 sm:text-base">
        {data.tokens.length > 6 && <span className="text-white/30">…</span>}
        {contextTail}
        {data.replySource === 'curated' && <span className="text-white/30"> ⏎ AI:</span>}
        <span className="ml-1 inline-block min-w-[3ch] rounded-md border border-dashed border-[#3EEA80]/70 px-1.5 text-[#3EEA80]">
          {picked !== null ? dist[picked].token.trim() : '?'}
        </span>
      </div>

      <div className="w-full max-w-2xl space-y-2.5">
        {dist.map((c, i) => {
          const color = TOKEN_COLORS[i % TOKEN_COLORS.length];
          const isHl = highlight === i && sampling;
          const isPicked = picked === i;
          return (
            <motion.div
              key={c.token}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0, scale: isPicked ? 1.03 : 1 }}
              transition={{ delay: 0.08 * i, type: 'spring', stiffness: 260, damping: 24 }}
              className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3 sm:grid-cols-[9rem_1fr_4rem]"
            >
              <span
                className="truncate rounded-lg border px-2 py-1 text-right font-mono text-sm transition-all sm:text-base"
                style={{
                  color: isHl || isPicked ? '#02130A' : color,
                  backgroundColor: isHl || isPicked ? color : 'transparent',
                  borderColor: isHl || isPicked ? color : 'transparent',
                  boxShadow: isPicked ? `0 0 30px ${color}` : 'none',
                }}
              >
                {c.token.trim()}
              </span>
              <div className="relative h-7 overflow-hidden rounded-lg bg-white/5">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-lg"
                  style={{ background: `linear-gradient(90deg, ${color}55, ${color})`, boxShadow: `0 0 20px ${color}55` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(1.5, (c.probability / max) * 100)}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20, delay: showSlider ? 0 : 0.3 + i * 0.08 }}
                />
              </div>
              <span className="text-right font-mono text-xs text-white/70 sm:text-sm">{(c.probability * 100).toFixed(1)}%</span>
            </motion.div>
          );
        })}
      </div>

      <div className="flex min-h-[64px] w-full max-w-2xl flex-wrap items-center justify-center gap-4">
        {showSlider && (
          <motion.label initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 items-center gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 backdrop-blur">
            <Thermometer className="h-4 w-4 shrink-0 text-[#F7B955]" />
            <span className="text-xs text-white/70">Temperature</span>
            <input
              type="range"
              min={0.2}
              max={2}
              step={0.05}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="min-w-0 flex-1 bg-transparent accent-[#3EEA80]"
              aria-label="Temperature"
            />
            <span className="w-10 text-right font-mono text-sm text-[#3EEA80]">{temperature.toFixed(2)}</span>
          </motion.label>
        )}
        {sampling && (
          <motion.button
            type="button"
            onClick={roll}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#3EEA80] px-4 py-3 text-sm font-semibold text-[#02130A]"
          >
            <Dices className="h-4 w-4" /> Roll again
          </motion.button>
        )}
      </div>
      {data.replySource === 'tiny-model' && (
        <p className="max-w-md text-center text-[11px] text-white/40">Live from a tiny word-counting model trained on a few classic novels, right in your browser.</p>
      )}
    </div>
  );
}
