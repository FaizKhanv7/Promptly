import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Dices, Thermometer } from 'lucide-react';
import { applyTemperature, sampleIndex } from '../tourModel';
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
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 px-5 py-6 sm:px-10">
      <div className="max-w-2xl text-center text-base font-light text-[#63564A] sm:text-lg">
        {data.tokens.length > 6 && <span className="text-[#9C8E80]">…</span>}
        {contextTail}
        {data.replySource === 'curated' && <span className="text-[#9C8E80]"> → AI:</span>}
        <motion.span
          key={picked ?? 'q'}
          initial={{ scale: 0.8, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`ml-1.5 inline-block min-w-[3ch] rounded-full border px-3 py-0.5 text-center font-medium ${
            picked !== null ? 'border-[#8BE3AE] bg-[#DEFBE9] text-[#1B673B]' : 'border-dashed border-[#B9E3C9] text-[#9FCDB0]'
          }`}
        >
          {picked !== null ? dist[picked].token.trim() : '?'}
        </motion.span>
      </div>

      <div className="w-full max-w-xl space-y-3">
        <div className="flex justify-between text-[10px] font-medium uppercase tracking-[0.2em] text-[#75685B]">
          <span>Next-word candidates</span>
          <span>Chance</span>
        </div>
        {dist.map((c, i) => {
          const isHl = highlight === i && sampling;
          const isPicked = picked === i;
          return (
            <motion.div
              key={c.token}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.07 * i, type: 'spring', stiffness: 260, damping: 24 }}
              className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-3 sm:grid-cols-[8rem_1fr_4rem]"
            >
              <span
                className={`truncate rounded-full border px-3 py-1 text-right text-sm transition-all duration-150 sm:text-base ${
                  isPicked
                    ? 'border-[#26A75C] bg-[#26A75C] font-medium text-[#FFFFFF] shadow-[0_8px_20px_-10px_rgba(38,167,92,0.9)]'
                    : isHl
                      ? 'border-[#8BE3AE] bg-[#DEFBE9] text-[#1B673B]'
                      : 'border-transparent text-[#241C18]'
                }`}
              >
                {c.token.trim()}
              </span>
              <div className="relative h-2.5 overflow-hidden rounded-full bg-[#F3F4F6]">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#5ADC8C] to-[#26A75C]"
                  style={{ opacity: picked === null || isPicked ? 1 : 0.45 }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(2, (c.probability / max) * 100)}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20, delay: showSlider ? 0 : 0.3 + i * 0.08 }}
                />
              </div>
              <span className="text-right text-sm tabular-nums text-[#63564A]">{(c.probability * 100).toFixed(1)}%</span>
            </motion.div>
          );
        })}
      </div>

      <div className="flex min-h-[56px] w-full max-w-xl flex-wrap items-center justify-center gap-3">
        {showSlider && (
          <motion.label
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex min-w-[240px] flex-1 items-center gap-3 rounded-full border border-[#E5E7EB] bg-[#FFFFFF] px-5 py-2.5"
          >
            <Thermometer className="h-4 w-4 shrink-0 text-[#D29922]" />
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#75685B]">Temperature</span>
            <input
              type="range"
              min={0.2}
              max={2}
              step={0.05}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="min-w-0 flex-1 bg-transparent accent-[#26A75C]"
              aria-label="Temperature"
            />
            <span className="w-10 text-right text-sm tabular-nums text-[#1F8549]">{temperature.toFixed(2)}</span>
          </motion.label>
        )}
        {sampling && (
          <motion.button
            type="button"
            onClick={roll}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#8BE3AE] bg-[#DEFBE9] px-5 py-2.5 text-sm font-medium text-[#1B673B] hover:bg-[#C8F5DA]"
          >
            <Dices className="h-4 w-4" /> Roll again
          </motion.button>
        )}
      </div>
      {data.replySource === 'tiny-model' && (
        <p className="max-w-md text-center text-[11px] text-[#9C8E80]">Live from a tiny word-counting model trained on a few classic novels, right in your browser.</p>
      )}
    </div>
  );
}
