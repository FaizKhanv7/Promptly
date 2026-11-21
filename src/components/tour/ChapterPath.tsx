import { motion } from 'framer-motion';
import type { ChapterDef } from './types';

type ChapterPathProps = {
  chapters: ChapterDef[];
  current: number;
  /** 0..1 progress through the current chapter's beats. */
  progress: number;
  onSelect: (index: number) => void;
};

const R = 24;
const C = 2 * Math.PI * R;

// The tour's progress, drawn like the Modules page path: mint icon circles
// with a green progress ring, joined by dotted mint trails.
export default function ChapterPath({ chapters, current, progress, onSelect }: ChapterPathProps) {
  return (
    <nav aria-label="Tour chapters" className="w-full">
      <ol className="flex items-center">
        {chapters.map((chapter, i) => {
          const Icon = chapter.icon;
          const done = i < current;
          const active = i === current;
          const fill = done ? 1 : active ? Math.max(0.08, progress) : 0;
          return (
            <li key={chapter.id} className={`flex items-center ${i < chapters.length - 1 ? 'flex-1' : ''}`}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                className="group relative flex shrink-0 flex-col items-center"
                aria-current={active ? 'step' : undefined}
                aria-label={`Chapter ${i + 1}: ${chapter.short}`}
                style={{ transform: `translateY(${i % 2 ? 5 : -5}px)` }}
              >
                <motion.span
                  animate={{ scale: active ? 1.08 : 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="relative flex h-7 w-7 items-center justify-center rounded-full sm:h-11 sm:w-11 lg:h-14 lg:w-14"
                  style={{
                    backgroundColor: done || active ? '#E3F8EB' : '#F6FBF8',
                    boxShadow: active ? '0 8px 22px -10px rgba(24, 143, 70,0.55), inset 0 0 0 1px #BBF7D2' : 'inset 0 0 0 1px #E1F3E7',
                  }}
                >
                  <svg viewBox="0 0 56 56" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="28" cy="28" r={R} fill="none" stroke="#DCF2E4" strokeWidth="3.5" />
                    <motion.circle
                      cx="28"
                      cy="28"
                      r={R}
                      fill="none"
                      stroke="#1FB85A"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={C}
                      initial={false}
                      animate={{ strokeDashoffset: C * (1 - fill) }}
                      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </svg>
                  <Icon className={`relative h-3 w-3 sm:h-4 sm:w-4 lg:h-5 lg:w-5 ${done || active ? 'text-[#136E37]' : 'text-[#3EEA80]'}`} strokeWidth={2} />
                </motion.span>
                <span
                  className={`absolute top-full mt-2 hidden whitespace-nowrap text-[11px] font-medium transition-opacity md:block ${
                    active ? 'text-[#136E37] opacity-100' : 'text-[#75685B] opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {chapter.short}
                </span>
              </button>
              {i < chapters.length - 1 && (
                <span className="relative mx-0.5 h-2 min-w-0 flex-1 sm:mx-2" aria-hidden="true">
                  <span className="absolute inset-0 bg-[radial-gradient(circle,#BBF7D2_2px,transparent_2.6px)] bg-[length:12px_8px] bg-center bg-repeat-x" />
                  <motion.span
                    className="absolute inset-y-0 left-0 bg-[radial-gradient(circle,#3EEA80_2.2px,transparent_2.8px)] bg-[length:12px_8px] bg-left bg-repeat-x"
                    initial={false}
                    animate={{ width: done ? '100%' : '0%' }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
