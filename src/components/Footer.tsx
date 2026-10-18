import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowUpRight, Check } from 'lucide-react';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer
      className="relative z-10 overflow-hidden bg-[#261611] text-[#E8DFD8] pt-24 pb-16 px-6 sm:px-10 md:px-14 lg:px-20"
      style={{
        background: 'linear-gradient(180deg, #261611 0%, #1f110c 100%)',
      }}
    >
      {/* Giant subtle watermark typography across the bottom */}
      <div
        className="pointer-events-none select-none absolute bottom-0 left-0 right-0 overflow-hidden leading-none z-0 opacity-[0.035] font-black tracking-tighter text-white whitespace-nowrap text-[15vw] sm:text-[13vw] translate-y-1/4"
        aria-hidden="true"
      >
        PROMPTLY
      </div>

      <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 items-start">
        {/* Left Column: Brand & Newsletter */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full">
          <div>
            <h2 className="text-white text-3xl sm:text-4xl font-semibold tracking-tight">
              Promptly
            </h2>
            <p className="text-[#BCAFA5] text-base leading-relaxed mt-4 max-w-md font-light">
              A free, interactive AI literacy course for high school students. Learn the fundamentals, practical tools, and ethical use of AI with gamified lessons and 3D badges.
            </p>

            {/* Newsletter input */}
            <div className="mt-12">
              <p className="text-[#6DC18D] text-xs font-bold tracking-widest uppercase mb-3">
                NEWSLETTER
              </p>

              {subscribed ? (
                <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#38231C] border border-[#4D342C] text-[#6DC18D] text-sm font-medium">
                  <Check className="w-4 h-4" />
                  <span>Thank you for subscribing!</span>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex items-center w-full max-w-sm rounded-full bg-[#38231C] border border-[#4D342C] p-1.5 pl-5 focus-within:border-[#6DC18D] transition-all"
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="bg-transparent text-white placeholder:text-[#8E7E73] text-sm outline-none flex-1 pr-2"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe to newsletter"
                    className="w-10 h-10 rounded-full bg-[#6DC18D] hover:bg-[#80D3A0] text-[#261611] flex items-center justify-center transition-all hover:scale-105 active:scale-95 shrink-0 shadow-sm"
                  >
                    <ArrowUpRight className="w-5 h-5 stroke-[2.5]" />
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="mt-16 sm:mt-24 text-[#8C7B6F] text-xs leading-relaxed font-light">
            <p>© 2026 Promptly AI Learning.</p>
            <p>Free, open-source AI education for everyone.</p>
          </div>
        </div>

        {/* Middle Column: Menu */}
        <div className="lg:col-span-3 lg:pl-6">
          <p className="text-[#6DC18D] text-xs font-bold tracking-widest uppercase mb-6">
            MENU
          </p>
          <nav className="flex flex-col gap-4 text-base font-light">
            <Link to="/" className="text-[#E5E7EB] hover:text-white transition-colors">
              Home
            </Link>
            <Link to="/modules" className="text-[#E5E7EB] hover:text-white transition-colors">
              Modules
            </Link>
            <Link to="/pro/experiment" className="text-[#E5E7EB] hover:text-white transition-colors">
              Experiment (Pro)
            </Link>
            <Link to="/leaderboard" className="text-[#E5E7EB] hover:text-white transition-colors">
              Leaderboard
            </Link>
            <Link to="/glossary" className="text-[#E5E7EB] hover:text-white transition-colors">
              Glossary
            </Link>
            <Link to="/tools" className="text-[#E5E7EB] hover:text-white transition-colors">
              AI Tools
            </Link>
            <Link to="/teacher" className="text-[#E5E7EB] hover:text-white transition-colors">
              For Teachers
            </Link>
            <Link to="/reference" className="text-[#E5E7EB] hover:text-white transition-colors">
              Reference
            </Link>
          </nav>
        </div>

        {/* Right Column: "Say Hello" Card */}
        <div className="lg:col-span-4 w-full">
          <div className="rounded-3xl bg-[#38231C] border border-[#4D342C] p-7 sm:p-8 text-white relative shadow-2xl">
            {/* Header with live status dot */}
            <div className="flex items-center justify-between mb-8">
              <span className="text-[#6DC18D] text-xs font-bold tracking-widest uppercase">
                CONTACT
              </span>
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6DC18D] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#6DC18D] shadow-[0_0_8px_#6DC18D]"></span>
              </span>
            </div>

            {/* Contact Rows */}
            <div className="space-y-6">
              <a
                href="mailto:info@promptly-ai.org"
                className="flex items-center gap-4 group transition-colors"
              >
                <div className="w-11 h-11 rounded-full bg-[#482F27] border border-[#5B3E34] flex items-center justify-center text-[#D1D5DB] group-hover:text-white group-hover:border-[#6DC18D] group-hover:bg-[#52352B] transition-all shrink-0">
                  <Mail className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <span className="text-[#F3F4F6] group-hover:text-white text-sm font-medium transition-colors">
                  info@promptly-ai.org
                </span>
              </a>

              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 group transition-colors"
              >
                <div className="w-11 h-11 rounded-full bg-[#482F27] border border-[#5B3E34] flex items-center justify-center text-[#D1D5DB] group-hover:text-white group-hover:border-[#6DC18D] group-hover:bg-[#52352B] transition-all shrink-0">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                  </svg>
                </div>
                <span className="text-[#F3F4F6] group-hover:text-white text-sm font-medium transition-colors">
                  GitHub Repository
                </span>
              </a>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-full bg-[#482F27] border border-[#5B3E34] flex items-center justify-center text-[#D1D5DB] shrink-0">
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                  </svg>
                </div>
                <div className="text-[#F3F4F6] text-sm font-medium leading-snug pt-1">
                  Open Source<br />
                  <span className="text-[#BCAFA5] font-light">Free for everyone</span>
                </div>
              </div>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-4 mt-8 pt-6 border-t border-[#4D342C]/70">
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Twitter / X"
                className="text-[#BCAFA5] hover:text-[#6DC18D] transition-colors p-1"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                className="text-[#BCAFA5] hover:text-[#6DC18D] transition-colors p-1"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="text-[#BCAFA5] hover:text-[#6DC18D] transition-colors p-1"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
