import { motion, AnimatePresence } from 'framer-motion';

interface FloatingPillsProps {
  items: string[];
  isHovered?: boolean;
  className?: string;
}

// Preset positions surrounding the image (top, side, bottom)
const POSITIONS = [
  { x: -190, y: -180, rotate: -5 }, // Top-Left
  { x: 180, y: -170, rotate: 4 },   // Top-Right
  { x: -230, y: 0, rotate: -3 },    // Mid-Left
  { x: -170, y: 180, rotate: 4 },   // Bottom-Left
  { x: 180, y: 175, rotate: -4 },   // Bottom-Right
];

export default function FolderFloat({
  items,
  isHovered = false,
  className = '',
}: FloatingPillsProps) {
  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`}>
      <AnimatePresence>
        {isHovered &&
          items.map((item, index) => {
            const pos = POSITIONS[index % POSITIONS.length];
            return (
              <motion.div
                key={index}
                initial={{
                  opacity: 0,
                  scale: 0.35,
                  x: 0,
                  y: 0,
                  rotate: 0,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: pos.x,
                  y: pos.y,
                  rotate: pos.rotate,
                  transition: {
                    type: 'spring',
                    stiffness: 280,
                    damping: 20,
                    delay: index * 0.05,
                  },
                }}
                exit={{
                  opacity: 0,
                  scale: 0.4,
                  x: pos.x * 0.25,
                  y: pos.y * 0.25,
                  transition: {
                    duration: 0.18,
                    ease: 'easeOut',
                  },
                }}
                whileHover={{
                  scale: 1.08,
                  zIndex: 60,
                  transition: { duration: 0.15 },
                }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer"
                style={{ zIndex: 30 + index }}
              >
                <div className="bg-white/95 backdrop-blur-md text-[#241C18] border border-[#DFD4C5] shadow-[0_12px_32px_rgba(0,0,0,0.12)] px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-sm font-medium tracking-tight whitespace-nowrap select-none hover:border-[#4E7040] hover:text-[#4E7040] transition-colors">
                  {item}
                </div>
              </motion.div>
            );
          })}
      </AnimatePresence>
    </div>
  );
}
