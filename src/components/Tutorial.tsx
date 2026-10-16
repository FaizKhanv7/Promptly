import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ArrowRight, ArrowLeft, Compass, Layers, ListChecks, Award, Trophy, MessageCircle } from 'lucide-react';

export const TUTORIAL_STORAGE_KEY = 'promptly-tutorial-seen-v1';

const STEPS = [
  {
    Icon: Compass,
    title: 'Welcome to Promptly',
    body: 'A free, self-paced AI literacy course. Here’s a 30-second tour of how everything fits together.',
  },
  {
    Icon: Layers,
    title: 'Seven modules',
    body: 'The curriculum is seven modules, from AI fundamentals to the future of the field. Work through them in order, or jump around from the Modules page.',
  },
  {
    Icon: ListChecks,
    title: 'Five steps per module',
    body: 'Each module is one unit: Article, Flashcards, Video, Mini-game, then Quiz. The checklist on the left of every module page tracks exactly where you are.',
  },
  {
    Icon: Award,
    title: 'XP and 3D badges',
    body: 'Every step earns XP. Pass a module’s quiz at 80%+ to master it and unlock a unique, procedurally generated 3D badge.',
  },
  {
    Icon: Trophy,
    title: 'Leaderboard & profile',
    body: 'Set up a display name (never your email) on your Profile page to appear on the Leaderboard and show off your badges.',
  },
  {
    Icon: MessageCircle,
    title: 'AI homework helper',
    body: 'The floating assistant button explains how AI works and coaches your homework: it won’t just hand you finished answers.',
  },
];

export default function Tutorial({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [introFinished, setIntroFinished] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();
  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;
  const showStepContent = index > 0 || introFinished || reduceMotion;

  useEffect(() => {
    if (!open) return;

    setIndex(0);
    setIntroFinished(Boolean(reduceMotion));

    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      void video.play().catch(() => {
        // The video is muted, but reveal the content if a browser still
        // declines autoplay so the tutorial never becomes inaccessible.
        setIntroFinished(true);
      });
    }
  }, [open, reduceMotion]);

  const finish = () => {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    onClose();
    setIndex(0);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={finish}
          />

          <motion.div
            layout
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300, layout: { duration: 0.45, ease: 'easeOut' } }}
            style={showStepContent ? undefined : { aspectRatio: '4 / 3' }}
            className={`relative rounded-3xl shadow-2xl text-[#241C18] ${
              showStepContent
                ? 'w-full max-w-md border border-[#E5E7EB] bg-[#FFFFFF] p-7'
                : 'aspect-[4/3] w-full max-w-md overflow-hidden border border-black/20 bg-black p-0'
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Site tutorial"
          >
            <button
              type="button"
              onClick={finish}
              aria-label="Close tutorial"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#E5E7EB]/70 hover:bg-[#D1D5DB] text-[#75685B] hover:text-[#241C18] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <motion.div
              layout
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className={showStepContent ? 'mb-5 overflow-hidden rounded-2xl bg-[#E5E7EB] shadow-inner' : 'h-full w-full'}
            >
              <video
                ref={videoRef}
                src="/videos/introvid.mp4"
                autoPlay
                muted
                playsInline
                preload="auto"
                onEnded={() => setIntroFinished(true)}
                onError={() => setIntroFinished(true)}
                className={showStepContent ? 'aspect-video w-full object-cover' : 'h-full w-full object-cover'}
                aria-label="Promptly introduction video"
              />
            </motion.div>

            <AnimatePresence initial={false}>
              {showStepContent && (
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                >
                  {/* Step Icon badge & Title */}
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D7F0E1] border border-[#B9E3C9] text-[#23693E] text-xs font-medium mb-3">
                      <step.Icon className="w-3.5 h-3.5" />
                      <span>Step {index + 1} of {STEPS.length}</span>
                    </div>
                    <h3 className="text-[#241C18] text-xl font-bold mb-2.5 tracking-tight">
                      {step.title}
                    </h3>
                    <p className="text-[#63564A] text-sm font-light leading-relaxed mb-8 max-w-sm mx-auto">
                      {step.body}
                    </p>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-between pt-4 border-t border-[#E5E7EB]/70">
                    <div className="flex gap-1.5">
                      {STEPS.map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            i === index ? 'w-6 bg-[#317F4F]' : 'w-1.5 bg-[#E5E7EB]'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2.5">
                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => setIndex((i) => i - 1)}
                          className="inline-flex items-center gap-1 text-[#75685B] hover:text-[#241C18] text-sm font-medium transition-colors px-3 py-1.5"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          Back
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => (isLast ? finish() : setIndex((i) => i + 1))}
                        className="inline-flex items-center gap-2 bg-[#241814] text-[#FFFFFF] text-sm font-medium px-5 py-2.5 rounded-full hover:bg-[#3D2C24] transition-all shadow-sm"
                      >
                        {isLast ? 'Get started' : 'Next'}
                        {!isLast && <ArrowRight className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
