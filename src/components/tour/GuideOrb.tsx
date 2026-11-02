import { motion } from 'framer-motion';

/** Pip, the tour's guide: a glowing orb with orbiting rings that pulses while it speaks. */
export default function GuideOrb({ speaking, accent, size = 56 }: { speaking: boolean; accent: string; size?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <motion.div
        className="absolute inset-0 rounded-full blur-xl"
        style={{ backgroundColor: accent }}
        animate={{ opacity: speaking ? [0.35, 0.75, 0.35] : 0.3, scale: speaking ? [0.9, 1.15, 0.9] : 1 }}
        transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
      />
      <svg viewBox="0 0 100 100" className="relative h-full w-full overflow-visible">
        <defs>
          <radialGradient id="pip-core" cx="38%" cy="34%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor={accent} />
            <stop offset="100%" stopColor="#052E16" />
          </radialGradient>
        </defs>
        <motion.g
          style={{ originX: '50px', originY: '50px' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
        >
          <ellipse cx="50" cy="50" rx="47" ry="16" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="97" cy="50" r="3" fill="#FFFFFF" />
        </motion.g>
        <motion.g
          style={{ originX: '50px', originY: '50px' }}
          animate={{ rotate: -360 }}
          transition={{ duration: 13, repeat: Infinity, ease: 'linear' }}
        >
          <ellipse cx="50" cy="50" rx="18" ry="46" fill="none" stroke="#A78BFA" strokeOpacity="0.5" strokeWidth="1.2" />
          <circle cx="50" cy="4" r="2.4" fill="#C4B5FD" />
        </motion.g>
        <motion.circle
          cx="50"
          cy="50"
          r="25"
          fill="url(#pip-core)"
          animate={{ scale: speaking ? [0.96, 1.08, 0.96] : 1 }}
          transition={{ duration: 0.45, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Eyes */}
        <motion.g animate={{ scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 4, repeat: Infinity, times: [0, 0.92, 0.96, 1] }} style={{ originX: '50px', originY: '48px' }}>
          <ellipse cx="42" cy="48" rx="3" ry="4.2" fill="#02060A" />
          <ellipse cx="58" cy="48" rx="3" ry="4.2" fill="#02060A" />
        </motion.g>
      </svg>
    </div>
  );
}
