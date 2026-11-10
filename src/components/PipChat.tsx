'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles } from 'lucide-react';

interface Message {
  id: number;
  role: 'pip' | 'user';
  text: string;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: 0,
    role: 'pip',
    text: "Hi! I'm Pip, your learning assistant 🤖 I'm still being set up, but I'll soon be able to answer questions about AI, help you pick a module, or explain anything from the course. Check back soon!",
  },
];

interface PipChatProps {
  open: boolean;
  onClose: () => void;
}

export default function PipChat({ open, onClose }: PipChatProps) {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const userMsg: Message = { id: Date.now(), role: 'user', text };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setTyping(true);
    // Simulated "coming soon" reply
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [
        ...m,
        {
          id: Date.now() + 1,
          role: 'pip',
          text: "I'm not fully connected yet, but I'll be able to help soon! In the meantime, feel free to explore the modules or check the FAQ. 😊",
        },
      ]);
    }, 1400);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="pip-chat"
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 340, damping: 28 }}
          className="fixed bottom-24 right-6 z-[49] w-80 rounded-3xl bg-white shadow-[0_8px_48px_rgba(36,24,20,0.2)] border border-[#E5E7EB] flex flex-col overflow-hidden"
          style={{ maxHeight: 'min(520px, calc(100vh - 140px))' }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#F0EBE4] bg-[#FAFAF9]">
            <div className="relative">
              <img src="/edupip.png" alt="Pip" className="w-9 h-9 object-contain" />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#4ade80] border-2 border-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#241C18]">Pip</p>
              <p className="text-[11px] text-[#8C7A64]">AI learning assistant</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#EEF5E9] text-[#4E7040]">
                <Sparkles className="w-2.5 h-2.5" />
                Coming soon
              </span>
              <button
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center rounded-full text-[#A39384] hover:text-[#241C18] hover:bg-[#F5EFE6] transition-colors"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 items-end ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                {msg.role === 'pip' && (
                  <img src="/edupip.png" alt="Pip" className="w-7 h-7 object-contain shrink-0 mb-0.5" />
                )}
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'pip'
                      ? 'bg-[#F5EFE6] text-[#241C18] rounded-bl-sm'
                      : 'bg-[#241814] text-white rounded-br-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {typing && (
              <div className="flex gap-2.5 items-end">
                <img src="/edupip.png" alt="Pip" className="w-7 h-7 object-contain shrink-0" />
                <div className="bg-[#F5EFE6] rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1 items-center">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-[#8C7A64]"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="px-3 py-3 border-t border-[#F0EBE4] bg-[#FAFAF9]">
            <div className="flex items-center gap-2 rounded-2xl border border-[#DFD4C5] bg-white px-3.5 py-2 focus-within:border-[#4E7040] focus-within:ring-2 focus-within:ring-[#4E7040]/10 transition-all">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                placeholder="Ask Pip anything…"
                className="flex-1 bg-transparent text-sm text-[#241C18] placeholder:text-[#A39384] outline-none"
              />
              <button
                onClick={send}
                disabled={!input.trim()}
                className="w-7 h-7 flex items-center justify-center rounded-full bg-[#241814] text-white disabled:opacity-30 hover:bg-[#3D2C24] transition-colors"
                aria-label="Send"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-center text-[10px] text-[#B5A596] mt-2">
              Pip is a UI preview — responses are placeholders for now.
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
