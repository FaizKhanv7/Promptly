import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

export type FAQItem = { question: string; answer: string };

export default function FAQ({ items }: { items: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const id = useId();

  return (
    <div className="border-t border-white/10">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={item.question} className="border-b border-white/10">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              className="w-full flex items-center justify-between gap-4 py-4 text-left"
              aria-expanded={isOpen}
              id={`${id}-question-${i}`}
              aria-controls={`${id}-answer-${i}`}
            >
              <span className="text-white text-base font-medium">{item.question}</span>
              <ChevronDown
                className={`w-4 h-4 text-white/40 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            <motion.div
              id={`${id}-answer-${i}`}
              role="region"
              aria-labelledby={`${id}-question-${i}`}
              aria-hidden={!isOpen}
              inert={!isOpen}
              initial={false}
              animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <p className="max-w-3xl pb-5 text-white/60 text-base leading-relaxed">{item.answer}</p>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
